/* © 2026 Cove (@covesms). Все права защищены: код и дизайн студии нельзя копировать без разрешения автора. All rights reserved, see LICENSE. */
/* Cove chat studio — интерфейс редактора */
{
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const C = window.CHAT;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let n = 0; const uid = p => (p || 'i') + Date.now().toString(36) + (n++).toString(36) + Math.random().toString(36).slice(2, 5);
const fmt = s => { s = Math.max(0, s); const m = Math.floor(s / 60); return String(m).padStart(2, '0') + ':' + (s % 60).toFixed(1).padStart(4, '0'); };
const today = () => new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });

/* ---------- иконки ---------- */
const I = {
  snow: '<path d="M12 2.5v19M3.8 7.2l16.4 9.6M20.2 7.2 3.8 16.8M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5"/>',
  text: '<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4A1.5 1.5 0 0 1 4 14.5z"/>',
  photo: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="3"/><path d="m16 10 5-3v10l-5-3"/>',
  voice: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  circle: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/>',
  sticker: '<path d="M20 12a8 8 0 1 1-8-8h8v8z"/><path d="M9 14s1 1.5 3 1.5 3-1.5 3-1.5M9 10h.01M15 10h.01"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  date: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  poll: '<path d="M5 20V10M12 20V4M19 20v-7"/>',
  music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  up: '<path d="m6 15 6-6 6 6"/>', down: '<path d="m6 9 6 6 6-6"/>', copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', plus: '<path d="M12 5v14M5 12h14"/>', file: '<path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', snd: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>', mute: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="m17 9 5 6M22 9l-5 6"/>',
  nft: '<rect x="3" y="8" width="18" height="13" rx="2"/><path d="M12 8v13M3 12h18M12 8S10.5 3 7.5 4.5 9 8 12 8zm0 0s1.5-5 4.5-3.5S15 8 12 8z"/>',
  choice: '<rect x="2.5" y="7" width="5.5" height="10" rx="1.5"/><rect x="9.25" y="7" width="5.5" height="10" rx="1.5"/><rect x="16" y="7" width="5.5" height="10" rx="1.5"/>',
  notify: '<rect x="3" y="4" width="18" height="9" rx="4.5"/><path d="M7 17h10M9 20.5h6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>', userPlus: '<circle cx="10" cy="8" r="4"/><path d="M3 21a7 7 0 0 1 12.5-4.3M19 14v6M16 17h6"/>', swap: '<path d="M7 7h13l-3-3M17 17H4l3 3"/>'
};
I.sim = '<path d="M6 3h8l4 4v14H6z"/><rect x="9" y="11" width="6" height="6" rx="1"/><path d="M9 14h6"/>';
I.brush = '<path d="M14.5 4.5 20 10l-7.5 7.5a3 3 0 0 1-4.2 0L6.5 15.7a3 3 0 0 1 0-4.2z"/><path d="m6.5 15.5-3 3 2 2 3-3M12 7l5.5 5.5"/>';
I.clock = '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>';
I.star = '<path d="m12 4 2.4 5 5.6.7-4.1 3.8 1.1 5.5-5-2.8L7 19l1.1-5.5L4 9.7 9.6 9z"/>';
I.next = '<path d="m9.5 6 6 6-6 6"/>'; I.dots = '<path d="M6 12h.01M12 12h.01M18 12h.01"/>'; I.close = '<path d="m6 6 12 12M18 6 6 18"/>'; I.grip = '<path d="M7 9.5h10M7 14.5h10"/>';
I.bolt = '<path d="M13 3 5 13.5h6L10 21l9-11h-6z"/>';
I.tap = '<path d="M9 11V5.5a1.75 1.75 0 0 1 3.5 0V10l4.6 1.1A2.5 2.5 0 0 1 19 13.6l-.7 4A4 4 0 0 1 14.4 21h-2.6a4 4 0 0 1-3.2-1.6L5 14.6a1.6 1.6 0 0 1 2.4-2.1L9 14"/><path d="M6.2 7.5a4.8 4.8 0 0 1 9.1 0"/>';
I.lyric = '<path d="M4 6h16M4 11h16M4 16h9"/>';
I.login = '<rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M9.5 7h5M9.5 11.5h.01M12 11.5h.01M14.5 11.5h.01M9.5 14.5h.01M12 14.5h.01M14.5 14.5h.01M12 17.5h.01"/>';
I.block = '<circle cx="12" cy="12" r="9"/><path d="M5.8 5.8l12.4 12.4"/>';
I.pen = '<path d="M4 20l1-4.5L16.5 4a2.1 2.1 0 0 1 3 0l.5.5a2.1 2.1 0 0 1 0 3L8.5 19z"/><path d="m14.5 6 3.5 3.5"/>';
I.film = '<rect x="3.5" y="5" width="17" height="14" rx="3"/><path d="M8 5v14M16 5v14M3.5 9.7H8M3.5 14.3H8M16 9.7h4.5M16 14.3h4.5"/>';
I.folder = '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'; I.help = '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01"/>'; I.moon = '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>'; I.bars = '<path d="M5 20v-7M12 20V5M19 20v-10"/>';
I.send = '<path d="M12 19V5M6 11l6-6 6 6"/>'; I.share = '<path d="M12 15V4M8 8l4-4 4 4M5 12v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>'; I.plane = '<path d="M20.5 4 3.5 11l5.5 2 2 6.5 3-4.5 4.5 3.5z"/><path d="m9 13 11.5-9"/>'; I.save = '<path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14"/>';
I.undo = '<path d="M8.5 5 4 9.5 8.5 14M4.5 9.5H14a5.5 5.5 0 0 1 0 11h-3"/>'; I.set = '<path d="M4 7h9M18 7h2M4 17h2M11 17h9"/><circle cx="15.5" cy="7" r="2.5"/><circle cx="8.5" cy="17" r="2.5"/>';
Object.assign(I, window.WIDGETS?.ICON);
const ico = (k, cls) => `<svg viewBox="0 0 24 24"${cls ? ` class="${cls}"` : ''}>${I[k] || ''}</svg>`;
const KINDS = { nft: 'Подарок', num: 'Номер', choice: 'Подарки на выбор', notify: 'Уведомление', text: 'Сообщение', photo: 'Фото', video: 'Видео', voice: 'Голосовое', circle: 'Кружок', sticker: 'Стикер', flag: 'Флаг в коробке', date: 'Дата', poll: 'Опрос', block: 'Блокировка', lyric: 'Строчка песни', login: 'Ввод номера', ...Object.fromEntries(Object.entries(window.WIDGETS?.KIND || {}).map(([k, v]) => [k, v.n])) };
const kindOf = i => i.kind === 'nft' && /^num:/.test(i.art || '') ? 'num' : i.kind, flagOf = c => window.FLAGS.list.find(f => f.code === c);
const WG = k => !!window.WIDGETS?.has(k); // виджет чата
const WCOL = { wheel: '#f59f1a', timer: '#ff5a5f', dice: '#3a8bf5', scratch: '#9062f0', goal: '#22b573', call: '#19b3b8' };
/* сообщение в двух словах — для дорожек и списка */
function brief(i) {
  const k = kindOf(i), s = v => String(v || '').replace(/\s+/g, ' ').trim(), g = i.gift && i.g;
  if (k === 'text' || k === 'date' || k === 'lyric') return s(i.text);
  if (k === 'photo' || k === 'video') return s(i.caption) || KINDS[k];
  if (k === 'voice') return 'Голосовое ' + C.fmtDur(+i.len || 5);
  if (k === 'sticker') return 'Стикер' + (i.media || !i.emoji ? '' : ' ' + i.emoji);
  if (k === 'num') return s(i.nftName) || flagOf(i.country || 'BY')?.name || KINDS.num;
  if (k === 'nft') return g && g.name ? g.name + (g.kind === 'nft' ? ' #' + g.num : ' · ' + (i.stars || g.stars)) : (s(i.nftName) || KINDS.nft) + (i.plain && i.stars ? ' · ' + i.stars : '');
  if (k === 'flag') return s(i.countryName) || flagOf(i.country)?.name || KINDS.flag;
  if (k === 'notify') return s(i.text) || s(i.title) || KINDS.notify;
  if (k === 'poll') return s(i.question) || KINDS.poll;
  if (WG(k)) return KINDS[k] + (k !== 'call' && s(i.title) ? ': ' + s(i.title) : '');
  return KINDS[k] || '';
}
const TOPD = ['bow', 'mammoth', 'angelheart', 'angel', 'heart', 'ice', 'nft']; // эти дизайны номера в меню первые (с конца)
const FX = [['', 'Без эффекта'], ['confetti', 'Конфетти'], ['hearts', 'Сердечки'], ['gifts', 'Дождь подарков'], ['flash', 'Вспышка'], ['shake', 'Тряска'], ['laugh', 'Взрыв смеха'], ...Object.entries(window.WIDGETS?.FX || {}).map(([k, v]) => [k, v[0]])];
const MOB = matchMedia('(max-width:900px),(max-height:520px) and (min-width:560px)'); // те же условия, что в studio.css
const mob = () => MOB.matches;
const COLORS = ['#2f8cf2', '#ff5a36', '#1fa463', '#8a5cf6', '#e0a100', '#e5407a', '#14a3b8', '#3a3a40'];

/* ---------- проект ---------- */
function person(name, color, me) { return { id: uid('p'), name, color, me: !!me, avatar: null, bubble: '' }; }
function demo() {
  const me = person('Вы', '#2f8cf2', true), c = person('covesms', '#ff5a36'); c.avatar = 'builtin:covesms';
  const it = (kind, who, o) => Object.assign({ id: uid(), kind, who: who.id, gap: 0.5 }, o);
  return {
    v: 5, name: 'Мой первый ролик',
    chat: { theme: 'deep', title: '@covesms', status: 'был(а) только что', verified: true, showTime: false, head: c.id, type: 'personal', groupName: 'Наш чат', frame: 'full', statusBar: false, appear: 'slide', clock: '00:26', battery: 22, net: 'LTE', msgTime: '23:44', fontSize: 14.5, uiSize: 'm', typing: true, dots: false, typeInput: true, cps: 16, sfx: true, sfxVol: 60, startPause: 0.4, endPause: 1.5, fadeOut: true, outro: { on: false, text: '@covesms', len: 3 }, unread: 0, custom: { wallA: '#7a7a7a', wallB: '#262626', me: '#ffffff', other: '#ffffff', accent: '#2f8cf2', dark: false } },
    people: [me, c],
    music: { preset: 'phonk', vol: 45, off: 0 },
    items: [/* own */
      it('date', c, { text: 'Сегодня', gap: 0 }),
      it('choice', c, { picks: 'stocking,lamp,crystal', text: 'выбирай, но не ошибись с выбором' }),
      it('text', me, { text: 'можно 2 подарка?', gap: 0.6 }),
      it('text', c, { text: 'нет, только один', gap: 0.3 }),
      it('text', me, { text: 'ну давай, который справа', gap: 0.4 }),
      it('text', c, { text: 'я подарю кое-что покруче 😏', gap: 0.4 }),
      it('text', c, { text: 'но есть одно но', gap: 0.2 }),
      it('text', me, { text: 'какое?', gap: 0.4 }),
      it('text', c, { text: 'потом узнаешь', gap: 0.3 }),
      it('nft', c, { art: 'avatar', back: 'black', nftName: 'Космо Планета', num: '#3 875', open: 'box', gap: 0.5 }),
      it('notify', c, { title: '@covesms_bot', text: 'Вам подарили аккаунт +1 🎁', len: 3, gap: 0.2 }),
      it('text', me, { text: 'а какое но??', gap: 0.4 }),
    /* /own */]
  };
}
/* Готовый сценарий: «20 аккаунтов США» — в конце уведомление от @covesms про +1 2013 года */
function tplUsa() {
  const p = demo(), me = p.people[0], cv = p.people[1], fr = person('Макс', '#8e6cf0');
  const it = (kind, who, o) => Object.assign({ id: uid(), kind, who: who.id, gap: 0.5 }, o);
  p.name = '20 аккаунтов США';
  p.people = [me, fr, cv];
  Object.assign(p.chat, { title: 'Макс', status: 'в сети', verified: false, head: fr.id });
  p.music = { preset: 'phonk', vol: 45, off: 0 };
  p.items = [
    it('sticker', me, { emoji: '❤️', gap: 0 }),
    it('text', fr, { text: 'ОТКУДА У ТЕБЯ 20 АККАУНТОВ США???', gap: 0.6 }),
    it('text', fr, { text: 'они же почку стоят', gap: 0.2 }),
    it('text', me, { text: 'Чего?', gap: 0.5 }),
    it('text', me, { text: 'Ты видел цены там?', gap: 0.3 }),
    it('text', fr, { text: 'Где', gap: 0.4 }),
    it('text', me, { text: '@covesms', gap: 0.4 }),
    it('notify', cv, { title: '@covesms', text: 'Подарил вам аккаунт +1 · 2013 года 🎁', len: 3.5, gap: 0.9 }),
  ];
  return p;
}
/* Готовый сценарий: «@covesms пишет сам» — он пишет первым, даёт выбрать номер и дарит его */
function tplCove() {
  const p = demo(), me = p.people[0], cv = p.people[1];
  const it = (kind, who, o) => Object.assign({ id: uid(), kind, who: who.id, gap: 0.5 }, o);
  p.name = '@covesms пишет';
  Object.assign(p.chat, { title: '@covesms', status: 'в сети', verified: true, head: cv.id });
  p.music = { preset: 'phonk', vol: 45, off: 0 };
  p.items = [ /* own */
    it('date', cv, { text: 'Сегодня', gap: 0 }),
    it('text', cv, { text: 'привет 👋', gap: 0.3 }),
    it('text', cv, { text: 'ты же подписан на меня в тиктоке?', gap: 0.3 }),
    it('text', me, { text: 'да, давно', gap: 0.5 }),
    it('text', me, { text: 'а что?', gap: 0.2 }),
    it('text', cv, { text: 'хочу сделать тебе подарок 🎁', gap: 0.5 }),
    it('text', me, { text: 'ЧТО?? 😳', gap: 0.4 }),
    it('choice', cv, { picks: 'flag:US,flag:DE,flag:GB', nums: '+1,+49,+44', text: 'выбирай любой номер', pick: '1', pickAt: 2.6, gap: 0.5 }),
    it('text', me, { text: 'можно США? 🇺🇸', gap: 0.5 }),
    it('text', cv, { text: 'держи 😎', gap: 0.4 }),
    it('notify', cv, { title: '@covesms', text: 'Подарил вам аккаунт +1 🇺🇸', len: 3.5, gap: 0.6 }),
    it('text', me, { text: 'ПРИШЁЛ 😭😭', gap: 0.5 }),
    it('text', me, { text: 'спасибо бро, ты лучший', gap: 0.2 }),
    it('text', cv, { text: 'пиши в комментариях, кто следующий 👀', gap: 0.5 }),
  /* /own */ ];
  return p;
}
function tplNum() {
  const p = tplCove(), me = p.people[0], cv = p.people[1];
  const it = (kind, who, o) => Object.assign({ id: uid(), kind, who: who.id, gap: 0.5 }, o);
  p.name = 'NFT-номер в подарок';
  p.items = [
    it('date', cv, { text: 'Сегодня', gap: 0 }),
    it('text', cv, { text: 'йо', gap: 0.3 }),
    it('text', cv, { text: 'ты писал, что хочешь номер США?', gap: 0.3 }),
    it('text', me, { text: 'ну да, но они дорогие', gap: 0.5 }),
    it('text', cv, { text: 'смотри что есть 👀', gap: 0.5 }),
    it('nft', cv, { art: 'num:strip', country: 'US', design: 'bow', back: 'black', open: 'box', gap: 0.5 }),
    it('text', me, { text: 'ЭТО МНЕ??', gap: 0.5 }),
    it('text', cv, { text: 'тебе 😎', gap: 0.3 }),
    it('notify', cv, { title: '@covesms', text: 'Подарил вам номер США 🎁', len: 3.5, gap: 0.5 }),
    it('text', me, { text: 'брат ты лучший 😭', gap: 0.5 }),
  ];
  return p;
}
/* Готовый сценарий: «Не ошибись с выбором» — флаги Киргизии, Беларуси, Таджикистана */
function tplPick() {
  const p = tplCove(), me = p.people[0], cv = p.people[1];
  const it = (kind, who, o) => Object.assign({ id: uid(), kind, who: who.id, gap: 0.5 }, o);
  p.name = 'Не ошибись с выбором';
  p.items = [
    it('date', cv, { text: 'Сегодня', gap: 0 }),
    it('text', cv, { text: 'у меня для тебя сюрприз 🎁', gap: 0.3 }),
    it('text', me, { text: 'какой?', gap: 0.5 }),
    it('choice', cv, { picks: 'flag:KG,flag:BY,flag:TJ', nums: '+996,+375,+992', text: 'выбирай, но не ошибись с выбором', pick: '2', pickAt: 6.2, gap: 0.5 }),
    it('text', me, { text: 'а какой лучше?', gap: 0.7 }),
    it('text', cv, { text: 'секрет 🤫', gap: 0.4 }),
    it('text', me, { text: 'давай Беларусь 🇧🇾', gap: 0.6 }),
    it('text', cv, { text: 'уверен?', gap: 0.4 }),
    it('text', me, { text: 'да', gap: 0.4 }),
    it('text', cv, { text: 'ну смотри…', gap: 0.5 }),
    it('notify', cv, { title: '@covesms', text: 'Подарил вам аккаунт +375 🇧🇾', len: 3.5, gap: 0.7 }),
    it('text', me, { text: 'ЛЕГЕНДА 😭🔥', gap: 0.5 }),
    it('text', cv, { text: 'следующему подарю ещё 😏', gap: 0.5 }),
  ];
  return p;
}
/* Готовый сценарий: «Номер под ёлкой» — мягкая тема, кадр 3:4, два номера стран */
function tplTree() {
  const p = tplCove(), me = p.people[0], cv = p.people[1];
  const it = (kind, who, o) => Object.assign({ id: uid(), kind, who: who.id, gap: 0.5 }, o);
  p.name = 'Номер под ёлкой';
  Object.assign(p.chat, { theme: 'mandarin', format: 'three', fontSize: 13.5, showTime: true, msgTime: '23:41', rightIcon: 'mic', staged: 'инсценировка', verified: false, badge: '🎄' });
  p.items = [
    it('text', cv, { text: 'ты под ёлку уже смотрел?', gap: 0.2 }),
    it('text', me, { text: 'неа, а что там', gap: 0.4 }),
    it('text', cv, { text: 'посмотри', gap: 0.3 }),
    it('nft', cv, { art: 'num:strip', country: 'BY', back: 'auto', num: '#777', label: '@covesms дарит вам номер', open: '', hold: 1.8, gap: 0.4 }),
    it('text', me, { text: 'БЕЛАРУСЬ??', gap: 0.3 }),
    it('text', me, { text: 'стоп, а это точно мне', gap: 0.2 }),
    it('text', cv, { text: 'тебе', gap: 0.3 }),
    it('text', cv, { text: 'но там ещё один лежал 👀', gap: 0.3 }),
    it('date', cv, { text: '1 января', gap: 0.6 }),
    it('nft', cv, { art: 'num:strip', country: 'GE', design: 'globe', back: 'auto', pat: 'snow', num: '#2027', label: '@covesms дарит вам номер', open: '', hold: 1.8, time: '00:00', gap: 0.3 }),
    it('text', me, { text: 'с новым годом меня 😭', gap: 0.4 }),
    it('text', cv, { text: 'с новым годом 🎄', gap: 0.3, fx: 'confetti' }),
  ];
  return p;
}
/* Готовый сценарий: «Выбери страну» — плитки-номера в квадрате */
function tplCountry() {
  const p = tplCove(), me = p.people[0], cv = p.people[1];
  const it = (kind, who, o) => Object.assign({ id: uid(), kind, who: who.id, gap: 0.5 }, o);
  p.name = 'Выбери страну';
  Object.assign(p.chat, { theme: 'lavender', format: 'square', fontSize: 13.5, showTime: true, msgTime: '18:20', rightIcon: 'mic', staged: 'инсценировка' });
  p.items = [
    it('text', cv, { text: 'три номера, забрать можно один', gap: 0.2 }),
    it('choice', cv, { picks: 'flag:KG,flag:UZ,flag:GE', nums: '+996,+998,+995', back: 'auto', text: 'какой берёшь?', pick: '2', pickAt: 4.4, gap: 0.4 }),
    it('text', me, { text: 'сложно…', gap: 0.5 }),
    it('text', me, { text: 'давай Узбекистан', gap: 0.5 }),
    it('text', cv, { text: 'хороший вкус', gap: 0.4 }),
    it('nft', cv, { art: 'num:strip', country: 'UZ', design: 'card', back: 'auto', num: '#001', label: '@covesms дарит вам номер', open: '', hold: 1.8, gap: 0.4 }),
    it('text', me, { text: 'ого, он реально красивый', gap: 0.4 }),
  ];
  return p;
}
/* Пять сценариев про номера. У каждого две концовки: 'nft' — карточка номера в чате, 'mail' — уведомление сверху, что номер подарили */
function mini(name, theme, end, o) {
  const p = tplCove(), me = p.people[0], cv = p.people[1];
  const add = (kind, who, x) => p.items.push(Object.assign({ id: uid(), kind, who: who.id, gap: 0.4 }, x));
  p.name = name + (end === 'mail' ? ' · уведомление' : ' · NFT'); p.items = [];
  Object.assign(p.chat, { theme, format: 'three', fontSize: 13.5, showTime: true, msgTime: '21:07', rightIcon: 'mic', staged: 'инсценировка', verified: false }, o);
  return { p,
    day: (text = 'Сегодня') => add('date', cv, { text, gap: 0 }),
    he: (text, x) => add('text', cv, Object.assign({ text }, x)),
    me: (text, x) => add('text', me, Object.assign({ text }, x)),
    big: (emoji, x) => add('sticker', cv, Object.assign({ emoji }, x)),
    pick: (codes, text, x) => add('choice', cv, Object.assign({ picks: codes.map(c => 'flag:' + c).join(','), nums: codes.map(c => '+' + window.FLAGS.list.find(f => f.code === c).dial).join(','), back: 'auto', text }, x)),
    block: () => add('block', cv, { text: 'Разблокировать', gap: 1 }),
    // подарок: карточка в чат или уведомление сверху
    gift(cc, num, x) {
      const f = window.FLAGS.list.find(q => q.code === cc);
      if (end === 'mail') add('notify', cv, { title: '@covesms', text: 'Подарил вам номер +' + f.dial + ' · ' + f.name, country: cc, len: 3.5, gap: 0.6, fx: 'confetti' });
      else add('nft', cv, Object.assign({ art: 'num:strip', country: cc, back: 'auto', num, label: '@covesms дарит вам номер', open: '', hold: 1.8 }, x));
    } };
}
function tplAdvice(end) {
  const s = mini('Совет или номер', 'deep', end);
  s.day(); s.he('йо, это ты номер искал?', { gap: 0.2 }); s.me('допустим'); s.me('а ты кто?', { gap: 0.2 });
  s.he('неважно, выбирай'); s.he('совет или номер', { gap: 0.2 }); s.me('нуу давай совет');
  s.he('лови совет:'); s.he('когда дают номер, бери номер', { gap: 0.3 });
  s.gift('US', '#2013', { design: 'card' }); s.me('ЧТО 😳', { gap: 0.6 }); s.me('беру свои слова назад', { gap: 0.2 });
  return s.p;
}
function tplLeft(end) {
  const s = mini('Самый левый', 'midnight', end);
  s.day(); s.pick(['US', 'GB', 'DE'], 'выбирай, только подумай', { gap: 0.2 }); s.me('в чём подвох?'); s.he('узнаешь в конце');
  s.me('тогда второй'); s.he('точно?'); s.me('не, стой'); s.me('самый левый давай', { gap: 0.2 });
  s.he('принято'); s.he('держи', { gap: 0.2 }); s.gift('US', '#94', { design: 'card' });
  s.me('а подвох где?', { gap: 0.6 }); s.he('все три были твои 😅');
  return s.p;
}
function tplCommand(end) {
  const s = mini('Тайная команда', 'lavender', end);
  s.day(); s.me('видел новую команду?', { gap: 0.2 }); s.he('какую?'); s.me('/номер страна=любая фон=чёрный');
  s.gift('AM', '#374', { back: 'black', design: 'card' }); s.he('не понял', { gap: 0.5 }); s.big('🤨', { gap: 0.2 });
  s.me('/номер ещё раз', { gap: 0.6 }); s.gift('GE', '#995', { design: 'holo' });
  s.he('кто тебе дал команды 😭', { gap: 0.5 });
  return s.p;
}
function tplFive(end) {
  const s = mini('5 секунд на выбор', 'neon', end, { unread: 12 });
  s.day(); s.he('БЫСТРО, У ТЕБЯ 5 СЕКУНД', { gap: 0.2, act: 0.6 }); s.pick(['DE', 'BY'], 'забирай один', { gap: 0.1, act: 0.6 });
  s.he('5', { gap: 0, act: 0.3 }); s.me('ААА ГЕРМАНИЯ', { gap: 0, act: 0.6, del: 1 }); s.he('4', { gap: 0.1, act: 0.4 });
  s.me('НЕТ СТОП', { gap: 0, act: 0.6, del: 1 }); s.he('3', { gap: 0.1, act: 0.4 }); s.me('БЕЛАРУСЬ', { gap: 0, act: 0.6, del: 1 });
  s.he('2', { gap: 0.1, act: 0.4 }); s.me('ИЛИ ГЕРМАНИЯ', { gap: 0, act: 0.6, del: 1 }); s.he('1', { gap: 0.1, act: 0.4 });
  s.me('ЛАДНО БЕЛАРУСЬ', { gap: 0.1, act: 0.8 }); s.he('наконец-то'); s.gift('BY', '#5'); s.me('я поседел', { gap: 0.6 });
  return s.p;
}
function tplOops(end) {
  const s = mini('Не тому отправил', 'clouds', end, { status: 'был(а) только что', unread: 7 });
  s.day(); s.me('когда уже раздача?', { gap: 0.2 }); s.gift('TR', '#90'); s.he('ой', { gap: 0.4 }); s.he('это не тебе', { gap: 0.2 }); s.big('🤦', { gap: 0.2 }); s.he('вернёшь?', { gap: 0.2 });
  s.me('эх'); s.me('я думал мне', { gap: 0.2 }); s.me('ну ладно', { gap: 0.2 }); s.me('аа стой', { gap: 0.3 });
  s.me('один не отправляется, только парой', { gap: 0.3 }); s.me('кинь ещё один?', { gap: 0.2 }); s.he('ну хорошо');
  s.gift('JP', '#81'); s.he('жду', { gap: 0.4 }); s.block();
  s.p.chat.endPause = 2;
  return s.p;
}
/* Три ролика под музыку: строчки свои — замените их словами своей песни. Музыку добавляют в TikTok, поэтому здесь её нет */
function song(name, o) {
  const p = tplCove(), cv = p.people[1]; p.name = name; p.items = []; p.music = null; p.silent = true; p.chat.fadeOut = false; // звук человек добавит сам в TikTok
  Object.assign(p.chat, { title: '@covesms', verified: false, showTime: false, rightIcon: 'mic', staged: '', startPause: 0.3, endPause: 1 }, o);
  return { p, add: (kind, x) => p.items.push(Object.assign({ id: uid(), kind, who: cv.id, gap: 0 }, x)) };
}
function tplHearts() {
  const s = song('Сердца под песню', { theme: 'black', pattern: 'space', format: 'portrait', fontSize: 13.5, unread: 24 });
  [['FR', 'без тебя скучно даже в Париже', 'skyb', 3.05], ['US', 'думал минуту, а выбрал тебя', 'lilac', 3.335], ['IT', 'ты теплее, чем лето в июле', 'sea', 3.635], ['CA', 'моё сердце теперь на твоём', 'clay', 2.27]]
    .forEach(([country, line, back, hold]) => s.add('nft', { art: 'num:strip', design: 'bow', country, back, num: '-', line, label: 'Вы получили номер', open: '', hold }));
  s.p.chat.startPause = 0.05;
  return s.p;
}
function tplLines() {
  const s = song('Номера под песню', { theme: 'black', pattern: 'space', format: 'vertical', frame: 'tiktok', barTop: 16, barBottom: 16, caption: '', caption2: '@covesms', unread: 24 });
  [['US', 'город не спит, и я вместе с ним', 'skyb', 1.07], ['DE', 'забираю зиму, сдачи не надо', 'lilac', 4.7], ['CN', 'мы опять по кругу, как гирлянда', 'clay', 2.6], ['MX', 'жара в декабре, а я в шапке', 'lilac', 1.4], ['BD', 'танцуй, пока не растаял снег', 'sea', 1.6]]
    .forEach(([country, line, back, hold]) => s.add('nft', { art: 'num:strip', design: 'gift', country, back, num: '-', line, label: 'Вы получили номер', open: '', hold }));
  s.p.chat.startPause = 0.415;
  return s.p;
}
/* Пять роликов под звук: at — секунды появления карточек, конец — длина ролика. */
function beat(name, chat, at, end, cards, first) {
  const s = song(name, Object.assign({ format: 'three', outside: 'wall', caption: '', caption2: '', unread: 24, endPause: 0.05 }, chat));
  const p = s.p; let cur = 0.05; p.chat.startPause = 0.05; p.chat.typeInput = false;
  [].concat(first || []).forEach(f => p.items.push(Object.assign({ id: uid(), who: f.cove ? p.people[1].id : p.people[0].id, gap: 0, act: 0 }, f)));
  cards.forEach((c, i) => { const next = i + 1 < at.length ? at[i + 1] : end - 0.05, gap = i ? 0 : Math.max(0, at[0] - cur); s.add('nft', Object.assign({ art: 'num:strip', design: 'bow', back: ['skyb', 'lilac', 'clay', 'sea', 'amber'][i % 5], num: '-', ribbon: '-', label: '@covesms отправил вам номер', open: '', gap, hold: next - at[i] }, c, c.mine ? { who: p.people[0].id } : {})); });
  return p;
}
const tplLove = () => beat('Номера с любовью', { theme: 'black', pattern: 'space' }, [0.05, 1.94, 3.77, 5.8, 6.9, 7.7], 9.6,
  [['FR', 'тебе из Парижа'], ['ES', 'тебе от солнца'], ['JP', 'тебе от сакуры'], ['IT', 'тебе от моря'], ['CA', 'тебе от снега'], ['GE', 'и всё одному тебе']].map(([country, line]) => ({ country, line })));
const tplRepeat = () => beat('Номера на повторе', { theme: 'black', pattern: 'space' }, [0.05, 1.64, 3.2, 4.24, 5.7, 8.8, 9.84, 11.27, 12.3, 13.9], 15.9,
  [...[['US', 'ещё один'], ['DE', 'и ещё'], ['BR', 'не останавливай'], ['GB', 'давай заново'], ['SE', 'по кругу'], ['MX', 'ещё один'], ['PT', 'и ещё'], ['KR', 'не останавливай'], ['TR', 'давай заново']].map(([country, line]) => ({ country, line, back: 'auto' })), { country: 'CA', line: 'и всё сначала', back: 'black' }]);
const tplParty = () => beat('Вокруг света за ночь', { theme: 'black', pattern: 'space' }, [0.05, 2.5, 4.74, 5.77, 7.5, 9.17, 10.87, 13.57], 15,
  [...[['FR', 'открываем вечер'], ['ES', 'танцуем до утра'], ['IT', 'поём на балконе'], ['MX', 'всей семьёй'], ['CO', 'жара не спадает'], ['NG', 'барабаны громче'], ['GB', 'и чай на рассвете']].map(([country, line]) => ({ country, line, design: 'line', back: 'auto' })), { country: 'JP', line: 'а завтра повторим', design: 'line', back: 'black' }]);
const tplWrong = () => beat('Не так понял', { theme: 'black', pattern: 'space' }, [0.05, 3.55, 7.19, 10.6, 14.4], 17.4,
  [['US', 97], ['DE', 98], ['JP', 99], ['BR', 100], ['FR', 101]].map(([country, n]) => ({ country, line: 'номер ' + n + ' из 101', design: 'gift' })));
const tplYours = () => beat('Какая страна твоя', { theme: 'black', pattern: 'space' }, [0.05, 3.06, 5.76, 8.88], 11.45,
  [['IT', 'если любишь долго гулять'], ['US', 'если мечтаешь по-крупному'], ['JP', 'если любишь тишину'], ['BR', 'если танцуешь каждый день']].map(([country, line]) => ({ country, line })));
const tplToast = () => beat('Десять стран для неё', { theme: 'black', pattern: 'space' }, [0.05, 2.44, 4.1, 6.37, 8.1, 9.9, 11.07, 12.64, 14.54, 16.4], 18.5,
  [...[['US', 'ты с другой планеты'], ['JP', 'тут и спорить нечего'], ['BR', 'все смотрят только на тебя'], ['FR', 'поднимаем бокалы'], ['ES', 'до самого утра'], ['IT', 'громче всех соседей'], ['MX', 'всей большой семьёй'], ['CO', 'жара не спадает'], ['NG', 'барабаны громче']].map(([country, line]) => ({ country, line })), { country: 'GB', line: 'а этот самый красивый', back: 'black' }]);
const tplSnowTwo = () => beat('Подарили друг другу', { theme: 'black', pattern: 'snow', snow: true }, [0.05, 4.72], 8,
  [{ country: 'FI', line: 'загадал тебя под первый снег', design: 'line', back: 'skyb' }, { country: 'CA', line: 'вдвоём и зима теплее', design: 'line', back: 'clay', mine: 1, label: 'Вы отправили номер @covesms' }]);
const tplWinter = () => beat('Last Christmas с номерами', { theme: 'black', pattern: 'snow', snow: true }, [0.05, 2.3, 4.33, 6.85, 9.13, 13.47], 18.3,
  [...[['FI', 'Last Christmas', 'skyb'], ['NO', 'the snow knew your name', 'clay'], ['CA', 'now the lights are on again', 'sea'], ['DE', 'and my phone is ringing', 'lilac'], ['SE', 'this winter is all mine', 'amber']].map(([country, line, back]) => ({ country, line, back, design: 'gift', ribbon: 'подарок' })), { country: 'GB', line: 'the last one is yours', back: 'black' }]);
const tplIce = () => { const p = beat('Номера во льду', { theme: 'iceberg', pattern: '' }, [0.05, 2.9, 5.7, 8.5], 11.5,
  [['JP', 'растопи, если сможешь', 'live'], ['FI', 'тут всегда минус тридцать', 'shake'], ['CA', 'снег до самого утра', 'drop'], ['US', 'а этот самый холодный', 'live']].map(([country, line, move]) => ({ country, line, move, design: 'ice' }))); p.chat.instant = true; p.items[0].hold += 0.55; return p; }; // лёд стоит уже на первом кадре
const tplCash = () => beat('Три дорогих номера', { theme: 'black', pattern: 'space' }, [0.05, 3.9, 8.1], 12.5,
  [{ country: 'US', line: 'сегодня с неба сыплет золото ✨', back: 'lilac' }, { country: 'AE', line: 'и всё это я забираю 💸', back: 'emerald' }, { country: 'JP', line: 'такой только у меня', back: 'black' }]);
function tplPink() {
  const s = mini('Розовый чат', 'pink', '', { staged: '', caption: '', caption2: '', msgTime: '16:41', startPause: 0.1 });
  s.p.name = 'Розовый чат'; s.day(); s.me('дай номер', { act: 0.7 }); s.he('неа'); s.me('ну дай мне номер'); s.he('без подписки не дам'); s.me('так я подписан'); s.he('да шучу я)', { gap: 0.6 });
  s.gift('JP', '-', { design: 'bow', back: 'lilac', ribbon: '-', line: 'держи, заслужил', gap: 0.5, hold: 3 });
  return s.p;
}
/* «Ввод номера»: код не подходит, @covesms присылает верный → чат и номер */
function codeScene(name, chat, scene, gift) {
  const p = beat(name, chat, [0.05], 3.8, [Object.assign({ country: scene.country, label: '@covesms дарит вам номер' }, gift)]);
  p.items.unshift(Object.assign({ id: uid(), kind: 'login', who: p.people[1].id, gap: 0, from: 'DE', code: '20138', bad: '12345, 00000' }, scene)); p.items[1].gap = 0; return p;
}
const tplCode = () => codeScene('Код от номера', { theme: 'black', pattern: 'space' }, { style: 'black', country: 'JP', phone: '90 0000 2013', hook: 'номер мечты' }, { design: 'ice', move: 'live', line: 'теперь он твой' });
const tplCodeIce = () => codeScene('Код от номера, лёд', { theme: 'snowfall', pattern: 'snow', snow: true }, { style: 'ice', country: 'FI', phone: '40 000 2013', from: 'FR', bad: '11111', hook: 'угадай код с первого раза' }, { design: 'bow', back: 'skyb', line: 'угадывать больше не нужно' });
/* Сердца с флагом на чёрном: карточки приходят в такт, первая стоит уже в первом кадре */
const atOnce = (...a) => { const p = beat(...a); p.chat.instant = true; p.items[0].hold += 0.55; return p; };
const tplPass = () => atOnce('Шесть сердец', { theme: 'black', pattern: 'space' }, [0.05, 2.47, 3.97, 5.73, 7.63, 9.45], 11.2,
  [['JP', 'clay'], ['US', 'skyb'], ['KR', 'lilac'], ['AE', 'sea'], ['FR', 'amber'], ['BR', 'skyb']].map(([country, back]) => ({ country, back, ribbon: 'подарок', label: '@covesms передал вам номер' })));
const tplBox = () => atOnce('Двенадцать сердец', { theme: 'black', pattern: 'snow' }, [0.05, 1.67, 3.43, 5.07, 6.7, 8.43, 10.13, 11.87, 13.7, 15.33, 17.07, 18.73], 21.2,
  [['FR', 'снова зима и снова снег'], ['SE', 'за окном метель до крыш'], ['IT', 'тебя нет, и город стал пустым'], ['GB', 'я звоню, а ты меня не слышишь'], ['ES', 'где-то там, наверное, тепло'], ['CA', 'а у нас замёрзли даже реки'], ['DE', 'это мой уже десятый номер'], ['NO', 'только твой запомнил я навеки'], ['BR', 'говорят, что всё пройдёт'], ['KR', 'но когда, никто не знает точно'], ['US', 'этот номер я берёг для нас'], ['JP', 'забирай, он твой, и это точка']]
    .map(([country, line]) => ({ country, line, ribbon: 'подарок' })));
const tplWant = () => atOnce('Хочу номер', { theme: 'black', pattern: 'space' }, [0.05, 1.1, 2.5, 3.33, 6.67, 7.57], 9.4,
  [['US', 'я хочу'], ['DE', 'номер'], ['GB', 'можно мне'], ['CA', 'номер'], ['MX', 'номер'], ['BR', 'и ещё один, пожалуйста']].map(([country, line]) => ({ country, line, ribbon: 'подарок' })));
const tplGlass = () => atOnce('Четыре сердца', { theme: 'snowfall', pattern: 'snow', snow: true }, [0.05, 3.83, 7.6, 11.2], 15.6,
  [['ES', 'кто снежинки уважает ❄️🙏'], ['SE', 'тех зима не обижает ❄️👀'], ['CO', 'кто друзей не забывает 🎄😌'], ['BR', 'тому номер прилетает 🎁✨']].map(([country, line]) => ({ country, line, ribbon: 'подарок' })));
const tplPlease = () => atOnce('Подари номерок', { theme: 'black', pattern: 'space' }, [0.05, 1, 2.17, 2.93, 4.1, 6.17], 8.6,
  [['IT', 'номерок'], ['MX', 'с доставкой'], ['JP', 'номерооок'], ['TR', 'с доставкой'], ['GB', 'номерооок'], ['KR', 'ну номерооок']].map(([country, line]) => ({ country, line, ribbon: 'подарок' })));
const tplSms = () => atOnce('Незнакомый номер', { theme: 'black', pattern: 'space' }, [0.05, 2.27, 4.2, 6.3, 7.63], 9.6,
  [['US', 'звонит незнакомый номер 📱'], ['FR', 'а там поют про зиму 🎄'], ['DE', 'не знаю, кто это был 🤔'], ['CA', 'но номер сохраню ✅'], ['BR', '💙']].map(([country, line]) => ({ country, line, ribbon: 'подарок' })));
const bears = (name, chat) => { const p = atOnce(name, chat, [0.05, 3.4, 6.7, 10], 13.4,
  [['JP', 'загадай желание'], ['US', 'мишка всё слышал'], ['FR', 'и принёс тебе номер'], ['BR', 'береги его 🤍']].map(([country, line]) => ({ design: 'angel', back: 'coal', country, line, label: 'Вам подарили номер' })));
  const h = p.people[1]; h.name = 'Мишка-ангел'; h.avatar = 'builtin:bear'; p.chat.title = 'Мишка-ангел'; p.own = true; return p; }; // без чужого ника: свой профиль сюда не подставляется
/* Сценарии по секундам: rows — [время, вид, кто ('me' или пусто), поля] */
function timed(name, chat, end, rows) {
  const s = song(name, Object.assign({ format: 'three', outside: '#000000', caption: '', caption2: '', unread: '', typeInput: false, instant: true, showTime: true, fontSize: 14.6, giftIcon: false, widePill: true, slide: 0.22, padB: 15, confetti: 'round', caret: true, status: 'в сети' }, chat)), p = s.p; let cur = -0.5;
  rows.forEach(([t, kind, who, x], i) => { const at = i ? Math.max(t, cur) : -0.5, act = Math.min((x && x.act) || 0, at - cur); s.add(kind, Object.assign({}, kind === 'nft' ? { art: 'num:strip', design: 'heart', num: '-', label: '-', open: '', hold: 0 } : {}, x, { gap: at - cur - act, act }, who === 'me' ? { who: p.people[0].id } : {})); cur = at + (window.WIDGETS?.has(kind) ? WIDGETS.len(x || {}) + 0.9 : 0); });
  p.chat.endPause = end - cur; return p;
}
const DAY = [-0.5, 'date', '', { text: 'Сегодня' }], gifts = (L, o) => L.map(([country, line, t]) => [t, 'nft', '', Object.assign({ country, line }, o)]);
const tplDream = () => timed('Ты приснился мне', { theme: 'meadow', pattern: 'doodle', msgTime: '22:46', rightIcon: 'cam' }, 10.9, [DAY, [-0.48, 'text', 'me', { text: 'Ты приснился мне..', sing: true }],
  ...gifts([['US', '', 0.2], ['FR', '', 2.07], ['JP', '', 3.67], ['BR', '', 5.3], ['IT', '', 7.6], ['CA', '', 9.07]], { back: 'leaf', sing: true })]);
const tplDreamIce = () => timed('Ты приснился мне, лёд', { theme: 'iceberg', pattern: '', msgTime: '22:46', rightIcon: 'cam' }, 10.9, [DAY, [-0.48, 'text', 'me', { text: 'Ты приснился мне..', sing: true }],
  ...gifts([['FI', '', 0.2], ['JP', '', 2.07], ['CA', '', 3.67], ['SE', '', 5.3], ['NO', '', 7.6], ['US', '', 9.07]], { design: 'ice', move: 'live', sing: true })]);
/* Одна карточка крупным планом: номера сменяют друг друга на месте, без шапки и поля ввода */
const solo = (name, chat, list, o) => timed(name, Object.assign({ hideUi: true, solo: true, appear: 'instant', pattern: '', nftK: 1 }, chat), 18.97, [DAY, ...gifts([-0.02, 2.9, 6, 12.03, 15.27].map((t, i) => [list[i], '', t]), Object.assign({ sing: true }, o)).map((r, i) => (i || (r[3].late = true), r))]);
const tplSolo = () => solo('Крупным планом, сердца', { theme: 'noir', zoom: 1.35 }, ['US', 'FR', 'JP', 'IT', 'GB'], { back: 'soot' });
const tplSoloIce = () => solo('Крупным планом, лёд', { theme: 'iceberg', zoom: 1.12 }, ['FI', 'JP', 'CA', 'SE', 'NO'], { design: 'ice', move: 'live' });
/* Коллекционные карточки: номера стран и подарки, каждая на своём фоне */
const nftRow = (name, chat, L) => timed(name, Object.assign({ theme: 'black', pattern: 'space', msgTime: '', nftK: 0.8 }, chat), 0.9 + L.length * 2.2, [DAY, ...L.map((x, i) => [i ? 0.1 + i * 2.2 : -0.45, 'nft', '', Object.assign({ design: 'nft', num: '-' }, x)])]);
const tplNftNum = () => nftRow('NFT-номера', {}, [['JP', 'black'], ['US', 'violet'], ['FR', 'ocean'], ['BR', 'emerald'], ['GB', 'ruby'], ['IT', 'midnight']].map(([country, back]) => ({ country, back })));
const tplNftOwn = () => nftRow('Свои NFT-подарки', {}, [0, 1, 2, 3].map(() => ({ art: 'avatar', design: '', back: 'auto', own: true })));
/* Подарки с родной анимацией (папка gifts) */
const giftRow = (name, L, x) => nftRow(name, {}, L.map(id => Object.assign(GIFTS.item(id) || { gift: id }, { design: '', label: '', confetti: false }, x)));
/* Ролики @CoveShopApp: подарки на матовых карточках. Слова песни человек вставляет сам — строчек здесь нет */
const ANGEL = 'g5868290979907241513', shop = (name, chat, end, rows) => { const p = timed(name, Object.assign({ title: '@CoveShopApp', frost: true, glide: true, slide: 0.5, padB: 15, nftK: 0.8 }, chat), end, rows), h = p.people.find(x => !x.me); h.name = '@CoveShopApp'; p.shop = true; return p; };
const angel = (t, o) => [t, 'nft', '', Object.assign(GIFTS.item(ANGEL) || { gift: ANGEL }, { design: '', label: '', title: 'Подарок', btn: 'Посмотреть', late: true }, o)];
const tplShop1 = () => shop('1001 мишка', { theme: 'air', pattern: 'doodle', unread: 422, giftIcon: true, capTop: true, caption: 'Похоже он не понял просьбу про 1001 нового мишку...' }, 7.97, [[-0.45, '996'], [1.08, '997'], [2.25, '998'], [3.41, '999'], [4.51, '1000'], [5.68, '1001 ❤️']].map(([t, line]) => angel(t, { line })));
const tplShop2 = () => shop('Я тя лю', { theme: 'berry', pattern: 'doodle', hideUi: true, padB: 8, capTop: true, caption: 'я тя лю' }, 12.3, [[-0.48, 'text', 'me', { text: 'йоу', time: '20:12' }], ...[-0.45, 3.6, 7.74].map(t => angel(t, { line: '', sing: true }))]);
const tplShop3 = () => shop('Мишки в космосе', { theme: 'cosmos', pattern: 'space', unread: 67 }, 12.65, [-0.45, 1.86, 6.48, 8.22, 9.83].map(t => angel(t, { line: '', sing: true, label: 'Вы получили подарок', ribbon: 'подарок' })));
const tplShop4 = () => { const p = shop('Подарок с условием', { theme: 'eve', pattern: 'snow', unread: 12, giftIcon: true, msgTime: '23:41', typeInput: true, padB: 12 }, 16, [DAY, [-0.45, 'choice', '', { picks: 'gift:winterwreath-88,gift:gingercookie-101,gift:candycane-22', nums: '-,-,-', text: 'забирай любой, но только один', late: true }],
  ...[['me', 1.9, 1.1, 'а все три можно?'], ['', 3.3, 1, 'неа, один'], ['me', 5.1, 1.2, 'тогда печеньку'], ['', 6.7, 1.2, 'стой, есть вариант получше'], ['', 7.9, 0.8, 'но с одним условием'], ['me', 9.3, 0.8, 'с каким?'], ['', 10.5, 0.8, 'сначала забери']].map(([who, t, act, text]) => [t, 'text', who, { text, act }]),
  [11.5, 'nft', '', Object.assign(GIFTS.item('holidaydrink-7') || { gift: 'holidaydrink-7' }, { design: '', label: '' })], [16.1, 'text', 'me', { text: 'а условие какое??', act: 1.9 }]]); p.items.forEach(i => { if (i.kind === 'text' && i.who === p.people[0].id) delete i.act; }); return p; }; // мои слова набираются со скоростью из настроек
/* Мишки @CoveShopApp под ритм: времена стоят на ударах музыки образцов */
const TB = n => 'toybear-' + n, toy = (t, n, o) => [t, 'nft', '', Object.assign(GIFTS.item(TB(n)) || { gift: TB(n) }, { design: '', label: '' }, o)];
const typedAct = (rows, from) => { let cur = from; return rows.map(r => { const x = r[3]; if (r[1] === 'text' && r[2] === 'me' && !x.act && r[0] > 0) x.act = +(r[0] - Math.max(cur, x.from ?? cur) - 0.12).toFixed(3); cur = Math.max(cur, r[0]); return r; }); }; // свой текст набирается до самого удара
const tplShop4B = () => { const p = tplShop4(); p.name = 'Подарок с условием, мишки'; p.items.forEach(i => { if (i.kind === 'choice') i.picks = 'gift:toybear-233,gift:gingercookie-101,gift:toybear-331'; if (i.kind === 'nft') Object.assign(i, toy(0, 248)[3]); }); return p; };
const tplBug = () => shop('Новый баг', { theme: 'fuchsia', pattern: '', giftIcon: false, msgTime: '22:53', typeInput: true, padB: 12, nftK: 0.86, confetti: 'round' }, 12.9, [DAY, [-0.49, 'text', 'me', { text: 'Видел новый баг?' }], [-0.48, 'text', '', { text: 'какой?' }],
  ...typedAct([[3.18, 'text', 'me', { text: '/soft @CoveShopApp gift random bg=black', from: 0.3 }], toy(3.76, 154), [5.77, 'text', '', { text: 'не понял😱', act: 0.7 }], [9.81, 'text', 'me', { text: '/soft @CoveShopApp gift redo model=random', time: '22:54', from: 6.35 }], toy(10.38, 235)], 0)]);
const tplMore = () => { const end = [toy(9.26, 311), toy(9.4, 184), toy(9.54, 117), toy(9.68, 331), toy(9.82, 214), toy(9.97, 233), toy(10.12, 267)], n = 10; end.forEach((r, i) => r[3].confetti = i === end.length - 1);
  return shop('А можно ещё', { theme: 'berry', pattern: 'doodle', giftIcon: false, unread: 114, msgTime: '16:32', typeInput: true, padB: 12, blur: true, glide: false, slide: 0.42, confetti: 'round' }, 12.6, [DAY, [-0.45, 'sticker', 'me', { emoji: '🤣', fx: 'laugh', late: true, act: 0 }],
    ...typedAct([[1.07, 'text', 'me', { text: 'нищий', status: 'смотрит на 🤣' }], ...Array.from({ length: n }, (_, i) => angel(+(3.21 + i * 0.143).toFixed(3), Object.assign({ line: '', confetti: i === n - 1 }, i ? {} : { status: 'в сети' }))), [5.54, 'text', 'me', { text: 'АХРИНЕТТТ', time: '16:33' }], [6.41, 'text', 'me', { text: 'А МОЖНО ЕЩЁ' }], [7.49, 'text', 'me', { text: 'ПОЖАЛУЙСТА' }], [8.35, 'text', '', { text: '))))', act: 0.45 }], ...end], 0)]); };
const tplSpamBear = () => { const p = tplSpam(), h = p.people.find(x => !x.me); p.name = 'Спам мишками'; p.shop = true; h.name = '@CoveShopApp'; Object.assign(p.chat, { title: '@CoveShopApp', frost: true, nftK: 0.8, emptyGift: ANGEL });
  p.items = p.items.map(i => i.kind !== 'nft' ? i : Object.assign({ id: i.id, kind: 'nft', who: i.who, gap: i.gap, act: i.act, hold: 0, confetti: i.confetti }, i.confLen ? { confLen: i.confLen } : {}, angel(0, { line: '' })[3], { late: false })); return p; };
/* бит начинается на 6,18 с, дальше удар каждые 0,299 с; переписка стоит на той же сетке */
const tplAsk = () => { const B = k => +(6.18 + k * 0.299).toFixed(3), nft = (t, id) => [t, 'nft', '', Object.assign(GIFTS.item(id) || { gift: id }, { design: '', label: '', pass: true })], note = 'Добавьте его в свой профиль или обменяйте на **43 звезды.**';
  return shop('Дай подарок', { theme: 'grape', pattern: 'doodle', giftIcon: true, unread: 2, msgTime: '20:02', rightIcon: 'mic', sendFly: true, typeInput: true, padB: 12, nftK: 0.86, slide: 0.36, confetti: 'round' }, 13.2, [DAY, ...[-0.5, ...Array.from({ length: 15 }, (_, i) => +(0.05 + i * 0.1495).toFixed(3))].map((t, i) => [t, 'text', 'me', { text: 'ДАЙ ПОДАРОК', act: i ? 0.1 : 0, clock: 0.16 }]),
    [B(-12), 'text', '', { text: 'ой, ну зачем ты спамишь..', act: 0.3 }], ...typedAct([[B(-8), 'text', 'me', { text: 'нуу..', time: '20:03', from: B(-11) }], [B(-4), 'text', 'me', { text: 'подарок хочу..' }]], B(-12)), [B(-2), 'text', '', { text: 'зря ты это начал..', act: 0.45 }],
    ...[0, 2, 4].map(k => angel(B(k), { line: '', note, late: false })), ...['toybear-301', 'petsnake-61', 'toybear-154', 'cookieheart-47', 'partysparkler-63', 'xmasstocking-81'].map((id, i) => nft(B(6 + i * 2), id)), [B(18), 'text', '', { text: 'хорошо, что ты был подписан..', time: '20:04', act: 0.45 }]]); };
/* Четыре ролика на сетке ударов: onBeat(начало, шаг) — время удара по номеру; gnft — чужой NFT-подарок на карточке */
const onBeat = (a, d) => k => +(a + k * d).toFixed(3), gnft = (t, id, o) => [t, 'nft', '', Object.assign(GIFTS.item(id) || { gift: id }, { design: '', label: '', pass: true }, o)];
const FLYUI = { giftIcon: true, rightIcon: 'mic', sendFly: true, typeInput: true, padB: 12, nftK: 0.86, slide: 0.36, confetti: 'round' };
const tplMayI = () => { const B = onBeat(0.21, 0.2308), an = (k, o) => angel(B(k), Object.assign({ line: '', title: '', late: false }, o)); // четыре спокойных, шесть через удар, восемь подряд и последний
  return shop('Спам новыми мишками', Object.assign({}, FLYUI, { theme: 'dawn', pattern: 'doodle', msgTime: '22:46', slide: 0.32, blur: true }), 10.7, [DAY, [-0.49, 'text', 'me', { text: 'КОВЕ МОЖНО СПАМ НОВЫМИ МИШКАМИ???' }], [-0.48, 'text', '', { text: 'Точно хочешь?)) Ну лови' }],
    ...[2, 6, 10].map(k => an(k)), ...[214, 233, 184, 331, 235, 311].map((n, i) => gnft(B(14 + i * 2), TB(n), { pass: false })), ...Array.from({ length: 8 }, (_, i) => an(26 + i, { confetti: i % 3 === 0 })), gnft(B(34), TB(248), { pass: false }), [B(38), 'text', '', { text: 'Дарю всем тут @CoveShopApp', time: '22:47', act: 0.5 }]]); };
const tplWhy = () => { const B = onBeat(0.16, 0.282); return shop('Зачем он спамит', Object.assign({}, FLYUI, { theme: 'iris', pattern: '', unread: 67, giftIcon: false, capTop: true, caption: 'Зачем он спамит подарками?😭😭😭', confetti: 'rain', confBack: false, confK: 0.8, nftK: 0.84 }), 11, [DAY,
  ...['swisswatch-243', 'plushpepe-22', 'toybear-117', 'heartlocket-213', 'gemsignet-143', 'astralshard-88', 'toybear-184', 'blingbinky-9002', 'toybear-248'].map((id, i) => gnft(B(i * 4), id, i ? {} : { late: true }))]); };
const tplGoldRain = () => { const B = onBeat(0.46, 0.4725); return shop('Дай подарок, золото', Object.assign({}, FLYUI, { theme: 'haze', pattern: 'doodle', unread: 2, msgTime: '12:29', slide: 0.3, glide: false }), 13, [DAY, ...[-0.5, ...Array.from({ length: 15 }, (_, i) => +(0.145 + i * 0.1575).toFixed(3))].map((t, i) => [t, 'text', 'me', { text: 'ДАЙ ПОДАРОК', act: i ? 0.1 : 0, clock: 0.16 }]),
  [B(5), 'text', '', { text: 'ой ну зачем ты спамишь', time: '12:30', act: 0.35 }], ...typedAct([[B(9), 'text', 'me', { text: 'Подарок хочу..', time: '12:30', from: B(6) }]], B(5)), [B(11), 'text', '', { text: 'зря ты это начал', time: '12:30', act: 0.6 }],
  ...[[12, 'madpumpkin-18232'], [14, 'springbasket-167673'], [16, 'gemsignet-143'], [17, 'iongem-1861'], [18, 'swisswatch-243'], [19, 'blingbinky-9002'], [20, 'lightsword-15882'], [21, 'tophat-3107'], [22, 'minioscar-4331']].map(([k, id]) => gnft(B(k), id)), [B(24), 'text', '', { text: 'хорошо что ты был подписан', time: '12:31', act: 0.5 }]]); };
const tplLang = () => { const B = onBeat(0.07, 0.4816); return shop('Случайно скинул', Object.assign({}, FLYUI, { theme: 'magenta', pattern: '', unread: 489, msgTime: '15:07', lang: 'en', statusFx: true, status: 'last seen recently' }), 11, [[-0.5, 'date', '', { text: 'Today' }],
  angel(-0.49, { line: '', late: false, confetti: false, label: '**@CoveShopApp** sent you a gift for **50 Stars**', title: 'Gift', note: 'You added this gift to your profile. You can also convert it to **43 Stars.**', btn: 'View' }), [-0.48, 'text', '', { text: 'привет, случайно скинул' }], [B(1), 'text', '', { text: 'можешь вернуть?', act: 0.45 }],
  ...typedAct([[B(8), 'text', 'me', { text: 'i don’t understand you', from: B(2) }]], B(1)), [B(13), 'text', '', { text: 'can you return the gift?', time: '15:08', act: 1.5 }], [B(17), 'text', 'me', { text: '去你媽的', time: '15:08', paste: true, act: 1.15 }], [B(20), 'text', '', { text: 'сука', time: '15:08', act: 0.6 }]]); };
/* NFT-номера в стиле роликов, которые заходят: numc — карточка номера страны от @CoveShopApp */
const numc = (t, country, o) => [t, 'nft', '', Object.assign({ country, design: 'nft', back: 'black', num: '-', label: '', pass: true }, o)];
const tplNumAsk = () => { const B = onBeat(0.46, 0.4725); return shop('Дай номер', Object.assign({}, FLYUI, { theme: 'toneBlue', pattern: 'doodle', unread: 5, msgTime: '18:20', slide: 0.3, glide: false }), 13, [DAY, ...[-0.5, ...Array.from({ length: 15 }, (_, i) => +(0.145 + i * 0.1575).toFixed(3))].map((t, i) => [t, 'text', 'me', { text: 'ДАЙ НОМЕР', act: i ? 0.1 : 0, clock: 0.16 }]),
  [B(5), 'text', '', { text: 'ой ну зачем ты спамишь', time: '18:21', act: 0.35 }], ...typedAct([[B(9), 'text', 'me', { text: 'Номер хочу..', time: '18:21', from: B(6) }]], B(5)), [B(11), 'text', '', { text: 'зря ты это начал', time: '18:21', act: 0.6 }],
  ...[[12, 'JP', 'black'], [14, 'US', 'midnight'], [16, 'KR', 'black'], [17, 'FR', 'ocean'], [18, 'BR', 'emerald'], [19, 'GB', 'ruby'], [20, 'IT', 'black'], [21, 'AE', 'violet'], [22, 'CA', 'black']].map(([k, c, back]) => numc(B(k), c, { back })), [B(24), 'text', '', { text: 'хорошо что ты был подписан', time: '18:22', act: 0.5 }]]); };
const tplNumSpam = () => { const B = onBeat(0.21, 0.2308), c = (k, x, design) => numc(B(k), x, { design, back: 'auto', confetti: k < 26 || k % 3 === 2 }); // три спокойных, шесть через удар, восемь подряд и последний
  return shop('Спам номерами', Object.assign({}, FLYUI, { theme: 'grape', pattern: 'doodle', unread: 9, msgTime: '22:46', slide: 0.32, blur: true }), 11.6, [DAY, [-0.49, 'text', 'me', { text: 'КОВЕ МОЖНО СПАМ НОМЕРАМИ???' }], [-0.48, 'text', '', { text: 'Точно хочешь?)) Ну лови' }],
    ...['JP', 'US', 'FR'].map((x, i) => c(2 + i * 4, x, 'ice')), ...['KR', 'BR', 'GB', 'IT', 'CA', 'DE'].map((x, i) => c(14 + i * 2, x, 'bow')), ...['ES', 'SE', 'AE', 'MX', 'FI', 'TR', 'PL', 'NO'].map((x, i) => c(26 + i, x, i % 2 ? 'ice' : 'bow')), c(34, 'JP', 'angelheart'), [B(38), 'text', '', { text: 'хватит?)', time: '22:47', act: 0.5 }], ...typedAct([[B(43), 'text', 'me', { text: 'ЕЩЁЁЁ', time: '22:47', from: B(39) }]], B(38))]); };
/* Подарки под слова песни: T — моменты подарков, W — подписи под ними. Первый подарок стоит с первого кадра */
const under = (name, chat, end, T, W, gift, tail = []) => { const p = shop(name, Object.assign({ title: '@covesms', unread: '', giftIcon: true, slide: 0.42, blur: true, confetti: 'round' }, chat), end, [...T.map((t, i) => gift(t, W[i] || '', i, i === T.length - 1 ? { confLen: 1.6 } : {})), ...tail]); p.people.find(x => !x.me).name = '@covesms'; return p; };
const words = (name, W, gift) => { const B = onBeat(0.024, 0.556); return under(name, { theme: 'sky', pattern: '', msgTime: '17:57' }, 9.8, [-0.45, ...[2, 4.5, 6, 12, 13.5].map(B)], W, gift); };
const tplIceWords = () => words('Только лёд', ['я жду', 'номер', 'а можно', 'ещё номер', 'и ещё один', 'и льда побольше'], (t, line, i, o) => numc(t, ['JP', 'US', 'FR', 'KR', 'CA', 'GB'][i], Object.assign({ design: 'ice', back: 'auto', move: 'live', line }, o)));
const tplBearWords = () => words('Только мишка', ['я жду', 'мишку', 'а можно', 'ещё мишку', 'и ещё одного', 'и обнимашки'], (t, line, i, o) => angel(t, Object.assign({ line, late: false }, o)));
/* Три песни, у каждой две версии: мишки с NFT и номера. mixG — мишка-ангел или NFT по списку, numG — номера одного вида */
const mixG = (ids, o) => (t, line, i, x) => ids[i] ? gnft(t, ids[i], Object.assign({ line, pass: false }, ids[i] === 'toybear-2' ? { attrs: 'Модель: Tuxedo\nФон: Lemongrass' } : {}, x)) : angel(t, Object.assign({ line, late: false }, o, x));
const numG = (land, design, last) => (t, line, i, x) => numc(t, land[i], Object.assign({ design: last && i === land.length - 1 ? last : design, back: 'auto', move: 'live', line }, x));
const LETTERS = { theme: 'lilac', pattern: '', msgTime: '22:46', giftIcon: false, slide: 0.3 }, greenT = () => { const B = onBeat(0.03, 0.406); return [-0.45, ...[3, 4, 5, 8, 11, 12, 13, 14].map(B)]; }, greenEnd = [6.93, 'text', '', { text: 'дарю всем тут @covesms', time: '22:51', act: 0.5 }];
const tplGreenMix = () => under('Мишки по буквам', LETTERS, 9.4, greenT(), ['он любит', 'Т', 'О', 'Н'], mixG({ 4: 'toybear-2', 5: 'cloverpin-146371', 6: 'jinglebells-3634', 7: 'homemadecake-88' }, { title: 'Подарок от @covesms' }), [greenEnd]);
const tplGreenNum = () => under('Номера по буквам', LETTERS, 9.4, greenT(), ['он любит', 'Т', 'О', 'Н'], numG(['JP', 'US', 'FR', 'KR', 'BR', 'IT', 'CA', 'GB', 'DE'], 'bow'), [greenEnd]);
const TRIPC = { theme: 'lilac', pattern: '', msgTime: '20:14', unread: 32 }, purpleT = () => [-0.45, ...[9, 13, 18, 28, 34, 42, 48, 56, 64].map(onBeat(0.1, 0.11625))], TRIP = ['едем далеко', 'горы', 'снег', 'до самого утра', 'чай из термоса', 'очень горячий', 'мы с ней вдвоём', 'греемся у огня', 'красота'];
const tplTripMix = () => under('Поехали, мишки и NFT', TRIPC, 9.3, purpleT(), TRIP, mixG({ 1: 'heartlocket-88', 3: 'berrybox-88', 5: 'holidaydrink-7', 7: 'lovecandle-88', 8: 'bondedring-22', 9: 'toybear-311' }));
const tplTripNum = () => under('Поехали, номера', TRIPC, 9.3, purpleT(), TRIP, numG(['JP', 'US', 'FR', 'BR', 'SE', 'IT', 'KR', 'CA', 'ES', 'GB'], 'ice', 'angelheart'));
const FEELC = { theme: 'lilac', pattern: '', msgTime: '00:41', unread: 12, slide: 0.5 }, azureT = () => [-0.45, ...[5, 6, 8, 10, 12, 14].map(onBeat(0.395, 0.723))], FEEL = ['ночь смешалась с первым снегом', 'не хочу скучать', 'я хочу гулять', 'не хочу грустить', 'я хочу мечтать', 'холод не помеха', 'если рядом ты'];
const tplFeelMix = () => under('О чувствах, мишки и NFT', FEELC, 12.6, azureT(), FEEL, mixG({ 1: 'toybear-233', 3: 'santahat-22', 5: 'toybear-235' }));
const tplFeelNum = () => under('О чувствах, номера', FEELC, 12.6, azureT(), FEEL, numG(['JP', 'US', 'FR', 'KR', 'CA', 'GB', 'FI'], 'ice'));
/* Две переписки на сиреневом фоне. Размер текста и движение — как в «Спаме мишками»: крупно, пузыри вылетают из поля, подарки летят очередью со смазом */
const nick = p => { p.people.find(x => !x.me).name = '@covesms'; return p; }, SOFT = Object.assign({}, FLYUI, { theme: 'lilac', pattern: '', title: '@covesms', unread: 2, nftK: 0.8, statusFx: true, fontSize: 16.9, textW: 0.88, blur: true, glide: false, slide: 0.22, padB: 15 });
const star = (t, id, o) => angel(t, Object.assign({}, GIFTS.item(id) || { gift: id }, { title: 'Подарок', line: '', late: false }, o));
const TBN = [117, 214, 301, 154, 116, 248].map(TB), row = (k, d, n, f) => [k, d, Array.from({ length: n }, (_, i) => f(i))]; // мишки, которых в первом ролике не было
const tplHow = ({ name = 'Сейчас покажу как надо', rows } = {}) => { const B = onBeat(0.18, 0.1837), H = 'g5170145012310081615', R = 'g5168103777563050263', ROW = rows || [[25, 2, Array(6).fill(H)], [37, 1, Array(8).fill(R)], [45, 1, Array(8).fill(ANGEL)], [54, 2, [267, 311, 184, 233, 235, 331].map(TB)], [66, 1, Array(8).fill(H)], [74, 1, Array(7).fill(R)], [81, 1, Array(11).fill(ANGEL)]], line = ROW.flatMap(([k, d, L]) => L.map((id, i) => [k + i * d, id])), n = line.length;
  return nick(shop(name, Object.assign({}, SOFT, { msgTime: '20:42', giftIcon: false, emptyGift: ANGEL, emptyText: 'подпишись пока не ответил', status: 'был(а) недавно' }), 18, [[-0.5, 'date', '', { text: 'Сегодня', wipe: true }], [B(0), 'text', 'me', { text: 'давай мишку а то я спамить буду', paste: true, pre: 1.2, clock: 0.3 }],
    ...Array.from({ length: 10 }, (_, i) => [B(3 + i), 'text', 'me', { text: '.', act: 0.1, clock: 0.16 }]), [B(13), 'text', '', { text: 'и это спам?', act: 0, status: 'в сети' }], [B(18), 'text', '', { text: 'сейчас покажу как надо', time: '20:43', act: 0.45 }],
    ...line.map(([k, id], i) => { const o = { confetti: i === n - 1, ...(i === n - 1 ? { confLen: 1.35 } : {}) }; return id[0] === 'g' ? star(B(k), id, o) : gnft(B(k), id, o); })])); };
// тот же ролик, но одни новые мишки: ангелы и NFT, последним мишка-ангел
const tplHowBear = () => tplHow({ name: 'Покажу как надо, новые мишки', rows: [row(25, 2, 6, () => ANGEL), row(37, 1, 8, i => TBN[(i + 2) % 6]), row(45, 1, 8, () => ANGEL), row(54, 2, 6, i => TBN[i]), row(66, 1, 8, () => ANGEL), row(74, 1, 7, i => TBN[(i + 1) % 6]), row(81, 1, 11, () => ANGEL)] });
const tplNyBear = () => { const B = onBeat(0.42, 0.5618); return nick(shop('Мишку хочу', Object.assign({}, SOFT, { snow: true, msgTime: '18:02' }), 22.6, [[-0.5, 'date', '', { text: '26 декабря' }], [-0.45, 'text', '', { text: 'привет' }], [B(1), 'text', '', { text: 'ты уже выбрала подарок на новый год?', act: 0.6 }],
  ...typedAct([[B(2.5), 'text', 'me', { text: 'привет', from: 1.1 }], [B(4.5), 'text', 'me', { text: 'мишку хочу', from: 2 }]], B(1)), [B(6), 'text', '', { text: 'а ты подписана?', act: 0.55 }], ...typedAct([[B(7), 'text', 'me', { text: 'да', from: 3.95 }]], B(6)),
  angel(B(8), { title: 'Подарок от @covesms', line: 'с наступающим новым годом!', late: false }), ...typedAct([[B(13.5), 'text', 'me', { text: 'АОАОАОАОАОАОАО', time: '18:03', from: 6.5 }], [B(15.5), 'text', 'me', { text: 'ЛУЧШАААЯ', time: '18:03', from: 8.25 }]], B(8)), [B(16.5), 'text', '', { text: 'хпхпхп', time: '18:03', act: 0.4 }],
  gnft(B(18), 'santahat-22'), gnft(B(24), 'freshsocks-60286'), gnft(B(29), 'gingercookie-101', { line: 'тебе' }), gnft(B(34), 'snowmittens-88', { line: 'чтобы ручки не мерзли', confLen: 2 })])); };
/* Три ролика со спамом, где летят мишки-ангелы, NFT-мишки и недорогие NFT: два по роликам владельца (их слова и такт) и свой «Спор на мишку».
   mixed — подарок по коду: 'a' — мишка-ангел, число — NFT-мишка с этим номером, строка — NFT из списка */
const mixed = (t, g, o) => g === 'a' ? star(t, ANGEL, o) : gnft(t, typeof g === 'number' ? TB(g) : g, o), HALL = '**@covesms** установил(а) это сообщение для всех новых чатов';
const tplHurry = () => { const B = onBeat(6.18, 0.299), S = [-0.5, 0.02, 0.27, 0.52, 0.78, 1.02, 1.27, 1.52, 1.77, 2.02, 2.26, 2.48, 2.71, 2.93, 3.15, 3.36, 3.58, 3.8], G = [[0, 'a'], [2, 214], [4, 'a'], [6, 'santahat-22'], [8, 117], [10, 'a'], [12, 'lovecandle-88'], [13, 301], [14, 'a']];
  return nick(shop('Дари подарок, быстро', Object.assign({}, SOFT, { textW: 0.94, unread: 5, msgTime: '02:19', status: 'был(а) недавно', emptyGift: ANGEL }), 14.9, [DAY, ...S.map((t, i) => [t, 'text', 'me', { text: 'ДАРИ ПОДАРОК, БЫСТРО!', clock: 0.14, seen: +(4 - t).toFixed(2), paste: true, pre: 0.16 }]),
    [5.36, 'text', '', { text: 'спамишь значит??... я тоже могу)', act: 1.36, status: 'в сети' }], ...G.map(([k, g], i) => mixed(B(k), g, { confetti: i !== 7, ...(i === G.length - 1 ? { confLen: 1.7 } : {}) })),
    [B(21), 'text', '', { text: 'надеюсь подписан)))', time: '02:20', act: 0.62 }], [13.5, 'date', '', { text: 'Сегодня', wipe: true, dust: true, emptyTitle: 'за мишкой???', emptyText: 'тут халява - @covesms', emptyNote: HALL }]])); };
const tplAsked = () => { const B = onBeat(6.05, 0.757), n = 16;
  return nick(shop('Ты сам напросился', Object.assign({}, SOFT, { unread: 80, msgTime: '14:16', status: 'в сети' }), 14.9, [DAY, ...Array.from({ length: n }, (_, i) => +(-0.02 + i * 0.1655).toFixed(3)).map((t, i) => [i ? t : -0.5, 'text', 'me', { text: 'ДАЙ ПОДАРОК!', act: i ? 0.1 : 0, clock: 0.12, seen: 0.75 }]),
    [2.75, 'text', '', { text: 'ты чего спамишь?', act: 0.25 }], ...typedAct([[3.56, 'text', 'me', { text: 'нуу.....', from: 2.98, seen: 0.4 }], [4.26, 'text', 'me', { text: 'подарочек хочууу', from: 3.66, seen: 0.4 }]], 2.75), [5.36, 'text', '', { text: 'ну всё, ты сам напросился...', act: 0.95 }],
    ...['a', 311, 'jesterhat-7', 'a', 'lovecandle-88', 184, 'a', 248].map((g, i) => mixed(B(i), g, { confetti: true })), [12.95, 'text', '', { text: 'хорошо, что ты на меня подписан)', act: 0.85 }]])); };
const tplBet = () => { const G = [[7, 'a'], [7.5, 235], [8, 'a'], [8.5, 'jinglebells-77'], ...[331, 'a', 'cookieheart-88', 'a', 154, 'a', 233, 'a'].map((g, i) => [9 + i * 0.25, g]), ...Array.from({ length: 8 }, (_, i) => [11 + i * 0.125, 'a']), [12, 117]];
  return nick(shop('Спор на мишку', Object.assign({}, SOFT, { msgTime: '21:07', status: 'в сети', emptyGift: ANGEL, emptyText: 'подпишись пока не ответил' }), 17.2, [[-0.5, 'date', '', { text: 'Сегодня', wipe: true }], [0.18, 'text', 'me', { text: 'спорим я спамлю быстрее', paste: true, pre: 1.2, clock: 0.3, seen: 0.7 }], [1.25, 'text', '', { text: 'на что?', act: 0.5 }], ...typedAct([[2.25, 'text', 'me', { text: 'на мишку', from: 1.5, seen: 0.4 }]], 1.25), [3, 'text', '', { text: 'погнали', act: 0.45 }],
    ...Array.from({ length: 14 }, (_, i) => [3.5 + i * 0.125, 'text', 'me', { text: 'МИШКУ', act: 0.08, clock: 0.1, seen: 0.6 }]), [5.75, 'text', '', { text: 'и это всё?', act: 0.35 }], [6.5, 'text', '', { text: 'моя очередь', act: 0.4 }],
    ...G.map(([t, g], i) => mixed(t, g, { confetti: i < 4 || i === G.length - 1 })), [13, 'text', 'me', { text: 'СТОООП Я СДАЮСЬ', time: '21:08', paste: true, pre: 0.5, seen: 0.4 }], [13.9, 'text', '', { text: 'ладно, последний', time: '21:08', act: 0.45 }], mixed(14.5, 248, { confetti: true }), [15.75, 'text', '', { text: 'с тебя подписка)', time: '21:08', act: 0.6 }]])); };
/* Два ролика под звук «Сейчас покажу как надо» (HOW — его удары, 18 с): до 4,77 с тихая часть, там переписка; с 25-го удара дроп, там лавина; 91-й и 94-й — два последних удара, на них последние фразы.
   run(удар, шаг, подарки) — очередь подарков по ударам */
const HOW = onBeat(0.18, 0.1837), run = (k, d, L, o) => L.map((g, i) => mixed(HOW(k + i * d), g, Object.assign({ confetti: i === L.length - 1 }, o))), many = (n, last) => [...Array(n - 1).fill('a'), last], myMsg = (k, text, from, x) => typedAct([[HOW(k), 'text', 'me', Object.assign({ text, from, seen: 0.3 }, x)]], 0)[0];
// «1 буква = 1 мишка»: сколько букв в моём сообщении, столько мишек и прилетает — счёт честный
const tplLetters = () => nick(shop('1 буква = 1 мишка', Object.assign({}, SOFT, { msgTime: '19:32', status: 'в сети', emptyGift: ANGEL }), 18, [DAY, [-0.5, 'text', '', { text: '1 буква = 1 мишка' }], myMsg(4, 'а', 0.5), ...run(6, 1, ['a']), myMsg(9, 'ок', 1.45), ...run(10, 2, [235, 'a']), myMsg(17, 'А'.repeat(24), 2.45), [HOW(20), 'text', '', { text: 'ты серьёзно', act: 0.4 }],
  ...run(25, 2, ['a', 214, 'a', 233, 'a', 311], { confetti: true }), ...run(37, 1, many(18, 154)), myMsg(57, 'СТОЙ', 10.15), [HOW(60), 'text', '', { text: '4 буквы)', act: 0.35 }], ...run(62, 1, many(4, 331)), myMsg(68, 'ХВАТИТ', 12.2, { time: '19:33' }), ...run(69, 1, many(6, 117)), myMsg(77, 'ПОЖАЛУЙСТА', 13.8, { time: '19:33' }), ...run(79, 1, many(10, 248)),
  myMsg(91, 'спасибо', 16.42, { time: '19:33' }), [HOW(94), 'text', '', { text: '7 букв)', time: '19:33', act: 0.3 }]]));
// «Реванш»: продолжение «Спора на мишку» — десять подарков на счёт, а потом «это была разминка»
const tplRematch = () => nick(shop('Реванш', Object.assign({}, SOFT, { msgTime: '22:15', status: 'в сети', emptyGift: ANGEL, emptyText: 'подпишись пока не ответил' }), 18, [[-0.5, 'date', '', { text: 'Сегодня', wipe: true }], [HOW(0), 'text', 'me', { text: 'реванш', paste: true, pre: 1.2, clock: 0.3, seen: 0.45 }], [HOW(3), 'text', '', { text: 'опять на мишку?', act: 0.35 }], myMsg(6, 'на 10', 0.8),
  ...Array.from({ length: 10 }, (_, i) => [HOW(8 + i), 'text', 'me', { text: i + 1 + (i ? i < 4 ? ' МИШКИ' : ' МИШЕК' : ' МИШКА'), act: 0.12, clock: 0.12, seen: 0.6 }]), [HOW(20), 'text', '', { text: '10 так 10', act: 0.35 }], ...run(25, 2, [214, 'santahat-22', 311, 'cookieheart-88', 117, 'jesterhat-7', 331, 'lovecandle-88', 154, 235], { confetti: true }),
  myMsg(47, 'и всё?', 8.3), [HOW(50), 'text', '', { text: 'это была разминка', act: 0.4 }], ...run(57, 1, Array(16).fill('a')), ...run(73, 2, [184, 'jinglebells-77', 301, 233], { confetti: true }), ...run(81, 1, many(8, 248)), [HOW(91), 'text', 'me', { text: 'БОЛЬШЕ НЕ СПОРЮ', time: '22:16', paste: true, pre: 0.3, seen: 0.3 }], [HOW(94), 'text', '', { text: 'с тебя подписка)', time: '22:16', act: 0.3 }]]));
/* Две живые истории под тот же звук: у подарков есть причина, их немного, сообщения разные и со своим временем.
   «За каждый зачёт мишка»: восемь зачётов — восемь мишек, а за честность про матан ещё одна */
const tplExams = () => nick(shop('За каждый зачёт мишка', Object.assign({}, SOFT, { msgTime: '16:04', status: 'в сети', emptyGift: ANGEL }), 18, [DAY, [-0.5, 'text', '', { text: 'за каждый зачёт мишка' }], myMsg(5, 'точно?', 0.5), [HOW(8), 'text', '', { text: 'точно', act: 0.35 }],
  ...['история', 'инглиш', 'физра', 'философия', 'экономика', 'право', 'психология', 'инфа'].map((x, i) => [HOW(10 + i), 'text', 'me', { text: x + ' зачёт', paste: true, pre: 0.14, clock: 0.12, seen: 0.7 }]), [HOW(20), 'text', '', { text: 'ого, ну лови', time: '16:05', act: 0.35 }],
  ...[25, 29, 33, 37, 39, 41, 43, 45].map((k, i) => mixed(HOW(k), 'a', { confetti: i < 4 || i === 7 })), [HOW(49), 'text', '', { text: 'а матан?', time: '16:05', act: 0.45 }], myMsg(53, 'ну', 9.45, { time: '16:06' }), myMsg(60, 'пересдача в январе', 10.05, { time: '16:06' }), [HOW(66), 'text', '', { text: 'за честность ещё одна', time: '16:06', act: 0.7 }], mixed(HOW(73), 248, { confetti: true }),
  ...Array.from({ length: 9 }, (_, i) => [HOW(77 + i), 'text', 'me', { text: 'СПАСИБО', time: '16:07', act: 0.12, clock: 0.12, seen: 0.5 }]), [HOW(88), 'text', '', { text: 'матан сдай', time: '16:07', act: 0.3 }], myMsg(91, 'СДАМ', 16.48, { time: '16:07' }), [HOW(94), 'text', '', { text: 'жду)', time: '16:07', act: 0.3 }]]));
// «Семь дней, семь мишек»: каждый день по сообщению, за каждый день по мишке
const tplDaily = () => { const D = [[2, 23, 'мишку не вижу', '09:30'], [5, 24, 'это снова я', '13:05'], [8, 25, 'мишка', '00:41'], [10, 26, 'ау', '18:20'], [12, 27, 'я не сдаюсь', '07:58'], [14, 28, 'седьмой день пишу', '12:00']];
  return nick(shop('Семь дней, семь мишек', Object.assign({}, SOFT, { msgTime: '12:01', status: 'был(а) недавно', emptyGift: ANGEL }), 18, [[-0.5, 'date', '', { text: '22 декабря' }], [-0.5, 'text', 'me', { text: 'где моя мишка', time: '08:12' }], ...D.flatMap(([k, d, text, time]) => [[HOW(k), 'date', '', { text: d + ' декабря' }], [HOW(k), 'text', 'me', { text, time, paste: true, pre: 0.2, clock: 0.14, seen: d === 28 ? 0.45 : 0.25 }]]),
    [HOW(18), 'text', '', { text: 'ты каждый день писать будешь', act: 0.4, status: 'в сети' }], myMsg(22, 'да', 3.8), ...[25, 29, 33, 37, 39, 41, 43].map((k, i) => mixed(HOW(k), 'a', { confetti: i < 4 || i === 6 })), [HOW(48), 'text', '', { text: '7 дней, 7 мишек', time: '12:02', act: 0.6 }], myMsg(57, 'а если завтра напишу', 9.3, { time: '12:02' }), [HOW(61), 'text', '', { text: 'попробуй', time: '12:02', act: 0.4 }],
    ...['29 ДЕКАБРЯ', '30 ДЕКАБРЯ', '31 ДЕКАБРЯ', '1 ЯНВАРЯ', '2 ЯНВАРЯ', '3 ЯНВАРЯ', '4 ЯНВАРЯ', '5 ЯНВАРЯ', '6 ЯНВАРЯ', '7 ЯНВАРЯ'].map((x, i) => [HOW(65 + i), 'text', 'me', { text: x + ' ГДЕ МИШКА', time: '12:03', paste: true, pre: 0.14, clock: 0.12, seen: 0.5 }]), [HOW(78), 'text', '', { text: 'хитро', time: '12:03', act: 0.35 }], [HOW(82), 'text', '', { text: 'ладно, с наступающим', time: '12:03', act: 0.4 }],
    mixed(HOW(85), 233, { confetti: true }), [HOW(91), 'text', 'me', { text: 'И ТЕБЯ С НАСТУПАЮЩИМ', time: '12:04', paste: true, pre: 0.3, seen: 0.3 }], [HOW(94), 'text', '', { text: 'завтра не пиши)', time: '12:04', act: 0.3 }]])); };
/* Два ролика с новыми подарками под тот же звук.
   «Выбирай один»: сколько слов написано, столько подарков и прилетает, по порядку; на последнем слове всё и заканчивается */
const BRICK = [701, 1654, 5176, 1164].map(n => 'artisanbrick-' + n);
const tplBrick = () => { const W = [[4, 'мишку', 'a'], [8, 'нет, зайца', 'jellybunny-109165'], [9, 'шлем', 'nekohelmet-1135'], [10, 'лошадку', 'hoarsehorse-463'], [11, 'мороженое', 'creamybowl-76189'], [12, 'рюкзак', 'moodpack-109903'], [13, 'банку с котами', 'restlessjar-100215'], [14, 'лампу', 'miragelamp-101521'], [15, 'книгу', 'timelessbook-11271'], [16, 'розу', 'eternalrose-22'], [17, 'КИРПИЧ', BRICK[0]]], x = { time: '19:21' };
  return nick(shop('Выбирай один', Object.assign({}, SOFT, { msgTime: '19:20', status: 'в сети', emptyGift: ANGEL }), 18, [DAY, [-0.5, 'text', '', { text: 'выбирай один подарок' }], myMsg(4, 'мишку', 0.45), ...W.slice(1).map(([k, text]) => [HOW(k), 'text', 'me', { text, paste: true, pre: 0.14, clock: 0.12, seen: 0.5 }]), [HOW(19.5), 'text', '', { text: 'это не один', act: 0.3 }], [HOW(22), 'text', '', { text: 'ладно, лови всё', act: 0.35 }],
    ...run(25, 2, W.map(a => a[2]), { confetti: true }), myMsg(49, 'кирпич топ', 8.35, x), [HOW(53), 'text', '', { text: 'ещё?', act: 0.35, ...x }], myMsg(55, 'ДА', 9.98, x), ...run(57, 1, Array.from({ length: 16 }, (_, i) => BRICK[(i + 1) % 4])), myMsg(75, 'стой хватит', 13.4, x), [HOW(78), 'text', '', { text: 'не хватит', act: 0.35, ...x }], ...run(80, 1, Array.from({ length: 9 }, (_, i) => BRICK[i % 4])),
    [HOW(91), 'text', 'me', { text: 'КУДА МНЕ СТОЛЬКО', time: '19:22', paste: true, pre: 0.3, seen: 0.3 }], [HOW(94), 'text', '', { text: 'дом построишь)', time: '19:22', act: 0.3 }]])); };
// «Ты спишь?»: будят спамом среди ночи, и в ответ уснуть уже не дают
const tplWake = () => { const M = [[-0.5, 'ты спишь?'], [HOW(2), 'эй'], [HOW(4), 'ау'], [HOW(6), 'проснись'], ...Array.from({ length: 10 }, (_, i) => [HOW(8 + i), 'ВСТАВАЙ'])], F = ['toybear-2862', 'moodpack-109903', 'heroichelmet-1149', 'hoarsehorse-463', 'restlessjar-100215', 'miragelamp-101521', 'jellybunny-10014', 'creamybowl-90084', 'toybear-24990'], x = { time: '03:13' };
  return nick(shop('Ты спишь?', Object.assign({}, SOFT, { msgTime: '03:12', status: 'был(а) недавно', emptyGift: ANGEL }), 18, [DAY, ...M.map(([t, text], i) => [t, 'text', 'me', { text, ...(i ? { act: 0.12, clock: 0.12 } : {}), seen: +(3.45 - t).toFixed(2) }]), [HOW(19.5), 'text', '', { text: 'теперь не сплю', act: 0.35, status: 'в сети', ...x }], [HOW(22), 'text', '', { text: 'и ты не уснёшь', act: 0.35, ...x }],
    ...run(25, 2, ['a', 'jellybunny-109165', 'a', 'nekohelmet-1135', 'a', 'creamybowl-76189'], { confetti: true }), ...run(37, 1, F.flatMap(g => ['a', g])), myMsg(57, 'всё, я спать', 10.0, x), [HOW(60), 'text', '', { text: 'поздно', act: 0.35, ...x }], ...run(62, 1, many(11, 'toybear-11109')), ...run(73, 2, ['libertyfigure-10170', 'inputkey-101221', 'artisanbrick-1654', 'toybear-27988'], { confetti: true }), ...run(81, 1, many(8, 'toybear-10853')),
    [HOW(91), 'text', 'me', { text: 'ДАЙ ПОСПАТЬ', time: '03:14', paste: true, pre: 0.3, seen: 0.3 }], [HOW(94), 'text', '', { text: 'доброе утро)', time: '03:14', act: 0.3 }]])); };
/* Мамонты: коллекция под бит, номера с мамонтом и два ролика с виджетами. Мамонт в номере каждый раз другой */
const MAM = i => 'covemammoth-' + (i % 10 + 1), MSKIN = ['ginger', 'ice', 'santa', 'gold', 'lilac', 'tree', 'snow', 'candy', 'cosmo', 'onyx'], MLAND = ['JP', 'US', 'FR', 'BR', 'KR', 'GB', 'IT', 'CA', 'ES', 'SE', 'TH', 'MX', 'NO', 'DE', 'TR', 'PL', 'PT', 'NL', 'FI', 'VN'];
const mamBeat = (name, gift, o) => { const D = 0.5455, T = [-0.45, ...Array.from({ length: 11 }, (_, i) => 0.4 + i * D), ...Array.from({ length: 16 }, (_, i) => 6.4 + i * D / 4), 8.75], n = T.length; return nick(shop(name, Object.assign({}, SOFT, { msgTime: '23:18' }, o), 12.4, [DAY, ...T.map((t, i) => { const r = gift(+t.toFixed(3), i); Object.assign(r[3], { confetti: i < 12 ? i % 2 === 0 : i === n - 1 }, i === n - 1 ? { fx: 'herd', confLen: 2 } : {}); return r; })])); };
const tplMam = () => mamBeat('Мамонты под бит', (t, i) => gnft(t, MAM(i)));
const mamNum = (t, i, country, o) => numc(t, country, Object.assign({ design: 'mammoth', back: 'auto', skin: MSKIN[i % 10] }, o)), tplMamNum = () => mamBeat('Мамонты с номерами', (t, i) => mamNum(t, i, MLAND[i % MLAND.length]));
const tplMamWheel = () => nick(shop('Рулетка на мамонта', Object.assign({}, SOFT, { msgTime: '21:14', status: 'в сети' }), 15.6, [DAY, [-0.45, 'text', '', { text: 'кручу рулетку, что выпало то твоё' }], ...typedAct([[1.5, 'text', 'me', { text: 'только не ничего', from: 0.3 }]], 0), [2.1, 'wheel', '', { title: 'Что выпадет?', opts: 'Мишка\nНичего\nНомер\nМамонт\nРоза\nНичего', hit: '4', len: 4.2, act: 0 }],
  [7.3, 'text', 'me', { text: 'МАМОНТ??', act: 0.5 }], gnft(8.4, 'covemammoth-4', { line: 'забирай' }), [10.6, 'text', 'me', { text: 'ААААА', act: 0.4, fx: 'herd' }], [11.6, 'text', 'me', { text: 'лучший день', act: 0.6 }]]));
const tplMamScratch = () => nick(shop('Сотри и забери номер', Object.assign({}, SOFT, { msgTime: '20:26', status: 'в сети' }), 15.4, [DAY, [-0.45, 'timer', '', { title: 'Подарок через', from: 3, len: 3, done: 'Держи', act: 0 }], [3.6, 'scratch', '', { title: 'Стирай', under: 'num', country: 'JP', cover: 'Сотри меня', len: 2.4, act: 0, color: '#8b5cf6' }],
  mamNum(7.2, 0, 'JP', { confetti: true }), [9, 'text', 'me', { text: 'это мне?', act: 0.6 }], [10, 'text', '', { text: 'с наступающим', act: 0.5, fx: 'firework' }]]));
/* Слова из футажа на карточках: обычная строчка, видна сразу вместе с подарком. WAT — когда звучит каждая строчка, подарок приезжает прямо перед ней.
   Слова здесь свои; человек вставляет свои строчки сам */
const WAT = [1.07, 2.05, 2.97, 3.77, 4.77, 5.67, 7.02, 7.97, 8.93, 10.47, 11.75, 12.45, 13.15, 14.17, 15.07, 15.67, 16.45, 17.47, 18.3, 18.77, 19.77];
const WTX = ['Привет это я', 'Прямо в чате', 'Держи подарок', 'На удачу', 'Мне не спится', 'В самый снегопад', 'covesms', 'Gifts for all friends', 'Wow', 'Привет это я снова', 'В чате', 'Держи подарок', 'На удачу', 'Мне не спится', 'В самый', 'Снегопад', 'Тёплые варежки', 'Греют нас всю зиму', 'Вечером', 'А друзья ждут', 'Когда придёт их подарок'];
const footage = (name, gift, o) => nick(shop(name, Object.assign({}, SOFT, { msgTime: '23:07', txtK: 1.1 }, o), 21, [DAY, ...WAT.map((w, i) => { const r = gift(i ? +(w - 0.12).toFixed(3) : -0.45, i); Object.assign(r[3], { line: WTX[i], confetti: [0, 4, 6, 8, 10, 13, 16, 20].includes(i) }); return r; })]));
/* Маленькая карточка номера: плоский флаг, низкая, мягкие цвета по кругу */
const SMALLN = { nftK: 0.905, txtK: 1 }, smallNum = (t, i, country, o) => numc(t, country, Object.assign({ design: 'gift', back: ['skyb', 'lilac', 'clay', 'sea', 'amber'][i % 5] }, o));
const FBEAR = [267, 311, 184, 233, 235, 331, 248, 214, 301, 154].map(TB), FLAND = ['JP', 'GB', 'FR', 'BR', 'IT', 'KR', 'US', 'CA', 'DE', 'SE', 'GB', 'ES', 'MX', 'FI', 'TR', 'NO', 'PL', 'PT', 'NL', 'AE', 'US'];
const tplFootBear = () => footage('Слова из футажа, мишки', (t, i) => i % 2 ? gnft(t, FBEAR[i >> 1], { pass: false }) : angel(t, { title: 'Подарок от @covesms', late: false }));
const tplFootNum = () => footage('Слова из футажа, номера', (t, i) => smallNum(t, i, FLAND[i]), SMALLN);
/* Спам «извиняйся»: очередь идёт по полударам (0,23275 с), на четырёх подарках лента замирает, последний — особенный */
const sorry = (name, gift, o) => { const K = [0, 2, 3, 4, 9, 10, 11, 12, 13, 17, 18, 19, 20, 21, 22, 25, 26, 27, 28, 29, 31, 32], hold = [4, 13, 22, 29, 32];
  return nick(shop(name, Object.assign({}, SOFT, { unread: 248, msgTime: '11:17' }, o), 13.75, [DAY, ...Array.from({ length: 12 }, (_, i) => [i ? +(0.2 + (i - 1) * 0.18).toFixed(3) : -0.45, 'text', 'me', { text: 'ЭТО СПАМ ИЗВИНЯЙСЯ)', time: '11:' + (17 + i), act: i ? 0.1 : 0, clock: 0.16 }]), [2.65, 'text', '', { text: 'не', time: '11:29', act: 0.4 }],
    ...K.map((k, i) => { const r = gift(+(3.6 + k * 0.23275).toFixed(3), i, hold.indexOf(k)); Object.assign(r[3], { confetti: hold.includes(k) || i % 2 === 0 }, k === 32 ? { confLen: 2.6 } : {}); return r; })])); };
const tplSorryBear = () => sorry('Извиняйся, мишки', (t, i, h) => h === 4 ? gnft(t, TB(154), { pass: true }) : h > 0 ? gnft(t, TB([0, 267, 311, 235][h]), { pass: false }) : angel(t, { title: 'Подарок', line: ':)', late: false }));
const SLAND = ['JP', 'US', 'FR', 'KR', 'BR', 'IT', 'CA', 'DE', 'GB', 'ES', 'SE', 'FI', 'MX', 'TR', 'US', 'NO', 'PL', 'PT', 'NL', 'JP', 'AE', 'FR'];
const tplSorryNum = () => sorry('Извиняйся, номера', (t, i, h) => smallNum(t, i, SLAND[i], Object.assign({ line: ':)' }, h === 4 ? { back: 'black' } : {})), SMALLN);
const tplNumWhy = () => { const B = onBeat(0.16, 0.282); return shop('Зачем он спамит номерами', Object.assign({}, FLYUI, { theme: 'toneViolet', pattern: '', unread: 67, giftIcon: false, capTop: true, caption: 'Зачем он спамит номерами?😭😭😭', confetti: 'rain', confBack: false, confK: 0.8, nftK: 0.84 }), 11, [DAY,
  ...[['JP', 'bow'], ['US', 'ice'], ['FR', 'bow'], ['KR', 'nft'], ['BR', 'angelheart'], ['GB', 'bow'], ['IT', 'ice'], ['DE', 'bow'], ['CA', 'angelheart']].map(([c, design], i) => numc(B(i * 4), c, Object.assign({ design, back: 'auto' }, i ? {} : { late: true })))]); };
const tplNumNY = () => shop('Номера в полночь', Object.assign({}, FLYUI, { theme: 'frost', pattern: 'snow', snow: true, unread: 31, msgTime: '23:59', slide: 0.3, glide: false }), 13.8, [DAY, [-0.49, 'text', 'me', { text: 'КОВЕ А НОМЕР НА НГ БУДЕТ???' }], [1, 'text', '', { text: 'сколько времени?', act: 0.7 }],
  ...typedAct([[2.5, 'text', 'me', { text: '23:59', from: 1.2 }]], 1), ...['3', '2', '1'].map((x, i) => [3.5 + i, 'text', '', { text: x, act: 0.4 }]), [6.5, 'text', '', { text: 'С НОВЫМ ГОДОМ🎄', time: '00:00', act: 0.4 }],
  ...[['JP', 'ice'], ['US', 'globe'], ['FI', 'ice'], ['CA', 'globe'], ['NO', 'ice'], ['FR', 'globe'], ['KR', 'ice'], ['GB', 'globe'], ['SE', 'ice']].map(([c, design], i) => numc(7 + i * 0.5, c, { design, back: 'auto' })), [12, 'text', '', { text: 'теперь их девять)', time: '00:00', act: 0.5 }]]);
const tplNumOops = () => { const B = onBeat(0.07, 0.4816); return shop('Номер по ошибке', Object.assign({}, FLYUI, { theme: 'tonePink', pattern: '', unread: 12, msgTime: '21:14', slide: 0.32 }), 11.5, [DAY, numc(-0.49, 'JP', { design: 'bow', back: 'berry', late: false, confetti: false }), [-0.48, 'text', '', { text: 'ой это не тебе' }], [B(2), 'text', '', { text: 'верни пожалуйста', act: 0.5 }],
  ...typedAct([[B(7), 'text', 'me', { text: 'какой ещё номер?', from: B(3) }]], B(2)), [B(10), 'text', '', { text: 'ладно', act: 0.5 }], [B(12), 'text', '', { text: 'раз ты такой', act: 0.5 }], ...[['US', 'berry'], ['FR', 'violet'], ['KR', 'berry'], ['IT', 'violet']].map(([c, back], i) => numc(B(14 + i), c, { design: 'bow', back })), [B(19), 'text', '', { text: 'забирай все😭', time: '21:15', act: 0.45 }]]); };
/* Новый год: отсчёт по секунде, в полночь подарки через полсекунды. Сетка 0,5 с — подойдёт любой звук на 120 ударов, под другой её подвинет авторитм */
const tplNewYear = () => shop('Полночь', Object.assign({}, FLYUI, { theme: 'toneRed', pattern: 'snow', snow: true, unread: 31, msgTime: '23:59', slide: 0.3, glide: false }), 13.8, [DAY, [-0.49, 'text', 'me', { text: 'КОВЕ ГДЕ МОЙ ПОДАРОК НА НГ???' }], [1, 'text', '', { text: 'а под ёлкой?', act: 0.7 }],
  ...typedAct([[2.5, 'text', 'me', { text: 'там пусто😭', from: 1.2 }]], 1), ...['3', '2', '1'].map((x, i) => [3.5 + i, 'text', '', { text: x, act: 0.4 }]), [6.5, 'text', '', { text: 'С НОВЫМ ГОДОМ🎄', time: '00:00', act: 0.4 }],
  ...['xmasstocking-102809', 'santahat-69228', 'gingercookie-136933', 'winterwreath-1263', 'jesterhat-48285', 'candycane-138308', 'jackinthebox-70356', 'hangingstar-25797', 'toybear-233'].map((id, i) => gnft(7 + i * 0.5, id)), [12, 'text', '', { text: 'теперь не пусто)', time: '00:00', act: 0.5 }]]);
const tplSix = () => shop('Шесть мишек под ритм', { theme: 'orange', pattern: '', giftIcon: true, nftK: 0.92 }, 11.7, [DAY, ...[[0.14, 214], [2.39, 117], [4.09, 233], [5.78, 184], [7.47, 331], [9.16, 248]].map(([t, n], i) => toy(t, n, i ? {} : { late: true }))]);
const tplOhNo = () => shop('Ой, случайно', { theme: 'deep', pattern: 'snow', giftIcon: true, msgTime: '13:24', typeInput: true, padB: 12, nftK: 0.86 }, 14, [DAY, toy(-0.49, 301, { confetti: false }), [-0.48, 'text', '', { text: 'ой случайно отправил' }], [1.34, 'sticker', '', { emoji: '😢', act: 0 }], [2.71, 'text', '', { text: 'можешь вернуть?', act: 0.9 }],
  ...typedAct([[4.08, 'text', 'me', { text: 'Я ДУМАЛ ЭТО МНЕ ((', time: '13:25', from: 2.8 }], [7.5, 'text', 'me', { text: 'ну ладно.. только у меня нету звёзд на передачу' }], [8.87, 'text', 'me', { text: 'можешь закинуть?' }]], 2.71), angel(9.56, { line: '', late: false }), [10.94, 'text', '', { text: 'жду', act: 0.6 }], [11.62, 'block', '', { text: 'Разблокировать', status: 'был(а) недавно' }]]);
const tplGive = () => { const p = timed('Передача NFT', { theme: 'sapphire', pattern: 'doodle', title: '', status: 'в сети', glide: true, slide: 0.5, nftK: 0.8, typeInput: true, msgTime: '21:07', rightIcon: 'mic', giftIcon: true, padB: 12, confetti: 'tint' }, 12, [DAY, [-0.45, 'text', '', { text: 'ну и что ты мне подаришь', late: true }], [2, 'text', 'me', { text: 'сейчас увидишь' }],
  [6, 'nft', 'me', Object.assign(GIFTS.item('plushpepe-22') || { gift: 'plushpepe-22' }, { design: '', label: '', num: '-', pass: true })], [8, 'text', '', { text: 'СТОП', act: 0.6 }], [9.2, 'text', '', { text: 'это правда мне??', act: 0.8 }], [11, 'text', 'me', { text: 'с наступающим' }]]);
  const o = p.people.find(x => !x.me); o.name = 'Лучший друг'; o.avatar = null; o.color = '#7a5cf0'; o.nick = ''; const L = p.items, me = p.people[0].id; L.forEach(i => { if (i.kind === 'text' && i.who === me) delete i.act; }); L.forEach((i, n) => { if (n > 1) i.gap = i.kind === 'nft' ? 0.5 : i.who === me ? 0.7 : n === 5 ? 1.7 : 0.5; }); p.chat.endPause = 1.6; return p; };
const GIFTT = [/* own */
  { id: 'gbear', name: 'Мишка-ангел', desc: 'новый мишка за 50 звёзд', make: () => { const p = giftRow('Мишка-ангел', ['g5868290979907241513']); p.chat.endPause += 2.4; return p; } },
  { id: 'shop1', name: '1001 мишка', desc: 'мишки-ангелы со счётом от 996 до 1001, надпись сверху', make: tplShop1 },
  { id: 'shop2', name: 'Я тя лю', desc: 'три мишки под песню на розово-фиолетовом фоне', make: tplShop2 },
  { id: 'shop3', name: 'Мишки в космосе', desc: 'пять мишек под песню на чёрном фоне', make: tplShop3 },
  { id: 'shop4', name: 'Подарок с условием', desc: 'три NFT на выбор, а дарят другой, концовка обрывается на вопросе', make: tplShop4 },
  { id: 'shop4b', name: 'Подарок с условием, мишки', desc: 'то же, но на выбор мишки и печенька, а дарят мишку-ангела', make: tplShop4B },
  { id: 'sbug', name: 'Новый баг', desc: 'команда в чат, и прилетают NFT-мишки: на чёрном фоне и ангел', make: tplBug },
  { id: 'smore', name: 'А можно ещё', desc: 'взрыв смеха, лавина мишек-ангелов, а потом NFT-мишки', make: tplMore },
  { id: 'sspam', name: 'Спам мишками', desc: 'спам в ответ на спам: мишки-ангелы сыплются, чат очищен', shot: 10.3, make: tplSpamBear },
  { id: 'snew', name: 'Полночь', desc: 'отсчёт до Нового года, и в полночь сыплются новогодние NFT, на фоне идёт снег', shot: 9.4, make: tplNewYear },
  { id: 'numask', name: 'Дай номер', desc: 'выпрашивает номер спамом, и на удары сыплются NFT-номера девяти стран', shot: 9.8, make: tplNumAsk },
  { id: 'mammix', name: 'Мамонты под бит', desc: 'десять мамонтов сначала в такт, потом очередью, в конце бежит стадо', shot: 4.68, make: () => tplMam() },
  { id: 'mamnum', name: 'Мамонты с номерами', desc: 'номера двадцати стран, у каждого свой мамонт с сердцем-флагом', shot: 4.68, make: () => tplMamNum() },
  { id: 'mamwheel', name: 'Рулетка на мамонта', desc: 'крутится рулетка, выпадает золотой мамонт, по экрану бежит стадо', shot: 9.7, make: () => tplMamWheel() },
  { id: 'mamscratch', name: 'Сотри и забери номер', desc: 'таймер, карта с монеткой, под ней номер, в конце салют', shot: 11.4, make: () => tplMamScratch() },
  { id: 'footbear', name: 'Слова из футажа, мишки', desc: 'строчки песни прямо на карточках: мишки-ангелы и NFT-мишки', shot: 4.4, make: () => tplFootBear() },
  { id: 'footnum', name: 'Слова из футажа, номера', desc: 'то же, но маленькие карточки номеров с плоским флагом', shot: 2.8, make: () => tplFootNum() },
  { id: 'sorrybear', name: 'Извиняйся, мишки', desc: 'спам «извиняйся», в ответ «не» и очередь мишек, в конце чёрная NFT', shot: 6.95, make: () => tplSorryBear() },
  { id: 'sorrynum', name: 'Извиняйся, номера', desc: 'то же, но очередь маленьких номеров с плоским флагом, последний на чёрном', shot: 6.95, make: () => tplSorryNum() },
  { id: 'brick', name: 'Выбирай один', desc: 'не может выбрать, и прилетает всё подряд, а потом гора кирпичей', shot: 8.35, make: () => tplBrick() },
  { id: 'wakeup', name: 'Ты спишь?', desc: 'будит спамом среди ночи, и в ответ уснуть уже не дают', shot: 7.0, make: () => tplWake() },
  { id: 'exams', name: 'За каждый зачёт мишка', desc: 'история про сессию: восемь зачётов, восемь мишек, и ещё одна за честность', shot: 7.75, make: () => tplExams() },
  { id: 'daily', name: 'Семь дней, семь мишек', desc: 'каждый день «где мишка», и за каждый день прилетает одна', shot: 3.95, make: () => tplDaily() },
  { id: 'letterbear', name: '1 буква = 1 мишка', desc: 'сколько букв написал, столько мишек и прилетело; под звук «Сейчас покажу как надо»', shot: 6.35, make: () => tplLetters() },
  { id: 'rematch', name: 'Реванш', desc: 'продолжение спора: десять подарков на счёт, а потом «это была разминка»; под тот же звук', shot: 8.35, make: () => tplRematch() },
  { id: 'hurry', name: 'Дари подарок, быстро', desc: 'спам капсом, в ответ мишки и NFT под бит, в конце мишка рассыпается в пыль', shot: 10.75, make: () => tplHurry() },
  { id: 'asked', name: 'Ты сам напросился', desc: 'спам «ДАЙ ПОДАРОК!», и на каждый удар летят мишки-ангелы и NFT', shot: 11.9, make: () => tplAsked() },
  { id: 'betbear', name: 'Спор на мишку', desc: 'спорят, кто спамит быстрее: подарки летят всё быстрее и быстрее', shot: 15.2, make: () => tplBet() },
  { id: 'howbear', name: 'Покажу как надо, новые мишки', desc: 'спам точками, а в ответ летят только мишки-ангелы и новые NFT-мишки', shot: 10.3, make: () => tplHowBear() },
  { id: 'spamhow', name: 'Сейчас покажу как надо', desc: 'спам точками, а в ответ очередью летят сердца, розы и мишки, сиреневый фон', shot: 9.9, make: () => tplHow() },
  { id: 'nybear', name: 'Мишку хочу', desc: 'переписка про подарок на Новый год: мишка-ангел и четыре зимних NFT, идёт снег', shot: 7.4, make: () => tplNyBear() },
  { id: 'greenmix', name: 'Мишки по буквам', desc: 'мишки-ангелы называют слово по буквам, потом быстро летят NFT, сиреневый фон', shot: 3.0, make: () => tplGreenMix() },
  { id: 'greennum', name: 'Номера по буквам', desc: 'то же с номерами: флаги-сердца с бантом под каждый удар', shot: 3.0, make: () => tplGreenNum() },
  { id: 'tripmix', name: 'Поехали, мишки и NFT', desc: 'десять подарков с подписями под слова песни, сиреневый фон', shot: 7.2, make: () => tplTripMix() },
  { id: 'tripnum', name: 'Поехали, номера', desc: 'номера в живом льду под слова песни, в конце мишка с флагом', shot: 6.3, make: () => tplTripNum() },
  { id: 'feelmix', name: 'О чувствах, мишки и NFT', desc: 'медленные мишки и голубые NFT под слова песни, сиреневый фон', shot: 5.8, make: () => tplFeelMix() },
  { id: 'feelnum', name: 'О чувствах, номера', desc: 'медленные номера в живом льду под слова песни, сиреневый фон', shot: 5.8, make: () => tplFeelNum() },
  { id: 'icewords', name: 'Только лёд', desc: 'шесть номеров в живом льду с подписями под слова песни, ровный голубой фон', shot: 5.6, make: () => tplIceWords() },
  { id: 'bearwords', name: 'Только мишка', desc: 'мишки-ангелы с подписями под слова песни, ровный голубой фон', shot: 5.6, make: () => tplBearWords() },
  { id: 'numfast', name: 'Быстрый спам номерами', desc: 'спам в ответ на спам: 31 номер за четыре секунды под бит, ровный сиреневый фон', shot: 10.1, make: () => tplNumFast() },
  { id: 'numspam', name: 'Спам номерами', desc: 'просит спам номерами, и они летят всё быстрее: лёд, сердца и мишка с флагом', shot: 8.6, make: tplNumSpam },
  { id: 'numwhy', name: 'Зачем он спамит номерами', desc: 'девять NFT-номеров с разным дизайном под ритм, надпись сверху', make: tplNumWhy },
  { id: 'numny', name: 'Номера в полночь', desc: 'отсчёт до Нового года, потом номера во льду и в снежных шарах', shot: 9.4, make: tplNumNY },
  { id: 'numoops', name: 'Номер по ошибке', desc: 'номер прислали не туда, просят вернуть, а в итоге дарят ещё четыре', shot: 8.6, make: tplNumOops },
  { id: 'smayi', name: 'Спам новыми мишками', desc: 'просит спам мишками, и они летят под бит всё быстрее', make: tplMayI },
  { id: 'sgold', name: 'Дай подарок, золото', desc: 'выпрашивает спамом, и на удары сыплются золотые NFT на чёрном', make: tplGoldRain },
  { id: 'swhy', name: 'Зачем он спамит', desc: 'девять дорогих NFT под ритм, надпись сверху и дождь конфетти', make: tplWhy },
  { id: 'slang', name: 'Случайно скинул', desc: 'просит вернуть подарок, а собеседник не понимает по-русски', make: tplLang },
  { id: 'sask', name: 'Дай подарок', desc: 'выпрашивает подарок спамом, и под бит летят мишки и NFT на чёрном фоне', make: tplAsk },
  { id: 'ssix', name: 'Шесть мишек под ритм', desc: 'шесть NFT-мишек точно на удары музыки, без текста', make: tplSix },
  { id: 'soops', name: 'Ой, случайно', desc: 'NFT прислали по ошибке, просят вернуть, в конце «Разблокировать»', make: tplOhNo },
  { id: 'gpass', name: 'Передача NFT', desc: 'вы передаёте NFT другу: окно «кому» и карточка в чате', make: tplGive },
  { id: 'gstars', name: 'Подарки за звёзды', desc: 'десять обычных подарков подряд: мишка, сердце, роза, ракета и другие', make: () => giftRow('Подарки за звёзды', ['g5868290979907241513', 'g5170145012310081615', 'g5170250947678437525', 'g5168103777563050263', 'g5170144170496491616', 'g5170314324215857265', 'g5170564780938756245', 'g5168043875654172773', 'g5170690322832818290', 'g5170521118301225164']) },
  { id: 'gnft', name: 'NFT-подарки', desc: 'шесть NFT, у каждого свой фон и узор', make: () => giftRow('NFT-подарки', ['plushpepe-22', 'astralshard-88', 'preciouspeach-88', 'swisswatch-88', 'eternalrose-22', 'lootbag-22'], { label: '-' }) },
/* /own */];
const giftTpls = window.GIFTS ? GIFTS.ready.then(L => { if (L.length) TEMPLATES.unshift(...GIFTT.filter(x => !TEMPLATES.includes(x))); }) : Promise.resolve(); // нет папки с подарками — нет и сценариев
const tplXmas = () => timed('Last Christmas', { theme: 'winter', pattern: 'lace', snow: 'dark', padB: 19, msgTime: '16:38', rightIcon: 'mic', unread: 67, caret: false }, 14.9, [DAY,
  ...gifts([['GB', 'Last Christmas 🤍', -0.06], ['US', '', 2.33], ['SE', '', 4.05], ['CA', '', 6.25], ['FR', '', 9.02], ['DE', '', 10.78], ['JP', '', 13.2]], { back: 'mist', sing: true }).map((r, i) => (i || (r[3].late = true), r))]);
const tplFresh = () => timed('Новый номер вышел', { theme: 'meadow', pattern: 'doodle', msgTime: '22:46', rightIcon: 'cam', sendFly: true }, 9.03, [DAY, [-0.49, 'text', 'me', { text: 'Привет, НОВЫЙ НОМЕР ВЫШЕЛ' }], [-0.48, 'text', 'me', { text: 'Можно мне номер пожалуйста?' }], [-0.47, 'text', '', { text: 'Ого реально' }],
  ...gifts([['KR', 'она любит', 0.24], ['US', 'B', 1.2], ['FR', 'T', 1.6], ['JP', 'S', 2], ...[['BR', 3.37], ['IT', 4.3], ['DE', 4.77], ['ES', 5.13], ['MX', 5.67]].map(([c, t]) => [c, '', t])], { back: 'leaf' }).map((r, i) => (r[3].confetti = i < 4, r)), [6.75, 'text', '', { text: 'дарю всем тут @covesms', time: '22:51', act: 0.35 }]]);
const RAIN = ['US', 'JP', 'FR', 'BR', 'IT', 'CA', 'KR', 'DE', 'MX', 'GB', 'ES', 'SE'];
/* Времена сняты с образца. Свои сообщения: время — отрыв пузыря от поля ввода (sendFly), clock — сколько секунд вместо галочек часы, pre — сколько текст виден в поле */
const SPAM = [0.05, 0.29, 0.44, 0.62, 0.805, 0.955, 1.205, 1.405], SPAMST = { 0: ['в сети', 0.19], 2: ['обновление…', 0], 3: ['в сети', -0.045] };
const tplSpam = () => timed('Это спам', { theme: 'dusk', pattern: '', wallMove: true, blur: true, msgTime: '12:56', rightIcon: 'mic', unread: 2, status: 'был(а) недавно', fontSize: 16.9, textW: 0.88, sendFly: true, statusFx: true, statusMute: '#80587c' }, 12.65, [[-0.5, 'date', '', { text: 'Сегодня', wipe: true }],
  ...SPAM.map((t, i) => [t, 'text', 'me', Object.assign({ text: 'ЭТО СПАМ АХАХ!!!', time: i > 6 ? '12:57' : '', clock: i > 6 ? 0.245 : +(SPAM[i + 1] - t - 0.04).toFixed(2) }, i ? {} : { pre: 0.1 }, SPAMST[i] ? { status: SPAMST[i][0], statusLag: SPAMST[i][1] } : {})]),
  ...[['и это ты называешь спамом малыш', 1.9, 0.23], ['Зря ты это начал', 2.36, 0.33], ['Пожалеешь ...', 3.24, 0.81], ['ПОЕХАЛИ', 3.73, 0.16], ['3', 4.4, 0.27], ['2', 4.7, 0.13], ['1', 5.01, 0.18]].map(([text, t, act]) => [t, 'text', '', { text, act }]),
  ...Array.from({ length: 26 }, (_, i) => [i ? 5.42 + (i - 1) * 0.157 : 5.22, 'nft', '', Object.assign({ country: RAIN[i % 12], line: '', back: 'berry', confetti: i === 25 }, i === 25 ? { confLen: 1.35 } : {})]),
  [10.96, 'date', '', { text: 'Сегодня', wipe: true, status: 'был(а) очень давно' }], [11.745, 'text', 'me', { text: 'Эээ за что', time: '12:58', pre: 0.115, clock: 0.525, read: false }]]);
/* Очень быстрый спам номерами: удар каждые 0,21075 с, номера по три на два удара. Карточки одного цвета — на такой скорости разноцветные мигали бы */
const RAIN2 = [...RAIN, 'FI', 'AE', 'VN', 'NO', 'TR', 'CN', 'PT', 'TH', 'ID', 'AR', 'PH', 'PL', 'IN', 'CO', 'EE', 'EG', 'LV', 'NL', 'JP'];
const tplNumFast = () => { const B = k => +(0.048 + k * 0.21075).toFixed(3), n = 31, S8 = Array.from({ length: 8 }, (_, i) => i ? B(i) : 0.05); return timed('Быстрый спам номерами', { theme: 'lilac', pattern: '', title: '@covesms', frost: true, nftK: 0.8, blur: true, msgTime: '12:56', rightIcon: 'mic', unread: 2, status: 'был(а) недавно', fontSize: 16.9, textW: 0.88, sendFly: true, statusFx: true, confetti: 'round', emptyGift: ANGEL }, 10.6, [[-0.5, 'date', '', { text: 'Сегодня', wipe: true }],
  ...S8.map((t, i) => [t, 'text', 'me', Object.assign({ text: 'ЭТО СПАМ АХАХ!!!', time: i > 6 ? '12:57' : '', clock: 0.17 }, i ? {} : { pre: 0.1 }, SPAMST[i] ? { status: SPAMST[i][0], statusLag: SPAMST[i][1] } : {})]),
  ...[['и это ты называешь спамом малыш', 9, 0.23], ['Зря ты это начал', 11, 0.3], ['Пожалеешь ...', 15, 0.7], ['ПОЕХАЛИ', 17, 0.2], ['3', 21, 0.3], ['2', 22, 0.13], ['1', 23, 0.13]].map(([text, k, act]) => [B(k), 'text', '', { text, act }]),
  ...Array.from({ length: n }, (_, i) => [B(24 + i * 2 / 3), 'nft', '', Object.assign({ country: RAIN2[i], design: 'bow', num: '-', line: '', back: 'smoke', confetti: i === n - 1 }, i === n - 1 ? { confLen: 1.35 } : {})])]); };
const tplBear = () => bears('Мишки-ангелы', { theme: 'black', pattern: 'space' });
const tplBearSun = () => bears('Мишки, жёлтый фон', { theme: 'sun', pattern: 'rings' });
const TEMPLATES = [/* own */
  { id: 'nftnum', name: 'NFT-номера', desc: 'коллекционные карточки стран: сердце, узор, модель и фон', make: tplNftNum },
  { id: 'nftown', name: 'Свои NFT-подарки', desc: 'загрузите картинки подарков, карточки и фон соберутся сами', make: tplNftOwn },
  { id: 'solo', name: 'Крупным планом, сердца', desc: 'одна большая карточка на чёрно-белом фоне, номера сменяются на месте', make: tplSolo },
  { id: 'soloice', name: 'Крупным планом, лёд', desc: 'то же, но глыбы льда на ледяном фоне', make: tplSoloIce },
  { id: 'dream', name: 'Ты приснился мне', desc: 'сообщение и шесть сердец', make: tplDream },
  { id: 'dreamice', name: 'Ты приснился мне, лёд', desc: 'то же, но номера в живом льду: глыба и флаг двигаются', make: tplDreamIce },
  { id: 'xmas', name: 'Last Christmas', desc: 'семь сердец со снегом на светлом фоне', make: tplXmas },
  { id: 'fresh', name: 'Новый номер вышел', desc: 'просит номер, а прилетает сразу девять', make: tplFresh },
  { id: 'spamwar', name: 'Это спам', desc: 'спам в ответ на спам: номера сыплются, чат очищен', make: tplSpam },
  { id: 'pink', name: 'Розовый чат', desc: 'просит номер, ему отказывают, а потом дарят', make: tplPink },
  { id: 'code', name: 'Код от номера', desc: 'набирают +81, код не подходит, @covesms присылает верный', make: tplCode },
  { id: 'codeice', name: 'Код от номера, лёд', desc: 'то же в ледяном стиле, Финляндия +358', make: tplCodeIce },
  { id: 'bear', name: 'Мишки-ангелы', desc: 'мишка с крыльями и звездой, четыре страны, чёрный фон', make: tplBear },
  { id: 'bearsun', name: 'Мишки, тёплый фон', desc: 'те же мишки на тёплом фоне с сердцами', make: tplBearSun },
  { id: 'pass', name: 'Шесть сердец', desc: 'шесть стран без текста, чёрный чат', make: tplPass },
  { id: 'box', name: 'Двенадцать сердец', desc: 'двенадцать стран под песню, под каждой строчка', make: tplBox },
  { id: 'want', name: 'Хочу номер', desc: 'шесть сердец быстро, короткие строчки', make: tplWant },
  { id: 'glass', name: 'Четыре сердца', desc: 'падает снег, спокойный ритм, под каждым строчка', make: tplGlass },
  { id: 'please', name: 'Подари номерок', desc: 'шесть сердец очень быстро, короткие строчки', make: tplPlease },
  { id: 'sms', name: 'Незнакомый номер', desc: 'пять сердец, строчки с эмодзи', make: tplSms },
  { id: 'ice', name: 'Номера во льду', desc: 'Япония +81 и ещё три номера в глыбах льда', make: tplIce },
  { id: 'cash', name: 'Три дорогих номера', desc: 'США, ОАЭ и Япония, спокойный ритм', make: tplCash },
  { id: 'toast', name: 'Десять стран для неё', desc: 'десять флагов-сердец под звук', make: tplToast },
  { id: 'snowtwo', name: 'Подарили друг другу', desc: 'снег, два номера: вам и от вас', make: tplSnowTwo },
  { id: 'winter', name: 'Last Christmas с номерами', desc: 'падает снег, шесть стран под звук', make: tplWinter },
  { id: 'love', name: 'Номера с любовью', desc: 'шесть флагов-сердец быстро под звук', make: tplLove },
  { id: 'repeat', name: 'Номера на повторе', desc: 'десять стран подряд', make: tplRepeat },
  { id: 'party', name: 'Вокруг света за ночь', desc: 'восемь стран под звук', make: tplParty },
  { id: 'wrong', name: 'Не так понял', desc: 'шутка: попросил номер, а получил 101', make: tplWrong },
  { id: 'yours', name: 'Какая страна твоя', desc: 'четыре страны: выбирай, какая про тебя', make: tplYours },
  { id: 'hearts', name: 'Сердца под песню', desc: 'флаг-сердце перевязывают лентой, под номером строчка', make: tplHearts },
  { id: 'lines', name: 'Номера под песню', desc: 'номера один за другим, под каждым строчка, кадр TikTok', make: tplLines },
  { id: 'advice', two: 1, name: 'Совет или номер', desc: 'выбрал совет, а совет был «бери номер»', make: tplAdvice },
  { id: 'left', two: 1, name: 'Самый левый', desc: 'три страны на выбор, передумал в последний момент', make: tplLeft },
  { id: 'command', two: 1, name: 'Тайная команда', desc: 'пишешь /номер, и @covesms сам не понимает, что дарит', make: tplCommand },
  { id: 'five', two: 1, name: '5 секунд на выбор', desc: 'обратный отсчёт, паника, сообщения рассыпаются в пыль', make: tplFive },
  { id: 'oops', two: 1, name: 'Не тому отправил', desc: 'просит вернуть номер, а в конце «Разблокировать»', make: tplOops },
  { id: 'tree', name: 'Номер под ёлкой', desc: 'тёплая тема, кадр 3:4 → номера Беларуси и Грузии', make: () => tplTree() },
  { id: 'country', name: 'Выбери страну', desc: 'лавандовая тема, квадрат → три страны на выбор → номер Узбекистана', make: () => tplCountry() },
  { id: 'pick', name: 'Не ошибись с выбором', desc: 'флаги 🇰🇬 🇧🇾 🇹🇯 → выбор Беларуси → сверху «подарил +375»', make: () => tplPick() },
  { id: 'num', name: 'NFT-номер в подарок', desc: '@covesms пишет → дарит номер США → уведомление сверху', make: () => tplNum() },
  { id: 'cove', name: '@covesms пишет', desc: '@covesms пишет первым → выбор номера +1 / +49 / +44 → сверху «подарил +1»', make: () => tplCove() },
  { id: 'usa', name: '20 аккаунтов США', desc: 'друг спрашивает → ответ @covesms → сверху «подарили +1 2013 года»', make: () => tplUsa() },
  { id: 'nft', name: 'Выбор подарка и NFT', desc: 'плитки «выбирай» → коллекционный подарок → уведомление +1', make: () => demo() },
/* /own */];
const SONGBTN = '<button class="btn w" data-act="songText">Вставить весь текст сразу</button>';
/* ролик с одним подарком или номером («+JP»): его показывают вход, афиша и первый запуск, когда готовых сценариев в студии нет */
const TONES = { red: 'ruby', pink: 'tonePink', warm: 'amber', green: 'toneGreen', cyan: 'lagoon', blue: 'toneBlue', violet: 'toneViolet', mono: 'black' };
function single(id) {
  const n = id[0] === '+', f = n && window.FLAGS.list.find(x => x.code === id.slice(1)), g = n ? null : window.GIFTS?.get?.(id); if (!f && !g) return null; const hue = g && g.c ? hueName(hsvOf([g.c[0], g.c[1]])) : 'blue', theme = TONES[hue];
  const p = timed(g ? g.name : f.name, Object.assign({}, FLYUI, { title: '@covesms', theme, pattern: theme === 'black' ? 'space' : 'doodle', msgTime: '', glide: false, slide: 0.3 }), 3.6, [DAY, n ? numc(0.15, f.code, { design: 'gift', back: 'skyb' }) : gnft(0.15, id)]);
  p.silent = true; p.music = null; return p;
}
function blank() { const p = demo(); p.name = 'Новый ролик'; p.items = []; return p; }

let P, pid, sel = null, undo = [], redo = [], mk = null, PL;
const appEl = $('app'); let sheet = ''; // открытый поверх вкладки лист: item — сообщение, look — раздел «Вида»
let lt = 'script', look = '', q = '', t = 0, playing = false, lastTs = 0, exporting = null; // lt — что в левой панели, look — открытый раздел «Вида»

/* ---------- хранилище ---------- */
const LS = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { } }
};
const index = () => LS.get('cs.index') || [];
let saveT = 0;
function save(fast) {
  clearTimeout(saveT);
  const go = () => {
    const ok = LS.set('cs.p.' + pid, P);
    const ix = index().filter(x => x.id !== pid); ix.unshift({ id: pid, name: P.name, at: Date.now(), n: P.items.length });
    LS.set('cs.index', ix); LS.set('cs.last', pid);
    $('saved').textContent = ok ? 'сохранено' : 'не сохраняется'; if (window.COVE_BOT) window.COVE_BOT.now = now();
  };
  if (fast) go(); else { $('saved').textContent = 'сохраняем…'; saveT = setTimeout(go, 400); }
}
function plural(n, a, b, c) { n = Math.abs(n) % 100; const d = n % 10; if (n > 10 && n < 20) return c; if (d > 1 && d < 5) return b; if (d === 1) return a; return c; }
// что сейчас собирают: сценарий, подарки и что поменялось — бот покажет это хозяину. Тексты сообщений и фото наружу не уходят: мостик только видит, что они стали другими
const what = i => { const k = kindOf(i), n = KINDS[k] || 'Сообщение', g = k === 'nft' && i.gift && window.GIFTS?.list?.find(x => x.id === i.gift); return k === 'num' ? n + ': ' + (flagOf(i.country)?.name || i.country || '') : g ? n + ': ' + g.name : n; };
const now = () => { const { theme, format, frame, pattern, snow, bgWas, bgAuto, ...c } = P.chat; return { tpl: P.tpl || '', gifts: [...new Set(P.items.map(i => i.gift).filter(Boolean))], pid, items: P.items.map(i => [i.id, what(i), i.text || '', JSON.stringify(i)]), theme: C.THEMES[theme]?.n || 'Свой фон', size: FR[fmtKey()][2], names: P.people.map(x => x.name).join('\n'), faces: P.people.map(x => x.avatar || '').join('\n'), music: P.music?.preset || P.music?.id || '', set: JSON.stringify(c) }; };
const note = (k, v) => window.COVE_BOT?.log?.(k, v);
function openProject(id, data) {
  stop(); const was = pid;
  pid = id; P = data || LS.get('cs.p.' + id) || demo();
  fix(P); window.GIFTS?.need(P);
  undo = []; redo = []; mk = null; t = 0; sel = first(); runIds.clear(); listRun.clear(); if (zoomWas) { PPS = zoomWas; zoomWas = 0; }
  sheetOff(); save(true); all(); $('tscroll').scrollLeft = 0; if (was) note(data ? 'new' : 'open', P.tpl || '');
}
// у некоторых тем свой узор и снег: ставим вместе с темой, а при смене темы убираем
function setTheme(c, id) {
  const was = C.THEMES[c.theme] || {}, T = C.THEMES[id] || {};
  if (T.pat) { c.pattern = T.pat; c.snow = !!T.snow; } else if (was.pat && c.pattern === was.pat) { c.pattern = ''; c.snow = false; }
  c.theme = id;
}
/* Фон под номер: у этих дизайнов есть свой похожий фон. Работает, когда все номера в ролике одного дизайна; свой фон, выбранный руками, не трогаем. */
const MATCH = { ice: 'iceberg', globe: 'winter', holo: 'opal', bow: 'love', angel: 'sun', angelheart: 'sun', mammoth: 'winter' };
const nums = (p = P) => p.items.filter(i => i.kind === 'nft' && /^num:/.test(i.art || ''));
function matchBg() {
  const c = P.chat; if (c.matchBg === false || c.wallImage) return;
  const D = new Set(nums().map(i => i.design || 'strip')), want = D.size === 1 ? C.themeOf(MATCH[[...D][0]]) : '';
  if (want && C.THEMES[want]) { if (c.theme === want) return; if (!c.bgWas || c.theme !== c.bgAuto) c.bgWas = { theme: c.theme, pattern: c.pattern, snow: c.snow }; setTheme(c, want); c.bgAuto = want; }
  else if (c.bgWas) { if (c.theme === c.bgAuto) Object.assign(c, c.bgWas); delete c.bgWas; delete c.bgAuto; }
}
function fix(p) {
  const d = demo();
  if (!(p.v >= 2)) { p.chat = p.chat || {}; p.chat.statusBar = false; p.chat.dots = false; p.chat.appear = 'slide'; p.v = 2; }
  if (!(p.v >= 4)) { if (p.chat && (+p.chat.fontSize || 16) >= 16) p.chat.fontSize = 14.5; p.v = 4; }
  if (!(p.v >= 5)) { (p.items || []).forEach(i => { if (i.kind === 'nft' && i.art === 'num:strip' && (i.open ?? 'box') === 'box') i.open = ''; }); p.v = 5; } // номер страны сразу с флагом, без коробки
  if (!(p.v >= 6)) { (p.items || []).forEach(i => { if (i) delete i.win; }); p.v = 6; } // подарок просто лежит в чате, окошко само не открывается
  p.chat = Object.assign({}, d.chat, p.chat || {});
  p.chat.custom = Object.assign({}, d.chat.custom, p.chat.custom || {});
  p.chat.theme = C.themeOf(p.chat.theme);
  if (!p.people?.length) p.people = d.people;
  if (!p.people.some(x => x.me)) p.people[0].me = true;
  p.people.forEach(x => { if (!x.avatar && /covesms/i.test(x.name || '')) x.avatar = 'builtin:covesms'; });
  p.items = (p.items || []).filter(Boolean);
  p.items.forEach(i => { if (i.design && !C.DESIGNS[i.design]) i.design = 'ice'; }); // убранные дизайны
}

/* ---------- изменения и история ---------- */
function change(fn, merge, opt) {
  if (!merge || merge !== mk) { undo.push(JSON.stringify(P)); if (undo.length > 150) undo.shift(); }
  mk = merge || null; redo = [];
  fn(); save();
  refresh(opt || (merge ? 'soft' : 'all'));
}
function hist(from, to) {
  if (!from.length) return;
  to.push(JSON.stringify(P)); P = JSON.parse(from.pop()); mk = null;
  if (!cur()) { sel = first(); if (!sel && sheet === 'item') sheetOff(); }
  save(); all(); toast(from === undo ? 'Отменено' : 'Возвращено');
}
const cur = () => P.items.find(i => i.id === sel), first = () => mob() ? null : (P.items.find(i => i.kind !== 'date') || P.items[0])?.id || null; // на телефоне без выбора: рамка на кадре мешает смотреть
const pp = id => P.people.find(p => p.id === id);
const meP = () => P.people.find(p => p.me) || P.people[0];

/* ---------- медиа (IndexedDB) ---------- */
const MEDIA = new Map();
let DB = null;
function idb() {
  if (DB) return DB;
  DB = new Promise((res, rej) => { try { const r = indexedDB.open('cove-studio', 1); r.onupgradeneeded = () => r.result.createObjectStore('files', { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } });
  return DB;
}
async function dbDo(mode, fn) { try { const d = await idb(); return await new Promise((res, rej) => { const tx = d.transaction('files', mode); const r = fn(tx.objectStore('files')); tx.oncomplete = () => res(r && r.result); tx.onerror = () => rej(tx.error); }); } catch (e) { return null; } }
function mediaFromRec(rec) {
  const url = URL.createObjectURL(rec.blob);
  const kind = rec.type.startsWith('image') ? 'img' : rec.type.startsWith('video') ? 'video' : 'audio';
  const m = { id: rec.id, name: rec.name, type: rec.type, kind, url, el: null, w: 0, h: 0, dur: 0, ready: false };
  if (kind === 'img') { const im = new Image(); im.onload = () => { m.w = im.naturalWidth; m.h = im.naturalHeight; m.ready = true; draw(); }; im.src = url; m.el = im; }
  else {
    const el = document.createElement(kind); el.preload = 'auto'; el.playsInline = true; el.setAttribute('playsinline', ''); el.crossOrigin = 'anonymous';
    if (kind === 'video') el.muted = true;
    el.onloadedmetadata = () => { m.dur = isFinite(el.duration) ? el.duration : 0; m.w = el.videoWidth || 0; m.h = el.videoHeight || 0; m.ready = true; draw(); };
    el.onloadeddata = () => draw(); el.onseeked = () => draw();
    el.src = url; m.el = el;
  }
  MEDIA.set(m.id, m); return m;
}
async function addFiles(files) {
  const out = [];
  for (const f of files) {
    if (!/^(image|video|audio)\//.test(f.type)) { toast('Этот файл не подходит: нужны фото, видео или аудио'); continue; }
    const rec = { id: uid('m'), name: f.name, type: f.type, blob: f };
    await dbDo('readwrite', s => s.put(rec));
    const m = mediaFromRec(rec);
    await new Promise(r => { if (m.ready) return r(); const iv = setInterval(() => { if (m.ready) { clearInterval(iv); r(); } }, 50); setTimeout(() => { clearInterval(iv); r(); }, 4000); });
    out.push(m);
  }
  if (lt === 'people') renderLeft();
  return out;
}
function mediaFromUrl(id, name, type, url) {
  const m = { id, name, type, kind: 'img', url, el: new Image(), w: 0, h: 0, dur: 0, ready: false, builtin: true };
  m.el.onload = () => { m.w = m.el.naturalWidth; m.h = m.el.naturalHeight; m.ready = true; if (!P) return; draw(); if (lt === 'people') renderLeft(); renderTl(); };
  m.el.src = url; MEDIA.set(id, m); return m;
}
window.FLAGS.onready(() => { if (P) { draw(); queueDesigns(); } });
mediaFromUrl('builtin:covesms', 'covesms.jpg', 'image/jpeg', 'covesms.jpg');
{ // аватар-мишка рисуется прямо здесь, отдельной картинки нет
  const c = document.createElement('canvas'); c.width = c.height = 240; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 240); g.addColorStop(0, '#3a3a40'); g.addColorStop(1, '#17171a'); x.fillStyle = g; x.fillRect(0, 0, 240, 240);
  x.translate(120, 166); x.scale(2.05, 2.05); window.BEAR.star(x, { a: 1.6, t: 0 }); mediaFromUrl('builtin:bear', 'Мишка', 'image/png', c.toDataURL('image/png'));
}
const M = id => { const m = !id ? null : /^gift:/.test(id) ? window.GIFTS?.media(id.slice(5)) : MEDIA.get(id); return m && m.ready ? m : null; }; // 'gift:<id>' — подарок вместо фото
/* Подарки с родной анимацией: пока она едет, на месте подарка стоит картинка; играть и записывать начинаем, когда всё на месте */
const cold = () => !!window.GIFTS && P.items.some(i => i.gift && !GIFTS.has(i.gift)), giftFace = () => P.people.some(p => /^gift:/.test(p.avatar || ''));
let giftQ = 0, giftWait = null, faces = '';
if (window.GIFTS) GIFTS.onload = () => { cancelAnimationFrame(giftQ); giftQ = requestAnimationFrame(() => { if (!P || !(giftFace() || P.items.some(i => i.gift))) return; if (!playing) draw(); const f = P.people.map(p => M(p.avatar) ? p.avatar : '').join(); if (f !== faces) { faces = f; if (giftFace()) { renderTl(); renderLeft(); renderRight(); } } }); };

/* ---------- звук ---------- */
let AC = null, master = null, recDest = null, muted = LS.get('cs.muted') || false;
function audio() {
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.connect(AC.destination); recDest = AC.createMediaStreamDestination(); master.connect(recDest); } catch (e) { AC = null; } }
  try { if (navigator.audioSession) navigator.audioSession.type = muted && !exporting ? 'auto' : 'playback'; } catch (e) { } // iPhone: звук студии слышен и в беззвучном режиме
  if (AC && AC.state !== 'running' && AC.state !== 'closed') AC.resume().catch(() => { }); // после звонка или сворачивания iPhone ставит звук на паузу: 'interrupted'
  if (master) master.gain.value = muted && !exporting ? 0 : 1;
  return AC;
}
function route(el) { if (!AC || el._r) return; try { AC.createMediaElementSource(el).connect(master); el._r = 1; } catch (e) { } }
/* Свой файл со звуком iPhone включает только прямо по нажатию. Поэтому по кнопке «Играть» «открываем» все такие файлы сразу, дальше ролик запускает их сам в нужный момент */
function unlock() {
  const L = mediaList().filter(e => e.it.kind === 'voice' || ['video', 'circle'].includes(e.it.kind) && e.it.sound).map(e => MEDIA.get(e.it.media));
  if (P.music && !P.music.preset) L.push(MEDIA.get(P.music.id));
  for (const m of L) { const el = m && m.el; if (!el || !el.play || el._u || !el.paused) continue; el._u = 1; el.muted = false; try { const p = el.play(); el.pause(); if (p) p.catch(() => { }); } catch (e) { } }
}
// музыку добавили — значит, видео нужно со звуком, даже если сценарий был «без звука»
const loud = () => { if (!isSilent()) return false; P.silent = false; return true; };
let NOISE = null;
function noiseBuf() { if (!NOISE) { const n = AC.sampleRate; NOISE = AC.createBuffer(1, n, n); const d = NOISE.getChannelData(0); let x = 7; for (let i = 0; i < n; i++) { x = (x * 16807) % 2147483647; d[i] = x / 1073741823.5 - 1; } } return NOISE; }
/* sfx: все звуки синтезируются, файлов нет. at — задержка в секундах, k — сила 0..1, pan — -1..1 */
function blip(kind, at = 0, k = 1, pan = 0) {
  if (!AC || P.chat.sfx === false) return;
  // обычные звуки сообщений — из sfx.js
  const map = { in: P.chat.sndIn || 'msg', out: 'sent', notify: 'notify', msg: 'msg', sent: 'sent', soft: 'soft', pop2: 'pop' };
  if (window.SFX && map[kind] && SFX.kinds.some(x => x.id === map[kind])) { try { SFX.play(AC, master, map[kind], AC.currentTime + at, (+P.chat.sfxVol || 60) / 100 * k); } catch (e) { } return; }
  const t0 = AC.currentTime + at, V = (+P.chat.sfxVol || 60) / 100 * 0.22 * k;
  let out = master;
  if (pan && AC.createStereoPanner) { out = AC.createStereoPanner(); out.pan.value = pan; out.connect(master); }
  const env = (g, s, a, len, v) => { g.gain.setValueAtTime(0.0001, s); g.gain.linearRampToValueAtTime(v, s + a); g.gain.exponentialRampToValueAtTime(0.0001, s + len); };
  const tone = (f1, f2, d, len, type, v = 1) => { const s = t0 + d, o = AC.createOscillator(), g = AC.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f1, s); o.frequency.exponentialRampToValueAtTime(f2, s + len * 0.6); env(g, s, 0.008, len, V * v); o.connect(g); g.connect(out); o.start(s); o.stop(s + len + 0.03); };
  const bell = (f, d, len, v = 1) => { tone(f, f, d, len, 'sine', v); tone(f * 2.76, f * 2.76, d, len * 0.45, 'sine', v * 0.25); tone(f * 5.4, f * 5.4, d, len * 0.2, 'sine', v * 0.08); };
  const noise = (d, len, type, f1, f2, q, v = 1, a = 0.005) => { const s = t0 + d, src = AC.createBufferSource(), fl = AC.createBiquadFilter(), g = AC.createGain(); src.buffer = noiseBuf(); src.loop = true; fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f1, s); fl.frequency.exponentialRampToValueAtTime(f2, s + len); env(g, s, a, len, V * v); src.connect(fl); fl.connect(g); g.connect(out); src.start(s, Math.random()); src.stop(s + len + 0.03); };
  switch (kind) {
    case 'in': tone(880, 1320, 0, 0.12); tone(1320, 1500, 0.07, 0.12); break;
    case 'out': tone(700, 380, 0, 0.16, 'triangle'); noise(0, 0.08, 'bandpass', 2500, 1200, 1, 0.35); break;
    case 'notify': bell(1318.5, 0, 0.55, 0.9); bell(1975.5, 0.11, 0.8, 0.8); tone(180, 90, 0, 0.12, 'sine', 0.5); break; // E6 → B6, свой звонок
    case 'whoosh': noise(0, 0.42, 'bandpass', 350, 3200, 1.4, 0.9, 0.18); tone(520, 1040, 0.08, 0.25, 'sine', 0.35); break;
    case 'rise': noise(0, 0.5, 'bandpass', 300, 5000, 2, 0.8, 0.4); break;
    case 'tick': noise(0, 0.05, 'highpass', 2600, 1800, 0.8, 0.9); tone(330, 260, 0, 0.05, 'triangle', 0.6); break;
    case 'pop': noise(0, 0.16, 'lowpass', 4000, 300, 0.7, 1.3); tone(170, 55, 0, 0.22, 'sine', 1.4); break;
    case 'chime': [1046.5, 1318.5, 1568, 2093].forEach((f, i) => bell(f, 0.05 + i * 0.085, 0.9 - i * 0.1, 0.85)); break; // C6 E6 G6 C7
    case 'sparkle': { let x = 13; for (let i = 0; i < 9; i++) { x = (x * 48271) % 2147483647; const r = x / 2147483647; bell(2400 + r * 2600, 0.15 + i * 0.09 + r * 0.05, 0.25, 0.22); } break; }
    case 'crackle': { let x = 91; for (let i = 0; i < 26; i++) { x = (x * 48271) % 2147483647; const r = x / 2147483647; noise(r * 1.3 + i * 0.012, 0.03, 'bandpass', 3000 + r * 4000, 2500, 3, 0.45 * (1 - i / 30), 0.002); } break; }
  }
}
/* что и когда звучит: [время, звук, сила, панорама] */
function cues(e) {
  const it = e.it, o = e.win && it.sound !== false ? [...(it.btn && it.btn !== '-' && !P.chat.noBtn ? [[e.win.tap, 'tick', 0.45]] : []), [e.win.open, 'whoosh', 0.4]] : [];
  if (it.kind === 'login') return it.sound === false ? o : C.LOGIN.cues(it, e.show);
  if (it.kind === 'notify') { const s = it.sound ?? 'notify'; if (s) o.push([e.show, s]); return o; }
  if (it.kind === 'flag' || it.kind === 'nft') {
    if (it.sound === false) return o;
    if (!it.giftFx) { o.push([e.show, e.me ? 'out' : 'in']); return o; } // обычный звук сообщения
    const open = it.open ?? 'box';
    if (open !== 'big') o.push([e.show, 'whoosh', 0.8]);
    if (open === 'box') { for (let x = 0.5, i = 0; x < 1.36; x += 0.085, i++) o.push([e.show + x, 'tick', 0.25 + 0.75 * ((x - 0.5) / 0.86), i % 2 ? 0.25 : -0.25]); o.push([e.reveal, 'pop']); }
    if (open === 'rays') o.push([e.show + 0.02, 'rise', 0.8]);
    if (open === 'big') o.push([e.show, 'pop']);
    o.push([e.reveal, 'chime'], [e.reveal, 'sparkle']);
    if (it.confetti !== false) o.push([e.reveal + 0.05, 'crackle', 1, -0.7], [e.reveal + 0.12, 'crackle', 1, 0.7]);
    return o;
  }
  if (e.sys) return o;
  o.push([e.show, e.me ? 'out' : 'in']);
  return o;
}

/* ---------- холст ---------- */
const cv = $('cv'), ctx = cv.getContext('2d'), isBig = () => $('stage').classList.contains('big');
let seeking = false; // палец на полосе перемотки
// пропорции кадра: 9:16, 16:9 (ПК), 1:1, 4:5
function aspect() { const f = (P && C.FORMATS[P.chat.format]) || C.FORMATS.vertical; const g = (a, b) => b ? g(b, a % b) : a, d = g(f[0], f[1]); return [f[0] / d, f[1] / d]; }
function fmtKey() { const c = P.chat; return C.FORMATS[c.format] && c.format !== 'vertical' ? c.format : c.frame === 'tiktok' ? 'tiktok' : 'vertical'; }
function exportSize(base) { const [aw, ah] = aspect(); const s = base / Math.min(aw, ah); return [Math.round(aw * s / 2) * 2, Math.round(ah * s / 2) * 2]; }
let lastAspect = '';
/* Ролик занимает всё место. Круглые кнопки стоят справа от него; если рядом не помещаются (широкий кадр) — строкой под ним. */
function sizeCanvas() {
  const st = $('stage'), box = $('cwrap'), W0 = box.clientWidth, H0 = box.clientHeight;
  if (!W0 || !H0) return;
  // размер холста ровно в пикселях экрана — без растяжения, текст чёткий.
  // Но не больше 2× и не больше кадра экспорта (1080×1920): на 3× экранах (iPhone) это в 2,25 раза меньше пикселей
  // на кадр, а на глаз разницы почти нет.
  const sdpr = window.devicePixelRatio || 1, dpr = Math.min(2, sdpr);
  const [aw, ah] = aspect(), fit = (w, h) => Math.min(w / aw, h / ah);
  const side = fit(W0 - 108, H0), below = fit(W0, H0 - 52), row = !isBig() && below > side; st.classList.toggle('fabrow', row);
  const ok = v => Math.abs(v - Math.round(v)) < 1e-4, good = k => ok(k * aw * dpr) && ok(k * ah * dpr);
  const k0 = Math.max(1, Math.floor(isBig() ? fit(W0, H0) : row ? below : side));
  let k = k0; while (k > k0 * 0.9 && !good(k)) k--; if (!good(k)) k = k0;
  cv.style.width = k * aw + 'px'; cv.style.height = k * ah + 'px';
  let W = Math.round(k * aw * dpr), H = Math.round(k * ah * dpr);
  const big = Math.max(W, H); if (big > 1920) { W = Math.round(W * 1920 / big); H = Math.round(H * 1920 / big); }
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  cv.style.position = 'relative'; cv.style.left = cv.style.top = '0px';
  const r = cv.getBoundingClientRect();
  cv.style.left = (Math.round(r.left * sdpr) - r.left * sdpr) / sdpr + 'px';
  cv.style.top = (Math.round(r.top * sdpr) - r.top * sdpr) / sdpr + 'px';
  draw();
}
(function watchDpr() { try { matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener('change', () => { sizeCanvas(); watchDpr(); }, { once: true }); } catch (e) { } })();
let LAST = null, BEAT = null;
const overQ = () => LAST && P.over && M(P.over.id) ? C.overRect(P, LAST.S, M(P.over.id)) : null;
function overHandle() {
  const q = overQ(); if (!q) return; const k = cv.width / cv.clientWidth || 1;
  ctx.save(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5 * k; ctx.setLineDash([6 * k, 4 * k]); ctx.strokeRect(q.x, q.y, q.w, q.h); ctx.setLineDash([]);
  ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 5 * k; ctx.beginPath(); ctx.arc(q.x + q.w, q.y + q.h, 9 * k, 0, 7); ctx.fill(); ctx.restore();
}
function draw() {
  if (!P) return;
  if (!PL) PL = C.plan(P);
  if (exporting) return;
  const asp = aspect().join(':'); if (asp !== lastAspect) { lastAspect = asp; sizeCanvas(); return; }
  LAST = C.render(ctx, P, t, { media: M, plan: PL, sel, showSel: !playing && !BEAT });
  cv.style.touchAction = P.over ? 'none' : '';
  if (P.over && !playing && !BEAT) overHandle();
  if (safe && aspect()[0] === 9) safeZones();
  clockUi();
}
// время и курсор дорожек: трогаем DOM, только когда значение изменилось; курсор двигаем transform'ом (без перерасчёта раскладки)
let clockTxt = '', headX = null;
const clk = (s, d) => { s = Math.max(0, s); const q = Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'); return d ? q + '.' + Math.floor(s * 10 % 10) : q; };
function clockUi() {
  const d = !mob(), a = clk(t, d), b = clk(PL.total, d), s = a + b;
  if (s !== clockTxt) { clockTxt = s; $('clock').innerHTML = `<b>${a}</b> / ${b}`; if (isBig()) $('bClock').textContent = a + ' / ' + b; }
  if (isBig() && !seeking) $('bSeek').value = Math.round(t / PL.total * 1000);
  const x = Math.round(t * pps() * 4) / 4; if (x !== headX) { headX = x; $('head').style.transform = `translateX(${x}px)`; }
}
const PLAY = '<path d="M7.5 4.8v14.4L19.5 12z"/>', PAUSE = '<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/>';
function playUi() { document.querySelectorAll('[data-play]').forEach(b => { b.firstElementChild.innerHTML = playing ? PAUSE : PLAY; b.setAttribute('aria-label', playing ? 'Пауза' : 'Играть'); }); }
/* ---------- воспроизведение ---------- */
/* видео поверх чата играет с самого начала ролика — для звука и кадров это обычное видео */
function mediaList() {
  const m = P.over && MEDIA.get(P.over.id); if (!m || m.kind !== 'video') return PL.list;
  return [...PL.list, { show: 0, len: m.dur || 0, it: { kind: 'video', media: m.id, sound: P.over.sound !== false } }];
}
function syncMedia() {
  for (const e of mediaList()) {
    const it = e.it;
    if (!['video', 'voice', 'circle'].includes(it.kind)) continue;
    const m = it.media && MEDIA.get(it.media);
    if (!m || m.kind === 'img' || !m.el) continue;
    const el = m.el, local = t - e.show;
    const len = it.kind === 'video' ? (m.dur || 0) : Math.min(e.len, m.dur || e.len);
    const active = local >= 0 && local < len;
    const sound = it.kind === 'voice' || it.sound;
    if (m.kind === 'video') el.muted = !sound;
    if (active && playing) {
      if (sound) route(el);
      if (el.paused) { try { el.currentTime = local; } catch (er) { } el.play().catch(() => { }); }
      else if (Math.abs(el.currentTime - local) > 0.3) { try { el.currentTime = local; } catch (er) { } }
    } else {
      if (!el.paused) el.pause();
      if (m.kind === 'video' && local >= 0) { const want = Math.min(local, Math.max(0, (m.dur || 0) - 0.05)); if (Math.abs(el.currentTime - want) > 0.06) { try { el.currentTime = want; } catch (er) { } } }
      else if (m.kind === 'video' && local < 0 && el.currentTime > 0.05) { try { el.currentTime = 0; } catch (er) { } }
    }
  }
  syncMusic();
  const mu = P.music && !P.music.preset && MEDIA.get(P.music.id);
  if (mu && mu.el) {
    const el = mu.el, local = t + (+P.music.off || 0);
    el.volume = musVol(); if (mu.kind === 'video') el.muted = false; // музыка из видеофайла: элемент создаётся без звука
    if (playing && local < (mu.dur || 0)) {
      route(el);
      if (el.paused) { try { el.currentTime = local; } catch (er) { } el.play().catch(() => { }); }
      else if (Math.abs(el.currentTime - local) > 0.3) { try { el.currentTime = local; } catch (er) { } }
    } else if (!el.paused) el.pause();
  }
}
/* громкость музыки с плавным затуханием в конце ролика */
function musVol() {
  const v = clamp((+(P.music?.vol ?? 70)) / 100, 0, 1);
  if (P.chat.fadeOut === false || !PL) return v;
  return v * clamp((PL.total - t) / 1.4, 0, 1);
}
let MUS = null;
function syncMusic() {
  const m = P.music, on = !!(m && m.preset && window.MUSIC && playing && AC);
  if (!on) { if (MUS) { MUS.h.stop(); MUS = null; } return; }
  const pos = t + (+m.off || 0);
  if (MUS && (MUS.id !== m.preset || Math.abs(MUS.h.position() - pos) > 0.5)) { MUS.h.stop(); MUS = null; }
  if (!MUS) { try { MUS = { id: m.preset, h: MUSIC.start(AC, master, m.preset, pos, musVol()) }; } catch (e) { MUS = null; } }
  else MUS.h.setVolume(musVol());
}
const presetName = id => (window.MUSIC?.presets.find(x => x.id === id) || {}).name || 'Музыка';
let CUES = null, cuesPL = null;
function events(a, b) {
  if (b <= a) return;
  if (cuesPL !== PL) { cuesPL = PL; CUES = PL.list.flatMap(cues); } // список звуков считаем один раз на план
  for (const c of CUES) if (c[0] > a && c[0] <= b) blip(c[1], 0, c[2] ?? 1, c[3] || 0);
}
/* звук на телефоне включается с задержкой: подтягиваем ролик к нему, чтобы подарки были на ударах и при просмотре */
function lag(dt) {
  const m = P.music && !P.music.preset && MEDIA.get(P.music.id), o = !m && P.over && MEDIA.get(P.over.id), el = (m || o)?.el; if (exporting || !el || el.paused || el.seeking || !(el.currentTime > 0)) return 0;
  const d = el.currentTime - (m ? +P.music.off || 0 : 0) - t; return Math.abs(d) < 0.02 || Math.abs(d) > 0.3 ? 0 : clamp(d, -dt * 0.4, dt * 0.4);
}
let raf = 0;
function tick(ts) {
  if (!playing) return;
  const dt = lastTs ? Math.min(exporting ? 0.3 : 0.1, (ts - lastTs) / 1000) : 0; lastTs = ts;
  const a = t; t = Math.min(PL.total, t + dt + lag(dt));
  events(a, t); syncMedia();
  if (exporting) {
    C.render(exporting.ctx, P, t, { media: M, plan: PL });
    const X = exporting, fi = Math.floor(t * X.fps);
    if (X.track && fi !== X.fi) { X.fi = fi; try { X.track.requestFrame(); } catch (e) { } }
    if ((X.n = (X.n || 0) + 1) % 2) { ctx.imageSmoothingQuality = 'high'; ctx.drawImage(exporting.cv, 0, 0, cv.width, cv.height); }
    const k = t / PL.total; const bar = $('expBar'); if (bar) bar.style.width = (k * 100).toFixed(1) + '%';
    const lab = $('expLab'); if (lab) lab.textContent = 'Записываем… ' + fmt(t) + ' из ' + fmt(PL.total);
    clockUi();
  } else draw();
  followHead();
  if (t >= PL.total) { if (!exporting && P.chat.loop && window.BEST) t = 0; else { if (exporting) finishExport(); stop(); return; } } // «по кругу»: ролик играет, пока его не остановят
  raf = requestAnimationFrame(tick);
}
function play() {
  if (!P.items.length) { toast('Сначала добавьте сообщение'); return; }
  audio(); if (!PL) PL = C.plan(P); unlock();
  if (cold()) { // ждём анимацию недолго: без сети ролик всё равно пойдёт, с картинкой
    if (giftWait) return; const w = giftWait = {}, say = setTimeout(() => giftWait === w && toast('Загружаем подарок…'), 500);
    return void Promise.race([GIFTS.need(P), sleep(6000)]).then(() => { clearTimeout(say); if (giftWait === w) { start(); } });
  }
  start();
}
function start() {
  giftWait = null; if (t >= PL.total - 0.05) t = 0;
  playing = true; lastTs = 0; note('play'); document.documentElement.classList.add('ny-still'); // огоньки замирают, чтобы не отнимать кадры у ролика
  playUi();
  cancelAnimationFrame(raf); raf = requestAnimationFrame(tick);
}
function stop() {
  playing = false; giftWait = null; cancelAnimationFrame(raf); document.documentElement.classList.remove('ny-still'); playUi();
  if (PL) { syncMedia(); draw(); }
}
function seek(v) { if (!PL) PL = C.plan(P); t = clamp(v, 0, PL.total); if (playing) { lastTs = 0; } syncMedia(); draw(); }
// автопрокрутка дорожек за курсором; размеры ленты читаем не чаще раза в 0.25 с, чтобы не форсировать раскладку каждый кадр
let fhAt = 0;
function followHead() {
  const now = performance.now(); if (now - fhAt < 250) return; fhAt = now;
  const sc = $('tscroll'), x = t * pps(); if (x > sc.scrollLeft + sc.clientWidth - 60 || x < sc.scrollLeft) sc.scrollLeft = Math.max(0, x - 80);
}

/* ---------- обновление интерфейса ---------- */
function refresh(level) {
  stageTone(); PL = C.plan(P); if (cold()) GIFTS.need(P);
  if (t > PL.total) t = PL.total;
  draw(); renderTl();
  if (lt === 'script') renderList(); else if (level === 'all') renderLeft();
  if (level === 'all') renderRight();
  topUi();
}
function all() { stageTone(); PL = C.plan(P); renderLeft(); renderRight(); renderTl(); topUi(); draw(); }
const FR = { three: [3, 4, '3:4', 'крупно'], vertical: [9, 16, '9:16', 'весь экран'], square: [1, 1, '1:1', 'квадрат'], portrait: [4, 5, '4:5', 'лента'], wide: [16, 9, '16:9', 'компьютер'], tiktok: [9, 16, 'Кадр TikTok', 'с полосами'] };
const frameIco = k => { const [a, b] = FR[k], s = 19 / Math.max(a, b), w = a * s, h = b * s, x = 12 - w / 2, y = 12 - h / 2; return `<svg viewBox="0 0 24 24"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2.6"/>${k === 'tiktok' ? `<path d="M${x} ${y + 4}h${w}M${x} ${y + h - 4}h${w}"/>` : ''}</svg>`; };
function topUi() {
  $('docName').textContent = P.name || 'Без названия';
  $('undo').disabled = !undo.length; $('redo').disabled = !redo.length;
  const m = $('muteBtn'); m.innerHTML = ico(muted ? 'mute' : 'snd'); m.title = muted ? 'Звук выключен' : 'Звук включён'; m.setAttribute('aria-pressed', !muted);
  $('fmtBtn').innerHTML = frameIco(fmtKey()); $('fmtBtn').title = 'Формат кадра: ' + FR[fmtKey()][2];
  const c = cur(); for (const i of ['tEdit', 'tDup', 'tDel']) $(i).disabled = !c; $('tl').classList.toggle('picked', !!c);
}
/* «коллекционный фон»: круглый градиент и бледный узор из значков кругами. c — середина, край, цвет узора */
const colls = new Map();
function coll(c, k) {
  const key = c + k; if (colls.has(key)) return colls.get(key); let g = '';
  [[34, 7], [58, 11], [84, 15], [112, 19]].forEach(([r, n], j) => { for (let i = 0; i < n; i++) { const a = (i + j % 2 / 2) / n * 6.2832 - 1.5708, s = 0.66 - j * 0.03; g += `<g transform="translate(${(120 + Math.cos(a) * r - 12 * s).toFixed(1)} ${(120 + Math.sin(a) * r - 12 * s).toFixed(1)}) scale(${s.toFixed(2)})" opacity="${(0.4 - j * 0.06).toFixed(2)}">${I[k]}</g>`; } });
  const u = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="40 40 160 160" preserveAspectRatio="xMidYMid slice" fill="none" stroke="${c[2]}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${g}</svg>`;
  const v = `background-image:url('data:image/svg+xml,${encodeURIComponent(u).replace(/'/g, '%27')}'),radial-gradient(circle at 50% 42%,${c[0]},${c[1]} 78%)`; colls.set(key, v); return v;
}
const BK = { gift: [['#c58b4e', '#5f3417', '#ffe0b0'], 'nft'], num: [['#7fb4d8', '#27577f', '#e2f4ff'], 'sim'], me: [['#3f6c98', '#16304b', '#b9dcff'], 'star'] };
const bkOf = k => coll(...BK[k]);
const flagPic = (c, cls) => { const n = window.FLAGS.list.findIndex(f => f.code === c); return n < 0 ? '' : `<i class="fl ${cls || ''}" style="background-position:${n % 7 / 6 * 100}% ${(n / 7 | 0) / 6 * 100}%"></i>`; };
const initial = n => esc([...String(n || '').replace(/^@/, '')][0] || '?').toUpperCase();
const avOf = p => `<span class="av" style="background-color:${esc(p.color)};${M(p.avatar) ? `background-image:url(${M(p.avatar).url})` : ''}">${M(p.avatar) ? '' : initial(p.name)}</span>`;
/* картинка сообщения для списка и дорожек */
function picOf(i) {
  const m = i.media && M(i.media), k = kindOf(i);
  if (m && m.kind === 'img') return `<img src="${esc(m.url)}" alt="">`;
  if (i.gift && window.GIFTS?.url) return `<img class="${i.g?.kind === 'nft' ? '' : 'cl'}" src="${esc(GIFTS.url(i.gift))}" alt="" loading="lazy">`;
  return i.country && ['num', 'flag', 'notify', 'lyric', 'login'].includes(k) ? flagPic(i.country) : '';
}

/* ---------- левая панель ---------- */
function renderLeft() {
  const L = $('lbody'), y = L.scrollTop, x = L.querySelector('.strip')?.scrollLeft, same = L.dataset.lt === lt; L.hidden = lt === 'gifts'; $('gbody').hidden = lt !== 'gifts'; if (lt === 'gifts') return;
  L.dataset.lt = lt; L.classList.toggle('split', lt === 'script');
  if (lt === 'script') chatLeft(L); else if (lt === 'people') peopleLeft(L); else lookLeft(L, same ? x : undefined);
  L.scrollTop = same ? y : 0;
}
function chatLeft(L) {
  const v = $('cmp')?.value || '';
  L.innerHTML = `<div class="lhd pc"><b>Чат</b><small id="cnt"></small></div>
  <div class="lscroll scroll"><label class="search">${ico('search')}<input type="text" id="q" placeholder="Найти сообщение" aria-label="Найти сообщение" enterkeyhint="search"></label><ul id="list"></ul></div>
  <div class="composer"><div class="wrow"><div class="who" id="whoRow" role="group" aria-label="Кто пишет"></div><button type="button" class="lnk" id="after" data-act="toEnd" title="Писать в конец чата" hidden>В конец</button></div>
    <div class="crow"><button class="cplus" type="button" data-act="plus" title="Подарок, номер, фото и другое" aria-label="Добавить подарок, номер, фото и другое">${ico('plus')}</button><textarea id="cmp" rows="1" placeholder="Сообщение" aria-label="Текст сообщения" enterkeyhint="send"></textarea><button class="send" type="button" id="cmpSend" title="Отправить · Enter" aria-label="Отправить">${ico('send')}</button></div></div>`;
  $('q').value = q; $('cmp').value = v; cmpFit(); renderList();
}
function cmpFit() { const a = $('cmp'); if (!a) return; a.style.height = ''; if (a.value) a.style.height = Math.min(120, a.scrollHeight) + 'px'; }
/* быстрый ввод: кто пишет + текст + Enter */
let writerId = LS.get('cs.writer');
const writer = () => pp(writerId) || P.people.find(p => !p.me) || P.people[0];
function renderWho() {
  const w = $('whoRow'); if (!w) return; const cw = writer(), x = w.scrollLeft;
  w.innerHTML = P.people.map(p => `<button type="button" data-writer="${p.id}" class="${p.id === cw.id ? 'on' : ''}" aria-pressed="${p.id === cw.id}" title="${p.me ? 'Справа, это вы' : 'Слева'}">${avOf(p)}<span>${esc(p.name)}</span></button>`).join('') + `<button type="button" class="plus" data-act="addPerson" title="Добавить человека" aria-label="Добавить человека">${ico('userPlus')}</button>`; w.scrollLeft = x;
  // новое встаёт после выбранного: если выбрано не последнее, говорим об этом
  const i = P.items.findIndex(z => z.id === sel), on = i >= 0 && i < P.items.length - 1, b = on ? brief(P.items[i]) : ''; $('after').hidden = !on; $('after').textContent = mob() ? 'В конец' : 'Писать в конец чата'; $('cmp').placeholder = on && mob() ? `После «${b.length > 12 ? b.slice(0, 11).trim() + '…' : b}»` : 'Сообщение';
}
function setWriter(id) { writerId = id; LS.set('cs.writer', id); renderWho(); }
function sendCmp() {
  const ta = $('cmp'), text = ta.value.trim(); if (!text) { window.MOVES?.no($('cmpSend')); ta.focus(); return; }
  addItem('text', { who: writer().id, text }, true); ta.value = ''; cmpFit(); ta.focus();
}
let listOld = false; const listRun = new Set(); // список правили, пока его не видно; раскрытые в списке пачки
const idsOf = li => (li.dataset.ids || li.dataset.id).split(' ');
function renderList() {
  const ul = $('list'); if (!ul) return; if (mob() && sheet) { listOld = true; return; } listOld = false;
  renderWho();
  const qq = q.trim().toLowerCase(), all = P.items.length, L = qq ? PL.list.filter(e => (brief(e.it) + ' ' + (C.preview(e.it) || '') + ' ' + (e.p.name || '')).toLowerCase().includes(qq)) : PL.list;
  $('cnt').textContent = all ? all + ' · ' + clk(PL.total) : ''; ul.previousElementSibling.hidden = all < 8 && !q;
  if (!all) { ul.innerHTML = `<li class="empty"><b>Чат пустой</b>Напишите первое сообщение внизу. Подарок, номер или фото — кнопка «+».</li>`; return; }
  const R = qq ? [] : runs(), inRun = new Map(R.flatMap(r => { const open = r.some(i => listRun.has(i.id)); return r.map((i, n) => [i.id, n ? open ? undefined : null : { r, open }]); })), arrow = (u, i) => `<button type="button" class="rn${u.open ? ' op' : ''}" data-run="${i.id}" aria-expanded="${u.open}" aria-label="${u.open ? 'Свернуть' : 'Показать все'}">×${u.r.length}${ico('down')}</button>`;
  ul.innerHTML = L.map(e => {
    const u = inRun.get(e.it.id); if (u === null) return ''; const ids = u && !u.open ? u.r.map(x => x.id) : null, hit = ids ? ids.includes(sel) : e.it.id === sel;
    const i = e.it, k = kindOf(i), pic = picOf(i), sub = [e.sys || u && pic ? '' : esc(e.p.name), k === 'text' ? '' : KINDS[k], clk(e.show)].filter(Boolean).join(' · ');
    return `<li data-id="${i.id}"${ids ? ` data-ids="${ids.join(' ')}"` : ''} class="${hit ? 'on' : ''}"><span class="bin" aria-hidden="true">${ico('trash')}Удалить</span><span class="bin cpb" aria-hidden="true">${ico('copy')}Копия</span><div class="rw">${e.sys ? `<span class="wh"><i>${ico(i.kind)}</i></span>` : `<button type="button" class="wh" data-cyc="${i.id}" title="Сменить, кто пишет" aria-label="Пишет ${esc(e.p.name)}. Сменить">${avOf(e.p)}</button>`}<button type="button" class="bd"><span>${esc(brief(i)) || '<em>пусто</em>'}</span><small>${sub}</small></button>${u ? arrow(u, i) : ''}${pic ? `<span class="pic">${pic}</span>` : ''}<span class="grip" title="Перетащить">${ico('grip')}</span></div></li>`;
  }).join('') || '<li class="empty">Ничего не нашлось</li>';
}

/* ---------- люди и файлы ---------- */
function peopleLeft(L) {
  const F2 = [...MEDIA.values()].filter(m => !m.builtin && !m.gift);
  L.innerHTML = `<div class="pad">${profCard()}<h3>Кто в чате</h3>${P.people.map(p => `<div class="card"><div class="pc1"><button type="button" data-pick="person.${p.id}.avatar" data-accept="image/*" title="Сменить фото" aria-label="Сменить фото: ${esc(p.name)}">${avOf(p)}<i>${ico('photo')}</i></button><input type="text" data-f="person.${p.id}.name" value="${esc(p.name)}" maxlength="60" aria-label="Имя"><label class="you" title="Сообщения справа">Это вы<input type="radio" name="meP" data-me="${p.id}" ${p.me ? 'checked' : ''}></label></div>
    <div class="swatches">${COLORS.map(c => `<button type="button" data-pcol="${p.id}" data-col="${c}" style="--c:${c}" class="${p.color === c ? 'on' : ''}" aria-label="Цвет ${c}"><i></i></button>`).join('')}</div>
    <details data-fold="p${p.id}" ${opened.has('p' + p.id) ? 'open' : ''}><summary><span>Ещё</span>${ico('next')}</summary><div class="row"><label class="f" style="margin:0" for="col${p.id}">Свой цвет</label><input type="color" id="col${p.id}" data-f="person.${p.id}.color" value="${esc(p.color)}" style="flex:none"></div>
    <div class="row"><label class="f" style="margin:0" for="bub${p.id}">Цвет сообщений</label><input type="color" id="bub${p.id}" data-f="person.${p.id}.bubble" value="${esc(p.bubble || '#ffffff')}" style="flex:none"><button type="button" class="btn" data-act="bubReset:${p.id}" ${p.bubble ? '' : 'disabled'}>Как в теме</button></div>
    ${p.avatar ? `<button type="button" class="btn del" data-act="clear:person.${p.id}.avatar">Убрать фото</button>` : ''}${P.people.length > 2 ? `<button type="button" class="btn del" data-act="delPerson:${p.id}">Убрать из чата</button>` : ''}</details></div>`).join('')}
  <button type="button" class="btn w" data-act="addPerson">${ico('userPlus')}Добавить человека</button>
  <h3>Файлы</h3>${F2.length ? '' : '<p class="hint">Фото, видео и звуки для ролика. Хранятся только на этом устройстве.</p>'}<button type="button" class="btn w" data-act="upload">${ico('plus')}Загрузить файлы</button>
  ${F2.length ? `<div class="mgrid">${F2.map(m => `<button type="button" class="mcard" data-act="file:${m.id}"><span class="th">${m.kind === 'img' ? `<img src="${m.url}" alt="">` : m.kind === 'video' ? `<video src="${m.url}" muted playsinline preload="metadata"></video>` : ico('music')}</span><p>${esc(m.name)}</p></button>`).join('')}</div>` : ''}</div>`;
}
function fileSheet(id) {
  const m = MEDIA.get(id); if (!m) return; const b = (a, i, n, c) => `<button type="button" class="${c || ''}" data-act="${a}:${id}">${ico(i)}<span>${n}</span></button>`;
  openSheet(`<div class="rec">${m.kind === 'img' ? `<img src="${m.url}" alt="" style="max-width:100%;max-height:34vh;border-radius:16px">` : m.kind === 'video' ? `<video src="${m.url}" controls muted playsinline style="max-height:34vh"></video>` : `<audio src="${m.url}" controls style="width:100%"></audio>`}</div>
  <div class="ml">${b('useMedia', m.kind === 'audio' ? 'voice' : 'text', m.kind === 'audio' ? 'В чат голосовым' : 'Добавить в чат')}${m.kind === 'img' ? '' : b('asMusic', 'music', 'Сделать музыкой')}${m.kind === 'audio' ? '' : b('asOver', 'film', 'Поставить поверх чата')}${b('delMedia', 'trash', 'Удалить файл', 'del')}</div>`, m.name);
}
function fileBox(path, id, accept, empty) {
  const m = id && (MEDIA.get(id) || M(id));
  const th = m ? (m.kind === 'img' ? `<img src="${m.url}" alt="">` : m.kind === 'video' ? `<video src="${m.url}" muted playsinline preload="metadata"></video>` : ico('music')) : ico('file');
  return `<div class="filebox"><div class="th">${th}</div><span>${m ? esc(m.name) : esc(empty)}</span>${m ? `<button type="button" class="btn del" data-act="clear:${path}" aria-label="Убрать файл">${ico('trash')}</button>` : ''}<button type="button" class="btn" data-pick="${path}" data-accept="${accept}">${m ? 'Заменить' : 'Выбрать'}</button></div>`;
}

/* ---------- лист «Добавить» ---------- */
function plusSheet() {
  const G = window.GIFTS?.list || [], a = G.find(g => g.kind === 'star'), n = G.find(g => g.kind === 'nft' && !g.lock), tb = ([at, i, l]) => `<button type="button" class="tb" ${at}><i>${ico(i)}</i>${l}</button>`;
  openSheet(`<div class="big3"><button type="button" data-act="gift:star" style="${bkOf('gift')}">${a ? `<img src="${esc(GIFTS.url(a.id))}" alt="">` : ''}<span>Подарок</span></button><button type="button" data-act="gift:nft" style="${bkOf('me')}">${n ? `<img class="full" src="${esc(GIFTS.url(n.id))}" alt="">` : ''}<span>NFT</span></button><button type="button" data-add="num" style="${bkOf('num')}"><canvas id="numPic"></canvas><span>Номер</span></button></div>
  ${window.WIDGETS ? `<div class="tg wd">${Object.keys(WIDGETS.KIND).map(k => `<button type="button" class="tb" data-add="${k}"><i style="background:${WCOL[k]}">${ico(k)}</i>${KINDS[k]}</button>`).join('')}</div>` : ''}
  <div class="tg">${[['data-act="addMedia"', 'photo', 'Фото или видео'], ['data-add="voice"', 'voice', 'Голосовое'], ['data-add="circle"', 'circle', 'Кружок'], ['data-add="sticker"', 'sticker', 'Стикер'],
    ['data-add="poll"', 'poll', 'Опрос'], ['data-add="date"', 'date', 'Дата'], ['data-add="notify"', 'notify', 'Уведомле&shy;ние'], ['data-add="choice"', 'choice', 'Подарки на выбор'],
    ['data-add="login"', 'login', 'Ввод номера'], ['data-add="lyric"', 'lyric', 'Строчка песни'], ['data-add="flag"', 'flag', 'Флаг в коробке'], ['data-add="block"', 'block', 'Блокировка'],
    ['data-act="over"', 'film', 'Видео поверх'], ['data-act="beat"', 'tap', 'В такт музыке'], ['data-add="nft"', 'nft', 'Своя карточка']].map(tb).join('')}</div>
  ${window.WIDGETS ? `<h3 class="tgh">Приколы на весь экран</h3><div class="pr">${Object.entries(WIDGETS.FX).map(([k, v]) => `<button type="button" data-act="prank:${k}">${v[0]}</button>`).join('')}</div>` : ''}`, 'Добавить');
  const c = $('numPic'), k = Math.min(2, devicePixelRatio || 1); c.width = c.clientWidth * k; c.height = c.clientHeight * k; C.nftThumb(c.getContext('2d'), c.width, c.height, P, { id: 'th', kind: 'nft', art: 'num:strip', country: 'JP', back: 'auto', num: '-' }, writer(), 'ice', M);
}
/* ---------- правая панель ---------- */
const F = {
  text: (lab, path, v, ph, hint) => `<label class="f" for="f_${path}">${lab}</label><input type="text" id="f_${path}" data-f="${path}" value="${esc(v)}" placeholder="${esc(ph || '')}">${hint ? `<p class="hint">${hint}</p>` : ''}`,
  area: (lab, path, v, ph) => `<label class="f" for="f_${path}">${lab}</label><textarea id="f_${path}" data-f="${path}" placeholder="${esc(ph || '')}">${esc(v)}</textarea>`,
  range: (lab, path, v, min, max, step, unit) => `<label class="f" for="f_${path}">${lab}<output>${(+v).toFixed(step < 1 ? 1 : 0)}${unit || ''}</output></label><input type="range" id="f_${path}" data-f="${path}" data-unit="${unit || ''}" min="${min}" max="${max}" step="${step}" value="${esc(v)}">`,
  pct: (lab, path, v, min, max) => F.range(lab, path, v, min, max, 0.05, '%%').replace(/<output>.*?<\/output>/, `<output>${Math.round(v * 100)}%</output>`),
  inv: (lab, path, off, hint) => F.chk(lab, path, !off, hint).replace('data-re="1"', 'data-re="1" data-inv="1"'),
  chk: (lab, path, v, hint) => `<label class="chk">${lab}<input type="checkbox" data-f="${path}" data-re="1" ${v ? 'checked' : ''}></label>${hint ? `<p class="hint" style="margin-top:-4px">${hint}</p>` : ''}`,
  sel: (lab, path, v, opts) => `<label class="f" for="f_${path}">${lab}</label><select id="f_${path}" data-f="${path}" data-re="1">${opts.map(([k, l]) => `<option value="${esc(k)}" ${String(v ?? '') === String(k) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`,
  seg: (lab, path, v, opts) => `${lab ? `<label class="f">${lab}</label>` : ''}<div class="seg">${opts.map(([k, l]) => `<button data-set="${path}" data-val="${esc(k)}" class="${String(v) === String(k) ? 'on' : ''}">${l}</button>`).join('')}</div>`,
};
/* меню дизайнов: каждая плитка — настоящий рендер этого подарка */
function paintDesigns() {
  const it = cur(); if (!it) return;
  document.querySelectorAll('#rbody .designs button').forEach(b => {
    const c = b.querySelector('canvas'), k = Math.min(2, devicePixelRatio || 1) , w = c.clientWidth, h = c.clientHeight; if (!w) return;
    c.width = Math.round(w * k); c.height = Math.round(h * k);
    C.nftThumb(c.getContext('2d'), c.width, c.height, P, it, pp(it.who) || P.people[0], b.dataset.design, M);
  });
}
let dzT = 0;
function queueDesigns() { cancelAnimationFrame(dzT); dzT = requestAnimationFrame(paintDesigns); }
/* настройки подарка с родной анимацией (it.gift): сверху сам подарок и окошко, дальше подписи */
function giftPane(it) {
  const g = it.g || window.GIFTS?.get(it.gift) || {}, nft = g.kind === 'nft', from = pp(it.who), n = parseInt(it.stars, 10) || 0;
  let h = `<label class="f">Подарок</label><div style="display:flex;align-items:center;gap:12px;margin-bottom:10px"><img src="${esc(GIFTS.url(it.gift))}" alt="" width="64" height="64" style="flex:none;border-radius:16px;background:var(--fill)"><span style="flex:1;min-width:0"><b style="display:block;overflow:hidden;text-overflow:ellipsis">${esc(g.name || 'Подарок')}</b><small style="color:var(--mut)">${nft ? 'NFT' + (g.num ? ' #' + esc(g.num) : '') : n ? n + ' ' + plural(n, 'звезда', 'звезды', 'звёзд') : 'Обычный подарок'}</small></span></div><button type="button" class="btn" data-act="giftSwap" style="width:100%;margin-bottom:12px">Другой подарок</button>`;
  if (nft) h += F.chk(from?.me ? 'Показать передачу' : 'Подарок передали', 'it.pass', !!it.pass, from?.me ? 'Перед карточкой всплывёт окно: подарок, аватарка получателя и кнопка «Передать».' : 'Над карточкой будет «передал(а)» вместо «отправил(а)».') + (from?.me && it.pass ? F.range('Сколько держать окно передачи', 'it.passLen', it.passLen || 3.2, 2, 8, 0.2, ' с') : '') + (g.c ? `<button type="button" class="btn w" data-act="bgGift" style="margin-bottom:12px">${ico('star')}Фон чата в цвет подарка</button>` : '');
  h += F.chk('Открыть окошко', 'it.win', !!it.win) + (it.win ? F.range('Сколько держать окошко', 'it.winLen', it.winLen || 3.5, 1, 8, 0.5, ' с') : '');
  if (nft) h += F.text('Название', 'it.nftName', it.nftName || '', g.name) + F.text('Модель', 'it.model', it.model || '', g.model) + F.text('Фон', 'it.backdrop', it.backdrop || '', g.backdrop) + F.text('Узор', 'it.symbol', it.symbol || '', g.symbol, 'Меняется только подпись. «-» — скрыть строку.');
  else h += F.text('Цена в звёздах', 'it.stars', it.stars || '', 'Например: 50', 'Обмен посчитается сам. Пусто — без звёзд.') + F.area('Текст на карточке', 'it.note', it.note || '', 'Авто: про профиль и обмен. «-» — скрыть');
  if (!nft) h += F.area('Строчка под заголовком', 'it.line', it.line || '', 'Например: слова из вашей песни') + (it.line || it.sing ? SONGBTN : '');
  h += F.text('Надпись над карточкой', 'it.label', it.label || '', 'Авто: кто отправил подарок', 'Пусто — авто. «-» — скрыть.') + F.text('Заголовок', 'it.title', it.title || '', nft ? 'Подарок от ' + (from?.me ? 'Вас' : from?.name || '') : from?.me ? 'Подарок для ' + ((P.people.find(q => !q.me) || {}).name || '') : 'Подарок от ' + (from?.name || ''));
  if (it.win) h += F.range('Когда открыть окошко', 'it.winAt', it.winAt || 0.9, 0.5, 6, 0.1, ' с') + (nft ? '' : F.text('Дата в окошке', 'it.winDate', it.winDate || '', '24.12.26 в 23:15', 'Пусто — сегодня.'));
  h += F.text('Кнопка на карточке', 'it.btn', it.btn === '-' ? '' : it.btn || '', 'Без кнопки', 'Пусто — кнопки нет.');
  if (nft) h += F.text('Номер NFT', 'it.num', it.num === '-' ? '' : it.num || '', g.num ? '#' + g.num : '', 'Пусто — без номера.') + F.text('Ленточка в углу', 'it.ribbon', it.ribbon || '', 'подарок', '«-» — без ленточки') + F.text('Цена (ценник со звездой)', 'it.price', it.price || '', 'Например: 2500', 'Пусто — без ценника.');
  if (!nft && P.chat.frost) h += F.text('Ленточка в углу', 'it.ribbon', it.ribbon || '', 'Без ленточки');
  return h + F.chk('Матовые карточки во всём ролике', 'chat.frost', !!P.chat.frost, nft ? '' : 'Фон чата мягко просвечивает.') + F.pct('Размер карточек во всём ролике', 'chat.nftK', P.chat.nftK || 0.8, 0.5, 1.2) + `<button type="button" class="btn w" data-act="look:gift" style="margin:4px 0 12px">${ico('set')}Все настройки подарков</button>` + F.chk('Анимация один раз', 'it.once', !!it.once, 'Подарок сыграет и замрёт.');
}
function renderRight() {
  const R = $('rbody'), it = cur(), y = R.scrollTop;
  if (mob() && !sheet || sheet === 'item' && !it) { R.dataset.it = R.innerHTML = ''; return; } // лист закрыт — не тратим время
  if (sheet === 'look') { $('rttl').textContent = LOOKS[look][0]; $('rsub').textContent = ''; const same = R.dataset.it === look; if (!same) allQ = ''; R.innerHTML = `<div class="pad">${LOOKS[look][1]()}</div>`; R.dataset.it = look; if (look === 'all') allFind(); R.scrollTop = same ? y : 0; return; }
  queueDesigns();
  $('rttl').textContent = it ? KINDS[kindOf(it)] : 'Настройки'; $('rsub').textContent = it ? P.items.indexOf(it) + 1 + ' из ' + P.items.length : '';
  if (!it) { R.dataset.it = ''; R.innerHTML = '<div class="empty"><b>Ничего не выбрано</b>Нажмите на сообщение в чате, на дорожке или прямо в ролике.</div>'; return; }
  const e = PL.list.find(x => x.it.id === it.id);
  const idx = P.items.indexOf(it);
  const prevTime = (() => { let tm = P.chat.msgTime; for (let i = 0; i < idx; i++) if (P.items[i].time) tm = P.items[i].time; return tm; })();
  let h = '<div class="pad">';
  if (it.kind !== 'date' && it.kind !== 'block') h += `<label class="f">Кто отправляет</label><div class="who">${P.people.map(p => `<button type="button" data-who="${p.id}" class="${it.who === p.id ? 'on' : ''}" aria-pressed="${it.who === p.id}">${avOf(p)}<span>${esc(p.name)}</span></button>`).join('')}</div>`;
  const k = it.kind;
  if (k === 'text') {
    h += F.area('Текст сообщения', 'it.text', it.text, 'Напишите сообщение… Эмодзи и @ссылки работают');
    const earlier = P.items.slice(0, idx).filter(x => x.kind !== 'date');
    h += F.sel('Ответ на сообщение', 'it.reply', it.reply || '', [['', 'Без ответа'], ...earlier.map(x => [x.id, (pp(x.who)?.name || '') + ': ' + (C.preview(x) || '').slice(0, 40)])]);
  }
  if (k === 'photo' || k === 'video') {
    h += `<label class="f">${k === 'photo' ? 'Фото' : 'Видео'}</label>` + fileBox('it.media', it.media, k === 'photo' ? 'image/*' : 'video/*', k === 'photo' ? 'Фото не выбрано' : 'Видео не выбрано');
    h += F.area('Подпись (необязательно)', 'it.caption', it.caption || '', 'Пусто — без подписи');
    if (k === 'video') h += F.chk('Со звуком', 'it.sound', it.sound);
  }
  if (k === 'voice') {
    h += F.range('Длительность', 'it.len', it.len || 5, 1, 60, 1, ' с');
    h += `<label class="f">Аудио (необязательно)</label>` + fileBox('it.media', it.media, 'audio/*,video/*', 'Без звука — только анимация');
  }
  if (k === 'circle') {
    h += `<label class="f">Видео или фото для кружка</label>` + fileBox('it.media', it.media, 'video/*,image/*', 'Файл не выбран');
    h += F.range('Длительность', 'it.len', it.len || 5, 1, 60, 1, ' с') + F.chk('Со звуком', 'it.sound', it.sound);
  }
  if (k === 'sticker') {
    h += F.text('Эмодзи', 'it.emoji', it.emoji || '😎', '', 'Или выберите картинку ниже — она заменит эмодзи.');
    h += `<div style="margin-top:10px">${fileBox('it.media', it.media, 'image/*', 'Своя картинка не выбрана')}</div>`;
  }
  if (k === 'flag') {
    h += F.sel('Страна', 'it.country', it.country || 'US', window.FLAGS.list.map(f => [f.code, f.name]));
    h += F.text('Надпись над карточкой', 'it.label', it.label === 'Выдача' ? '' : (it.label || ''), 'Авто: «Вы получили подарок»', 'Пусто — авто. Поставьте «-», чтобы скрыть.');
    h += F.text('Название страны', 'it.countryName', it.countryName || '', (window.FLAGS.list.find(f => f.code === it.country) || {}).name || '', 'Пусто — как в списке');
    h += F.chk('Код страны в названии, например [+1]', 'it.showDial', it.showDial !== false);
    h += F.area('Строка под названием', 'it.caption', it.caption || '', 'Авто: «Подарок от …»');
    h += F.sel('Анимация открытия', 'it.open', it.open ?? 'box', [['box', 'Открытие коробки'], ['rays', 'Вспышка с лучами'], ['reveal', 'Появление флага'], ['', 'Без открытия'], ['big', 'Большой подарок на весь экран']]);
    h += F.chk('Конфетти на весь экран', 'it.confetti', it.confetti !== false);
    h += F.chk('Звук сообщения', 'it.sound', it.sound !== false) + (it.sound !== false ? F.chk('Доп. эффекты: вжух, тряска, хлопок, колокольчики', 'it.giftFx', !!it.giftFx) : '');
    h += F.range('Сколько держать до следующего', 'it.hold', it.hold ?? (it.open && it.open !== 'big' ? 2.4 : 1.2), 0, 8, 0.1, ' с');
    h += `<label class="f">Своя картинка вместо флага</label>` + fileBox('it.media', it.media, 'image/*', 'Не выбрана — рисуем флаг');
  }
  if (k === 'nft') {
    const isNum = /^num:/.test(it.art || '');
    const arts = [['avatar', 'Аватар отправителя (медальон)'], ['num:strip', 'Номер страны с флагом'], ['phone', 'NFT-номер +888 (карточка с номером)'], ...(window.ART ? ART.list.map(a => [a.id, a.name]) : []), ...window.FLAGS.list.map(f => ['flag:' + f.code, 'Флаг: ' + f.name])];
    h += it.gift ? giftPane(it) : F.sel('Предмет', 'it.art', it.art || 'planet', arts);
    if (it.gift) { /* всё уже в giftPane */ } else if (isNum) {
      h += `<label class="f">Дизайн</label><div class="designs">${Object.entries(C.DESIGNS).sort((a, b) => TOPD.indexOf(b[0]) - TOPD.indexOf(a[0])).map(([k2, n]) => `<button type="button" data-design="${k2}" class="${(it.design || 'strip') === k2 ? 'on' : ''}"><canvas></canvas>${n}</button>`).join('')}</div>`;
      if (nums().length > 1) h += `<button class="btn" data-act="sameDesign" style="width:100%;margin-top:8px">Такой дизайн всем номерам</button>`;
      h += F.chk('Фон чата под номер', 'chat.matchBg', P.chat.matchBg !== false, MATCH[it.design] ? 'Фон чата станет похож на этот номер.' : '');
      if (C.MOVES[it.design]) h += F.seg('Анимация льда', 'it.move', it.move || '', [['', 'Нет'], ...C.MOVES[it.design]]);
      if (it.design === 'mammoth' && window.MAMMOTH) h += `<label class="f">Какой мамонт</label><div class="mams">${MAMMOTH.gifts.map(g => `<button type="button" data-set="it.skin" data-val="${g.own}" class="${(it.skin || 'ginger') === g.own ? 'on' : ''}" aria-label="${esc(g.model)}"><img src="${esc(MAMMOTH.url(g.id))}" alt=""></button>`).join('')}</div>`;
      const f = window.FLAGS.list.find(x => x.code === (it.country || 'BY')) || {};
      h += F.sel('Страна', 'it.country', it.country || 'BY', window.FLAGS.list.map(f => [f.code, f.name + (f.dial ? '  +' + f.dial : '')]));
      h += F.text('Название', 'it.nftName', it.nftName || '', f.name || '', 'Пусто — название страны.');
      h += F.text('Код или номер целиком', 'it.phone', it.phone || '', f.dial ? '+' + f.dial : '', 'Например: +375 29 *** ** 17. Пусто — код страны.');
      h += F.area('Строчка под номером', 'it.line', it.line || '', 'Например: слова из вашей песни');
      if (it.line) h += SONGBTN;
      h += F.text('Число NFT', 'it.num', it.num || '', '#5043', 'Любое: #1, #777. Пусто — авто, «-» — скрыть.');
      h += F.sel('Фон', 'it.back', it.back || 'auto', Object.entries(C.BACKS).map(([k2, v]) => [k2, v[0]]));
      h += F.sel('Узор на фоне', 'it.pat', it.pat || 'code', Object.entries(C.NUM_PATS));
      h += `<label class="f">Своя картинка на фон</label>` + fileBox('it.media', it.media, 'image/*', 'Не выбрана — цветной фон');
      if (it.design === 'card' || it.design === 'nft') h += F.text('Заголовок', 'it.title', it.title || '', 'Подарок от ' + (pp(it.who)?.name || '')) + F.area('Характеристики (каждая с новой строки)', 'it.attrs', it.attrs || '', 'Страна: Беларусь\nКод: +375\nФон: Чёрный') + F.text('Кнопка', 'it.btn', it.btn || '', 'Посмотреть', '«-» — скрыть кнопку') + F.text('Ленточка в углу', 'it.ribbon', it.ribbon || '', 'подарок', '«-» — без ленточки') + F.text('Цена (ценник со звездой)', 'it.price', it.price || '', 'Например: 2500', 'Пусто — без ценника.');
      if (it.design === 'heart') h += F.text('Заголовок', 'it.head', it.head || '', 'Страна и код') + F.text('Кнопка', 'it.btn', it.btn || '', 'Посмотреть', '«-» — скрыть кнопку');
      if (it.design === 'gift' || it.design === 'bow') h += F.text('Кнопка', 'it.btn', it.btn || '', 'Посмотреть', '«-» — скрыть кнопку') + F.text('Ленточка в углу', 'it.ribbon', it.ribbon || '', 'подарок', '«-» — без ленточки');
      if (['card', 'nft', 'heart', 'gift', 'bow'].includes(it.design)) h += F.chk('Без кнопок «Посмотреть» во всём ролике', 'chat.noBtn', !!P.chat.noBtn);
      h += F.text('Надпись над подарком', 'it.label', it.label || '', (pp(it.who)?.name || '') + ' дарит вам номер', 'Пусто — авто. «-» — скрыть.');
    } else {
    if (it.art === 'phone') h += F.text('Номер телефона', 'it.phone', it.phone || '', '+888 0 777 7777', 'Код страны отдельно, потом номер. Например +1 202 555 0147');
    else h += `<label class="f">Своя картинка подарка</label>` + fileBox('it.media', it.media, 'image/*', 'Не выбрана — рисуем предмет') + (it.own ? '<button class="btn" data-act="giftPics" style="width:100%;margin-top:8px">Загрузить картинки сразу на все карточки</button>' : '');
    h += F.sel('Фон карточки', 'it.back', it.back || (it.media ? 'auto' : 'black'), Object.entries(C.BACKS).map(([k2, v]) => [k2, k2 === 'auto' && it.media ? 'Цвет подарка' : v[0]])) + (it.media ? '<p class="hint">Если у картинки есть свой фон, карточка возьмёт его.</p>' : '') + F.pct('Размер карточек во всём ролике', 'chat.nftK', P.chat.nftK || 0.8, 0.5, 1.2) + F.chk('Обычный подарок за звёзды', 'it.plain', !!it.plain, 'Тёмная карточка с подписью. У картинки не должно быть фона.') + (it.own && ownGifts().length > 1 ? '<button class="btn" data-act="plainAll" style="width:100%;margin-bottom:12px">' + (it.plain ? 'Сделать обычными все подарки' : 'Сделать все подарки NFT') + '</button>' : '');
    if (it.plain) h += F.text('Цена в звёздах', 'it.stars', it.stars || '', 'Например: 50', 'Обмен посчитается сам: 15 → 13, 25 → 21, 50 → 43, 100 → 85. Пусто — без звёзд.') + F.area('Текст на карточке', 'it.note', it.note || '', 'Авто: про профиль и обмен. «-» — скрыть');
    h += F.text('Надпись над карточкой', 'it.label', it.label || '', 'Авто: «… отправил(а) вам уникальный коллекционный подарок»', 'Пусто — авто. «-» — скрыть.');
    h += F.text('Заголовок', 'it.title', it.title || '', 'Подарок от ' + (pp(it.who)?.name || ''));
    h += F.text('Название NFT', 'it.nftName', it.nftName || '', 'Например: Космо Планета');
    h += F.text('Номер NFT', 'it.num', it.num || '', 'Авто, например #3 875', 'Пишите с решёткой: #3 875');
    h += F.text('Цена (ценник со звездой)', 'it.price', it.price || '', 'Например: 2500', 'Пусто — без ценника.');
    h += F.area('Характеристики (каждая с новой строки)', 'it.attrs', it.attrs || '', 'Модель: Розовое облако\nФон: Чёрный\nУзор: Звёзды') + `<p class="hint">Формат «Название: значение». Пусто — авто, «-» — скрыть.</p>`;
    h += F.text('Кнопка', 'it.btn', it.btn || '', 'Посмотреть', '«-» — скрыть кнопку') + F.chk('Без кнопок «Посмотреть» во всём ролике', 'chat.noBtn', !!P.chat.noBtn);
    h += F.text('Ленточка в углу', 'it.ribbon', it.ribbon || '', 'подарок', '«-» — без ленточки');
    }
    h += F.sel('Анимация открытия', 'it.open', it.open ?? 'box', [['box', 'Открытие коробки'], ['rays', 'Вспышка с лучами'], ['reveal', 'Появление предмета'], ['', 'Без открытия']]);
    h += F.chk('Конфетти и звёзды на весь экран', 'it.confetti', it.confetti !== false);
    h += F.chk('Звук сообщения', 'it.sound', it.sound !== false) + (it.sound !== false ? F.chk('Доп. эффекты: вжух, тряска, хлопок, колокольчики', 'it.giftFx', !!it.giftFx) : '');
    h += F.range('Сколько держать до следующего', 'it.hold', it.hold ?? (it.open !== '' ? 2.4 : 1.2), 0, 8, 0.1, ' с');
  }
  if (k === 'choice') {
    const arts = [['avatar', 'Аватар отправителя (медальон)'], ...(window.GIFTS ? (GIFTS.list || []).filter(g => !g.lock || String(it.picks || '').includes(g.id)).map(g => ['gift:' + g.id, (g.kind === 'nft' ? 'NFT: ' : 'Подарок: ') + (g.name || g.id)]) : []), ...(window.ART ? ART.list.map(a => [a.id, a.name]) : []), ...window.FLAGS.list.map(f => ['flag:' + f.code, 'Флаг: ' + f.name])];
    const ids = String(it.picks || 'stocking,lamp,crystal').split(',');
    for (let i = 0; i < 3; i++) h += F.sel('Плитка ' + (i + 1), 'it.pick' + i, ids[i] || '', [['', '— нет —'], ...arts]);
    h += F.sel('Фон плиток', 'it.back', it.back || 'black', Object.entries(C.BACKS).map(([k2, v]) => [k2, v[0]]));
    h += F.text('Номера на ленточках через запятую', 'it.nums', it.nums || '', 'Авто, например #420, #69473, #13', '«-» — без ленточки у плитки');
    h += F.area('Текст под плитками', 'it.text', it.text || '', 'выбирай, но не ошибись с выбором');
    h += F.sel('Подсветить выбранный', 'it.pick', it.pick || '', [['', 'Не подсвечивать'], ['1', 'Первый'], ['2', 'Второй'], ['3', 'Третий']]);
    if (it.pick) h += F.range('Через сколько подсветить', 'it.pickAt', it.pickAt ?? 1.2, 0, 10, 0.1, ' с');
  }
  if (k === 'notify') {
    h += F.text('Заголовок', 'it.title', it.title || '', pp(it.who)?.name || '', 'Пусто — имя отправителя. Иконка — его аватар.');
    h += F.area('Текст уведомления', 'it.text', it.text || '', 'Например: Вам подарили аккаунт +1');
    h += F.sel('Флаг страны справа', 'it.country', it.country || '', [['', 'Без флага'], ...window.FLAGS.list.map(f => [f.code, f.name])]);
    h += F.text('Подпись справа', 'it.when', it.when || '', 'сейчас');
    h += F.seg('Размер', 'it.size', it.size || 'm', [['s', 'Маленький'], ['m', 'Средний'], ['l', 'Большой']]);
    h += F.range('Сколько висит на экране', 'it.len', it.len || 3.5, 1, 10, 0.5, ' с');
    h += F.sel('Звук уведомления', 'it.sound', it.sound ?? 'notify', [['notify', 'Уведомление'], ['in', 'Как входящее сообщение'], ['', 'Без звука']]);
    h += `<label class="f">Своя иконка (необязательно)</label>` + fileBox('it.media', it.media, 'image/*', 'Аватар отправителя');
    h += `<p class="hint">Выезжает сверху и не мешает переписке: следующее сообщение идёт сразу.</p>`;
  }
  if (k === 'lyric') {
    h += F.area('Строчка', 'it.text', it.text || '', 'Слова из вашей песни') + SONGBTN;
    h += F.sel('Номер страны под строчкой', 'it.country', it.country || '', [['', 'Без номера'], ...window.FLAGS.list.map(f => [f.code, f.name + (f.dial ? '  +' + f.dial : '')])]);
    if (it.country) h += F.text('Код или номер', 'it.phone', it.phone || '', 'Код страны');
    h += F.sel('Фон', 'it.scene', it.scene || 'tree', Object.entries(C.SCENES));
    h += `<label class="f">Своё фото на фон</label>` + fileBox('it.media', it.media, 'image/*', 'Не выбрано — рисованный фон');
    h += F.text('Подпись внизу', 'it.foot', it.foot || '', pp(it.who)?.name || '', '«-» — скрыть.');
    h += F.range('Размер букв', 'it.size', it.size || 40, 24, 60, 1, '');
    h += F.range('Сколько на экране', 'it.len', it.len || 3, 0.8, 10, 0.1, ' с');
    h += `<p class="hint">Слова появляются по одному. Подгоните длительность под свою музыку.</p>`;
  }
  if (k === 'login') {
    const FL = window.FLAGS.list.map(f => [f.code, f.name + (f.dial ? '  +' + f.dial : '')]);
    h += F.seg('Стиль экрана', 'it.style', it.style || 'black', Object.entries(C.LOGIN.STYLES));
    h += F.sel('Страна номера', 'it.country', it.country || 'US', FL);
    h += F.text('Номер без кода страны', 'it.phone', it.phone || '', C.LOGIN.SAMPLE, 'Придумайте номер, например с нулями. Чужой настоящий не пишите.');
    h += F.text('Надпись над клавишами', 'it.hook', it.hook || '', 'Пусто — без надписи');
    h += F.text('Верный код', 'it.code', it.code || '', '20138', 'До 6 цифр. Его присылает автор канала.');
    h += F.text('Неверные коды', 'it.bad', it.bad || '', 'Пусто — подходит сразу', 'Через запятую, до четырёх.');
    h += F.text('Сообщение с кодом', 'it.text', it.text || '', 'лови свой код:');
    h += F.sel('Сначала стереть страну', 'it.from', it.from || '', [['', 'Ничего не стирать'], ...FL]);
    h += F.range('Скорость', 'it.speed', it.speed || 1, 0.6, 1.8, 0.1, '×');
    h += F.chk('Звуки клавиш', 'it.sound', it.sound !== false);
    h += `<p class="hint">После сцены откроется чат. Поставьте следом подарок-номер той же страны.</p>`;
  }
  if (k === 'block') h += F.text('Текст на кнопке', 'it.text', it.text || '', 'Разблокировать', 'С этого момента поле ввода исчезает. Обычно ставят последним.');
  if (k === 'date') h += F.text('Текст плашки', 'it.text', it.text, 'Например: Сегодня', 'Плашка по центру, как смена дня в чате.') + F.chk('Очистить чат перед этой датой', 'it.wipe', !!it.wipe) + (it.wipe ? F.text('Заголовок в пустом чате', 'it.emptyTitle', it.emptyTitle || '', 'Сообщений пока нет…') + F.text('Строчка под заголовком', 'it.emptyText', it.emptyText || '', 'Например: тут подарки') + F.text('Подпись под плашкой', 'it.emptyNote', it.emptyNote || '', 'Пусто — без подписи') + F.chk('Последний подарок рассыпается в пыль', 'it.dust', !!it.dust) : '');
  if (k === 'poll') {
    h += F.area('Вопрос', 'it.question', it.question || '', 'Ваш вопрос');
    h += `<label class="f">Варианты и голоса</label>${(it.options || []).map((o, i) => `<div class="opt"><input type="text" data-f="it.options.${i}.t" value="${esc(o.t)}" aria-label="Вариант ${i + 1}"><input type="number" min="0" data-f="it.options.${i}.v" value="${esc(o.v)}" aria-label="Голосов за вариант ${i + 1}"><button data-act="delOpt:${i}" aria-label="Удалить вариант">${ico('trash')}</button></div>`).join('')}
    <button type="button" class="btn w" data-act="addOpt">${ico('plus')}Добавить вариант</button><p class="hint">Проценты считаются сами и плавно растут при появлении.</p>`;
    h += F.chk('Анонимный опрос', 'it.anon', it.anon !== false);
  }
  if (WG(k)) h += widForm(it, k);
  h += `<h3>Тайминг</h3>`;
  h += F.range('Пауза перед появлением', 'it.gap', it.gap || 0, 0, 6, 0.1, ' с');
  if (k !== 'date' && k !== 'lyric' && k !== 'login' && P.chat.showTime) h += F.text('Время у сообщения', 'it.time', it.time || '', prevTime, 'Пусто — как у предыдущего (' + esc(prevTime) + ')');
  if (k !== 'date' && k !== 'notify' && k !== 'block' && k !== 'lyric' && k !== 'login') h += F.sel('Удалить сообщение', 'it.del', it.del || '', [['', 'Не удалять'], ...[0.6, 1, 1.5, 2, 3, 5].map(x => [x, 'Через ' + String(x).replace('.', ',') + ' с — рассыплется в пыль'])]);
  if (k !== 'date' && k !== 'block' && k !== 'login') {
    h += `<h3>Оформление</h3>` + F.sel('Эффект при появлении', 'it.fx', it.fx || '', FX);
    h += F.text('Реакция под сообщением', 'it.react', it.react || '', 'например ❤️', 'Пусто — без реакции');
    h += `<details><summary>Дополнительно</summary>
      ${F.chk('Набор вручную', 'it.manualAct', it.act !== undefined && it.act !== null && it.act !== '', 'Сколько секунд идёт «печатает…» или набор в поле ввода.')}
      ${it.act !== undefined && it.act !== null && it.act !== '' ? F.range('Длительность набора', 'it.act', it.act, 0, 8, 0.1, ' с') : `<p class="hint">Сейчас авто: ${(e ? e.act : 0).toFixed(1)} с</p>`}
      ${pp(it.who)?.me && P.chat.showTime ? F.chk('Прочитано (две галочки)', 'it.read', it.read !== false) : ''}
    </details>`;
  }
  h += `<div class="acts2"><button type="button" data-act="up" ${idx === 0 ? 'disabled' : ''}>${ico('up')}Выше</button><button type="button" data-act="down" ${idx === P.items.length - 1 ? 'disabled' : ''}>${ico('down')}Ниже</button><button type="button" data-act="dup">${ico('copy')}Копия</button><button type="button" class="del" data-act="del">${ico('trash')}Удалить</button></div></div>`;
  const dl = R.querySelector('.designs.strip')?.scrollLeft, same = R.dataset.it === it.id; R.innerHTML = h; R.dataset.it = it.id; foldItem(R, it, same ? dl : undefined); R.scrollTop = same ? y : 0;
}
/* ---------- «Вид»: разделы настроек чата ---------- */
const NEWT = [/* own */'magenta', 'haze', 'iris', 'dawn', 'noir', 'dusk', 'winter', 'meadow', 'lemon', 'lilac', 'sky', 'gold', 'snowfall', 'cosmos', 'pink', 'frost', 'iceberg', /* /own */'morning', 'apricot', 'matcha', 'powder', 'graphite', 'cocoa', 'lagoon', 'amber', 'cherry', 'ruby', 'emerald', 'amethyst', 'sapphire']; // эти темы первыми
/* цвет темы — по её фону: для кнопок-фильтров и для «фона в цвет подарка» */
const HUES = [['', 'Все'], ['red', 'Красные'], ['pink', 'Розовые'], ['warm', 'Жёлтые и оранжевые'], ['green', 'Зелёные'], ['cyan', 'Голубые'], ['blue', 'Синие'], ['violet', 'Фиолетовые'], ['mono', 'Чёрные, серые, белые']]; let hueF = '';
function hsvOf(L) { const c = [0, 0, 0]; L.forEach(h => { let x = h.slice(1); if (x.length === 3) x = [...x].map(q => q + q).join(''); const n = parseInt(x, 16); c[0] += n >> 16 & 255; c[1] += n >> 8 & 255; c[2] += n & 255; }); const [r, g, b] = c.map(v => v / L.length / 255), hi = Math.max(r, g, b), lo = Math.min(r, g, b), d = hi - lo; return { h: d ? ((hi === r ? (g - b) / d : hi === g ? 2 + (b - r) / d : 4 + (r - g) / d) * 60 + 360) % 360 : 0, s: hi ? d / hi : 0, v: hi, d }; }
function hueName({ h, d }) { return d < 0.075 ? 'mono' : h < 14 || h >= 345 ? 'red' : h < 64 ? 'warm' : h < 168 ? 'green' : h < 206 ? 'cyan' : h < 242 ? 'blue' : h < 290 ? 'violet' : 'pink'; }
const isTone = k => /^tone/.test(k), hues = () => Object.keys(C.THEMES).some(isTone) ? [HUES[0], ['tone', 'Один стиль'], ...HUES.slice(1)] : HUES;
const themeHue = v => hueName(hsvOf(v.wall.slice(1).filter(c => /^#/.test(c))));
const GIFTBG = { red: 'ruby', pink: 'cherry', warm: 'amber', green: 'emerald', cyan: 'lagoon', blue: 'sapphire', violet: 'amethyst', mono: 'graphite' };
function themeBtns(cls) {
  const c = P.chat, wall = v => v.wall[0] === 'r' ? `radial-gradient(circle at 55% 30%,${v.wall[1]},${v.wall[2]} 50%,${v.wall[3]})` : `linear-gradient(160deg,${v.wall[1]},${v.wall[2]})`, b = (k, bg, o, m, n) => `<button type="button" data-theme="${k}" class="${c.theme === k ? 'on' : ''}" aria-pressed="${c.theme === k}"><i style="background:${bg};--o:${o};--m:${m}"></i><span>${n}</span></button>`;
  // похожие рядом: сначала «Один стиль», дальше по цвету, внутри — от светлых к тёмным
  const lum = v => hsvOf(v.wall.slice(1).filter(x => /^#/.test(x))).v, E = Object.entries(C.THEMES), G = hues().slice(1).map(([h, n]) => [h, n, E.filter(([k, v]) => h === 'tone' ? isTone(k) : !isTone(k) && themeHue(v) === h)]).filter(g => g[2].length), one = ([k, v]) => b(k, wall(v), v.other, v.me === '#fff' ? '#e8e8e8' : v.me, v.n);
  if (!G.some(g => g[0] === hueF)) hueF = '';
  if (!cls && !hueF) for (let i = 0; i < G.length - 1; i++) if (G[i][0] !== 'tone' && G[i][2].length < 3) { G[i + 1][1] = G[i][1] + ' и ' + G[i + 1][1].toLowerCase(); G[i + 1][2].unshift(...G[i][2]); G.splice(i--, 1); }
  return `<div class="themes ${cls || ''}">${G.filter(g => cls || !hueF || g[0] === hueF).map(([h, n, L]) => (cls || hueF ? '' : `<h4>${n}</h4>`) + (h === 'tone' ? L : L.sort((x, y) => lum(y[1]) - lum(x[1]))).map(one).join('')).join('')}${cls || hueF ? '' : '<h4>Свои</h4>'}${b('custom', `linear-gradient(160deg,${esc(c.custom.wallA)},${esc(c.custom.wallB)})`, esc(c.custom.other), esc(c.custom.me), 'Свои цвета')}</div>`;
}
const zoomSeg = () => F.seg('Масштаб чата', 'chat.zoom', +P.chat.zoom || 1, C.ZOOMS);
const LOOKS = {
  theme: ['Тема чата', () => { const c = P.chat;
    return `<div class="hues">${hues().map(([k, n]) => `<button type="button" data-act="hue:${k}" class="${hueF === k ? 'on' : ''}" aria-pressed="${hueF === k}">${n}</button>`).join('')}</div>` + themeBtns() + (c.theme !== 'custom' ? '' : `<label class="f">Свои цвета</label><div class="cols">${[['wallA', 'Фон 1'], ['wallB', 'Фон 2'], ['other', 'Слева'], ['me', 'Справа'], ['accent', 'Акцент']].map(([k, l]) => `<label><input type="color" data-f="custom.${k}" value="${esc(c.custom[k])}">${l}</label>`).join('')}</div>` + F.chk('Тёмный текст и панели', 'custom.dark', c.custom.dark ? 0 : 1, '').replace('data-re="1"', 'data-re="1" data-inv="1"')); }],
  back: ['Фон и узор', () => { const c = P.chat;
    return F.sel('Узор поверх фона', 'chat.pattern', c.pattern === true ? 'dots' : (c.pattern || ''), [['', 'Без узора'], ...Object.entries(C.PATS)])
      + (c.pattern === 'sym' ? F.text('Символ или эмодзи для узора', 'chat.patSym', c.patSym || '', '✦', 'Например: 🎄 ❄ ⭐ $ или буква') : '') + F.chk('Падающий снег', 'chat.snow', !!c.snow)
      + `<label class="f">Своё фото на фон</label>` + fileBox('chat.wallImage', c.wallImage, 'image/*', 'Не выбрано')
      + F.sel('Зелёный фон (хромакей)', 'chat.chroma', c.chroma || '', [['', 'Выключен'], ['green', 'Зелёный'], ['blue', 'Синий']]) + '<p class="hint">Одноцветный фон убирается в CapCut: «Удалить фон → Хромакей». Так чат ложится на ваше видео.</p>'; }],
  frame: ['Формат кадра', () => { const c = P.chat, k = fmtKey();
    return `<div class="frames">${Object.entries(FR).map(([f, [a, b, n, sub]]) => { const q = 54 / Math.max(a, b); return `<button type="button" data-set="chat.fmt" data-val="${f}" class="${f === k ? 'on' : ''}" aria-pressed="${f === k}"><i><u class="${f === 'tiktok' ? 'tt' : ''}" style="width:${a * q}px;height:${b * q}px"></u></i>${n}<small>${sub}</small></button>`; }).join('')}</div>` + zoomSeg()
      + (k !== 'tiktok' ? '' : F.text('Текст сверху', 'chat.caption', c.caption || '', 'Например: когда @covesms дарит номера', 'Пусто — полоса без текста.') + F.text('Текст снизу', 'chat.caption2', c.caption2 || '', 'Например: подпишись') + F.seg('Цвет полос', 'chat.outside', c.outside === 'wall' ? 'wall' : '#000', [['#000', 'Чёрные'], ['wall', 'Как фон чата']]) + F.seg('Размер текста на полосах', 'chat.capSize', c.capSize || 21, [[17, 'Мелкий'], [21, 'Обычный'], [25, 'Крупный']]) + F.range('Полоса сверху', 'chat.barTop', c.barTop ?? 16, 0, 35, 1, '%') + F.range('Полоса снизу', 'chat.barBottom', c.barBottom ?? 16, 0, 35, 1, '%') + F.chk('Скруглить углы чата', 'chat.frameRound', !!c.frameRound))
      + (k === 'wide' ? F.chk('Рамка телефона', 'chat.device', c.device !== false) + F.text('Текст сбоку', 'chat.caption', c.caption || '', 'Например: @covesms дарит номера', 'Крупная надпись слева от телефона.') : '')
      + (['square', 'portrait', 'three'].includes(k) ? F.chk('Показать телефон в центре', 'chat.device', !!c.device) : '')
      + (k !== 'tiktok' && k !== 'wide' ? F.text('Текст над чатом', 'chat.caption', c.caption || '', 'Например: когда выиграл в розыгрыше') + (c.caption ? F.chk('Надпись сразу под шапкой', 'chat.capTop', !!c.capTop) : '') : '')
      + (aspect()[0] === 9 ? `<label class="chk">Показать, где кнопки TikTok<input type="checkbox" data-act="safe" ${safe ? 'checked' : ''}></label><p class="hint">Видно только здесь, в готовом ролике этого нет.</p>` : ''); }],
  size: ['Размеры', () => { const c = P.chat;
    return F.pct('Карточки подарков и номеров', 'chat.nftK', c.nftK || 0.8, 0.5, 1.2) + F.pct('Подарок на карточке', 'chat.artK', c.artK || 1, 0.6, 1.3) + F.pct('Подписи на карточке', 'chat.txtK', c.txtK || 1, 0.7, 1.4) + F.pct('Крупная строчка песни', 'chat.lineBig', +c.lineBig || 0, 0, 1.5)
      + F.range('Текст сообщений', 'chat.fontSize', c.fontSize || 15, 12, 22, 0.5, '') + F.pct('Ширина длинных сообщений', 'chat.textW', c.textW || 0.78, 0.5, 0.9) + F.seg('Шапка и поле ввода', 'chat.uiSize', c.uiSize === 'l' ? 'l' : 'm', [['m', 'Компактные'], ['l', 'Крупные']]) + zoomSeg() + RESET('size'); }],
  gift: ['Подарки и NFT', () => { const c = P.chat, cf = c.confetti || '';
    return F.seg('Как появляется подарок', 'chat.giftIn', c.giftIn || 'soft', [['soft', 'Мягко'], ['flash', 'Со вспышкой'], ['calm', 'Просто стоит']])
      + F.seg('Конфетти', 'chat.confetti', cf, [['', 'Звёзды'], ['round', 'Кружочки'], ['rain', 'Дождь'], ['tint', 'В цвет подарка'], ['off', 'Нет']]) + (cf === 'off' ? '' : F.pct('Сколько конфетти', 'chat.confK', c.confK || 1, 0.2, 2) + F.chk('Конфетти за карточкой', 'chat.confBack', c.confBack ?? true, 'Слова на карточке остаются видны.'))
      + F.seg('Строка над карточкой', 'chat.giftWord', c.giftWord || '', [['', 'Отправил(а)'], ['pass', 'Передал(а)']]) + F.inv('Показывать строку над карточкой', 'chat.noHead', !!c.noHead) + F.inv('Ленточка в углу', 'chat.noRibbon', !!c.noRibbon) + F.inv('Модель, фон и узор на NFT', 'chat.noAttrs', !!c.noAttrs) + F.inv('Тёмная рамка вокруг NFT', 'chat.noFrame', !!c.noFrame)
      + F.seg('Кнопка «Посмотреть»', 'chat.btns', c.noBtn ? 'none' : c.btns || '', [['', 'Как у карточки'], ['all', 'У всех'], ['none', 'Ни у кого']])
      + F.pct('Яркость узора на NFT', 'chat.patA', c.patA ?? 1, 0, 2) + F.chk('Матовые карточки', 'chat.frost', !!c.frost, 'У обычных подарков мягко просвечивает фон чата.') + F.chk('Прошлая карточка бледнеет', 'chat.dimPrev', c.dimPrev ?? !!c.capTop) + RESET('gift'); }],
  head: ['Шапка чата', () => { const c = P.chat, others = P.people.filter(p => !p.me);
    return F.seg('', 'chat.type', c.type || 'personal', [['personal', 'Личный чат'], ['group', 'Группа']]) + (c.type === 'group' ? F.text('Название группы', 'chat.groupName', c.groupName || '') + F.text('Подпись под названием', 'chat.groupStatus', c.groupStatus || '', P.people.length + ' участников', 'Пусто — число участников')
      : F.sel('Собеседник в шапке', 'chat.head', c.head || others[0]?.id, P.people.map(p => [p.id, p.name])) + F.text('Имя в шапке', 'chat.title', c.title || '', pp(c.head)?.name || '', 'Пусто — имя собеседника') + F.text('Статус', 'chat.status', c.status || '', 'в сети') + F.chk('Значок-звезда у имени', 'chat.verified', c.verified) + F.text('Эмодзи после имени', 'chat.badge', c.badge || '', 'Например: 👑 🔥 🎄')) + F.range('Непрочитанные у стрелки «назад»', 'chat.unread', c.unread || 0, 0, 99, 1, ''); }],
  phone: ['Экран телефона', () => { const c = P.chat;
    return F.chk('Время и батарея сверху', 'chat.statusBar', c.statusBar !== false) + (c.statusBar === false ? '' : `<div class="row"><div>${F.text('Время', 'chat.clock', c.clock)}</div><div>${F.text('Сеть', 'chat.net', c.net)}</div></div>` + F.range('Заряд батареи', 'chat.battery', c.battery, 1, 100, 1, '%'))
      + F.seg('Кнопка справа от поля ввода', 'chat.rightIcon', c.rightIcon || 'cam', [['cam', 'Камера'], ['mic', 'Микрофон']]) + F.chk('Значок подарка в поле ввода', 'chat.giftIcon', c.giftIcon !== false) + F.chk('Размытие под шапкой', 'chat.topBlur', c.topBlur !== false)
      + F.text('Метка под шапкой', 'chat.staged', c.staged || '', 'инсценировка', 'Видно, что переписка постановочная. Пусто — без метки.') + F.chk('Только сообщения, без шапки и поля ввода', 'chat.hideUi', c.hideUi) + F.chk('Одна карточка на экране', 'chat.solo', !!c.solo, 'Новый подарок встаёт на место прошлого.'); }],
  msgs: ['Сообщения', () => { const c = P.chat;
    return F.seg('Появление', 'chat.appear', c.appear || 'slide', [['slide', 'Выезжает'], ['fade', 'Плавно'], ['pop', 'С зумом']]) + ((c.appear || 'slide') === 'slide' ? F.chk('Мягкий выезд', 'chat.glide', !!c.glide, 'Карточки трогаются и останавливаются плавно.') : '') + F.chk('Время и галочки', 'chat.showTime', c.showTime) + (c.showTime ? F.text('Время первого сообщения', 'chat.msgTime', c.msgTime, '23:44', 'Дальше время меняется там, где вы его зададите.') : '')
      + F.chk('«печатает…» в шапке', 'chat.typing', c.typing !== false) + F.chk('Пузырь с точками в чате', 'chat.dots', c.dots === true) + F.chk('Мои сообщения набираются в поле ввода', 'chat.typeInput', c.typeInput !== false) + (c.typeInput !== false ? F.range('Скорость набора', 'chat.cps', c.cps || 12, 4, 40, 1, ' симв/с') + F.seg('Как набирают', 'chat.typeVar', c.typeVar ?? 1, [[0, 'Ровно'], [1, 'Живо'], [1.8, 'С заминками']]) : '')
      + ((c.appear || 'slide') === 'slide' ? F.range('За сколько выезжает карточка', 'chat.slide', +c.slide || (c.glide ? 0.5 : 0.42), 0.2, 1.4, 0.1, ' с') : '') + F.pct('Как долго собеседник печатает', 'chat.typeK', c.typeK || 1, 0.4, 2.5) + RESET('msgs'); }],
  over: ['Видео поверх чата', () => { const o = P.over;
    return fileBox('over.id', o?.id, 'video/*,image/*', 'Не выбрано') + (!o ? '<p class="hint">Окошко с вашим видео стоит поверх переписки, а сообщения можно расставить ему в такт.</p>' : F.seg('Форма окошка', 'over.shape', o.shape || 'round', [['round', 'Квадрат'], ['circle', 'Круг'], ['src', 'Как в файле']]) + F.range('Размер', 'over.w', o.w || 0.42, 0.15, 1, 0.05, '') + (o.dur ? F.chk('Звук этого видео', 'over.sound', o.sound !== false) + F.chk('Ролик не короче этого видео', 'over.fit', o.fit !== false) : '') + '<p class="hint">Окошко двигается пальцем прямо в ролике, белый уголок меняет размер.</p>')
      + `<button type="button" class="btn w" data-act="beat">${ico('tap')}Сообщения в такт</button><button type="button" class="btn w" data-act="rhythm">${ico('bolt')}Подарки в такт</button>`; }],
  snd: ['Музыка и звуки', () => { const c = P.chat, m = P.music, mp = m ? (m.preset || '_file') : '';
    return F.sel('Фоновая музыка', 'music.preset', mp, [['', 'Без музыки'], ...(window.MUSIC ? MUSIC.presets.map(x => [x.id, x.name + ' — ' + x.desc]) : []), ['_file', 'Свой файл (mp3 / mp4)…']]) + (mp === '_file' ? `<div style="margin-top:8px">${fileBox('music.id', m?.id, 'audio/*,video/*', 'Файл не выбран')}</div>` : '')
      + `<button type="button" class="btn w" data-act="rhythm" style="margin:10px 0 4px">${ico('bolt')}Подарки в такт</button>`
      + (m && (m.preset || m.id) ? F.range('Громкость музыки', 'music.vol', m.vol ?? 70, 0, 100, 1, '%') + F.range('Начать трек с', 'music.off', m.off || 0, 0, m.preset ? 60 : Math.max(1, Math.floor(MEDIA.get(m.id)?.dur || 60)), 0.5, ' с') : '') + (m?.preset ? '<p class="hint">Эту музыку собирает сама студия, авторских прав на неё ни у кого нет.</p>' : '')
      + F.chk('Звуки сообщений', 'chat.sfx', c.sfx !== false) + (c.sfx === false ? '' : (window.SFX ? F.sel('Звук входящего сообщения', 'chat.sndIn', c.sndIn || 'msg', SFX.kinds.filter(k => k.id !== 'sent').map(k => [k.id, k.name])) : '') + F.range('Громкость звуков', 'chat.sfxVol', c.sfxVol ?? 60, 0, 100, 1, '%')); }],
  time: ['Начало и конец', () => { const c = P.chat, o = c.outro || {};
    return F.chk('Начать сразу', 'chat.instant', !!c.instant, 'Первое сообщение стоит уже на первом кадре.') + (c.instant ? '' : F.range('Пауза в начале', 'chat.startPause', c.startPause ?? 0.4, 0, 5, 0.1, ' с')) + F.range('Пауза в конце', 'chat.endPause', c.endPause ?? 1.5, 0, 8, 0.1, ' с') + F.chk('Затемнение в конце', 'chat.fadeOut', c.fadeOut !== false)
      + F.text('Знак автора на видео', 'chat.mark', c.mark || '', 'Пусто — без знака', 'Полупрозрачный ник гуляет по кадру, чтобы ролик не выдали за свой. Например: ' + (c.title || '@covesms')) + (c.mark ? F.pct('Насколько заметен знак', 'chat.markA', c.markA ?? 0.3, 0.1, 0.8) : '')
      + F.chk('Концовка «Найди в поиске @ник»', 'chat.outro.on', !!o.on) + (o.on ? F.text('Ник в поиске', 'chat.outro.text', o.text || '', c.title || '@covesms') + F.text('Надпись', 'chat.outro.title', o.title || '', 'Найди в поиске', '«-» — без надписи') + F.range('Длительность концовки', 'chat.outro.len', o.len || 3, 1.5, 8, 0.5, ' с') : ''); }],
};
/* «Вернуть как было»: убирает свои значения раздела */
const RKEYS = { size: ['nftK', 'artK', 'txtK', 'fontSize', 'textW', 'uiSize', 'zoom'], gift: ['giftIn', 'confetti', 'confK', 'confBack', 'giftWord', 'noHead', 'noRibbon', 'noAttrs', 'noFrame', 'btns', 'noBtn', 'patA', 'frost', 'dimPrev'], msgs: ['cps', 'typeVar', 'slide', 'typeK', 'glide', 'appear', 'typing', 'dots', 'typeInput'] };
const BACK0 = () => { const T = TEMPLATES.find(x => x.id === P.tpl); try { return T ? T.make('nft').chat : {}; } catch (e) { return {}; } }; // как было в сценарии
function RESET(k) { return `<button type="button" class="btn w" data-act="setBack:${k}" style="margin-top:14px">${ico('undo')}Вернуть как было</button>`; }
const ALL = ['size', 'gift', 'msgs', 'theme', 'back', 'head', 'phone', 'frame', 'snd', 'time', 'over']; let allQ = '';
LOOKS.all = ['Все настройки', () => `<input type="search" id="allq" value="${esc(allQ)}" placeholder="Найти: размер, конфетти, снег…" aria-label="Найти настройку" autocomplete="off"><div class="mg all">${ALL.map(k => `<details data-fold="all:${k}" ${opened.has('all:' + k) ? 'open' : ''}><summary><span>${LOOKS[k][0]}</span>${ico('next')}</summary><div class="mbody">${LOOKS[k][1]()}</div></details>`).join('')}</div><p class="hint" id="allno" hidden>Такой настройки нет. Попробуйте другое слово.</p>`];
function allFind() { // поиск: остаются только подходящие строки, разделы с ними раскрыты
  const box = document.querySelector('.mg.all'); if (!box) return; const q = allQ.trim().toLowerCase().replace(/ё/g, 'е'), has = s => s.toLowerCase().replace(/ё/g, 'е').includes(q); let any = 0;
  box.querySelectorAll(':scope>details').forEach(d => { const whole = !q || has(d.querySelector('summary span').textContent), kids = [...d.querySelector('.mbody').children]; let on = whole, n = 0; kids.forEach(x => { if (x.tagName === 'LABEL') on = whole || has(x.textContent); else if (x.classList.contains('btn') || x.classList.contains('frames') || x.classList.contains('hues') || x.classList.contains('themes')) on = whole; x.classList.toggle('gone', !on); if (on) n++; }); d.hidden = !n; if (n) any++; if (q) d.open = true; else d.open = opened.has(d.dataset.fold); });
  $('allno').hidden = !!any;
}
/* плитки «Вида»: на каждой кусочек этого же ролика */
const barsSvg = on => `<svg viewBox="0 0 120 40" class="wv" aria-hidden="true">${[8, 15, 24, 12, 30, 20, 34, 16, 26, 10, 22, 32, 14, 24, 9].map((h, i) => `<path d="M${8 + i * 7.4} ${20 - h / 2}v${h}" ${on ? '' : 'opacity=".35"'}/>`).join('')}</svg>`;
function lookLeft(L, x) {
  const c = P.chat, m = P.music, T = C.theme(P), song = songItems().length, z = +c.zoom || 1, o = P.over && MEDIA.get(P.over.id);
  const name = m ? (m.preset ? presetName(m.preset) : MEDIA.get(m.id)?.name || 'Свой файл') : 'Без музыки', tile = (act, v, n, sub, cls) => `<button type="button" class="wt ${cls || ''}" data-act="${act}"><span class="v">${v}</span><span class="n"><b>${n}</b><small>${esc(sub || '')}</small></span></button>`, cvs = k => `<canvas data-v="${k}"></canvas>`;
  L.innerHTML = `<div class="pad"><div class="wg"><button type="button" class="wt w2 allset" data-act="look:all">${ico('set')}<span><b>Все настройки</b><small>Размеры, подарки, текст, фон, звук</small></span>${ico('next')}</button><div class="wt w2"><div class="top"><b>Тема</b><button type="button" class="lnk" data-act="look:theme">Все</button></div>${themeBtns('strip')}</div>
  ${tile('look:back', cvs('wall'), 'Фон и узор', c.chroma ? 'Хромакей' : c.wallImage ? 'Своё фото' : c.snow ? 'Снег' : c.pattern ? C.PATS[c.pattern === true ? 'dots' : c.pattern] : 'Без узора')}
  ${tile('look:frame', cvs('frame'), 'Формат', FR[fmtKey()][2] + (z > 1 ? ', ' + (C.ZOOMS.find(q => q[0] === z)?.[1] || '').toLowerCase() : ''))}
  ${tile('look:gift', cvs('gift'), 'Подарки и NFT', { soft: 'Появляются мягко', flash: 'Со вспышкой', calm: 'Просто стоят' }[c.giftIn || 'soft'])}
  ${tile('look:size', cvs('size'), 'Размеры', 'Карточки ' + Math.round((c.nftK || 0.8) * 100) + '%')}
  ${tile('look:head', cvs('head'), 'Шапка чата', c.type === 'group' ? 'Группа' : c.title || 'Личный чат')}
  ${tile('look:snd', barsSvg(m), 'Музыка и звуки', name)}
  ${window.RHYTHM ? tile('rhythm', ico('bolt'), 'Подарки в такт', 'Студия сама найдёт удары') : ''}
  ${tile('beat', ico('tap'), 'Сообщения в такт', 'Нажимайте под музыку')}
  ${song ? tile('songText', ico('lyric'), 'Текст песни', song + ' ' + plural(song, 'строчка', 'строчки', 'строчек')) : ''}
  ${tile('look:msgs', `<span class="bub" style="--o:${T.other};--m:${T.me}"></span>`, 'Сообщения', { slide: 'Выезжают', fade: 'Плавно', pop: 'С зумом' }[c.appear || 'slide'])}
  ${tile('look:over', o ? (o.kind === 'img' ? `<img src="${o.url}" alt="">` : `<video src="${o.url}" muted playsinline preload="metadata"></video>`) : ico('film'), 'Видео поверх чата', o ? o.name : 'Нет')}
  ${tile('look:phone', cvs('phone'), 'Экран телефона', c.hideUi ? 'Только сообщения' : c.clock || '')}
  ${tile('look:time', '<span class="ends"></span>', 'Начало и конец', c.instant ? 'Начинается сразу' : c.outro?.on ? 'С концовкой' : 'Паузы')}
  ${window.NY ? tile('ny', '<span class="nyv"></span>', 'Новогодний вид', NY.on ? 'Включён' : 'Выключен', NY.on ? 'on' : '') : ''}</div></div>`;
  const st = L.querySelector('.strip'), on = st.querySelector('.on'); st.scrollLeft = x !== undefined ? x : on ? on.offsetLeft - 60 : 0;
  const ny = L.querySelector('.nyv'); if (ny) { const d = document.documentElement.classList.contains('dark'), f = NY.fir(64, 72, 3, d); ny.append(NY.garland(ny.clientWidth || 150, d), f); }
  clearTimeout(lookT); lookT = setTimeout(paintLook, 30);
}
let lookT = 0;
function paintLook() {
  const cs = [...document.querySelectorAll('#lbody canvas[data-v]')]; if (!cs.length || exporting || mob() && sheet) return;
  const k = Math.min(2, devicePixelRatio || 1), W = Math.round(cs[0].clientWidth * k), H = Math.round(cs[0].clientHeight * k); if (!W) return;
  const mk = (h, items, ch) => { const c = document.createElement('canvas'), Q = Object.assign({}, P, { items, over: null, chat: Object.assign({}, P.chat, { format: 'square', frame: 'full', device: false, caption: '', caption2: '', fadeOut: false, instant: true, outro: null, solo: false }, ch) }); c.width = W; c.height = h; const pl = C.plan(Q), g = pl.list.filter(e => e.it.kind === 'nft').pop(); C.render(c.getContext('2d'), Q, g ? Math.min(pl.total, g.reveal + 1.6) : pl.end, { media: M, plan: pl }); return c; };
  const wall = mk(H, [], { hideUi: true }), full = mk(Math.round(W * 1.7), P.items.filter(i => i.kind !== 'block' && i.kind !== 'login' && i.kind !== 'lyric').slice(-14), {}), top = Math.round(W * (P.chat.statusBar !== false ? 0.105 : 0));
  cs.forEach(c => {
    const x = c.getContext('2d'), v = c.dataset.v; c.width = W; c.height = H;
    if (v === 'wall') x.drawImage(wall, 0, 0);
    else if (v === 'frame') { x.drawImage(wall, 0, 0); x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(0, 0, W, H); const q = Math.min(H * 0.84 / cv.height, W * 0.8 / cv.width), w = cv.width * q, h = cv.height * q; x.imageSmoothingQuality = 'high'; x.beginPath(); x.roundRect ? x.roundRect((W - w) / 2, (H - h) / 2, w, h, 5 * k) : x.rect((W - w) / 2, (H - h) / 2, w, h); x.save(); x.clip(); x.drawImage(cv, (W - w) / 2, (H - h) / 2, w, h); x.restore(); x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 1.5 * k; x.stroke(); }
    else x.drawImage(full, 0, v === 'head' ? -top : v === 'phone' ? H - full.height : -Math.round((full.height - H) * 0.62));
  });
}
/* сообщение: сначала главное, остальное свёрнуто */
const opened = new Set(), MAIN = {
  num: ['Дизайн', 'Какой мамонт', 'Анимация льда', 'Страна', 'Фон', 'Строчка под номером', 'Надпись над подарком', 'Анимация открытия'], nft: ['Предмет', 'Своя картинка подарка', 'Обычный подарок за звёзды', 'Цена в звёздах', 'Текст на карточке', 'Фон карточки', 'Название NFT', 'Заголовок'], notify: ['Заголовок', 'Текст уведомления', 'Флаг страны справа'],
  gift: ['Подарок', 'Показать передачу', 'Сколько держать окно передачи', 'Подарок передали', 'Открыть окошко', 'Сколько держать окошко', 'Цена в звёздах', 'Текст на карточке', 'Название', 'Модель', 'Фон', 'Узор'],
  choice: ['Плитка 1', 'Плитка 2', 'Плитка 3', 'Текст под плитками', 'Подсветить выбранный'], lyric: ['Строчка', 'Номер страны под строчкой', 'Фон'], login: ['Стиль экрана', 'Страна номера', 'Номер без кода страны', 'Надпись над клавишами', 'Верный код', 'Неверные коды'], flag: ['Страна', 'Год', 'Текст'],
};
function foldItem(R, it, st) {
  const pad = R.firstElementChild, kids = [...pad.children], tail = pad.querySelector('.acts2'), secs = [{ name: '', L: [] }]; let f = null;
  kids.forEach(n => { if (n === tail) return; if (n.tagName === 'H3') { secs.push({ name: n.textContent, L: [] }); f = null; return; } if (n.tagName === 'LABEL' || !f || n.tagName === 'DETAILS') secs[secs.length - 1].L.push(f = { lab: n.tagName === 'LABEL' ? n.firstChild?.textContent.trim() : '', n: [n] }); else f.n.push(n); });
  const main = secs[0].L, M2 = MAIN[it.gift && it.kind === 'nft' ? 'gift' : kindOf(it)], top = M2 ? M2.map(l => main.find(x => x.lab === l)).filter(Boolean) : main, rest = main.filter(x => !top.includes(x)), of = n => secs.find(x => x.name === n)?.L || [];
  const box = document.createElement('div'), g = document.createElement('div'); box.className = 'pad'; g.className = 'mg'; top.forEach(x => box.append(...x.n));
  const fold = (n, ic, L) => { if (!L.length) return; const d = document.createElement('details'), b = document.createElement('div'); d.dataset.fold = n; d.open = opened.has(n); d.innerHTML = `<summary>${ico(ic)}<span>${n}</span>${ico('next')}</summary>`; b.className = 'mbody'; L.forEach(x => b.append(...x.n)); d.append(b); g.append(d); };
  fold(M2 ? 'Кто отправил и другое' : 'Другое', 'dots', rest); fold('Пауза и время', 'clock', of('Тайминг')); fold('Эффект и реакция', 'star', of('Оформление'));
  box.append(g, tail); R.replaceChildren(box);
  const ds = box.querySelector('.designs'); if (ds && mob()) { ds.classList.add('strip'); const on = ds.querySelector('.on'); ds.scrollLeft = st !== undefined ? st : on ? on.offsetLeft - 60 : 0; }
}
for (const id of ['lbody', 'rbody']) $(id).addEventListener('toggle', e => { const n = e.target.dataset?.fold; if (n) e.target.open ? opened.add(n) : opened.delete(n); }, true);
/* Спам: три и больше одинаковых сообщения подряд от одного человека. На дорожке и в списке это один блок «ТЕКСТ ×16»; [[сообщение, …], …] */
const twin = i => i.who + '|' + i.kind + '|' + brief(i).toLowerCase() + '|' + (i.gift || i.media || i.country || '') + '|' + (i.design || '');
function runs() {
  const out = []; let k = null, L = []; const end = () => { if (L.length > 2) out.push(L); };
  for (const i of P.items) { const q = SYS.includes(i.kind) ? null : twin(i); if (q && q === k) L.push(i); else { end(); L = [i]; } k = q; } end(); return out;
}
const runOf = id => runs().find(r => r.some(i => i.id === id));
/* ---------- дорожки ---------- */
let runIds = new Set(), zoomWas = 0, zoomSet = 0; // сообщения раскрытой пачки; масштаб потом вернём
const runIs = r => r.some(i => runIds.has(i.id));
let PPS = clamp(+LS.get('cs.zoom') || 60, 20, 200); // точек на секунду
const pps = () => PPS;
const SYS = ['date', 'notify', 'block', 'lyric', 'login'], holdOf = i => +(i.hold ?? (i.open && i.open !== 'big' ? 2.4 : 1.2));
// что меняет правая ручка: сколько звучит, сколько держится на экране или сколько набирается
const tailOf = i => ({ voice: ['len', 'Длительность', 1, 60], circle: ['len', 'Длительность', 1, 60], lyric: ['len', 'На экране', 0.8, 10], notify: ['len', 'На экране', 1, 10], nft: ['hold', 'На экране', 0, 8], flag: ['hold', 'На экране', 0, 8], date: 0, block: 0, login: 0 })[i.kind] ?? ['act', 'Набор', 0, 8];
const spanOf = e => { const k = e.it.kind; return e.show - e.start + Math.max(e.len, k === 'nft' || k === 'flag' ? holdOf(e.it) : k === 'notify' ? +e.it.len || 3.5 : 0, 0.6, e.win ? e.win.end - e.show : 0); };
function lanesSpec() {
  const L = P.people.map(p => ({ id: p.id, label: p.name, p }));
  if (P.items.some(i => SYS.includes(i.kind))) L.push({ id: '_date', label: 'Вставки', ic: 'date' });
  if (P.over && MEDIA.get(P.over.id)) L.push({ id: '_ov', label: 'Поверх', ic: 'film' });
  L.push({ id: '_mus', label: 'Музыка', ic: 'music' });
  return L;
}
const tlHid = () => mob() && (sheet || appEl.dataset.pane !== 'video');
/* пачка на дорожке: остаётся блок первого сообщения с «×16» и рисками, у раскрытой — номера */
function packTl(RR, op) {
  const el = i => $('lanes').querySelector(`.blk[data-id="${i.id}"]`); op?.forEach((i, k) => el(i)?.firstChild.insertAdjacentHTML('afterbegin', `<s>${k + 1}</s>`));
  for (const r of RR) {
    const b = r !== op && el(r[0]); if (!b) continue; r.slice(1).forEach(i => el(i)?.remove()); b.querySelectorAll('.h').forEach(h => h.remove());
    b.classList.add('run'); b.classList.toggle('on', r.some(i => i.id === sel)); b.dataset.run = r[r.length - 1].id; b.title = `${b.dataset.n} ×${r.length}, нажмите, чтобы раскрыть`;
    b.firstChild.insertAdjacentHTML('beforeend', `<em>×${r.length}</em>`); b.insertAdjacentHTML('beforeend', r.map(i => `<u data-at="${i.id}"></u>`).join(''));
  }
}
function renderTl() {
  $('tl').querySelector('.first')?.remove(); if (tlHid()) return;
  const RR = runs(), op = RR.find(runIs);
  const L = lanesSpec(), y = tsc.scrollTop, bar = (at, ic, n) => `<button type="button" class="blk flat" ${at} style="left:0"><i>${ico(ic)}<span>${esc(n)}</span></i></button>`;
  $('labs').innerHTML = '<div></div>' + L.map(l => op && l.id === op[0].who ? `<div class="fold"><button type="button" data-act="foldRun">${ico('up')}<span>Свернуть</span></button></div>` : `<div>${l.p ? avOf(l.p) : ico(l.ic)}<span>${esc(l.label)}</span></div>`).join('');
  $('lanes').innerHTML = L.map(l => {
    if (l.id === '_ov') return `<div class="lane">${bar('data-ov="1"', 'film', MEDIA.get(P.over.id).name)}</div>`;
    if (l.id === '_mus') { const mu = P.music && (P.music.preset ? { name: presetName(P.music.preset) } : MEDIA.get(P.music.id)); return `<div class="lane">${mu ? bar('data-mus="1"', 'music', mu.name) + `<button type="button" class="rh-lane" data-act="rhythm"><span>${ico('bolt')}В такт</span></button>` : `<button type="button" class="addmus" data-act="musPreset">${ico('plus')}Музыка</button><button type="button" class="addmus" data-pick="music.id" data-accept="audio/*,video/*">${ico('plus')}Свой файл</button><button type="button" class="addmus rh-lane3" data-act="rhythm">${ico('bolt')}В такт</button>`}</div>`; }
    return `<div class="lane">${PL.list.filter(e => l.id === '_date' ? e.sys : (!e.sys && e.p.id === l.id)).map(e => { const i = e.it, n = brief(i), pic = i.kind === 'text' ? '' : picOf(i); return `<button type="button" class="blk${e.sys ? ' flat' : ''}${i.id === sel ? ' on' : ''}" data-id="${i.id}"${e.sys ? '' : ` style="--c:${esc(laneC(e.p.color))}"`} title="${esc(n)}" data-n="${esc(n)}"><i>${pic || (i.kind === 'text' ? '' : ico(kindOf(i)))}<span>${esc(n || 'пусто')}</span></i><b class="h l"></b>${tailOf(i) ? '<b class="h r"></b>' : ''}</button>`; }).join('')}</div>`;
  }).join('');
  packTl(RR, op); placeTl(); tsc.scrollTop = y;
  if (!P.items.length) $('tl').insertAdjacentHTML('beforeend', `<div class="first"><span>Добавьте первое сообщение</span><button type="button" class="btn pri" data-act="write">${ico('text')}Написать</button></div>`);
}
// белый текст должен читаться на любом цвете человека: светлые цвета чуть темнее
const laneC = c => { const m = /^#(..)(..)(..)$/.exec(c || ''); if (!m) return c; const v = m.slice(1).map(x => parseInt(x, 16)), l = (v[0] * 299 + v[1] * 587 + v[2] * 114) / 1000, k = l > 135 ? 135 / l : 1; return `rgb(${v.map(x => Math.round(x * k)).join(',')})`; };
/* места полосок. Элементы не пересоздаём: палец держит именно этот */
function placeTl() {
  const s = pps(), vw = tsc.clientWidth, W = Math.max((PL.total + 3) * s, vw), by = new Map(PL.list.map(e => [e.it.id, e])), step = [0.5, 1, 2, 5, 10, 15, 30, 60].find(x => x * s >= 52) || 60;
  $('track').style.width = W + 'px'; let r = '';
  for (let i = 0; i * step * s < W; i++) r += `<span style="left:${i * step * s}px">${step < 1 && i % 2 ? (i * step).toFixed(1) : clk(i * step)}</span>` + (step * s > 60 ? `<i style="left:${(i + 0.5) * step * s}px"></i>` : '');
  $('ruler').innerHTML = r; $('endMark').style.left = PL.total * s + 'px';
  document.querySelectorAll('#lanes .lane').forEach(l => {
    const B = [...l.querySelectorAll('.blk[data-id]')], X = B.map(b => Math.max(0, by.get(b.dataset.id)?.start || 0) * s);
    B.forEach((b, i) => { const e = by.get(b.dataset.id), z = b.dataset.run && by.get(b.dataset.run); if (!e) return; const w = (z ? z.start - e.start + spanOf(z) : spanOf(e)) * s, free = i + 1 < B.length ? X[i + 1] - X[i] - 2 : 1e6, q = Math.max(26, Math.min(Math.max(w, 44), Math.max(free, 26))); b.style.left = X[i] + 'px'; b.style.width = q + 'px'; b.classList.toggle('out', q < 84 && free - q > 70); b.classList.toggle('slim', q < 84); b.style.setProperty('--f', Math.min(free - q - 14, 150) + 'px'); b.style.setProperty('--a', z ? 0 : clamp((e.show - e.start) * s / q * 100, 0, 100).toFixed(1) + '%'); if (z) b.querySelectorAll('u').forEach(u => { u.style.left = Math.min(q - 3, (by.get(u.dataset.at).show - e.start) * s) + 'px'; }); });
  });
  const ov = document.querySelector('#lanes [data-ov]'), mu = document.querySelector('#lanes [data-mus]'), ml = P.music && !P.music.preset && MEDIA.get(P.music.id)?.dur;
  if (ov) ov.style.width = Math.max(1, Math.min(P.over.dur || PL.total, PL.total)) * s + 'px'; if (mu) mu.style.width = (ml ? Math.max(0.5, Math.min(PL.total, ml - (+P.music.off || 0))) : PL.total) * s + 'px';
  headX = null; clockUi();
}
function selTl() { const r = sel && runOf(sel); document.querySelectorAll('#lanes .blk[data-id]').forEach(b => b.classList.toggle('on', b.dataset.id === sel || !!(b.dataset.run && r && r[0].id === b.dataset.id))); }
/* выбрали сообщение из пачки — она раскрывается, масштаб растёт, чтобы каждое было видно; выбрали другое — всё назад */
function runOpen(id) {
  const r = id && runOf(id), p0 = PPS, had = runIds.size; if (r && runIs(r)) { r.forEach(i => runIds.add(i.id)); return; } runIds = new Set(r ? r.map(i => i.id) : []); if (!had && !r) return;
  if (zoomWas) { if (PPS === zoomSet) PPS = zoomWas; zoomWas = 0; }
  if (r) { const S = r.map(i => PL.list.find(e => e.it.id === i.id)?.start || 0), d = Math.min(...S.slice(1).map((v, i) => Math.max(0.05, v - S[i]))), z = clamp(Math.ceil(34 / d), PPS, 200); if (z > PPS) { zoomWas = PPS; PPS = zoomSet = z; } }
  const at = r ? PL.list.find(e => e.it.id === r[0].id).start : tsc.scrollLeft / p0, x = r ? clamp(at * p0 - tsc.scrollLeft, 12, 60) : 0; $('zoom').value = PPS; renderTl(); tsc.scrollLeft = Math.max(0, at * PPS - x);
}

/* ---------- вкладки и листы ---------- */
const PANES = ['video', 'script', 'gifts', 'people', 'look'], sheetSet = v => { sheet = v; v ? appEl.dataset.sheet = v : delete appEl.dataset.sheet; };
const stub = f => !f || /\{\s*\}$/.test(String(f)); // витрины и меню ещё нет: catalog.js пустой
const navUi = () => [...$('mnav').children].forEach(b => { const on = b.dataset.pane === appEl.dataset.pane; b.classList.toggle('on', on); on ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); if (on) $('mnav').style.setProperty('--i', PANES.indexOf(b.dataset.pane)); });
function pane(p) {
  p = { settings: 'item', chat: 'look', media: 'people' }[p] || p; if (p === 'item') { openItem(); return; } if (!PANES.includes(p)) return;
  if (!mob() && p === 'video') p = lt; const was = appEl.dataset.pane; if (was !== p) note('pane', p);
  if (was === 'gifts' && p !== 'gifts') { window.APP.swap = null; window.CATALOG?.sleep?.($('gbody')); }
  if (sheet && (mob() || sheet === 'look')) { sheetSet(''); look = ''; }
  appEl.dataset.pane = p; appEl.classList.remove('tall'); navUi(); if (p !== 'video') lt = p;
  renderLeft(); renderRight(); renderTl(); if (p === 'gifts') giftsTab(); if (p === 'script') seeLi(true); regBack(); window.MOVES?.see(p);
}
let gOn = false;
function giftsTab(kind) {
  if (stub(window.CATALOG?.gifts)) return; const g = $('gbody'), go = () => { gOn = true; CATALOG.gifts(g); };
  if (!gOn) { go(); window.GIFTS?.ready?.then?.(() => { if (!g.querySelector('input')?.value) CATALOG.gifts(g); }).catch?.(() => { }); }
  CATALOG.sync?.(g);
  if (kind) { g.querySelector(`[data-c="tab:${kind}"]`)?.click(); g.scrollTop = 0; }
}
function sheetOn(v) {
  const was = sheet; sheetSet(v);
  if (mob() && !was) { document.activeElement?.blur?.(); appEl.classList.remove('tall'); $('right').classList.add('in'); setTimeout(() => $('right').classList.remove('in'), 300); }
  renderRight(); regBack();
}
function openItem() { if (!cur()) return; look = ''; if (mob()) sheetOn('item'); else { sheetSet(''); renderRight(); } }
function openLook(k) { if (!LOOKS[k]) return; look = k; sheetOn('look'); }
const openFormat = () => { if (isBig()) bigView(false); openLook('frame'); };
function sheetOff() {
  if (!sheet) return; sheetSet(''); look = ''; appEl.classList.remove('tall');
  if (listOld) renderList(); renderRight(); renderTl(); if (lt === 'look') renderLeft(); regBack();
}
/* кнопка «назад» Телеграма: сначала закрывает то, что открыто поверх, потом ведёт в меню */
function goBack() {
  if (dlg.open) { if (!exporting) closeDlg(); } else if (BEAT) beatEnd(false); else if (sheet && mob()) sheetOff(); else if (isBig()) bigView(false); else menu();
  regBack();
}
const regBack = () => { if ($('home').hidden) window.COVE_BOT?.back?.(goBack); else if (window.CATALOG?.page === 'home') window.COVE_BOT?.back?.(dlg.open ? () => { if (!exporting) closeDlg(); } : null); }; // на главной «назад» закрывает окно, а если окон нет — студию
new MutationObserver(regBack).observe($('home'), { attributes: true, attributeFilter: ['hidden'] }); // меню закрылось — «назад» снова наша
function menu() { stop(); if (!stub(window.CATALOG?.home)) CATALOG.home(); else menuSheet(); }
/* панель тянется пальцем: два положения, лист ещё и закрывается вниз */
function slide(el, y, done) { el.classList.add('slide'); el.style.transform = `translateY(${y}px)`; let ok = false; const f = e => { if (ok || e && e.target !== el) return; ok = true; el.removeEventListener('transitionend', f); el.classList.remove('slide'); done(); el.style.transform = ''; }; el.addEventListener('transitionend', f); setTimeout(f, 320); }
const gap2 = el => { const t = appEl.classList.contains('tall'); appEl.classList.remove('tall'); const a = el.offsetHeight; appEl.classList.add('tall'); const b = el.offsetHeight; appEl.classList.toggle('tall', t); return b - a; };
for (const el of [$('left'), $('right')]) el.addEventListener('pointerdown', e => {
  if (!mob() || e.button || !e.target.closest('.grab,.phd') || e.target.closest('.lnk') || getComputedStyle(el).position !== 'absolute') return;
  const y0 = e.clientY, d = gap2(el), was = appEl.classList.contains('tall') ? 0 : d, low = el.id === 'right' ? el.offsetHeight + was : d; let y = was, on = false, vy = 0, ly = y0, lt0 = e.timeStamp;
  const mv = ev => {
    const dy = ev.clientY - y0; if (!on && Math.abs(dy) < 5) return; if (!on) { on = true; el.setPointerCapture(e.pointerId); document.activeElement?.blur?.(); appEl.classList.add('tall'); }
    y = clamp(was + dy, 0, low); vy = (ev.clientY - ly) / Math.max(1, ev.timeStamp - lt0); ly = ev.clientY; lt0 = ev.timeStamp; el.style.transform = `translateY(${y}px)`;
  };
  const up = ev => {
    for (const [n, f] of [['pointermove', mv], ['pointerup', up], ['pointercancel', up]]) removeEventListener(n, f);
    const tap = !on && e.target.closest('.grab') && ev.type === 'pointerup'; if (!on && !tap) return; if (tap) { appEl.classList.add('tall'); el.style.transform = `translateY(${was}px)`; el.offsetHeight; }
    const goal = tap ? (was ? 0 : d) : Math.abs(vy) > 0.45 ? (vy < 0 ? 0 : y > d + 8 || el.id === 'right' && was ? low : d) : [0, d, low].reduce((a, b) => Math.abs(b - y) < Math.abs(a - y) ? b : a);
    slide(el, goal, () => { if (goal) appEl.classList.remove('tall'); if (goal === low && goal !== d) sheetOff(); });
  };
  for (const [n, f] of [['pointermove', mv], ['pointerup', up], ['pointercancel', up]]) addEventListener(n, f);
});
$('rdone').onclick = sheetOff;

/* ---------- действия ---------- */
/* настройки виджетов: рулетка, таймер, кубик, сотри-карта, цель, звонок */
function widForm(it, k) {
  const W = WIDGETS, tint = Object.entries(W.COLORS), face = [1, 2, 3, 4, 5, 6].map(n => [n, n]); let h = '';
  if (k !== 'call') h += F.text('Заголовок', 'it.title', it.title || '', 'Можно оставить пустым');
  if (k === 'wheel') { const L = W.lines(it.opts, 10); h += F.area('Что на рулетке (каждое с новой строки, до 10)', 'it.opts', it.opts || '', 'Мишка\nНомер\nНичего') + F.sel('Что выпадет', 'it.hit', it.hit || '1', L.map((s, i) => [i + 1, s])) + F.range('Сколько крутится', 'it.len', W.len(it), 1.5, 10, 0.5, ' с'); }
  if (k === 'timer') h += F.range('С какого числа', 'it.from', it.from || 5, 1, 60, 1, '') + F.range('За сколько секунд дойдёт до нуля', 'it.len', W.len(it), 1, 30, 0.5, ' с') + F.text('Что написать в конце', 'it.done', it.done || '', 'Время вышло');
  if (k === 'dice') h += F.seg('Первый кубик', 'it.a', it.a || 6, face) + F.seg('Второй кубик', 'it.b', it.b || 0, [[0, 'Нет'], ...face]) + F.text('Подпись после броска', 'it.text', it.text || '', 'Например: твой подарок') + F.range('Сколько катится', 'it.len', W.len(it), 0.8, 4, 0.1, ' с');
  if (k === 'scratch') { h += F.seg('Что под слоем', 'it.under', it.under || 'gift', [['gift', 'Подарок'], ['num', 'Номер'], ['text', 'Текст']]);
    if ((it.under || 'gift') === 'gift') h += `<button type="button" class="btn w pkg" data-act="widGift">${it.gift || window.MAMMOTH ? `<img src="${esc(window.GIFTS.url(it.gift || 'covemammoth-1'))}" alt="">` : ''}Выбрать подарок</button>` + F.text('Подпись на подарке', 'it.text', it.text || '', 'Можно оставить пустым');
    else if (it.under === 'num') h += F.sel('Страна', 'it.country', it.country || 'JP', window.FLAGS.list.map(f => [f.code, f.name + (f.dial ? '  +' + f.dial : '')])) + F.text('Надпись', 'it.text', it.text || '', 'Код страны');
    else h += F.text('Что написано под слоем', 'it.text', it.text || '', 'Приз');
    h += F.text('Надпись на слое', 'it.cover', it.cover || '', 'Сотри меня') + F.range('Сколько стирается', 'it.len', W.len(it), 1, 6, 0.1, ' с'); }
  if (k === 'goal') h += F.text('Было', 'it.from', it.from ?? '', '6400') + F.text('Стало', 'it.to', it.to ?? '', '9100') + F.text('Цель', 'it.goal', it.goal ?? '', '10000') + F.text('Чего', 'it.unit', it.unit || '', 'подписчиков') + F.range('Сколько растёт', 'it.len', W.len(it), 0.8, 8, 0.1, ' с');
  if (k === 'call') h += F.text('Кто звонит', 'it.title', it.title || '', pp(it.who)?.name || '', 'Пусто — имя и фото отправителя.') + F.seg('Чем закончится', 'it.how', it.how || 'take', [['take', 'Ответит'], ['drop', 'Сбросит'], ['miss', 'Пропустит']]) + F.range('Сколько звонит', 'it.len', W.len(it), 1, 10, 0.5, ' с');
  if (k !== 'call') h += k === 'dice' ? F.sel('Цвет кубика', 'it.color', it.color || '', [['', 'Белый'], ...tint.slice(1)]) : F.sel('Цвет', 'it.color', it.color || '', tint);
  return h;
}
const tight = n => !!window.CATALOG?.gate?.('many', P.items.filter(CATALOG.isG).length + n); // на пробе подарков в ролике немного
function addItem(kind, extra, stay) {
  if (/^(nft|num|flag)$/.test(kind) && tight(1)) return null;
  if (kind === 'num') { kind = 'nft'; extra = Object.assign({ art: 'num:strip', country: 'JP', design: 'ice', move: 'shake', back: 'auto', open: '' }, extra || {}); }
  const idx = P.items.findIndex(i => i.id === sel);
  const prev = idx >= 0 ? P.items[idx] : P.items[P.items.length - 1];
  const others = P.people.filter(p => !p.me);
  let who = prev ? prev.who : (others[0] || P.people[0]).id;
  if (kind === 'text' && prev && prev.kind !== 'date') { const pPrev = pp(prev.who); who = pPrev && pPrev.me ? (others[0] || P.people[0]).id : meP().id; }
  if (kind === 'flag' || kind === 'nft' || kind === 'choice' || kind === 'poll' || kind === 'notify' || kind === 'lyric' || kind === 'login' || WG(kind)) who = (others[0] || P.people[0]).id;
  if (WG(kind)) extra = Object.assign({}, WIDGETS.KIND[kind].d, extra || {});
  if (kind === 'choice') extra = Object.assign({ text: 'выбирай, но не ошибись с выбором' }, extra || {});
  if (kind === 'notify') extra = Object.assign({ text: 'Вам подарили аккаунт +1 🎁' }, extra || {});
  if (kind === 'lyric') extra = Object.assign({ text: 'ваша строчка', scene: 'tree', country: 'US', len: 3, gap: 0 }, extra || {});
  if (kind === 'login') extra = Object.assign({ style: 'black', country: 'JP', phone: '90 0000 2013', from: 'DE', code: '20138', bad: '12345, 00000', hook: 'номер мечты', gap: 0 }, extra || {});
  if (extra?.art === 'num:strip' && !extra.label && (extra.who || who) === heroOf(P).id) extra.label = nickOf(P) + ' дарит вам номер';
  const it = Object.assign({ id: uid(), kind, who, gap: 0.6 }, {
    text: kind === 'text' ? '' : kind === 'block' ? 'Разблокировать' : kind === 'date' ? today() : undefined,
    emoji: kind === 'sticker' ? '😎' : undefined,
    country: kind === 'flag' ? 'US' : undefined, open: kind === 'flag' || kind === 'nft' ? 'box' : undefined,
    art: kind === 'nft' ? 'avatar' : undefined, back: kind === 'nft' ? 'black' : undefined,
    picks: kind === 'choice' ? 'stocking,lamp,crystal' : undefined,
    title: kind === 'notify' ? '@covesms_bot' : undefined, len: (kind === 'voice' || kind === 'circle') ? 5 : kind === 'notify' ? 3.5 : undefined,
    question: kind === 'poll' ? 'Ваш вопрос?' : undefined, options: kind === 'poll' ? [{ t: 'Да', v: 60 }, { t: 'Нет', v: 40 }] : undefined,
  }, extra || {});
  Object.keys(it).forEach(k => it[k] === undefined && delete it[k]);
  change(() => { const first = !nums().length; P.items.splice(idx < 0 ? P.items.length : idx + 1, 0, it); if (first && nums().length) matchBg(); }); // первый номер приводит с собой фон
  select(it.id, true);
  if (!stay) { openItem(); setTimeout(() => { const f = $('f_it.text') || $('f_it.question'); if (f && !mob()) f.focus(); }, 30); }
  return it;
}
// несколько подарков сразу: отменяются тоже разом
function addMany(L) { if (tight(L.length)) return []; const was = undo.slice(), snap = JSON.stringify(P), r = L.map(f => addItem('nft', f, true)); undo = [...was, snap].slice(-150); topUi(); return r; }
const seeLi = now => { const li = sel && document.querySelector(`#list li[data-id="${sel}"],#list li[data-ids~="${sel}"]`); if (li) li.scrollIntoView({ block: now ? 'center' : 'nearest' }); else if (now && $('list')) { const s = $('list').parentElement; s.scrollTop = s.scrollHeight; } };
function select(id, seekTo) {
  sel = id; if (sheet === 'look') { sheetSet(''); look = ''; }
  if (seekTo) { const e = PL.list.find(x => x.it.id === id); if (e) { stop(); t = Math.min(PL.total, e.win ? e.win.tap - 0.32 : e.it.kind === 'nft' ? e.reveal + 1.3 : e.show + 0.6 + (e.len || 0) * 0.3); syncMedia(); } }
  runOpen(id); draw(); renderList(); renderRight(); selTl(); topUi(); seeLi();
  const b = document.querySelector(`#lanes .blk[data-id="${id}"]`); if (b) { const x = b.offsetLeft, w = tsc.clientWidth; if (x < tsc.scrollLeft + 8 || x + Math.min(b.offsetWidth, w * 0.6) > tsc.scrollLeft + w) tsc.scrollLeft = Math.max(0, x - w * 0.3); const y = b.parentElement.offsetTop; if (y < tsc.scrollTop + 24 || y + 46 > tsc.scrollTop + tsc.clientHeight) tsc.scrollTop = Math.max(0, y - 40); }
}
// удаление всегда можно вернуть: сообщение встаёт на прежнее место
function delItem(id) {
  const i = P.items.findIndex(x => x.id === id); if (i < 0) return; const it = P.items[i], was = sel === id;
  change(() => P.items.splice(i, 1)); if (was) { sel = mob() ? null : P.items[Math.min(i, P.items.length - 1)]?.id || null; if (sheet === 'item') sheetOff(); refresh('all'); }
  toast('Удалено', 'Вернуть', () => { if (P.items.some(x => x.id === id)) return; change(() => P.items.splice(Math.min(i, P.items.length), 0, it)); if (was || !mob()) select(id); });
}
function delRun(ids) { change(() => { P.items = P.items.filter(i => !ids.includes(i.id)); }); if (ids.includes(sel)) { sel = mob() ? null : P.items[0]?.id || null; if (sheet === 'item') sheetOff(); refresh('all'); } toast('Удалено сообщений: ' + ids.length, 'Вернуть', () => hist(undo, redo)); }
function dupIds(ids) { // копии встают сразу после оригиналов
  const L = P.items.filter(i => ids.includes(i.id)); if (!L.length || (window.CATALOG?.isG && L.some(CATALOG.isG) && tight(L.filter(CATALOG.isG).length))) return; const C1 = L.map(i => Object.assign(JSON.parse(JSON.stringify(i)), { id: uid() }));
  change(() => P.items.splice(P.items.findIndex(i => i.id === ids[ids.length - 1]) + 1, 0, ...C1)); const li = document.querySelector(`#list li[data-id="${C1[0].id}"]`); li?.classList.add('mv-new'); setTimeout(() => li?.classList.remove('mv-new'), 900);
  toast(C1.length > 1 ? 'Копия добавлена: ' + C1.length : 'Копия добавлена', 'Вернуть', () => hist(undo, redo));
}
function dupItem() { const it = cur(), i = P.items.indexOf(it); if (!it || (window.CATALOG?.isG?.(it) && tight(1))) return; const c = JSON.parse(JSON.stringify(it)); c.id = uid(); change(() => P.items.splice(i + 1, 0, c)); select(c.id, true); toast('Копия добавлена'); }
function setPath(path, v) {
  const parts = path.split('.');
  let obj;
  if (parts[0] === 'it' && /^pick\d$/.test(parts[1])) { const it = cur(), a = String(it.picks || 'stocking,lamp,crystal').split(','); a[+parts[1][4]] = v; it.picks = a.slice(0, 3).filter(Boolean).join(','); return; }
  if (path === 'chat.btns') P.chat.noBtn = false;
  if (path === 'chat.glide' && v && +P.chat.slide < 0.5) P.chat.slide = 0.5;
  if (path === 'chat.matchBg') { const c = P.chat; c.matchBg = v; if (v) matchBg(); else if (c.bgWas) { if (c.theme === c.bgAuto) Object.assign(c, c.bgWas); delete c.bgWas; delete c.bgAuto; } return; }
  if (path === 'chat.fmt') { if (v === 'tiktok') { P.chat.format = 'vertical'; P.chat.frame = 'tiktok'; } else { P.chat.format = v; P.chat.frame = 'full'; } return; }
  if (parts[0] === 'it') obj = cur();
  else if (parts[0] === 'chat') { obj = P.chat; if (parts[1] === 'outro') P.chat.outro = P.chat.outro || {}; }
  else if (path === 'over.id') { P.over = v ? Object.assign({ x: 0.74, y: 0.34, w: 0.42, shape: 'round', sound: true }, P.over || {}, { id: v, dur: MEDIA.get(v)?.kind === 'video' ? MEDIA.get(v).dur : 0 }) : null; return; }
  else if (parts[0] === 'over') obj = P.over;
  else if (parts[0] === 'custom') obj = P.chat.custom;
  else if (parts[0] === 'music') { P.music = P.music || { vol: 70, off: 0 }; obj = P.music; }
  else if (parts[0] === 'person') { obj = pp(parts[1]); parts.splice(1, 1); }
  if (!obj) return;
  for (let i = 1; i < parts.length - 1; i++) obj = obj[parts[i]];
  obj[parts[parts.length - 1]] = v;
  if (path === 'music.id' && !v) P.music = null;
  if (v && (path === 'music.id' || path === 'music.preset' && v !== '_file') && loud()) setTimeout(toast, 80, 'Музыка добавлена, видео будет со звуком');
  if (path === 'music.preset') {
    const base = { vol: P.music?.vol ?? 70, off: 0 };
    P.music = v === '' ? null : v === '_file' ? Object.assign(base, { preset: '', id: P.music?.preset ? null : P.music?.id }) : Object.assign(base, { preset: v });
  }
}
let pickPath = null;
function pick(path, accept) { pickPath = path; const f = $('file'); f.accept = accept || ''; f.multiple = path === '_upload' || path === '_gifts' || path === '_add'; f.value = ''; f.click(); }
// фото человека: подарок, NFT или свой файл (окно выбора живёт в catalog.js)
async function facePick(cur, own, file, set, title) {
  if (stub(window.CATALOG?.face) || !window.GIFTS?.list.length) return file();
  CATALOG.face(async id => { if (id === 'file') return file(); if (/^gift:/.test(id || '')) await GIFTS.media(id.slice(5))?.p; set(id); }, { cur, own, title });
}
$('file').onchange = async e => {
  const files = [...e.target.files]; if (!files.length) return;
  if (pickPath === '_add') { await dropFiles(files); return; }
  const ms = await addFiles(files); if (!ms.length) return;
  if (pickPath === '_upload') { toast('Добавлено файлов: ' + ms.length); renderLeft(); return; }
  if (pickPath === '_gifts') { setGifts(ms.filter(m => m.kind === 'img')); return; }
  const m = ms[0];
  if (pickPath === '_tl') { window.TOOLS?.photo?.(m.id); return; }
  if (pickPath.startsWith('_pf.')) { if (PF) { PF[pickPath.slice(4)] = m.id; profile(true); } return; }
  change(() => {
    setPath(pickPath, m.id);
    const it = cur();
    if (pickPath === 'it.media' && it && m.dur) { if (it.kind === 'voice' || it.kind === 'circle') it.len = Math.round(m.dur * 10) / 10; }
    if (pickPath === 'over.id') setTimeout(() => { if (mob()) pane('video'); else openLook('over'); seek(0.5); toast('Двигайте окошко пальцем, за уголок — размер'); }, 60);
    if (pickPath === 'music.id') { P.music.vol = P.music.vol ?? 70; P.music.off = 0; P.music.preset = ''; }
  }, null);
};
const addFile = m => m.kind === 'img' ? addItem('photo', { media: m.id }, true) : m.kind === 'video' ? addItem('video', { media: m.id }, true) : addItem('voice', { media: m.id, len: Math.round((m.dur || 5) * 10) / 10 }, true);
async function dropFiles(files) { const ms = await addFiles(files); ms.forEach(addFile); if (ms.length) toast(ms.length > 1 ? 'Добавлено в чат: ' + ms.length : 'Добавлено в чат'); }

/* ---------- события ---------- */
$('projBtn').onclick = () => { window.COVE_BOT?.tap?.(); menu(); };
$('docBtn').onclick = docSheet;
$('undo').onclick = () => hist(undo, redo);
$('redo').onclick = () => hist(redo, undo);
document.querySelectorAll('[data-play]').forEach(b => b.onclick = () => playing ? stop() : play());
$('tStart').onclick = () => { seek(0); tsc.scrollLeft = 0; };
$('tBack').onclick = $('bBack').onclick = () => seek(t - 1);
$('tFwd').onclick = $('bFwd').onclick = () => seek(t + 1);
$('bSeek').oninput = e => { seeking = true; seek(e.target.value / 1000 * PL.total); }; $('bSeek').onchange = () => { seeking = false; };
$('tEdit').onclick = openItem; $('tDup').onclick = dupItem; $('tDel').onclick = () => delItem(sel);
$('zoom').value = PPS;
$('zoom').oninput = e => { PPS = +e.target.value; LS.set('cs.zoom', PPS); placeTl(); };
let safe = !!LS.get('cs.safe');
function safeZones() {
  const W = cv.width, H = cv.height;
  ctx.save(); ctx.fillStyle = 'rgba(255,60,60,0.22)'; ctx.strokeStyle = 'rgba(255,90,90,0.9)'; ctx.lineWidth = Math.max(1, W / 540); ctx.setLineDash([W / 90, W / 120]);
  const top = H * 150 / 1920, bot = H * 380 / 1920, right = W * 140 / 1080;
  ctx.fillRect(0, 0, W, top); ctx.fillRect(0, H - bot, W, bot); ctx.fillRect(W - right, H * 0.45, right, H * 0.55 - bot);
  ctx.strokeRect(0, top, W - right, H - top - bot);
  ctx.font = `600 ${Math.round(W / 34)}px Inter, sans-serif`; ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
  ctx.fillText('здесь кнопки и подпись TikTok', W / 2, H - bot / 2);
  ctx.restore();
}
function bigView(on) { $('stage').classList.toggle('big', on); clockTxt = ''; sizeCanvas(); regBack(); }
$('bigBtn').onclick = () => bigView(true); $('bigX').onclick = () => bigView(false);
cv.addEventListener('dblclick', () => { if (!mob()) bigView(!isBig()); }); // на телефоне два касания открывают сообщение
document.addEventListener('keydown', e => { if (e.key !== 'Escape' || dlg.open || BEAT || !$('home').hidden) return; if (isBig()) bigView(false); else if (sheet) sheetOff(); });
$('muteBtn').onclick = () => { muted = !muted; LS.set('cs.muted', muted); audio(); topUi(); toast(muted ? 'Звук выключен' : 'Звук включён'); };
$('fmtBtn').onclick = openFormat;
$('mnav').onclick = e => { const b = e.target.closest('[data-pane]'); if (!b) return; window.COVE_BOT?.tap?.(); const p = b.dataset.pane; if (p === appEl.dataset.pane && !sheet && mob() && p !== 'video') { appEl.classList.toggle('tall'); return; } pane(p); };

const L0 = $('lbody'), R0 = $('rbody');
L0.addEventListener('keydown', e => {
  if (e.target.id !== 'cmp') return;
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); sendCmp(); }
  else if (e.key === 'Tab') { e.preventDefault(); const i = P.people.indexOf(writer()); setWriter(P.people[(i + (e.shiftKey ? P.people.length - 1 : 1)) % P.people.length].id); }
});
// касание кнопок у поля ввода не должно прятать клавиатуру
L0.addEventListener('pointerdown', e => { if (document.activeElement?.id === 'cmp' && e.target.closest('#cmpSend,[data-writer]')) e.preventDefault(); });
L0.addEventListener('mousedown', e => { if (document.activeElement?.id === 'cmp' && e.target.closest('#cmpSend,[data-writer]')) e.preventDefault(); });
L0.addEventListener('click', e => {
  const wb = e.target.closest('[data-writer]'); if (wb) { setWriter(wb.dataset.writer); if (!mob()) $('cmp').focus(); return; }
  if (e.target.closest('#cmpSend')) { sendCmp(); return; }
  const kk = e.target.closest('#list [data-cyc]'); if (kk) { const it = P.items.find(i => i.id === kk.dataset.cyc), i = P.people.findIndex(p => p.id === it.who), ids = idsOf(kk.closest('li')); change(() => P.items.forEach(x => { if (ids.includes(x.id)) x.who = P.people[(i + 1) % P.people.length].id; })); toast('Пишет: ' + pp(it.who).name); return; }
  const rn = e.target.closest('#list li[data-id]'), ro = rn && (e.target.closest('.rn') || rn.dataset.ids && !e.target.closest('.grip')); if (ro) { const r = runOf(rn.dataset.id) || [], op = r.some(i => listRun.has(i.id)); r.forEach(i => listRun.delete(i.id)); if (!op) listRun.add(rn.dataset.id); renderList(); return; }
  const li = e.target.closest('#list li[data-id]'); if (li) { if (!e.target.closest('.grip')) { select(li.dataset.id, true); openItem(); } return; }
  const col = e.target.closest('[data-pcol]'); if (col) { change(() => pp(col.dataset.pcol).color = col.dataset.col); return; }
  if (theming(e)) return;
  handleAct(e);
});
L0.addEventListener('input', e => { if (e.target.id === 'cmp') { cmpFit(); return; } if (e.target.id === 'q') { q = e.target.value; renderList(); return; } handleInput(e); });
L0.addEventListener('change', e => {
  if (e.target.dataset.me) { const id = e.target.dataset.me; change(() => P.people.forEach(p => p.me = p.id === id)); return; }
  handleChange(e);
});
function theming(e) { const th = e.target.closest('[data-theme]'); if (!th) return false; change(() => { setTheme(P.chat, th.dataset.theme); P.chat.matchBg = false; delete P.chat.bgWas; delete P.chat.bgAuto; }); if (th.dataset.theme === 'custom' && !sheet) openLook('theme'); return true; }
R0.addEventListener('click', e => {
  const w = e.target.closest('[data-who]'); if (w) { change(() => cur().who = w.dataset.who); return; }
  const dz = e.target.closest('[data-design]'); if (dz) { change(() => { const it = cur(); it.design = dz.dataset.design; if (C.MOVES[it.design] && it.move === undefined) it.move = 'shake'; matchBg(); }); return; }
  if (theming(e)) return;
  const s = e.target.closest('[data-set]'); if (s) { let v = s.dataset.val; if (/^\d+(\.\d+)?$/.test(v)) v = +v; change(() => setPath(s.dataset.set, v)); if (s.dataset.set === 'it.move') showMove(); return; }
  handleAct(e);
});
R0.addEventListener('input', e => { if (e.target.id === 'allq') { allQ = e.target.value; allFind(); return; } handleInput(e); });
R0.addEventListener('change', handleChange);
$('tl').addEventListener('click', e => { if (e.target.closest('[data-act],[data-pick]')) { handleAct(e); return; } const mu = e.target.closest('[data-mus],[data-ov]'); if (mu) openLook(mu.dataset.ov ? 'over' : 'snd'); });

function readVal(el) {
  if (el.type === 'checkbox') return el.dataset.inv ? !el.checked : el.checked;
  if (el.type === 'range' || el.type === 'number') return el.value === '' ? '' : +el.value;
  return el.value;
}
function handleInput(e) {
  const el = e.target, f = el.dataset.f; if (!f || el.type === 'checkbox' || el.tagName === 'SELECT') return;
  const v = readVal(el);
  change(() => setPath(f, v), f + ':' + (f.startsWith('it.') ? sel : ''), 'soft');
  if (el.type === 'range') { const o = el.previousElementSibling && el.previousElementSibling.querySelector('output'); if (o) o.textContent = el.dataset.unit === '%%' ? Math.round(v * 100) + '%' : (+v).toFixed(el.step < 1 ? 1 : 0) + (el.dataset.unit || ''); }
}
function handleChange(e) {
  const el = e.target, f = el.dataset.f; if (!f) return;
  if (el.type === 'checkbox' || el.tagName === 'SELECT') {
    let v = readVal(el);
    if (f === 'it.manualAct') { const it = cur(), ex = PL.list.find(x => x.it.id === it.id); change(() => { if (v) it.act = Math.round((ex ? ex.act : 1) * 10) / 10; else delete it.act; }); return; }
    change(() => { setPath(f, v); if (f === 'it.plain') { const it = cur(); it.label = v ? '' : '-'; if (v && !it.stars) it.stars = '50'; } });
  } else if (el.type === 'color' || /^person\./.test(f)) { renderLeft(); }
}
// выбрали движение — сразу показываем его на превью
let mvT = 0;
function showMove() { const e = PL.list.find(x => x.it.id === sel); if (!e) return; stop(); seek(Math.max(0, e.show - 0.1)); play(); clearTimeout(mvT); mvT = setTimeout(() => { if (playing) stop(); }, 1900); }
function handleAct(e) {
  const pk = e.target.closest('[data-pick]'); if (pk) { const w = /^person\.(.+)\.avatar$/.exec(pk.dataset.pick), file = () => pick(pk.dataset.pick, pk.dataset.accept); if (!w) return file(); const who = pp(w[1]); facePick(who?.avatar, ['builtin:covesms'], () => { closeDlg(); file(); }, id => { closeDlg(); change(() => { const x = pp(w[1]); if (x) x.avatar = id; }); }, who?.name); return; }
  const b = e.target.closest('[data-act]'); if (!b) return;
  const [a, arg] = b.dataset.act.split(/:(.*)/s);
  const it = cur(), i = P.items.indexOf(it);
  if (a === 'look') openLook(arg);
  else if (a === 'hue') { hueF = arg; const x = R0.querySelector('.hues')?.scrollLeft; renderRight(); const h = R0.querySelector('.hues'); if (h) h.scrollLeft = x; }
  else if (a === 'setBack') { change(() => { const d = BACK0(); RKEYS[arg].forEach(k => { if (d[k] === undefined) delete P.chat[k]; else P.chat[k] = d[k]; }); }); renderRight(); toast('Вернул как было'); }
  else if (a === 'bgGift') { const g = it && (it.g || GIFTS.get(it.gift)); if (g?.c) { const k = GIFTBG[hueName(hsvOf([g.c[0], g.c[1]]))]; change(() => { setTheme(P.chat, k); P.chat.matchBg = false; }); toast('Фон: ' + C.THEMES[k].n); } }
  else if (a === 'up' && i > 0) change(() => { P.items.splice(i, 1); P.items.splice(i - 1, 0, it); });
  else if (a === 'down' && i < P.items.length - 1) change(() => { P.items.splice(i, 1); P.items.splice(i + 1, 0, it); });
  else if (a === 'dup') dupItem();
  else if (a === 'del') delItem(sel);
  else if (a === 'foldRun') runOpen(null);
  else if (a === 'plus') { document.activeElement?.blur?.(); plusSheet(); }
  else if (a === 'write') { pane('script'); setTimeout(() => $('cmp')?.focus(), 40); }
  else if (a === 'toEnd') { sel = null; runOpen(null); renderList(); renderRight(); draw(); selTl(); topUi(); const l = P.items[P.items.length - 1]; if (l) select(l.id, true); }
  else if (a === 'addMedia') pick('_add', 'image/*,video/*');
  else if (a === 'gift') { if (stub(window.CATALOG?.gifts)) addItem('nft'); else { pane('gifts'); giftsTab(arg); } }
  else if (a === 'safe') { safe = !safe; LS.set('cs.safe', safe); draw(); }
  else if (a === 'songText') songText();
  else if (a === 'widGift') { const it = cur(); CATALOG.face(id => { const g = GIFTS.list.find(x => 'gift:' + x.id === id); if (g) change(() => { it.gift = g.id; it.g = Object.assign({}, g); }); GIFTS.need(P).then(() => draw()); }, { cur: 'gift:' + (it.gift || ''), title: 'Подарок под слоем', gifts: true }); }
  else if (a === 'prank') { const it = cur() || P.items[P.items.length - 1]; if (!it) return toast('Сначала добавьте сообщение'); const on = it.fx === arg; change(() => { on ? delete it.fx : it.fx = arg; }); closeDlg(); select(it.id, true); toast(on ? 'Эффект убран' : 'Эффект стоит на этом сообщении', on ? undefined : 'Смотреть', on ? undefined : () => { seek(Math.max(0, (PL.list.find(e => e.it === it || e.it.id === it.id)?.show || 0) - 0.4)); play(); }); }
  else if (a === 'giftPics') giftDlg();
  else if (a === 'giftSwap') { window.APP.swap = sel; typeof giftsTab === 'function' ? pane('gifts') : window.CATALOG?.gifts?.(); } // витрина заменит подарок у этого сообщения
  else if (a === 'plainAll') { const it = cur(), n = ownGifts().length; change(() => ownGifts().forEach(i => { i.plain = it.plain; i.stars = it.stars; i.label = it.label; })); toast('Готово, карточек: ' + n); }
  else if (a === 'sameDesign') { const it = cur(); change(() => { nums().forEach(i => { i.design = it.design; i.move = it.move; i.back = it.back; }); matchBg(); }); toast('Дизайн поставлен всем номерам'); }
  else if (a === 'profile') profile();
  else if (a === 'beat') beatOpen();
  else if (a === 'rhythm') { RHYTHM.open(); return true; }
  else if (a === 'ny') { NY.set(!NY.on); renderLeft(); }
  else if (a === 'over') pick('over.id', 'video/*,image/*');
  else if (a === 'addOpt') change(() => (it.options = it.options || []).push({ t: 'Вариант', v: 10 }));
  else if (a === 'delOpt') change(() => it.options.splice(+arg, 1));
  else if (a === 'clear') change(() => setPath(arg, null));
  else if (a === 'addPerson') {
    const np = person('Персонаж ' + P.people.length, COLORS[P.people.length % COLORS.length]); change(() => P.people.push(np)); writerId = np.id; LS.set('cs.writer', np.id);
    if (appEl.dataset.pane === 'people') { const c = L0.querySelector(`[data-f="person.${np.id}.name"]`); c?.scrollIntoView({ block: 'center' }); if (!mob()) c?.select(); } else renderList();
    toast(P.people.length > 2 && P.chat.type !== 'group' ? 'Добавлен: ' + np.name + '. Общий чат включается в «Вид», «Шапка чата»' : 'Добавлен: ' + np.name);
  }
  else if (a === 'delPerson') {
    const victim = pp(arg); if (!victim) return;
    const rest = P.people.filter(p => p.id !== arg); const to = rest.find(p => p.me === victim.me) || rest[0];
    change(() => { P.people = rest; if (victim.me) to.me = true; P.items.forEach(x => { if (x.who === arg) x.who = to.id; }); if (P.chat.head === arg) P.chat.head = rest.find(p => !p.me)?.id; });
    toast('Сообщения переданы: ' + to.name, 'Вернуть', () => hist(undo, redo));
  }
  else if (a === 'bubReset') change(() => pp(arg).bubble = '');
  else if (a === 'upload') pick('_upload', 'image/*,video/*,audio/*');
  else if (a === 'file') fileSheet(arg);
  else if (a === 'useMedia') { const m = MEDIA.get(arg); if (m) { addFile(m); toast('Добавлено в чат'); } }
  else if (a === 'musPreset') { change(() => { P.music = { preset: 'lofi', vol: 70, off: 0 }; loud(); }); openLook('snd'); }
  else if (a === 'asMusic') { change(() => { P.music = { id: arg, vol: 70, off: 0 }; loud(); }); toast('Музыка добавлена, видео будет со звуком'); }
  else if (a === 'asOver') { change(() => setPath('over.id', arg)); if (mob()) pane('video'); else openLook('over'); seek(0.5); toast('Двигайте окошко пальцем, за уголок — размер'); }
  else if (a === 'delMedia') {
    const used = P.items.some(x => x.media === arg) || P.people.some(p => p.avatar === arg) || P.music?.id === arg || P.chat.wallImage === arg || P.over?.id === arg;
    if (used && b.dataset.sure !== '1') { b.dataset.sure = '1'; b.querySelector('span').textContent = 'Файл есть в ролике. Удалить?'; return true; }
    const m = MEDIA.get(arg); if (m && !m.builtin) { URL.revokeObjectURL(m.url); MEDIA.delete(arg); }
    dbDo('readwrite', s => s.delete(arg)); renderLeft(); draw(); renderTl(); toast('Файл удалён');
  }
}

/* список: ручкой или долгим нажатием — переставить, влево — удалить, вправо — копия */
let drag = null, press = 0; const HOLD = 220, stopTap = () => { const f = e => { e.stopPropagation(); e.preventDefault(); }; addEventListener('click', f, { capture: true, once: true }); setTimeout(() => removeEventListener('click', f, true), 60); };
function moveStart(li, y) {
  const ul = $('list'), all = [...ul.querySelectorAll('li[data-id]')]; window.COVE_BOT?.tap?.(); li.classList.add('up');
  drag = { li, all, i: all.indexOf(li), j: all.indexOf(li), h: li.offsetHeight, y, s: ul.parentElement, s0: ul.parentElement.scrollTop, last: y, raf: 0 };
  const edge = () => { if (!drag || !drag.h) return; const r = drag.s.getBoundingClientRect(), d = drag.last < r.top + 46 ? -7 : drag.last > r.bottom - 46 ? 7 : 0; if (d) { drag.s.scrollTop += d; moveTo(drag.last); } drag.raf = requestAnimationFrame(edge); }; edge();
}
function moveTo(y) {
  const d = drag; d.last = y; const dy = y - d.y + d.s.scrollTop - d.s0; d.li.style.transform = `translateY(${dy}px)`; const j = clamp(d.i + Math.round(dy / d.h), 0, d.all.length - 1); if (j === d.j) return; d.j = j; window.COVE_BOT?.tap?.();
  d.all.forEach((x, k) => { if (x === d.li) return; const v = k > d.i && k <= j ? -d.h : k < d.i && k >= j ? d.h : 0; x.style.transition = 'transform .16s'; x.style.transform = v ? `translateY(${v}px)` : ''; });
}
function moveEnd(ok) {
  const d = drag; drag = null; cancelAnimationFrame(d.raf); stopTap(); const id = d.li.dataset.id;
  if (ok && d.i !== d.j) change(() => { const ids = idsOf(d.li), T = idsOf(d.all[d.j]), dn = d.j > d.i, L = P.items.filter(x => ids.includes(x.id)); P.items = P.items.filter(x => !ids.includes(x.id)); P.items.splice(P.items.findIndex(x => x.id === (dn ? T[T.length - 1] : T[0])) + (dn ? 1 : 0), 0, ...L); }); else renderList();
}
L0.addEventListener('pointerdown', e => {
  const li = e.target.closest('#list li[data-id]'); if (!li || e.button || drag) return; const rw = li.querySelector('.rw'), x0 = e.clientX, y0 = e.clientY, grip = e.target.closest('.grip'), touch = e.pointerType !== 'mouse'; let mode = '', dx = 0;
  if (q && grip) return; if (grip) { e.preventDefault(); mode = 'mv'; moveStart(li, y0); } else if (touch && !q) press = setTimeout(() => { mode = 'mv'; moveStart(li, y0); }, HOLD + 130);
  const mv = ev => {
    if (mode === 'mv') { moveTo(ev.clientY); return; } dx = ev.clientX - x0; const dy = ev.clientY - y0;
    if (!mode && Math.hypot(dx, dy) > 8) { clearTimeout(press); mode = touch && (dx < 0 || x0 > 24) && Math.abs(dx) > Math.abs(dy) * 1.3 ? 'sw' : 'no'; if (mode === 'sw') { try { rw.setPointerCapture(ev.pointerId); } catch (er) { } } }
    if (mode === 'sw') { rw.style.transform = `translateX(${dx > 110 ? 110 + (dx - 110) * 0.25 : dx}px)`; li.classList.toggle('cp', dx > 0); const s = dx < -96 || dx > 96; if (s !== li.classList.contains('sure')) { li.classList.toggle('sure', s); window.COVE_BOT?.tap?.(); } }
  };
  const up = ev => {
    clearTimeout(press); for (const [n, f] of [['pointermove', mv], ['pointerup', up], ['pointercancel', up]]) removeEventListener(n, f);
    if (mode === 'mv') moveEnd(ev.type === 'pointerup'); else if (mode === 'sw') { stopTap(); rw.style.transition = 'transform .18s'; const go = ev.type === 'pointerup' && dx < -96; rw.style.transform = go ? 'translateX(-100%)' : ''; if (ev.type === 'pointerup' && dx > 96) setTimeout(() => dupIds(idsOf(li)), 160); else if (go) setTimeout(() => li.dataset.ids ? delRun(idsOf(li)) : delItem(li.dataset.id), 150); }
  };
  for (const [n, f] of [['pointermove', mv], ['pointerup', up], ['pointercancel', up]]) addEventListener(n, f);
});
L0.addEventListener('touchmove', e => { if (drag) e.preventDefault(); }, { passive: false });
L0.addEventListener('contextmenu', e => { if (e.target.closest('#list li') && mob()) e.preventDefault(); });

/* окошко с видео: тянуть за середину — место, за уголок — размер */
let dragged = false;
cv.addEventListener('pointerdown', e => {
  dragged = false; const q = !playing && !BEAT && overQ(); if (!q) return;
  const r = cv.getBoundingClientRect(), k = cv.width / r.width, px = (e.clientX - r.left) * k, py = (e.clientY - r.top) * k, S = LAST.S, o = P.over;
  const corner = Math.hypot(px - q.x - q.w, py - q.y - q.h) < 26 * k; if (!corner && (px < q.x || px > q.x + q.w || py < q.y || py > q.y + q.h)) return;
  const snap = JSON.stringify(P), x0 = o.x, y0 = o.y, cx = q.x + q.w / 2, cy = q.y + q.h / 2; cv.setPointerCapture(e.pointerId);
  const mv = ev => {
    const nx = (ev.clientX - r.left) * k, ny = (ev.clientY - r.top) * k; if (!dragged && Math.hypot(nx - px, ny - py) < 4 * k) return;
    if (!dragged) { dragged = true; undo.push(snap); redo = []; mk = null; }
    if (corner) o.w = clamp(Math.max(nx - cx, (ny - cy) * q.w / q.h) * 2 / S.w, 0.15, 1);
    else { o.x = clamp(x0 + (nx - px) / S.w, 0, 1); o.y = clamp(y0 + (ny - py) / S.h, 0, 1); }
    draw();
  };
  const up = () => { cv.removeEventListener('pointermove', mv); cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up); if (dragged) { save(); refresh('all'); } };
  cv.addEventListener('pointermove', mv); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
});
/* клик по телефону — выбрать сообщение */
cv.addEventListener('click', e => {
  if (dragged) { dragged = false; return; }
  if (BEAT) return;
  if (isBig()) { playing ? stop() : play(); return; }
  if (playing) { stop(); return; }
  const r = cv.getBoundingClientRect(), y = (e.clientY - r.top) / r.height;
  if (LAST && !P.chat.hideUi && (e.clientY - r.top) * cv.height / r.height < LAST.S.y + (P.chat.statusBar !== false ? 104 : 62) * LAST.u) { profile(); return; } // шапка чата — ник и фото
  const vis = PL.list.filter(x => x.show <= t);
  if (!vis.length) return;
  // грубо: нижние сообщения внизу экрана
  const k = clamp(1 - (y - 0.12) / 0.75, 0, 1), idx = Math.max(0, vis.length - 1 - Math.round(k * Math.min(vis.length - 1, 8))), id = vis[idx].it.id;
  if (id === sel && mob()) openItem(); else select(id);
});

/* дорожки: перемотка, сдвиг и длина полосок, щипок — масштаб */
const tsc = $('tscroll'), tFromX = x => (x - $('track').getBoundingClientRect().left) / pps();
$('ruler').addEventListener('pointerdown', e => {
  const R = $('ruler'), mv = ev => seek(tFromX(ev.clientX)), up = () => { R.removeEventListener('pointermove', mv); R.removeEventListener('pointerup', up); R.removeEventListener('pointercancel', up); };
  R.setPointerCapture(e.pointerId); seek(tFromX(e.clientX)); R.addEventListener('pointermove', mv); R.addEventListener('pointerup', up); R.addEventListener('pointercancel', up);
});
let grab = null, pinch = null;
$('lanes').addEventListener('pointerdown', e => {
  const b = e.target.closest('.blk[data-id]'); if (!b || e.button || grab || pinch) return;
  const h = e.target.closest('.h'), it = P.items.find(x => x.id === b.dataset.id), side = h ? (h.classList.contains('r') ? 'r' : 'l') : 'm', x0 = e.clientX, y0 = e.clientY, en = PL.list.find(x => x.it.id === it.id), tl = tailOf(it);
  const v0 = side === 'r' ? (tl[0] === 'act' ? en.act : tl[0] === 'hold' ? holdOf(it) : Math.max(tl[2], +it.len || en.len || 3.5)) : +it.gap || 0, snap = JSON.stringify(P); let on = h || e.pointerType === 'mouse', moved = false, timer = 0;
  const go = () => { on = true; b.classList.add('mv'); window.COVE_BOT?.tap?.(); }; if (on) { grab = b; if (h) e.preventDefault(); } else timer = setTimeout(() => { grab = b; go(); }, HOLD);
  try { b.setPointerCapture(e.pointerId); } catch (er) { }
  const mv = ev => {
    const dx = ev.clientX - x0; if (!on) { if (Math.hypot(dx, ev.clientY - y0) > 8) { clearTimeout(timer); up(ev); } return; } if (pinch) return; if (!moved && Math.abs(dx) < 3) return;
    if (!moved) { moved = true; undo.push(snap); redo = []; mk = null; stop(); if (sel !== it.id) { sel = it.id; selTl(); } }
    const v = v0 + dx / pps(); if (side === 'r') it[tl[0]] = Math.round(clamp(v, tl[2], tl[3]) * 10) / 10; else it.gap = Math.max(0, Math.round(v * 10) / 10);
    PL = C.plan(P); placeTl(); draw();
  };
  const up = ev => {
    clearTimeout(timer); grab = null; b.classList.remove('mv'); for (const [n, f] of [['pointermove', mv], ['pointerup', up], ['pointercancel', up]]) b.removeEventListener(n, f);
    if (moved) { stopTap(); save(); refresh('all'); toast(side === 'r' ? `${tl[1]}: ${it[tl[0]].toFixed(1).replace('.', ',')} с` : `Пауза перед сообщением: ${it.gap.toFixed(1).replace('.', ',')} с`); } else if (on && ev.type === 'pointerup' && e.pointerType !== 'mouse') { stopTap(); if (sel !== it.id) select(it.id, true); }
  };
  for (const [n, f] of [['pointermove', mv], ['pointerup', up], ['pointercancel', up]]) b.addEventListener(n, f);
});
$('lanes').addEventListener('click', e => {
  const b = e.target.closest('.blk[data-id]'); if (!b) { if (!e.target.closest('button')) seek(tFromX(e.clientX)); return; }
  if (b.dataset.id === sel && mob() && !b.dataset.run) openItem(); else select(b.dataset.id, true); // второе касание открывает настройки
});
const two = e => { const [a, b] = e.touches; return [Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), (a.clientX + b.clientX) / 2]; };
tsc.addEventListener('touchstart', e => { if (e.touches.length !== 2 || grab?.classList.contains('mv')) return; const [d, x] = two(e); pinch = { d, p: PPS, at: tFromX(x) }; e.preventDefault(); }, { passive: false });
tsc.addEventListener('touchmove', e => {
  if (pinch && e.touches.length === 2) { e.preventDefault(); const [d, x] = two(e); PPS = Math.round(clamp(pinch.p * d / pinch.d, 20, 200)); placeTl(); tsc.scrollLeft = pinch.at * PPS - (x - tsc.getBoundingClientRect().left); }
  else if (grab) e.preventDefault();
}, { passive: false });
for (const n of ['touchend', 'touchcancel']) tsc.addEventListener(n, e => { if (pinch && e.touches.length < 2) { pinch = null; LS.set('cs.zoom', PPS); $('zoom').value = PPS; stopTap(); } });
tsc.addEventListener('wheel', e => { if (!e.ctrlKey) return; e.preventDefault(); const at = tFromX(e.clientX), x = e.clientX - tsc.getBoundingClientRect().left; PPS = clamp(PPS * Math.exp(-e.deltaY / 300), 20, 200); $('zoom').value = PPS; LS.set('cs.zoom', PPS); placeTl(); tsc.scrollLeft = at * PPS - x; }, { passive: false });
tsc.addEventListener('contextmenu', e => { if (e.target.closest('.blk') && mob()) e.preventDefault(); });
tsc.addEventListener('scroll', () => { $('labs').scrollTop = tsc.scrollTop; });

/* перетаскивание файлов */
let dragN = 0;
addEventListener('dragenter', e => { if ([...(e.dataTransfer?.types || [])].includes('Files')) { dragN++; $('cwrap').classList.add('over'); } });
addEventListener('dragleave', () => { dragN = Math.max(0, dragN - 1); if (!dragN) $('cwrap').classList.remove('over'); });
addEventListener('dragover', e => { if ([...(e.dataTransfer?.types || [])].includes('Files')) e.preventDefault(); });
addEventListener('drop', e => {
  if (!e.dataTransfer?.files?.length) return; e.preventDefault(); dragN = 0; $('cwrap').classList.remove('over');
  if (lt === 'people' && e.target.closest('#left')) addFiles([...e.dataTransfer.files]).then(ms => ms.length && toast('Добавлено файлов: ' + ms.length));
  else dropFiles([...e.dataTransfer.files]);
});

/* клавиши */
addEventListener('keydown', e => {
  const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) && !['range', 'checkbox', 'radio'].includes(document.activeElement.type);
  if (dlg.open || !$('home').hidden) return;
  if (BEAT) { if (e.code === 'Space' && !e.repeat) { e.preventDefault(); beatTap(); } else if (e.key === 'Escape') beatEnd(false); return; }
  const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && (k === 'z' || k === 'я') && !typing) { e.preventDefault(); e.shiftKey ? hist(redo, undo) : hist(undo, redo); }
  else if ((e.ctrlKey || e.metaKey) && (k === 'y' || k === 'н') && !typing) { e.preventDefault(); hist(redo, undo); }
  else if (typing) return;
  else if (e.code === 'Space') { e.preventDefault(); playing ? stop() : play(); }
  else if (e.key === 'ArrowLeft') seek(t - (e.shiftKey ? 5 : 1));
  else if (e.key === 'ArrowRight') seek(t + (e.shiftKey ? 5 : 1));
  else if (e.key === 'Home') seek(0);
  else if ((e.key === 'Delete' || e.key === 'Backspace') && cur()) { e.preventDefault(); delItem(sel); }
  else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { const i = P.items.indexOf(cur()); const j = clamp(i + (e.key === 'ArrowUp' ? -1 : 1), 0, P.items.length - 1); if (P.items[j]) { e.preventDefault(); select(P.items[j].id, true); } }
});
/* ---------- профиль: ник и фото ----------
   Герой — тот, кто дарит номера. Его ник стоит в шапке, в подписях карточек и уведомлениях: меняем везде сразу. */
const heroOf = p => p.people.find(x => x.hero) || p.people.find(x => !x.me && /covesms/i.test(x.name || '')) || p.people.find(x => x.id === p.chat.head) || p.people.find(x => !x.me) || p.people[0];
const nickOf = p => { const h = heroOf(p), tt = p.chat.title || ''; return p.chat.head === h.id && tt ? tt : h.nick || (/^covesms$/i.test(h.name) ? '@covesms' : h.name); };
function renick(p, to) {
  const h = heroOf(p), from = nickOf(p); h.hero = true; h.nick = to; if (!to || to === from) return;
  if (/^@\w{3,}$/.test(from)) { // ник внутри текстов: «@covesms дарит вам номер»
    const re = new RegExp(from + '(_bot)?(?![\\w])', 'gi'), fixS = v => typeof v === 'string' ? v.replace(re, to) : v;
    p.items.forEach(i => ['text', 'label', 'title', 'line', 'caption', 'question', 'nftName'].forEach(k => { if (i[k]) i[k] = fixS(i[k]); }));
    p.chat.caption = fixS(p.chat.caption); p.chat.caption2 = fixS(p.chat.caption2); if (p.chat.outro) p.chat.outro.text = fixS(p.chat.outro.text); p.name = fixS(p.name);
  }
  h.name = to; if (p.chat.head === h.id) p.chat.title = to;
}
// запомненный профиль ставим в каждый новый сценарий
function mine(p) {
  const s = window.TOOLS?.own?.(p), m = s ? Object.assign({}, LS.get('cs.me'), s) : LS.get('cs.me'); if (!m || p.own || (p.shop && /^@?covesms$/i.test(m.nick || ''))) return p;
  const h = heroOf(p), av = id => !id || /^(builtin|gift):/.test(id) || MEDIA.has(id) ? id : null; renick(p, m.nick);
  if (m.avatar !== undefined) h.avatar = av(m.avatar); if (m.status && p.chat.head === h.id) p.chat.status = m.status;
  const me = p.people.find(x => x.me); if (me && m.myAvatar !== undefined) me.avatar = av(m.myAvatar); if (me && m.myName) me.name = m.myName;
  return p;
}
let PF = null; // черновик, пока окно открыто
const avHtml = (id, name, cls) => `<span class="av ${cls || ''}" style="background-color:${esc(heroOf(P).color)};${M(id) ? `background-image:url(${M(id).url})` : ''}">${M(id) ? '' : esc([...(name || '?').replace(/^@/, '')][0] || '?').toUpperCase()}</span>`;
const profCard = () => { const h = heroOf(P); return `<button type="button" class="prof" data-act="profile">${avHtml(h.avatar, nickOf(P))}<span class="pn"><b>${esc(nickOf(P))}</b><small>${esc(P.chat.head === h.id ? P.chat.status || 'в сети' : 'дарит номера')}</small></span><span class="pe">Изменить</span></button>`; };
function profile(keep) {
  const h = heroOf(P), me = P.people.find(x => x.me) || {};
  if (!keep) PF = { nick: nickOf(P), status: P.chat.head === h.id ? P.chat.status || '' : null, avatar: h.avatar, myName: me.name || 'Вы', myAvatar: me.avatar || null, all: true };
  if (!keep && !$('home').hidden && (P.own || P.shop)) Object.assign(PF, { nick: '@covesms', avatar: 'builtin:covesms' }, (m => m && m.nick ? { nick: m.nick, avatar: m.avatar } : null)(LS.get('cs.me'))); // с главной меняют свой профиль, а не героя готового ролика
  openDlg(`<div id="pfBox"><div class="pfTop"><button type="button" class="pfAv" data-pf="avatar" aria-label="Сменить фото">${avHtml(PF.avatar, PF.nick, 'xl')}<i>${ico('photo')}</i></button><button type="button" class="lnk" data-pf="avatar">Сменить фото</button></div>
  <label class="f" for="pfNick">Ник</label><input type="text" id="pfNick" value="${esc(PF.nick)}" maxlength="40" autocapitalize="off" autocomplete="off" spellcheck="false"><p class="hint">Поменяется сразу везде: в шапке, на карточках и в уведомлениях.</p>
  ${PF.status === null ? '' : `<label class="f" for="pfStat">Подпись под ником</label><input type="text" id="pfStat" value="${esc(PF.status)}" placeholder="в сети" maxlength="40">`}
  <h3>Тот, кто получает номер</h3><div class="pfMe"><button type="button" data-pf="myAvatar" aria-label="Сменить фото получателя">${avHtml(PF.myAvatar, PF.myName)}</button><input type="text" id="pfMy" value="${esc(PF.myName)}" maxlength="40" aria-label="Имя получателя"></div>
  <label class="chk">Ставить во все новые ролики<input type="checkbox" id="pfAll" ${PF.all ? 'checked' : ''}></label>${window.TOOLS?.styleRow?.() || ''}
  <div class="row"><button class="btn pri" data-d="pfSave">Сохранить</button><button class="btn" data-d="close">Отмена</button></div></div>`);
}
function pfRead() { if (!PF || !$('pfNick')) return; PF.nick = $('pfNick').value.trim() || PF.nick; if ($('pfStat')) PF.status = $('pfStat').value.trim(); PF.myName = $('pfMy').value.trim() || PF.myName; PF.all = $('pfAll').checked; }
function pfSave() {
  pfRead(); const f = PF;
  change(() => { const h = heroOf(P), me = P.people.find(x => x.me); renick(P, f.nick); h.avatar = f.avatar; if (f.status !== null) P.chat.status = f.status || 'в сети'; if (me) { me.name = f.myName; me.avatar = f.myAvatar; } });
  if (f.all) { LS.set('cs.me', { nick: f.nick, avatar: f.avatar, status: f.status, myName: f.myName, myAvatar: f.myAvatar }); window.TOOLS?.renick?.(f.nick, f.avatar); }
  PF = null; closeDlg(); window.CATALOG?.fresh?.(); toast(f.all ? 'Сохранено, поставлю и в новые ролики' : 'Сохранено');
}

/* ---------- сообщения в такт ----------
   Включаем видео или музыку, человек тапает в нужные моменты: первый тап — первое сообщение, второй — второе. */
const beatItems = () => P.items.filter(i => i.kind !== 'date');
// расставить сообщения по времени тапов; остальные идут следом со своими паузами
// keep — авторитм (beat.js): начало ролика и сообщения без своего времени (null) остаются как были
function beatApply(items, times, keep) {
  const Q = Object.assign({}, P, { chat: Object.assign({}, P.chat, keep ? {} : { instant: false, startPause: 0 }), items: [] });
  const probe = { id: '_', kind: 'text', who: P.people[0].id, text: '', gap: 0, act: 0 }, at = () => { const L = C.plan(Object.assign({}, Q, { items: [...Q.items, probe] })).list; return L[L.length - 1].start; };
  let n = 0;
  for (const src of items) {
    const it = JSON.parse(JSON.stringify(src)); if (keep && (it.kind === 'date' || times[n] == null)) { Q.items.push(it); if (it.kind !== 'date') n++; continue; } if (keep && !n) it.late = true; if (it.actSync) { delete it.act; delete it.actSync; } if (it.holdSync) { delete it.hold; delete it.holdSync; }
    if (it.kind === 'date') { if (n < times.length) it.gap = 0; Q.items.push(it); continue; }
    if (n >= times.length) { if (times.live) break; Q.items.push(it); n++; continue; }
    const cur = at(), room = Math.max(0, times[n] - cur), auto = C.plan(Object.assign({}, Q, { items: [it] })).list[0].act;
    it.gap = Math.max(0, room - auto); if (auto > room) { it.act = room; it.actSync = 1; }
    Q.items.push(it); n++;
    if (it.kind === 'nft' && times[n] != null && at() > times[n]) { it.hold = Math.max(0.1, times[n] - times[n - 1]); it.holdSync = 1; }
  }
  return Q;
}
function beatOpen() {
  if (!beatItems().length) { toast('Сначала добавьте сообщения'); return; }
  stop(); if (dlg.open) closeDlg(); if (mob()) pane('video');
  BEAT = { times: [], on: false }; let el = $('beat'); if (!el) { el = document.createElement('section'); el.id = 'beat'; document.body.appendChild(el); el.addEventListener('click', beatClick); el.addEventListener('pointerdown', e => { if (e.target.closest('#beatTap')) { e.preventDefault(); beatTap(); } }); }
  document.body.classList.add('beating'); t = 0; beatPlan(); beatUi();
}
function beatPlan() {
  const T = BEAT.times.slice(); T.live = true; const Q = beatApply(P.items, T); PL = C.plan(Q);
  PL.total = PL.end = Math.max(P.over?.dur || 0, P.music?.id && MEDIA.get(P.music.id)?.dur || 0, PL.total, BEAT.times.length ? BEAT.times[BEAT.times.length - 1] + 30 : 30); draw();
}
function beatUi() {
  const L = beatItems(), n = BEAT.times.length, nx = L[n], src = P.over?.dur ? 'ваше видео' : P.music ? 'музыку' : '';
  $('beat').innerHTML = `<div class="bh"><b>Сообщения в такт</b><span>${n} из ${L.length}</span></div>
  <p>${BEAT.on ? 'Дальше: <b>' + esc((C.preview(nx) || '').slice(0, 60)) + '</b>' : src ? `Студия включит ${src}. Тапайте в те моменты, когда должно прийти сообщение.` : 'Тапайте, когда должно прийти сообщение. Чтобы попадать под звук, сначала добавьте видео поверх чата или музыку.'}</p>
  <button id="beatTap" type="button">${BEAT.on ? 'Тап' : 'Начать'}</button>
  <div class="row"><button class="btn" data-b="cancel">Отмена</button><button class="btn" data-b="again" ${n ? '' : 'disabled'}>Заново</button><button class="btn" data-b="ok" ${n ? '' : 'disabled'}>Готово</button></div>`;
}
function beatTap() {
  if (!BEAT) return;
  if (!BEAT.on) { BEAT.on = true; t = 0; play(); beatUi(); return; }
  const el = P.over && MEDIA.get(P.over.id)?.el, now = el && !el.paused && el.currentTime > 0 ? el.currentTime : t;
  BEAT.times.push(now); beatPlan(); if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) { }
  if (BEAT.times.length >= beatItems().length) beatEnd(true); else beatUi();
}
function beatEnd(ok) {
  const T = BEAT.times; stop(); BEAT = null; document.body.classList.remove('beating'); PL = null;
  if (ok && T.length) { change(() => { const Q = beatApply(P.items, T); P.items = Q.items; P.chat.instant = false; P.chat.startPause = 0; }); seek(0); toast('Готово: сообщения идут в такт. Нажмите «Играть»'); }
  else { seek(0); all(); }
}
function beatClick(e) { const b = e.target.closest('[data-b]'); if (!b || !BEAT) return; if (b.dataset.b === 'cancel') beatEnd(false); else if (b.dataset.b === 'ok') beatEnd(true); else { stop(); BEAT.times = []; BEAT.on = false; t = 0; beatPlan(); beatUi(); } }

/* ---------- диалоги ---------- */
const dlg = $('dlg'), dlgB = $('dlgBody');
function openDlg(html) {
  dlg.classList.remove('cat'); dlgB.innerHTML = html; dlgB.scrollTop = 0; if (dlg.open) return;
  try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); } dlg.append($('toast')); dlgB.scrollTop = 0; dlgB.tabIndex = -1; dlgB.focus({ preventScroll: true }); regBack(); // подсказка едет в окно: оно рисуется поверх всего
}
const openSheet = (html, title) => openDlg((title ? `<h2>${esc(title)}</h2>` : '') + html);
function closeDlg() { try { dlg.close(); } catch (e) { dlg.removeAttribute('open'); } }
dlg.addEventListener('close', () => { appEl.append($('toast')); dlgB.querySelectorAll('video,audio').forEach(v => v.pause()); regBack(); });
dlg.addEventListener('click', e => { if (e.target === dlg && !exporting) closeDlg(); });
dlg.addEventListener('cancel', e => { if (exporting) e.preventDefault(); });
new MutationObserver(regBack).observe(dlg, { attributes: true, attributeFilter: ['open'] });
$('dlgX').onclick = () => { closeDlg(); LS.set('cs.welcomed', 1); };
const mlRow = (d, i, n, sub, c) => `<button type="button" class="${c || ''}" data-d="${d}">${i[0] === '<' ? i : ico(i)}<span>${n}</span>${sub === undefined ? '' : `<small>${sub}</small>`}</button>`;
/* название ролика и всё, что делают с роликом целиком */
function docSheet() {
  openSheet(`<label class="f" for="docIn">Название</label><input type="text" id="docIn" value="${esc(P.name || '')}" maxlength="60" autocomplete="off" enterkeyhint="done">${window.TOOLS?.tiles?.() || ''}
  <div class="ml">${mlRow('mine', 'film', 'Мои ролики', index().length)}${mlRow('new', 'plus', 'Новый ролик')}${mlRow('copyMe', 'copy', 'Сделать копию')}${mlRow('move', 'share', 'Перенести на другое устройство')}</div>`, 'Ролик');
  const i = $('docIn'); i.oninput = () => change(() => { P.name = i.value.trim(); }, 'name', 'soft'); i.onkeydown = e => { if (e.key === 'Enter') closeDlg(); };
}
function moveSheet() {
  openSheet(`<p>Скачайте файл ролика, перешлите его себе и откройте в студии на другом устройстве. Картинки и звуки будут внутри.</p><div class="row"><button type="button" class="btn pri" data-d="exportJson" ${DL ? '' : 'disabled'}>Скачать файл ролика</button><button type="button" class="btn" data-d="importJson">Открыть файл</button></div>${DL ? '' : '<p class="hint">Скачивание недоступно в этом окне.</p>'}`, 'Перенос');
}
/* запасное меню: файла catalog.js нет */
function menuSheet() {
  const dark = document.documentElement.classList.contains('dark');
  openSheet(`<div class="ml">${mlRow('ptab:song', 'folder', 'Сценарии')}${mlRow('mine', 'film', 'Мои ролики', index().length)}${mlRow('new', 'plus', 'Ролик с нуля')}${mlRow('me', 'user', 'Мой ник и фото')}${window.NY ? mlRow('ny', 'snow', 'Новогодний вид', NY.on ? 'Включён' : 'Выключен') : ''}${mlRow('dark', 'brush', 'Тема студии', dark ? 'Тёмная' : 'Светлая')}${mlRow('help', 'text', 'Как сделать ролик')}</div>`, 'Меню');
}

/* вход и инструкция живут в tour.js, здесь — то, что им нужно от студии */
const tourShots = new Map();
const tourApi = {
  get plain() { return !TEMPLATES.length; }, // готовых сценариев нет: вход и подсказки говорят о подарках
  themes: Object.entries(C.THEMES).map(([k, v]) => [k, v.n || k]),
  render(canvas, tid, th, at) {
    const key = tid + '|' + th; let s = tourShots.get(key);
    if (!s) { const tp = TEMPLATES.find(x => x.id === tid) || TEMPLATES[0], p = mine(tp ? tp.make('nft') : single(tid === 'love' ? '+JP' : ANGEL) || blank()); p.chat.format = 'vertical'; fix(p); if (th) { setTheme(p.chat, th); p.chat.wallImage = null; p.chat.custom = {}; } s = { p, pl: C.plan(p) }; tourShots.set(key, s); }
    C.render(canvas.getContext('2d'), s.p, Math.min(at, s.pl.total), { media: M, plan: s.pl }); return s.pl.total;
  },
  pane, mob, projects: () => stub(window.CATALOG?.songs) ? projects() : CATALOG.songs(), play: () => { seek(0); play(); }, stop: () => stop(),
  openChatSettings: () => pane('look'),
  openProfile: () => profile(), closeProfile: () => { if (dlg.open) closeDlg(); },
  useTemplate(id) { const tp = TEMPLATES.find(x => x.id === id); if (tp) openProject(uid('pr'), mine(tp.make('nft'))); },
  done: () => { LS.set('cs.welcomed', 1); tourShots.clear(); },
};
function help(first) {
  const m = mob(), st = (n, h, p) => `<div><b>${n}</b><div><strong>${h}</strong><p>${p}</p></div></div>`;
  openDlg(`<h2>${first ? 'Ролик за три шага' : 'Как сделать ролик'}</h2><div class="steps">
    ${st(1, 'Соберите переписку', 'Вкладка «Чат»: выберите, кто пишет, и отправьте сообщение. Кнопка «+» добавит номер, подарок, фото и другое.')}
    ${st(2, 'Настройте вид', 'На вкладке «Люди» ник и фото, на вкладке «Вид» тема, формат и музыка.')}
    ${st(3, 'Скачайте видео', 'Круглая кнопка запускает ролик, оранжевая «Скачать» сохраняет видео.')}</div>
  ${first || m ? '' : `<h3>Горячие клавиши</h3><div class="keys"><kbd>Пробел</kbd><span>Играть и пауза</span><kbd>← →</kbd><span>На секунду назад и вперёд, с Shift на 5</span><kbd>↑ ↓</kbd><span>Предыдущее и следующее сообщение</span><kbd>Home</kbd><span>В начало</span><kbd>Ctrl+Z</kbd><span>Отменить</span><kbd>Ctrl+Shift+Z</kbd><span>Вернуть</span><kbd>Delete</kbd><span>Удалить выбранное</span></div>`}
  ${first || !window.MOVES ? '' : `<button type="button" class="btn w" data-d="moves">${ico('tap')}Что можно и что нельзя</button>`}
  ${first ? '' : '<p class="hint" style="margin-top:14px">Ролики и файлы хранятся на этом устройстве. Нажмите на название ролика, чтобы перенести его на другое.</p>'}
  ${first || !window.NY ? '' : `<label class="chk" style="margin-top:6px">Новогодний вид<input type="checkbox" id="nyOn" data-d="ny" ${NY.on ? 'checked' : ''}></label>`}
  <div class="row">${first ? '<button type="button" class="btn pri" data-d="close">Открыть пример</button><button type="button" class="btn" data-d="blank">Начать с нуля</button>' : `${window.TOUR ? '<button type="button" class="btn pri" data-d="tour">Показать на экране</button>' : ''}<button type="button" class="btn${window.TOUR ? '' : ' pri'}" data-d="close">Понятно</button>`}</div>`);
}
const isSilent = () => !!(P.silent ?? LS.get('cs.silent'));
/* Все строчки ролика одним текстом: одна строка — одна карточка или кадр. */
const songItems = (p = P) => p.items.filter(i => i.sing || i.kind === 'lyric' || (i.kind === 'nft' && i.line));
/* Текст человека помнится за сценарием: вставил один раз — дальше сценарий открывается с ним. */
const sing = (L, T) => L.forEach((i, n) => { if (T[n]) i[i.kind === 'nft' ? 'line' : 'text'] = T[n]; });
function withSong(p, tid) { const T = LS.get('cs.song.' + tid); p.tpl = tid; if (T) sing(songItems(p), T); return p; }
/* Текст → не больше n строк. Строк уже хватает — берём как есть. Мало — делим самую длинную: сначала по знакам препинания, потом по пробелу у середины. Слова целы и по порядку. */
const HASW = /[\p{L}\p{N}]/u, MARK = /(?:\s*[,;](?!-?\)))+\s*(?:[—–-]+\s+)?|\s+[–-]+\s+|\s*—+\s*|\s+\/+\s+|([.!?…]+["»”')\]]*(?:\s*(?:\p{Extended_Pictographic}|\p{RI}|\p{EMod}|\uFE0F|\u200D))*)\s+(?:[—–-]+\s+)?/gu;
function fitLines(text, n) {
  const T = String(text ?? '').split(/[\r\n]+/).map(x => x.trim()).filter(Boolean); if (T.length >= n) return T.slice(0, Math.max(0, n));
  const cuts = (s, re, ok) => [...s.matchAll(re)].map(m => [s.slice(0, m.index) + (m[1] || ''), s.slice(m.index + m[0].length), m[0]]).filter(c => ok(...c));
  /* не место для разреза: 3,5 · 10 — 20 · номер строки «1.» · смайлик без слов */
  const byMark = s => cuts(s, MARK, (l, r, sep) => HASW.test(l) && HASW.test(r) && !/^\d+\.$/.test(l) && !(/\d$/.test(l) && /^\d/.test(r) && (/[—–-]/.test(sep) || !/\s/.test(sep))));
  const bySpace = s => cuts(s, /\s+/g, (l, r) => !HASW.test(s) || (HASW.test(l) && HASW.test(r.split(/\s/, 1)[0])));
  const longest = f => T.reduce((b, s, i) => { if (b && s.length <= T[b.i].length) return b; const c = f(s); return c.length ? { i, c } : b; }, null);
  const off = ([l, r]) => Math.abs(l.length - r.length), clean = s => s.trim().replace(/[\s,;]+$/, '');
  while (T.length < n) { const b = longest(byMark) || longest(bySpace); if (!b) break; const [l, r] = b.c.reduce((x, y) => (off(y) < off(x) ? y : x)); T.splice(b.i, 1, clean(l), clean(r)); }
  return T;
}
const lineOf = i => (i.kind === 'nft' ? i.line : i.text) || '';
/* T — что ляжет в карточки, extra — сколько строк не поместилось; same — поле не трогали, менять нечего */
function songPlan() {
  const ta = $('songTa'), L = songItems(), same = ta.value === ta.defaultValue, T = same ? L.map(lineOf) : fitLines(ta.value, L.length);
  return { L, T, same, extra: same ? 0 : Math.max(0, ta.value.split('\n').filter(x => x.trim()).length - L.length) };
}
function songPv() {
  const { L, T, extra } = songPlan();
  $('songPv').innerHTML = L.map((i, n) => `<div${T[n] ? '' : ' class="old"'}><b>${n + 1} ·</b><span>${esc(T[n] || lineOf(i))}${T[n] ? '' : lineOf(i) ? ' <i>— как было</i>' : '<i>без текста</i>'}</span></div>`).join('') + (extra ? `<p>Не ${plural(extra, 'войдёт', 'войдут', 'войдут')}: ${extra} ${plural(extra, 'строка', 'строки', 'строк')} в конце</p>` : '');
}
/* Свои картинки подарков: по одной на карточку, лишние карточки убираются, недостающие добавляются */
const ownGifts = () => P.items.filter(i => i.kind === 'nft' && i.own);
function setGifts(ms) {
  if (!ms.length) return; closeDlg();
  change(() => {
    let L = ownGifts(); if (!L.length) return; const last = L[L.length - 1], tpl = L[1] || last;
    ms.forEach((m, k) => { if (L[k]) { if (L[k].media !== m.id) { L[k].nftName = ''; L[k].attrs = ''; } L[k].media = m.id; return; } const n = Object.assign({}, tpl, { id: uid(), media: m.id, nftName: '', attrs: '' }), prev = L[k - 1]; P.items.splice(P.items.indexOf(prev) + 1, 0, n); L.push(n); });
    const drop = new Set(L.slice(ms.length).map(i => i.id)); P.items = P.items.filter(i => !drop.has(i.id)); sel = L[0].id;
  });
  seek(0.6); toast('Подарков в ролике: ' + ms.length);
}
function giftDlg() {
  openDlg(`<h2>Картинки подарков</h2><p>Подойдёт картинка со страницы подарка целиком или сам подарок без фона.</p>
  <ol><li>Откройте подарок и сделайте скриншот.</li><li>На айфоне: в «Фото» задержите палец на подарке, затем «Поделиться» и «Сохранить изображение». Фон уберётся сам. На других телефонах обрежьте скриншот до квадрата с подарком.</li><li>Выберите картинки здесь, можно сразу несколько.</li></ol>
  <div class="row" style="margin-top:14px"><button class="btn pri" data-d="gifts">Выбрать картинки</button><button class="btn" data-d="close">Позже</button></div>`);
}
function songText() {
  const L = songItems(); if (!L.length) return;
  openDlg(`<h2>Текст песни</h2><p>Вставьте текст как есть — он сам разделится на ${L.length} ${plural(L.length, 'карточку', 'карточки', 'карточек')}, ниже видно, что куда попадёт. Студия запомнит его для этого сценария.</p>
  <textarea id="songTa" rows="${Math.min(5, L.length + 2)}" aria-label="Текст песни" style="width:100%">${esc(L.map(lineOf).join('\n').trimEnd())}</textarea>
  <div id="songPv" class="songpv" role="region" aria-label="Что попадёт на карточки" tabindex="0"></div>
  <div class="row" style="margin-top:14px"><button class="btn pri" data-d="songSave">Готово</button><button class="btn" data-d="close">Отмена</button></div>`);
  songPv(); $('songTa').oninput = songPv; $('songTa').select();
}
/* картинка сценария — настоящий кадр: его номер крупно */
const tplPics = new Map();
function tplPic(x) {
  const p = x.make('nft'); fix(p); const c = document.createElement('canvas'); c.width = c.height = 168; const g = c.getContext('2d'), T = C.THEMES[C.themeOf(p.chat.theme)] || C.THEMES.black, gr = g.createLinearGradient(0, 0, 60, 168); gr.addColorStop(0, T.wall[1]); gr.addColorStop(1, T.wall[2]); g.fillStyle = gr; g.fillRect(0, 0, 168, 168);
  const one = p.items.find(i => i.gift); if (one && window.GIFTS && !GIFTS.has(one.gift)) GIFTS.load(one.gift).then(ok => { if (ok) g.drawImage(tplPic(x), 0, 0); }); // анимация доедет — картинка обновится
  const it = p.items.find(i => i.kind === 'nft') || { id: 'x', kind: 'nft', art: 'num:strip', country: p.items.find(i => i.kind === 'flag' || i.country)?.country || 'US', back: 'auto', num: '-' };
  C.nftThumb(g, 168, 168, p, it, p.people.find(q => q.id === it.who) || p.people[0], it.design || (/^num:/.test(it.art || '') ? 'strip' : undefined), M); return c;
}
function tplPaint() {
  const el = [...document.querySelectorAll('#dlgBody .tpic:empty')].find(n => n.getBoundingClientRect().top - dlg.getBoundingClientRect().top < innerHeight + 300); if (!dlg.open || !el) return;
  const x = TEMPLATES.find(q => q.id === el.dataset.pic); try { if (!tplPics.has(x.id)) tplPics.set(x.id, tplPic(x)); el.append(tplPics.get(x.id)); } catch (e) { el.textContent = ' '; } requestAnimationFrame(tplPaint);
}
let ptab = 'song';
const SONGS = [/* own */'brick', 'wakeup', 'exams', 'daily', 'letterbear', 'rematch', 'hurry', 'asked', 'betbear', 'howbear', 'mammix', 'mamnum', 'mamwheel', 'mamscratch', 'footbear', 'footnum', 'sorrybear', 'sorrynum', 'spamhow', 'nybear', 'greenmix', 'greennum', 'tripmix', 'tripnum', 'feelmix', 'feelnum', 'icewords', 'bearwords', 'numfast', 'numspam', 'snew', 'numask', 'numwhy', 'numny', 'numoops', 'smayi', 'sgold', 'swhy', 'slang', 'sask', 'ssix', 'sbug', 'smore', 'sspam', 'soops', 'shop4b', 'gbear', 'shop1', 'shop2', 'shop3', 'gstars', 'gnft', 'nftnum', 'nftown', 'solo', 'soloice', 'dream', 'dreamice', 'xmas', 'fresh', 'spamwar', 'bear', 'bearsun', 'code', 'codeice', 'pass', 'box', 'want', 'glass', 'please', 'sms', 'ice', 'cash', 'toast', 'snowtwo', 'winter', 'love', 'repeat', 'party', 'wrong', 'yours', 'hearts', 'lines'/* /own */];
function projects(tab) {
  const ix = index(); ptab = typeof tab === 'string' ? tab : ptab === 'mine' ? 'song' : ptab; const TL = TEMPLATES.filter(x => ptab === 'song' ? SONGS.includes(x.id) : !SONGS.includes(x.id)); if (ptab === 'song') TL.sort((a, b) => (SONGS.indexOf(a.id) + 1 > 36 ? 99 : SONGS.indexOf(a.id)) - (SONGS.indexOf(b.id) + 1 > 36 ? 99 : SONGS.indexOf(b.id))); // новые — сверху
  openDlg(`<h2>${ptab === 'mine' ? 'Мои ролики' : 'Сценарии'}</h2>
  <div class="seg ptabs">${[['song', 'Под музыку'], ['chat', 'Переписки'], ['mine', 'Мои · ' + ix.length]].map(([k, n]) => `<button type="button" data-d="ptab:${k}" class="${ptab === k ? 'on' : ''}">${n}</button>`).join('')}</div>
  ${ptab !== 'mine' ? `<div class="tlist"><div class="trow"><button type="button" class="tgo" data-d="new"><span class="tpic plus">${ico('plus')}</span><span class="tt"><b>С нуля</b><small>Пустой чат, всё напишете сами</small></span></button></div>
  ${window.RHYTHM ? `<div class="trow"><button type="button" class="tgo" data-d="spam"><span class="tpic plus">${ico('bolt')}</span><span class="tt"><b>Конструктор спама</b><small>Своя фраза, подарки и музыка в одном окне</small></span></button></div>` : ''}
  ${TL.map(x => `<div class="trow"><button type="button" class="tgo" data-d="tpl:${x.id}${x.two ? ':nft' : ''}"><span class="tpic" data-pic="${x.id}"></span><span class="tt"><b>${esc(x.name)}</b><small>${esc(x.desc[0].toUpperCase() + x.desc.slice(1))}</small></span></button>${x.two ? `<button type="button" class="tmail" data-d="tpl:${x.id}:mail" title="Та же история, но номер приходит уведомлением сверху">${ico('notify')}Письмом</button>` : ''}</div>`).join('')}</div>`
  : `${ix.map(x => `<div class="pj${x.id === pid ? ' cur' : ''}"><button type="button" class="tt" data-d="${x.id === pid ? 'close' : 'open:' + x.id}"><strong>${esc(x.name || 'Без названия')}</strong><small>${x.id === pid ? 'Открыт сейчас' : new Date(x.at).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}</small></button><button type="button" class="ib" data-d="copy:${x.id}" aria-label="Копия">${ico('copy')}</button><button type="button" class="ib" data-d="rm:${x.id}" aria-label="Удалить">${ico('trash')}</button></div>`).join('')}
  <div class="row"><button type="button" class="btn" data-d="move">Перенести на другое устройство</button></div>`}`);
  requestAnimationFrame(tplPaint);
}
function tplOpen(tid, end) { // новый ролик из готового сценария
  const tp = TEMPLATES.find(x => x.id === tid); if (!tp) return; const own = LS.get('cs.song.' + tid);
  openProject(uid('pr'), mine(withSong(tp.make(end || 'nft'), tid))); toast(own ? 'Ролик создан с вашим текстом' : 'Ролик «' + tp.name + '» готов, впишите свой ник');
  if (!own && !['spamwar', 'fresh', 'shop1'].includes(tid) && P.silent && songItems().length > 1) songText();
  if (tid === 'nftown') giftDlg();
}
function projCopy(id) { const d = LS.get('cs.p.' + id); if (!d) return; d.name = (d.name || '') + ' (копия)'; openProject(uid('pr'), d); toast('Копия создана'); }
function projDel(id) { LS.del('cs.p.' + id); LS.set('cs.index', index().filter(x => x.id !== id)); if (id === pid) { const nx = index()[0]; nx ? openProject(nx.id) : openProject(uid('pr'), mine(demo())); } }
$('dlgBody').addEventListener('scroll', () => requestAnimationFrame(tplPaint)); dlg.addEventListener('scroll', () => requestAnimationFrame(tplPaint));
$('helpBtn').onclick = () => help(false);
$('dlgBody').addEventListener('click', async e => {
  const pf = e.target.closest('[data-pf]'); if (pf) { pfRead(); const k = pf.dataset.pf, f = PF; facePick(f[k], k === 'avatar' ? ['builtin:covesms'] : [], () => { PF = f; profile(true); pick('_pf.' + k, 'image/*'); }, id => { PF = f; f[k] = id; profile(true); }); return; }
  const ad = e.target.closest('[data-add]'); if (ad) { closeDlg(); addItem(ad.dataset.add); return; }
  if (e.target.closest('[data-act]')) { if (handleAct(e) !== true) closeDlg(); return; } // true — окно ещё нужно (переспросили)
  const b = e.target.closest('[data-d]'); if (!b) return;
  const [a, arg] = b.dataset.d.split(/:(.*)/s);
  if (a === 'close') { closeDlg(); LS.set('cs.welcomed', 1); }
  else if (a === 'blank') { LS.set('cs.welcomed', 1); closeDlg(); openProject(uid('pr'), mine(blank())); }
  else if (a === 'new') { closeDlg(); openProject(uid('pr'), mine(blank())); pane('script'); toast('Новый ролик'); }
  else if (a === 'spam') RHYTHM.spam();
  else if (a === 'mine') { if (stub(window.CATALOG?.mine)) projects('mine'); else { closeDlg(); CATALOG.mine(); } }
  else if (a === 'copyMe') { save(true); closeDlg(); projCopy(pid); }
  else if (a === 'move') moveSheet();
  else if (a === 'me') profile();
  else if (a === 'help') help();
  else if (a === 'dark') { flipTheme(); menuSheet(); }
  else if (a === 'format') { closeDlg(); openFormat(); }
  else if (a === 'again') exportDlg(true);
  else if (a === 'ready') exportDlg(false);
  else if (a === 'xq') { if (arg !== '720' && window.CATALOG?.gate?.('hd')) return; LS.set('cs.quality', arg); exportDlg(true); }
  else if (a === 'gifts') pick('_gifts', 'image/*');
  else if (a === 'songSave') { const { L, T, same, extra } = songPlan(); closeDlg(); if (same || !T.length) return; change(() => sing(L, T)); if (P.tpl) LS.set('cs.song.' + P.tpl, L.map(lineOf)); toast(extra ? 'Лишние строки не вошли: карточек ' + L.length : 'Текст заменён'); }
  else if (a === 'ptab') { projects(arg); $('dlgBody').scrollTop = 0; }
  else if (a === 'ny') { NY.set(!NY.on); const n = $('nyOn'); if (n) n.checked = NY.on; else menuSheet(); if (lt === 'look') renderLeft(); }
  else if (a === 'tour') { closeDlg(); TOUR.start(tourApi); }
  else if (a === 'moves') MOVES.sheet();
  else if (a === 'pfSave') pfSave();
  else if (a === 'toBot') sendToBot(b);
  else if (a === 'demo') { closeDlg(); openProject(uid('pr'), mine(demo())); }
  else if (a === 'tpl') { closeDlg(); tplOpen(...arg.split(':')); }
  else if (a === 'open') { closeDlg(); openProject(arg); }
  else if (a === 'copy') { closeDlg(); projCopy(arg); }
  else if (a === 'rm') {
    if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.classList.add('sure'); b.textContent = 'Удалить?'; return; }
    projDel(arg);
    projects('mine');
  }
  else if (a === 'exportJson') exportJson(b);
  else if (a === 'importJson') { const f = $('file'); f.accept = '.json,application/json'; f.multiple = false; f.value = ''; pickPath = '_json'; f.click(); }
  else if (a === 'rec') exportVideo(arg === '720' ? 720 : 1080, arg === '1080x60' ? 60 : 30);
  else if (a === 'cancelRec') cancelExport();
  else if (a === 'tiktok') { note('tiktok'); toTikTok(b); }
  else if (a === 'save') { note('save'); saveVideo(b); }
  else if (a === 'share') { note('share'); shareVideo(); }
});
const origPick = $('file').onchange;
$('file').onchange = async e => {
  if (pickPath !== '_json') return origPick(e);
  const f = e.target.files[0]; if (!f) return;
  try {
    const d = JSON.parse(await f.text());
    const proj = d.project || d;
    for (const m of d.media || []) {
      const blob = await (await fetch(m.data)).blob();
      const rec = { id: m.id, name: m.name, type: m.type, blob };
      await dbDo('readwrite', s => s.put(rec)); mediaFromRec(rec);
    }
    closeDlg(); openProject(uid('pr'), proj); toast('Ролик открыт: ' + (proj.name || ''));
  } catch (er) { toast('Это не файл ролика'); }
};
async function exportJson(b) {
  if (!DL) return;
  b.disabled = true; b.textContent = 'Готовим…';
  const ids = new Set([...P.items.map(i => i.media), ...P.people.map(p => p.avatar), P.music?.id, P.chat.wallImage, P.over?.id].filter(Boolean));
  const media = [];
  for (const id of ids) {
    const m = MEDIA.get(id); if (!m) continue;
    const blob = await (await fetch(m.url)).blob();
    const data = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob); });
    media.push({ id, name: m.name, type: m.type, data });
  }
  try { await DL.save({ filename: (P.name || 'проект') + '.json', data: JSON.stringify({ app: 'cove-chat-studio', project: P, media }) }); toast('Файл ролика сохранён'); }
  catch (er) { toast(er && er.code === 'declined' ? 'Сохранение отменено' : 'Не удалось сохранить файл'); }
  b.disabled = false; b.textContent = 'Скачать файл ролика';
}

/* ---------- экспорт видео ---------- */
const BOT = window.COVE_BOT || null; // есть, только когда студию открыли через бота
let DL = null, lastVideo = null;
const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
const canExact = () => !!(window.VideoEncoder && window.VideoFrame && window.MUX && OAC);
function canShareVideo() {
  if (!lastVideo || !navigator.share || !navigator.canShare) return false;
  try { return navigator.canShare({ files: [lastVideo.file] }); } catch (e) { return false; }
}
// сразу в приложение TikTok видео передаёт только телефон; на компьютере в системном меню TikTok нет
const canTikTokShare = () => (/iPhone|iPad|Android/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)) && canShareVideo();
// готовое видео ещё про этот же ролик или его с тех пор правили
const vKey = () => pid + JSON.stringify(Object.assign({}, P, { name: '' }));
const OWN = 'cvhost.invalid', alien = () => !OWN.startsWith('cvhost') && location.hostname !== OWN; // сервер подставляет сюда адрес студии; у автора и на своём адресе проверка молчит
function exportDlg(again) {
  if (alien()) return toast('Это копия чужой студии. Настоящая открывается в боте @covesms');
  if (exporting) return; stop(); if (!P.items.length) { toast('Сначала добавьте сообщения'); return; }
  const shut = window.GIFTS?.lite && P.items.find(i => i.gift && GIFTS.shut(i.gift)); if (shut) return CATALOG.locked(shut.gift); // NFT под замком в ролик не попадёт
  if (window.CATALOG?.gate?.('trim', P.items.filter(CATALOG.isG).length)) return; // на пробе в ролике до трёх подарков
  const exact = canExact(), can = exact || !!(window.MediaRecorder && HTMLCanvasElement.prototype.captureStream), fresh = lastVideo && lastVideo.key === vKey();
  if (fresh && again !== true || again === false && lastVideo) { doneDlg(); return; }
  const Q = [['1080', 'Обычное'], ['1080x60', 'Плавное'], ['720', 'Быстрее']], q = BOT?.lite ? '720' : Q.some(x => x[0] === LS.get('cs.quality')) ? LS.get('cs.quality') : '1080', [w, h] = exportSize(!exact || q === '720' ? 720 : 1080);
  openDlg(`<h2>Скачать видео</h2>${can ? `<div class="ml">${mlRow('format', frameIco(fmtKey()), 'Формат', FR[fmtKey()][2])}${window.TOOLS ? mlRow('tl:cover', 'photo', 'Обложка', 'Картинка') : ''}</div>${window.TOOLS?.line?.(P) || ''}
  ${exact ? `<label class="f">Качество</label><div class="seg xq">${Q.map(([k, n]) => `<button type="button" data-d="xq:${k}" class="${k === q ? 'on' : ''}" aria-pressed="${k === q}">${n}${k === '720' ? '' : '<i class="lk" role="img" aria-label="По подписке"></i>'}</button>`).join('')}</div>` : ''}
  <p class="hint">${w}×${h}, ${exact && q === '1080x60' ? 60 : 30} кадров в секунду, длина ${clk(PL.total)}.${exact && q === '1080x60' ? ' Собирается дольше, файл больше.' : ''}</p>
  <label class="chk">Без звука<input type="checkbox" id="silentChk" ${isSilent() ? 'checked' : ''}></label>
  <p class="hint" id="silentHint" ${isSilent() ? '' : 'hidden'}>Сейчас видео соберётся без звука: музыку добавите в TikTok или CapCut. Нужна музыка из студии? Выключите «Без звука».</p>
  ${exact ? '' : '<p class="hint">Браузер старый, поэтому ролик запишется в реальном времени. Чтобы видео было ровнее, обновите iOS или откройте студию в Chrome.</p>'}
  ${BOT ? `<p class="hint" id="botNote">Готовый ролик сам придёт в чат с ботом.${(BOT.told = BOT.copy) ? ' Копию видит владелец студии.' : ''}</p>` : ''}
  <div class="row"><button type="button" class="btn pri" data-d="rec:${exact ? q : '720'}">Собрать видео</button>${lastVideo ? '<button type="button" class="btn" data-d="ready">Прошлое видео</button>' : ''}</div>`
  : '<p>Этот браузер не умеет записывать видео. Откройте студию в Chrome или Safari.</p><div class="row"><button type="button" class="btn" data-d="close">Понятно</button></div>'}`);
}
function doneDlg() {
  const share = canShareVideo(), inTg = BOT && BOT.inTg, v = lastVideo, b = (d, n, main, off) => `<button type="button" class="btn${main ? ' pri' : ''}" data-d="${d}" ${off ? 'disabled' : ''}>${n}</button>`, L = [];
  if (inTg) L.push(['toBot', 'Отправить в Телеграм']); if (share && !inTg) L.push(['share', 'Сохранить или поделиться']); if (!inTg) L.push(['save', share ? 'Скачать файл' : 'Скачать', !DL]); L.push(['tiktok', 'Выложить в TikTok']); if (BOT && !inTg) L.push(['toBot', 'Отправить в чат с ботом']);
  openDlg(`<div class="rec"><h2>Видео готово</h2><video src="${v.url}" controls playsinline></video></div>
  <div class="row">${L.map(([d, n, off], i) => b(d, n, !i, off)).join('')}</div>
  <p class="hint" id="ttHint">${inTg ? 'Видео придёт в чат с ботом файлом, без потери качества.' : share ? 'На айфоне выберите «Сохранить видео», и ролик появится в «Фото».' : DL ? '' : 'Скачивание недоступно в этом окне. Откройте студию на claude.ai в браузере.'}</p>
  <div class="ml">${window.TOOLS ? mlRow('tl:cover', 'photo', 'Сделать обложку') : ''}${/* own */(window.BEST ? mlRow('bs:post', 'share', 'Пост в канал') : '') + /* /own */''}${mlRow('again', 'film', 'Собрать заново')}</div>${v.info ? `<p class="hint">${esc(v.info)}</p>` : ''}`);
}
/* окно записи: кадр ролика, процент, сколько осталось */
function recDlg(hint, n) {
  openDlg(`<div class="rec"><h2>Собираем видео${n ? ' ' + n : ''}</h2><canvas id="recCv" aria-hidden="true"></canvas><div class="pct"><span id="expPct">0</span><i>%</i></div><p id="expLab" role="status">Подготовка…</p><div class="prog"><i id="expBar"></i></div><p class="hint">${hint}</p><div class="row"><button type="button" class="btn" data-d="cancelRec">Отменить</button></div></div>`);
  dlg.classList.add('busy'); const c = $('recCv'), [a, b] = aspect(), k = 440 / Math.max(a, b); c.width = Math.round(a * k); c.height = Math.round(b * k); c.style.aspectRatio = a + '/' + b;
}
function recShow(from, part) {
  const c = $('recCv'); if (c && !document.hidden) c.getContext('2d').drawImage(from, 0, 0, c.width, c.height);
  const b = $('expBar'), n = $('expPct'); if (b) b.style.width = (part * 100).toFixed(1) + '%'; if (n) n.textContent = Math.floor(part * 100);
}
$('expBtn').onclick = () => exportDlg();
// тема студии: тёмная по умолчанию, светлую можно включить кнопкой в шапке
function uiTheme(dark) {
  document.documentElement.classList.toggle('dark', dark);
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = dark ? '#1e1d24' : '#ffffff';
}
uiTheme(LS.get('cs.look') === 'dark');
// цвет ролика ложится на фон студии: берём оттенок, а светлоту задаёт тема самой студии
function tone(el, c) { const [r, g, b] = c.map(v => v / 255), a = Math.max(r, g, b), m = Math.min(r, g, b), d = a - m, l = (a + m) / 2; let h = !d ? 0 : a === r ? (g - b) / d % 6 : a === g ? (b - r) / d + 2 : (r - g) / d + 4; el.style.setProperty('--h', Math.round((h * 60 + 360) % 360)); el.style.setProperty('--s', Math.round(d < 0.06 ? d * 160 : Math.min(60, Math.max(26, d / (1 - Math.abs(2 * l - 1) + 0.001) * 92))) + '%'); }
let toneOn = ''; function stageTone() { const c = P.chat, W = c.theme === 'custom' ? [c.custom?.wallA || '#888', c.custom?.wallB || '#333'] : (C.THEMES[C.themeOf(c.theme)] || C.THEMES.glass).wall || [], k = W.join(); if (toneOn === k) return; toneOn = k; const w = W.filter(x => /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(x)).map(x => x.length < 5 ? '#' + [...x.slice(1)].map(q => q + q).join('') : x).map(x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16))); if (w.length) tone($('app'), [0, 1, 2].map(i => w.reduce((s, c) => s + c[i], 0) / w.length)); }
const flipTheme = () => { const dark = !document.documentElement.classList.contains('dark'); LS.set('cs.look', dark ? 'dark' : 'light'); uiTheme(dark); if (lt === 'look') renderLeft(); return dark; };
$('uiBtn').onclick = () => toast(flipTheme() ? 'Тёмная тема' : 'Светлая тема');
function setLastVideo(blob, ext, info) {
  if (lastVideo) URL.revokeObjectURL(lastVideo.url);
  const name = (P.name || 'ролик').replace(/[\\/:*?"<>|]/g, '').trim() || 'ролик';
  lastVideo = { blob, url: URL.createObjectURL(blob), ext, info, key: vKey(), file: new File([blob], name + '.' + ext, { type: blob.type }) };
}
/* запасной путь для старых браузеров без VideoEncoder: запись в реальном времени */
function startExport(res, fps = 30, one, done) { // one — «1 из 3»: видео из пачки, готовый файл уходит в done
  if (!P.items.length) { toast('Сначала добавьте сообщения'); return; }
  stop(); audio();
  const ec = document.createElement('canvas'); ec.width = res[0]; ec.height = res[1];
  ec.style.cssText = 'position:fixed;left:-20000px;top:0;width:8px;height:8px;pointer-events:none';
  document.body.appendChild(ec);
  const ectx = ec.getContext('2d');
  C.render(ectx, P, 0, { media: M, plan: PL });
  // кадры отдаём вручную ровно с нужной частотой
  let stream = ec.captureStream(0), track = stream.getVideoTracks()[0];
  if (!track || typeof track.requestFrame !== 'function') { stream = ec.captureStream(fps); track = null; }
  const silent = isSilent();
  if (recDest && !silent) recDest.stream.getAudioTracks().forEach(tr => stream.addTrack(tr));
  // H.264 + AAC — лучший формат для TikTok; дальше запасные варианты
  const types = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.4D0028,mp4a.40.2', 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/webm;codecs=h264,opus', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  if (silent) types.forEach((m, i) => types[i] = m.replace(/,(mp4a\.40\.2|opus)/, ''));
  const mime = types.find(m => { try { return MediaRecorder.isTypeSupported(m); } catch (e) { return false; } });
  if (!mime) { ec.remove(); toast('Браузер не поддерживает запись видео'); done?.({ fail: 'браузер не записывает видео' }); return; }
  let rec;
  try { rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: Math.min(res[0], res[1]) >= 1080 ? 16e6 : 8e6, audioBitsPerSecond: 192e3 }); } catch (e) { ec.remove(); toast('Не удалось начать запись'); done?.({ fail: 'запись не началась' }); return; }
  const chunks = [];
  rec.ondataavailable = ev => ev.data && ev.data.size && chunks.push(ev.data);
  const X = exporting = { rec, cv: ec, ctx: ectx, mime, chunks, cancelled: false, track, fps, fi: -1, last: 0, n: 0, raf: 0 };
  rec.onstop = () => {
    cancelAnimationFrame(X.raf); exporting = null; dlg.classList.remove('busy'); ec.remove(); audio();
    if (X.cancelled) { draw(); done?.({ cancelled: true }); return; }
    const type = mime.split(';')[0], ext = type.includes('mp4') ? 'mp4' : 'webm'; if (done) { draw(); done({ blob: new Blob(chunks, { type }), ext }); return; }
    setLastVideo(new Blob(chunks, { type }), ext, `${ext.toUpperCase()} · ${res.join('×')} · запись в реальном времени`);
    chunks.length = 0;
    draw(); doneDlg();
  };
  recDlg('Не переключайте вкладку и не блокируйте экран.', one);
  audio(); // после exporting: звук превью идёт в запись, даже если в редакторе он выключен
  t = 0; playing = true; syncMedia();
  rec.start(250);
  X.raf = requestAnimationFrame(rtTick);
}
// свой цикл записи: если кадр опоздал, время ролика сдвигается не больше чем на один кадр — без скачков
function rtTick(ts) {
  const X = exporting; if (!X || X.exact || X.cancelled || !playing) return;
  const dt = X.last ? (ts - X.last) / 1000 : 0; X.last = ts;
  const a = t; t = Math.min(PL.total, t + Math.min(dt, 1 / X.fps));
  events(a, t); syncMedia();
  const fi = Math.floor(t * X.fps);
  if (fi !== X.fi || !X.track) {
    X.fi = fi; C.render(X.ctx, P, t, { media: M, plan: PL });
    if (X.track) { try { X.track.requestFrame(); } catch (e) { } }
  }
  if (++X.n % 6 === 0) {
    recShow(X.cv, t / PL.total); const lab = $('expLab'); if (lab) lab.textContent = clk(t) + ' из ' + clk(PL.total);
    clockUi();
  }
  if (t >= PL.total) { finishExport(); stop(); return; }
  X.raf = requestAnimationFrame(rtTick);
}
/* ---------- точный экспорт: кадр за кадром (WebCodecs + mux.js) ----------
   Не зависит от скорости устройства: каждый кадр рисуется в свой момент времени,
   поэтому в TikTok и CapCut нет рывков и «телепортов». Звук собирается заранее (OfflineAudioContext).
   Контейнер и звук:
   - есть AudioEncoder с AAC (Chrome, Edge, Safari 26+) → MP4, H.264 + AAC;
   - нет (Safari до 26, Firefox, Chrome на Linux) → MOV, H.264 + несжатый звук PCM 16 бит —
     его понимают «Фото» на iPhone, CapCut и TikTok. */
const sleep = ms => new Promise(r => setTimeout(r, ms));
// уступаем браузеру: в фоне setTimeout сильно тормозят, поэтому там — MessageChannel
const chan = new MessageChannel(), chanQ = []; chan.port1.onmessage = () => chanQ.shift()?.();
const yieldUi = () => document.hidden ? new Promise(r => { chanQ.push(r); chan.port2.postMessage(0); }) : sleep(0);
const timeout = (p, ms, what) => Promise.race([p, sleep(ms).then(() => { throw new Error(what + ': нет ответа'); })]);
// пробуем кодек по-настоящему: Safari иногда говорит «поддерживается», а потом падает
async function tryVenc(cfg, opt) {
  let ok = false, err = null, enc = null;
  try {
    enc = new VideoEncoder({ output: (c, m) => { if (c.byteLength) ok = true; }, error: e => { err = e; } });
    enc.configure(cfg);
    const c = document.createElement('canvas'); c.width = cfg.width; c.height = cfg.height;
    const g = c.getContext('2d'); g.fillStyle = '#123'; g.fillRect(0, 0, c.width, c.height);
    const f = new VideoFrame(c, { timestamp: 0 }); try { enc.encode(f, { ...opt, keyFrame: true }); } finally { f.close(); }
    await timeout(enc.flush(), 6000, 'кодек');
  } catch (e) { err = err || e; }
  try { enc && enc.state !== 'closed' && enc.close(); } catch (e) { }
  return ok && !err;
}
async function vCodec(w, h, fps) {
  const big = Math.min(w, h) >= 1080, br = big ? (fps > 30 ? 16e6 : 12e6) : fps > 30 ? 9e6 : 7e6;
  const lv = [...new Set([fps > 30 ? '2A' : big ? '28' : '1F', '28', '2A', '32', '33'])];
  const codecs = []; for (const p of ['6400', '4D00', '42E0']) for (const l of lv) codecs.push('avc1.' + p + l);
  for (const codec of codecs) for (const hardwareAcceleration of ['prefer-hardware', 'no-preference'])
    // constant или quantizer — чтобы аппаратный кодек не «экономил» битрейт на тёмных градиентах
    for (const bitrateMode of ['constant', 'quantizer', 'variable']) {
      const cfg = { codec, width: w, height: h, bitrate: br, framerate: fps, bitrateMode, hardwareAcceleration, latencyMode: 'quality', avc: { format: 'avc' } };
      const opt = bitrateMode === 'quantizer' ? { avc: { quantizer: big ? 18 : 20 } } : {};
      if (bitrateMode === 'quantizer') delete cfg.bitrate;
      let r = null; try { r = await VideoEncoder.isConfigSupported(cfg); } catch (e) { }
      if (r && r.supported && await tryVenc(cfg, opt)) { console.info('export: video', cfg); return { cfg, opt }; }
    }
  return null;
}
async function aPlan(sr) {
  const list = [];
  if (window.AudioEncoder) {
    const cfg = { codec: 'mp4a.40.2', sampleRate: sr, numberOfChannels: 2, bitrate: 192e3 };
    let ok = false; try { ok = (await AudioEncoder.isConfigSupported(cfg)).supported; } catch (e) { }
    if (ok) list.push({ kind: 'aac', fmt: 'mp4', name: 'AAC', cfg });
  }
  list.push({ kind: 'pcm', fmt: 'mov', name: 'PCM' });
  return list;
}
// AAC через AudioEncoder; проверяем, что пакеты действительно пришли
async function encAudio(a, mux, buf, X) {
  let err = null;
  const ae = new AudioEncoder({ output: (c, m) => mux.audio(c, m), error: e => { err = err || e; } });
  try {
    ae.configure(a.cfg);
    const sr = buf.sampleRate, L = buf.getChannelData(0), R = buf.getChannelData(1), step = 4800;
    for (let i = 0; i < buf.length; i += step) {
      if (X.cancelled) throw 'cancel'; if (err) throw err;
      const n = Math.min(step, buf.length - i), d = new Float32Array(n * 2); d.set(L.subarray(i, i + n), 0); d.set(R.subarray(i, i + n), n);
      const ad = new AudioData({ format: 'f32-planar', sampleRate: sr, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(i * 1e6 / sr), data: d });
      try { ae.encode(ad); } finally { ad.close(); }
      if (ae.encodeQueueSize > 20) await sleep(1);
    }
    await timeout(ae.flush(), 30000, 'звук'); if (err) throw err;
    if (!mux.audioPackets) throw new Error('звук: нет данных');
  } finally { try { ae.state !== 'closed' && ae.close(); } catch (e) { } }
}
// несжатый звук: 16 бит, каналы вперемешку
function pcm16(buf) {
  const L = buf.getChannelData(0), R = buf.getChannelData(1), n = buf.length, o = new Int16Array(n * 2);
  for (let i = 0; i < n; i++) { const l = Math.max(-1, Math.min(1, L[i])), r = Math.max(-1, Math.min(1, R[i])); o[2 * i] = l < 0 ? l * 32768 : l * 32767; o[2 * i + 1] = r < 0 ? r * 32768 : r * 32767; }
  return o;
}
const decoded = new Map();
async function decodeMedia(ac, m) {
  if (decoded.has(m.id)) return decoded.get(m.id);
  let b = null; try { b = await ac.decodeAudioData(await (await fetch(m.url)).arrayBuffer()); } catch (e) { b = null; }
  decoded.set(m.id, b); return b;
}
// весь звук ролика заранее: звуки сообщений, музыка, голосовые и видео со звуком
async function mixAudio(total, sr) {
  const oac = new OAC(2, Math.ceil(total * sr), sr), out = oac.createGain(); out.connect(oac.destination);
  const keep = [AC, master, NOISE]; AC = oac; master = out; NOISE = null;
  try { for (const e of PL.list) for (const c of cues(e)) if (c[0] >= 0 && c[0] < total) blip(c[1], c[0], c[2] ?? 1, c[3] || 0); } finally { [AC, master, NOISE] = keep; }
  const put = (buf, at, off, dur, vol, fade) => {
    if (at < 0) { off -= at; dur += at; at = 0; }
    if (!buf || dur <= 0) return; const src = oac.createBufferSource(), g = oac.createGain(); src.buffer = buf; g.gain.value = vol;
    if (fade && P.chat.fadeOut !== false && total > 1.4) { g.gain.setValueAtTime(vol, total - 1.4); g.gain.linearRampToValueAtTime(0, total); }
    src.connect(g); g.connect(out); src.start(at, off, dur);
  };
  const m = P.music, vol = clamp((+(m?.vol ?? 70)) / 100, 0, 1), off = +(m?.off || 0);
  if (m && m.preset && window.MUSIC) { try { put(await MUSIC.renderOffline(m.preset, off, total + 0.2, sr), 0, 0, total, vol, true); } catch (e) { } }
  else if (m && m.id && MEDIA.get(m.id)) { const b = await decodeMedia(oac, MEDIA.get(m.id)); if (b) put(b, 0, off, Math.min(total, b.duration - off), vol, true); }
  for (const e of mediaList()) {
    const it = e.it; if (!['video', 'voice', 'circle'].includes(it.kind) || !(it.kind === 'voice' || it.sound)) continue;
    const mm = it.media && MEDIA.get(it.media); if (!mm || mm.kind === 'img') continue;
    const b = await decodeMedia(oac, mm); if (!b) continue;
    const len = it.kind === 'video' ? b.duration : Math.min(e.len, b.duration);
    put(b, e.show, 0, Math.min(len, total - e.show), 1, false);
  }
  try { return await oac.startRendering(); } finally { decoded.clear(); }
}
// видео из чата: какие элементы надо ставить на нужный кадр (одно видео в нескольких сообщениях — один элемент)
function videoEntries() {
  const by = new Map();
  for (const e of mediaList()) {
    const it = e.it; if (!['video', 'voice', 'circle'].includes(it.kind)) continue;
    const m = it.media && MEDIA.get(it.media); if (!m || m.kind !== 'video' || !m.el) continue;
    if (!by.has(m.el)) by.set(m.el, { m, es: [] }); by.get(m.el).es.push(e);
  }
  return [...by.values()];
}
const once = (el, ev, ms) => new Promise(r => { const f = () => { clearTimeout(to); el.removeEventListener(ev, f); r(); }; const to = setTimeout(f, ms); el.addEventListener(ev, f); });
// iPhone не грузит кадры видео, пока его ни разу не запускали: коротко запускаем без звука
async function primeVideos(vs) {
  for (const { m } of vs) {
    const el = m.el; el.muted = true; el.playsInline = true; el.setAttribute('playsinline', '');
    if (el.readyState >= 2) continue;
    try { const p = el.play(); if (p) await timeout(p, 2000, 'видео'); } catch (e) { }
    el.pause();
    if (el.readyState < 2) await once(el, 'loadeddata', 2000);
  }
}
function seekEl(el, want) {
  return new Promise(r => {
    let done = false; const fin = () => { if (done) return; done = true; clearTimeout(to); el.removeEventListener('seeked', fin); el.removeEventListener('error', fin); r(); };
    const to = setTimeout(fin, 2000); el.addEventListener('seeked', fin); el.addEventListener('error', fin);
    try { el.currentTime = want; } catch (er) { fin(); }
  });
}
async function seekMediaAt(vs, tt, fps) {
  const waits = [];
  for (const { m, es } of vs) {
    const e = es.reduce((a, x) => x.show <= tt ? x : a, es[0]), el = m.el, local = tt - e.show;
    const want = local < 0 ? 0 : Math.min(local, Math.max(0, (m.dur || 0) - 0.05));
    if (!el.paused) el.pause();
    if (Math.abs(el.currentTime - want) > 0.5 / fps || el.seeking) waits.push(seekEl(el, want));
  }
  if (waits.length) await Promise.all(waits);
  for (const { m } of vs) if (m.el.readyState < 2) await once(m.el, 'loadeddata', 1000);
}
async function drain(enc, k) {
  while (enc.encodeQueueSize > k) await new Promise(r => { const f = () => { clearTimeout(to); enc.removeEventListener('dequeue', f); r(); }; const to = setTimeout(f, 8); enc.addEventListener('dequeue', f); });
}
async function exportVideo(base = 1080, fps = 30, one) {
  if (BOT?.lite) { base = 720; fps = 30; } // на бесплатных минутах видео в 720p
  if (!P.items.length) { toast('Сначала добавьте сообщения'); return; }
  if (exporting) return;
  if (!canExact()) { if (cold()) { toast('Загружаем подарок…'); await GIFTS.need(P); } if (one) return new Promise(ok => startExport(exportSize(720), 30, one, ok)); startExport(exportSize(720), 30); return; } // старый браузер — запись в реальном времени
  const silent = isSilent();
  stop(); PL = C.plan(P);
  const X = exporting = { exact: true, cancelled: false, hid: false };
  const lab = s => { const el = $('expLab'); if (el) el.textContent = s; };
  const onVis = () => { if (document.hidden) X.hid = true; }; document.addEventListener('visibilitychange', onVis);
  recDlg('Не закрывайте студию и не блокируйте экран.', one); note('make', `${base}p, ${fps} к/с, ${Math.round(PL.total)} с`); const began = performance.now();
  let wake = null; try { wake = navigator.wakeLock ? await navigator.wakeLock.request('screen') : null; } catch (e) { }
  let fail = null, venc = null, blob = null, ext = 'mp4', info = '', vids = [];
  try {
    lab('Подключаем кодировщик…');
    let res = null, vc = null;
    for (const b of base >= 1080 ? [1080, 720, 540] : [720, 540]) { res = exportSize(b); vc = await vCodec(res[0], res[1], fps); if (vc || X.cancelled) break; }
    if (X.cancelled) throw 'cancel';
    if (!vc) throw new Error('кодек H.264 не запустился');
    if (Math.min(...res) < base) toast(`${base}p здесь не поддерживается — собираем в ${Math.min(...res)}p`);
    if (cold()) { lab('Загружаем подарки…'); if (!await GIFTS.need(P) && !await GIFTS.need(P) && cold()) throw new Error('подарок не загрузился, проверьте интернет'); }
    if (window.GIFTS) GIFTS.exact = true; // в файле каждый кадр подарка свой, без пропусков
    const total = PL.total, N = Math.max(1, Math.round(total * fps)), sr = 48000;
    let buf = null;
    if (!silent) { lab('Готовим звук…'); buf = await mixAudio(total, sr); if (X.cancelled) throw 'cancel'; }
    let mux = null, a = null;
    for (const p of silent ? [null] : await aPlan(sr)) {
      const mx = MUX.create({ width: res[0], height: res[1], fps, container: p ? p.fmt : 'mp4', audio: p ? { kind: p.kind, sampleRate: sr, channels: 2 } : null });
      try {
        if (p && p.kind === 'pcm') mx.pcm(pcm16(buf));
        else if (p) { lab('Кодируем звук…'); await encAudio(p, mx, buf, X); }
        mux = mx; a = p; break;
      } catch (e) { if (e === 'cancel') throw e; console.warn('export audio', p && p.name, e); }
    }
    buf = null;
    if (!mux) throw new Error('не удалось записать звук');
    console.info('export: audio', a ? a.name + ' → ' + a.fmt : 'нет');
    let vErr = null;
    venc = new VideoEncoder({ output: (c, m) => { try { mux.video(c, m); } catch (e) { vErr = vErr || e; } }, error: e => { vErr = vErr || e; } });
    venc.configure(vc.cfg);
    const ec = document.createElement('canvas'); ec.width = res[0]; ec.height = res[1]; const ectx = ec.getContext('2d');
    vids = videoEntries();
    if (vids.length) { lab('Готовим видео из чата…'); await primeVideos(vids); }
    const t0 = performance.now(); let ui = 0;
    for (let i = 0; i < N; i++) {
      if (X.cancelled) throw 'cancel'; if (vErr) throw vErr;
      const tt = i / fps;
      if (vids.length) await seekMediaAt(vids, tt, fps);
      C.render(ectx, P, tt, { media: M, plan: PL });
      const vf = new VideoFrame(ec, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) });
      try { venc.encode(vf, { ...vc.opt, keyFrame: i % fps === 0 }); } finally { vf.close(); }
      if (venc.encodeQueueSize > 3) await drain(venc, 3);
      const now = performance.now();
      if (now - ui > 150 || i === N - 1) {
        ui = now; t = tt;
        recShow(ec, (i + 1) / N); const left = Math.max(1, Math.round((now - t0) / 1000 / (i + 1) * (N - i - 1)));
        lab(i > 15 ? 'Осталось ' + (left < 60 ? left + ' с' : clk(left)) : 'Рисуем кадры…');
        await yieldUi();
      }
    }
    console.info(`export: ${N} кадров, ${((performance.now() - t0) / N).toFixed(1)} мс/кадр`);
    lab('Сохраняем файл…');
    await venc.flush(); venc.close(); venc = null; if (vErr) throw vErr;
    ext = a && a.fmt === 'mov' ? 'mov' : 'mp4';
    blob = mux.blob();
    info = `${ext.toUpperCase()} · H.264 ${res.join('×')} · ${fps} к/с · ${a ? 'звук ' + a.name : 'без звука'}`;
  } catch (e) {
    if (e !== 'cancel') { fail = e || new Error('ошибка'); console.warn('export', e); }
    try { venc && venc.state !== 'closed' && venc.close(); } catch (er) { }
  }
  document.removeEventListener('visibilitychange', onVis);
  try { wake && wake.release(); } catch (e) { }
  for (const { m } of vids) m.el.muted = true;
  exporting = null; dlg.classList.remove('busy'); if (window.GIFTS) GIFTS.exact = false; t = 0; draw();
  if (one) { note(X.cancelled ? 'stop' : fail ? 'fail' : 'made', X.cancelled ? '' : fail ? String(fail.message || fail) : `за ${Math.round((performance.now() - began) / 1000)} с, ${(blob.size / 1048576).toFixed(1)} МБ`); return { cancelled: X.cancelled, fail: fail && String(fail.message || fail), hid: X.hid, blob, ext }; }
  if (X.cancelled) { note('stop'); closeDlg(); toast('Запись отменена'); return; }
  if (fail) { note('fail', (X.hid ? 'студию свернули: ' : '') + String(fail.message || fail)); failDlg(base, fps, fail, X.hid); return; }
  setLastVideo(blob, ext, info); blob = null; doneDlg(); note('made', `за ${Math.round((performance.now() - began) / 1000)} с, ${(lastVideo.blob.size / 1048576).toFixed(1)} МБ`);
  if (BOT && BOT.inTg) { const b = document.querySelector('[data-d=toBot]'); if (b) sendToBot(b); } // внутри Telegram ролик сразу уходит в чат
}
/* Для пачки из tools.js: собрать другой ролик, не открывая его. Текущий вместе с отменой остаётся на месте. n — «1 из 3» */
async function recOther(id, p, n) {
  if (exporting || !p?.items?.length) return { fail: 'ролик пустой' }; stop(); save(true); const was = [pid, P, PL, t, sel], q = LS.get('cs.quality'), ex = canExact();
  try { pid = id; P = p; sel = null; fix(P); PL = C.plan(P); return await exportVideo(ex && q !== '720' ? 1080 : 720, ex && q === '1080x60' ? 60 : 30, n); }
  finally { [pid, P, PL, t, sel] = was; window.GIFTS?.need(P); all(); }
}
/* Сохранить готовый файл: на телефоне через «Поделиться», иначе скачать. Нужен прямой тап человека. Вернёт, получилось ли */
const sendLab = n => n < 0 ? 'Пробуем ещё раз…' : n > 99 ? 'Почти готово…' : n ? `Отправляем ${n}%` : 'Отправляем…';
const sendBar = (b, n) => { b.textContent = sendLab(n); b.classList.add('going'); b.style.setProperty('--p', Math.max(0, n) + '%'); }, sendEnd = b => { b?.classList.remove('going'); b?.style.removeProperty('--p'); }; // полоска прямо на кнопке
async function saveFile(file, b) { // b — кнопка, на ней виден процент
  if (BOT?.inTg && /^video/.test(file.type)) { try { await BOT.send(file, n => { if (b) sendBar(b, n); }); toast('Видео отправлено в чат с ботом'); return true; } catch (er) { toast(er.message || 'Не удалось отправить'); return false; } finally { sendEnd(b); } }
  const phone = /iPhone|iPad|Android/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1); let can = false; try { can = phone && !!navigator.share && navigator.canShare({ files: [file] }); } catch (e) { }
  if (can) try { await navigator.share({ files: [file] }); return true; } catch (er) { if (er && er.name === 'AbortError') return false; }
  try { await DL.save({ filename: file.name, data: file }); toast('Сохранено'); return true; } catch (er) { toast(er && er.code === 'declined' ? 'Сохранение отменено' : 'Не удалось сохранить файл'); return false; }
}
function failDlg(base, fps, e, hid) {
  const why = String((e && (e.message || e.name)) || e || '').slice(0, 160);
  openDlg(`<h2>Видео не собралось</h2><p>${hid ? 'Похоже, вкладку свернули или экран заблокировался — браузер остановил сборку.' : 'Что-то пошло не так при сборке видео.'} Попробуйте ещё раз${base > 720 ? ', а если снова не выйдет — выберите 720p' : ''}.</p>${why ? `<p class="hint">Причина: ${esc(why)}</p>` : ''}
  <div class="row"><button class="btn pri" data-d="rec:${base > 720 ? (fps > 30 ? '1080x60' : '1080') : '720'}">Повторить</button>${base > 720 ? '<button class="btn" data-d="rec:720">Собрать в 720p</button>' : ''}<button class="btn" data-d="close">Закрыть</button></div>`);
}
function finishExport() { if (exporting && exporting.rec.state !== 'inactive') setTimeout(() => exporting && exporting.rec.state !== 'inactive' && exporting.rec.stop(), 300); }
function cancelExport() { if (!exporting) return; exporting.cancelled = true; if (exporting.exact) return; cancelAnimationFrame(exporting.raf); stop(); exporting.rec.stop(); dlg.classList.remove('busy'); closeDlg(); toast('Запись отменена'); }
async function sendToBot(b) {
  if (!lastVideo || !BOT) return false;
  let ok = false;
  if (lastVideo.blob.size > BOT.max) { toast('Файл больше 49 МБ: соберите в 720p'); return false; }
  const h = $('ttHint'), old = h?.textContent, tell = s => { if (h && h.textContent !== s) h.textContent = s; };
  b.disabled = true; sendBar(b, 0);
  try { await BOT.send(lastVideo.file, n => { sendBar(b, n); tell(n < 0 ? 'Связь прервалась. Отправка продолжится сама, ничего нажимать не нужно.' : BOT.inTg ? 'Не сворачивайте Телеграм, пока видео уходит.' : 'Не закрывайте страницу, пока видео уходит.'); }); toast('Видео отправлено в чат с ботом'); b.textContent = 'Отправлено'; lastVideo.sent = ok = true; }
  catch (er) { note('fail', 'не отправилось: ' + er.message); toast(er.message || 'Не удалось отправить'); b.textContent = 'Отправить ещё раз'; }
  if (old) tell(old); sendEnd(b); b.disabled = false; return ok;
}
async function toTikTok(b) {
  if (!lastVideo) return;
  if (canTikTokShare()) {
    try { await navigator.share({ files: [lastVideo.file] }); return; }
    catch (er) { if (er && er.name === 'AbortError') return; } // меню не открылось — идём запасным путём
  }
  if (BOT && BOT.inTg) {
    const label = b.textContent;
    if (lastVideo.sent || await sendToBot(b)) { b.textContent = label; const h = $('ttHint'); if (h) h.textContent = 'Готово: сверните студию. В чате сохраните видео и нажмите «Открыть TikTok».'; }
    return;
  }
  const a = document.createElement('a'); a.href = 'https://www.tiktok.com/upload'; a.target = '_blank'; a.rel = 'noopener';
  const saved = saveVideo(b); a.click(); await saved;
}
async function saveVideo(b) {
  if (!lastVideo || !DL) return;
  b.disabled = true;
  try { await DL.save({ filename: lastVideo.file.name, data: lastVideo.blob }); toast('Видео сохранено'); }
  catch (er) { toast(er && er.code === 'declined' ? 'Сохранение отменено' : er && er.code === 'too_large' ? 'Файл слишком большой — попробуйте 720p' : 'Не удалось сохранить видео'); }
  b.disabled = false;
}
// iPhone: системное меню «Поделиться» → «Сохранить видео» (в Фото) или сразу в TikTok
async function shareVideo() {
  if (!lastVideo) return;
  try { await navigator.share({ files: [lastVideo.file] }); }
  catch (er) { if (!er || er.name !== 'AbortError') toast('Не получилось — попробуйте «Скачать»'); }
}

/* ---------- телефон: клавиатура и нижние листы ---------- */
/* iOS не уменьшает страницу под клавиатуру — подгоняем приложение под видимую область,
   чтобы поле ввода было прямо над клавиатурой, а превью оставалось на виду */
const VV = window.visualViewport;
let kbT = 0, tall = 0, tallW = 0;
function fitKb() {
  const app = $('app'), el = document.activeElement;
  const field = el && (el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || (el.tagName === 'INPUT' && !['range', 'checkbox', 'radio', 'color', 'file'].includes(el.type)));
  // Телеграм на iPhone сам поджимает окно под клавиатуру, а Safari потом вычитает её ещё раз. Поэтому помним полную высоту и второй раз не вычитаем
  const H = document.documentElement.clientHeight; if (tallW !== innerWidth) { tallW = innerWidth; tall = 0; } tall = Math.max(tall, H);
  const own = tall - H > 120, vis = VV ? own ? H : VV.height : H, top = VV && !own ? VV.offsetTop : 0, up = !!(mob() && field && (own || (VV && VV.height < H - 120))), kb = up && app.contains(el), inDlg = up && dlg.open && dlg.contains(el);
  dlg.style.bottom = inDlg ? Math.max(0, Math.round(H - top - vis)) + 'px' : ''; dlg.style.maxHeight = inDlg ? `calc(${Math.round(vis)}px - var(--T) - 12px)` : ''; // лист стоит над клавиатурой
  if (inDlg) requestAnimationFrame(() => el.scrollIntoView({ block: 'nearest' })); else if (!field && mob() && (scrollY || document.body.scrollTop)) scrollTo(0, 0); // клавиатура ушла, страница возвращается на место
  const mode = !kb ? '' : el.id === 'cmp' ? 'cmp' : 'f';
  if ((app.dataset.kb || '') !== mode) { if (mode) app.dataset.kb = mode; else delete app.dataset.kb; }
  app.style.height = kb ? Math.round(vis) + 'px' : '';
  app.style.transform = kb && top > 0 ? `translateY(${Math.round(top)}px)` : '';
  if (kb && mode === 'f') requestAnimationFrame(() => el.scrollIntoView({ block: 'nearest' }));
}
const fitKbSoon = () => { clearTimeout(kbT); kbT = setTimeout(fitKb, 60); };
if (VV) { VV.addEventListener('resize', fitKbSoon); VV.addEventListener('scroll', fitKbSoon); }
addEventListener('resize', fitKbSoon); dlg.addEventListener('close', fitKbSoon); fitKb();
document.addEventListener('focusin', fitKbSoon);
document.addEventListener('focusout', fitKbSoon);
/* нижний лист закрывается свайпом вниз: за верх или с любого места, если содержимое стоит в начале */
let pull = null;
dlg.addEventListener('touchstart', e => {
  pull = null; if (!mob() || exporting || e.touches.length > 1 || e.target.closest('input,textarea,select,video,audio')) return;
  let n = e.target; for (; n && n !== dlg; n = n.parentElement) if (n.scrollTop > 0) return; const c = e.touches[0]; pull = { x: c.clientX, y: c.clientY, dy: 0, at: e.timeStamp, on: false };
}, { passive: true });
dlg.addEventListener('touchmove', e => {
  if (!pull) return; const c = e.touches[0], dy = c.clientY - pull.y, dx = c.clientX - pull.x;
  if (!pull.on) { if (Math.hypot(dx, dy) < 6) return; if (dy <= 0 || Math.abs(dx) > dy || e.touches.length > 1 || !e.cancelable) { pull = null; return; } pull.on = true; dlg.classList.add('drag'); }
  e.preventDefault(); pull.dy = Math.max(0, dy); dlg.style.transform = `translateY(${pull.dy}px)`;
}, { passive: false });
for (const n of ['touchend', 'touchcancel']) dlg.addEventListener(n, e => {
  const p = pull; pull = null; if (!p || !p.on) return; const go = n === 'touchend' && (p.dy > 110 || p.dy > 30 && p.dy / (e.timeStamp - p.at) > 0.5);
  slide(dlg, go ? dlg.offsetHeight : 0, () => { dlg.classList.remove('drag'); if (go) closeDlg(); });
});

/* ---------- прочее ---------- */
let toastT = 0;
function toast(s, act, fn) {
  const el = $('toast'), a = document.createElement('span'), k = window.MOVES?.tone(s) || ''; a.textContent = s; el.replaceChildren(a); el.dataset.k = k; if (k) a.insertAdjacentHTML('afterbegin', k === 'ok' ? '<svg viewBox="0 0 24 24"><path d="m5.5 12.5 4.3 4.3L18.5 8"/></svg>' : '<svg viewBox="0 0 24 24"><path d="m7 7 10 10M17 7 7 17"/></svg>');
  if (act) { const b = document.createElement('button'); b.type = 'button'; b.textContent = act; b.onclick = () => { el.classList.remove('on'); fn(); }; el.append(b); }
  el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), act ? 4500 : 2200);
}
document.addEventListener('visibilitychange', () => { if (document.hidden && exporting) toast('Вкладка скрыта — запись может прерваться'); });

const ro = new ResizeObserver(() => sizeCanvas()); ro.observe($('cwrap'));
const ro2 = new ResizeObserver(() => P && renderTl()); ro2.observe($('tscroll'));

/* ---------- чем пользуются другие файлы студии (catalog.js) ---------- */
window.APP = {
  swap: null, // id сообщения, у которого витрина меняет подарок
  $, esc, uid, ico, plural, fmt, mob, LS, C, M, toast, tap: () => window.COVE_BOT?.tap?.(),
  get P() { return P; }, get PL() { return PL || (PL = C.plan(P)); }, get pid() { return pid; }, get t() { return t; }, get playing() { return playing; },
  change, draw, cur, select, seek, play, stop, pane, addMany, add: addItem, // add(вид, поля, остаться на месте) → новый элемент
  hero: () => heroOf(P), nick: () => nickOf(P), person: pp, me: meP, avatar: avHtml,
  TEMPLATES, SONGS, thumb: tplPic, tpl: tplOpen, fix, mine, blank, single, get busy() { return !!exporting || !!BOT?.sending || (dlg.open && !!$('dlgBody').querySelector('.rec')); }, // видео собирается или готово и ещё не отправлено
 
  get video() { return lastVideo && lastVideo.key === vKey() ? lastVideo : null; }, // готовый файл этого же ролика
  projects: { list: index, load: id => LS.get('cs.p.' + id), open: openProject, fresh: p => openProject(uid('pr'), mine(p || blank())), copy: projCopy, remove: projDel },
  beat: { apply: beatApply, media: id => MEDIA.get(id), add: addFiles, audio }, kit: { shop, timed, gnft, numc, FLYUI, DAY }, // авторитм и конструктор спама (beat.js)
  dlg: openDlg, sheet: openSheet, closeDlg, profile, openFormat, now, help, exportDlg, pick, setTheme, saveFile, rec: recOther, look: openLook, undo: () => hist(undo, redo), show: id => { select(id, true); openItem(); }, // для tools.js: тема, файл, запись пачки, раздел «Вида», отмена, открыть сообщение
  giftPics: giftDlg, tour: () => window.TOUR && TOUR.start(tourApi), theme: uiTheme, tone
};
async function boot(hot) {
  // файлы
  const recs = await Promise.race([dbDo('readonly', s => s.getAll()), new Promise(r => setTimeout(() => r([]), 3000))]) || [];
  recs.forEach(mediaFromRec); await Promise.race([giftTpls, sleep(2500)]);
  try { await Promise.all(['400', '500', '600', '700', '800'].map(w => document.fonts.load(w + ' 20px Inter'))); document.fonts.addEventListener('loadingdone', () => { PL = null; draw(); }); } catch (e) { }
  if (hot && hot.P) { pid = hot.pid || uid('pr'); P = hot.P; fix(P); sel = hot.sel; t = hot.t || 0; save(true); all(); }
  else {
    const last = LS.get('cs.last');
    if (!LS.get('cs.demo7') && !(last && LS.get('cs.p.' + last))) { LS.set('cs.demo7', 1); const p = TEMPLATES[0] ? TEMPLATES[0].make('nft') : single(ANGEL) || blank(); p.chat.instant = true; openProject(uid('pr'), mine(p)); }
    else if (last && LS.get('cs.p.' + last)) openProject(last);
    else openProject(uid('pr'), mine(demo()));
  }
  pane($('app').dataset.pane);
  sizeCanvas();
  if (window.CATALOG && !(hot && hot.P)) { await Promise.race([window.GIFTS?.ready, new Promise(r => setTimeout(r, 900))]); CATALOG.start(); }
  if (!LS.get('cs.welcomed') && !(hot && hot.P) && !/^text:/.test(window.COVE_BOT?.go || '')) window.TOUR ? TOUR.welcome(tourApi) : help(true);
  try { DL = await (window.claude && window.claude.use ? window.claude.use('downloads') : null); } catch (e) { DL = null; }
  // на обычном сайте (не в Claude) — скачивание через ссылку браузера
  if (!DL) DL = { async save({ filename, data }) { const blob = data instanceof Blob ? data : new Blob([data], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); } };
}
try { window.claude?.hot?.snapshot?.(() => ({ P, pid, sel, t })); } catch (e) { }
const hotReady = window.claude?.hot?.ready;
if (hotReady) { try { window.claude.hot.ready(d => boot(d)); } catch (e) { boot(null); } } else boot(window.claude?.hot?.data || null);
dlg.addEventListener('change', e => { if (e.target.id === 'silentChk') { LS.set('cs.silent', e.target.checked); P.silent = e.target.checked; if ($('silentHint')) $('silentHint').hidden = !e.target.checked; save(); toast(e.target.checked ? 'Видео запишется без звука' : 'Видео запишется со звуком'); } });
}
