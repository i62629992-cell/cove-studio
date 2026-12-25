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
I.brush = '<path d="M14.5 4.5 20 10l-7.5 7.5a3 3 0 0 1-4.2 0L6.5 15.7a3 3 0 0 1 0-4.2z"/><path d="m6.500 15.500-3 3 2 2 3-3M12 7l5.500 5.500"/>';
I.frame = '<rect x="5" y="3" width="14" height="18" rx="3"/><path d="M9 7.500V7h.5M15 16.500v.5h-.5"/>';
I.phone = '<rect x="6.500" y="2.500" width="11" height="19" rx="3"/><path d="M10.500 18.500h3"/>';
I.clock = '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>';
I.star = '<path d="m12 4 2.400 5 5.600.7-4.100 3.800 1.100 5.500-5-2.800L7 19l1.100-5.500L4 9.700 9.600 9z"/>';
I.next = '<path d="m9.500 6 6 6-6 6"/>'; I.back = '<path d="m14.500 6-6 6 6 6"/>'; I.dots = '<path d="M6 12h.01M12 12h.01M18 12h.01"/>';
I.bolt = '<path d="M13 3 5 13.5h6L10 21l9-11h-6z"/>';
I.tap = '<path d="M9 11V5.5a1.75 1.75 0 0 1 3.5 0V10l4.6 1.1A2.5 2.5 0 0 1 19 13.6l-.7 4A4 4 0 0 1 14.4 21h-2.6a4 4 0 0 1-3.2-1.6L5 14.6a1.6 1.6 0 0 1 2.4-2.1L9 14"/><path d="M6.2 7.5a4.8 4.8 0 0 1 9.1 0"/>';
I.lyric = '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M7 10.5h10M9.5 14h5"/>';
I.login = '<rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M9.5 7h5M9.5 11.5h.01M12 11.5h.01M14.5 11.5h.01M9.5 14.5h.01M12 14.5h.01M14.5 14.5h.01M12 17.5h.01"/>';
I.block = '<circle cx="12" cy="12" r="9"/><path d="M5.8 5.8l12.4 12.4"/>';
const ico = (k, cls) => `<svg viewBox="0 0 24 24"${cls ? ` class="${cls}"` : ''}>${I[k] || ''}</svg>`;
const KINDS = { nft: 'Коллекционный подарок', choice: 'Подарки на выбор', notify: 'Уведомление', text: 'Текст', photo: 'Фото', video: 'Видео', voice: 'Голосовое', circle: 'Кружок', sticker: 'Стикер', flag: 'Выдача физов', date: 'Сменить дату', poll: 'Опрос', block: 'Блокировка', lyric: 'Футаж со строчкой', login: 'Ввод номера' };
const TOPD = ['bow', 'angelheart', 'angel', 'heart', 'ice', 'nft']; // эти дизайны номера в меню первые (с конца)
const FX = [['', 'Без эффекта'], ['confetti', 'Конфетти'], ['hearts', 'Сердечки'], ['gifts', 'Дождь подарков'], ['flash', 'Вспышка'], ['shake', 'Тряска']];
const MOB = matchMedia('(max-width:900px), (max-height:520px) and (orientation:landscape)');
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
    items: [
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
    ]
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
  p.items = [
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
  ];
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
  rows.forEach(([t, kind, who, x], i) => { const at = i ? Math.max(t, cur) : -0.5, act = Math.min((x && x.act) || 0, at - cur); s.add(kind, Object.assign({}, kind === 'nft' ? { art: 'num:strip', design: 'heart', num: '-', label: '-', open: '', hold: 0 } : {}, x, { gap: at - cur - act, act }, who === 'me' ? { who: p.people[0].id } : {})); cur = at; });
  p.chat.endPause = end - cur; return p;
}
const DAY = [-0.5, 'date', '', { text: 'Сегодня' }], gifts = (L, o) => L.map(([country, line, t]) => [t, 'nft', '', Object.assign({ country, line }, o)]);
const tplDream = () => timed('Ты приснился мне', { theme: 'meadow', pattern: 'doodle', msgTime: '22:46', rightIcon: 'cam' }, 10.9, [DAY, [-0.48, 'text', 'me', { text: 'Ты приснился мне..', sing: true }],
  ...gifts([['US', '', 0.2], ['FR', '', 2.07], ['JP', '', 3.67], ['BR', '', 5.3], ['IT', '', 7.6], ['CA', '', 9.07]], { back: 'leaf', sing: true })]);
const tplDreamIce = () => timed('Ты приснился мне, лёд', { theme: 'iceberg', pattern: '', msgTime: '22:46', rightIcon: 'cam' }, 10.9, [DAY, [-0.48, 'text', 'me', { text: 'Ты приснился мне..', sing: true }],
  ...gifts([['FI', '', 0.2], ['JP', '', 2.07], ['CA', '', 3.67], ['SE', '', 5.3], ['NO', '', 7.6], ['US', '', 9.07]], { design: 'ice', move: 'live', sing: true })]);
/* Одна карточка крупным планом: номера сменяют друг друга на месте, без шапки и поля ввода */
const solo = (name, chat, list, o) => timed(name, Object.assign({ hideUi: true, solo: true, appear: 'instant', pattern: '' }, chat), 18.97, [DAY, ...gifts([-0.02, 2.9, 6, 12.03, 15.27].map((t, i) => [list[i], '', t]), Object.assign({ sing: true }, o)).map((r, i) => (i || (r[3].late = true), r))]);
const tplSolo = () => solo('Крупным планом, сердца', { theme: 'noir', zoom: 1.35 }, ['US', 'FR', 'JP', 'IT', 'GB'], { back: 'soot' });
const tplSoloIce = () => solo('Крупным планом, лёд', { theme: 'iceberg', zoom: 1.12 }, ['FI', 'JP', 'CA', 'SE', 'NO'], { design: 'ice', move: 'live' });
/* Коллекционные карточки: номера стран и подарки, каждая на своём фоне */
const nftRow = (name, chat, L) => timed(name, Object.assign({ theme: 'black', pattern: 'space', msgTime: '', nftK: 0.8 }, chat), 0.9 + L.length * 2.2, [DAY, ...L.map((x, i) => [i ? 0.1 + i * 2.2 : -0.45, 'nft', '', Object.assign({ design: 'nft', num: '-' }, x)])]);
const tplNftNum = () => nftRow('NFT-номера', {}, [['JP', 'black'], ['US', 'violet'], ['FR', 'ocean'], ['BR', 'emerald'], ['GB', 'ruby'], ['IT', 'midnight']].map(([country, back]) => ({ country, back })));
const tplNftOwn = () => nftRow('Свои NFT-подарки', {}, [0, 1, 2, 3].map(() => ({ art: 'avatar', design: '', back: 'auto', own: true })));
/* Подарки с родной анимацией (папка gifts). Окошко открывается не сразу: сперва видно карточку */
const giftRow = (name, L, x) => nftRow(name, {}, L.map(id => Object.assign(GIFTS.item(id) || { gift: id }, { design: '', label: '', confetti: false }, x)));
const giftWinTpl = (name, id) => { const p = giftRow(name, [id], { win: 1, winLen: 3.5, winAt: 1.9 }); p.chat.endPause = 1; return p; };
const GIFTT = [
  { id: 'gbear', name: 'Мишка-ангел', desc: 'новый мишка за 50 звёзд, потом открывается окошко подарка', make: () => giftWinTpl('Мишка-ангел', 'g5868290979907241513') },
  { id: 'gstars', name: 'Подарки за звёзды', desc: 'десять обычных подарков подряд: мишка, сердце, роза, ракета и другие', make: () => giftRow('Подарки за звёзды', ['g5868290979907241513', 'g5170145012310081615', 'g5170250947678437525', 'g5168103777563050263', 'g5170144170496491616', 'g5170314324215857265', 'g5170564780938756245', 'g5168043875654172773', 'g5170690322832818290', 'g5170521118301225164']) },
  { id: 'gnft', name: 'NFT-подарки', desc: 'шесть NFT, у каждого свой фон и узор', make: () => giftRow('NFT-подарки', ['plushpepe-22', 'astralshard-88', 'preciouspeach-88', 'swisswatch-88', 'eternalrose-22', 'lootbag-22'], { label: '-' }) },
  { id: 'gwin', name: 'NFT с окошком', desc: 'Plush Pepe, потом открывается его окошко', make: () => giftWinTpl('NFT с окошком', 'plushpepe-22') },
];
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
const tplBear = () => bears('Мишки-ангелы', { theme: 'black', pattern: 'space' });
const tplBearSun = () => bears('Мишки, жёлтый фон', { theme: 'sun', pattern: 'rings' });
const TEMPLATES = [
  { id: 'nftnum', name: 'NFT-номера', desc: 'коллекционные карточки стран: сердце, узор, модель и фон', make: tplNftNum },
  { id: 'nftown', name: 'Свои NFT-подарки', desc: 'загрузите картинки подарков, карточки и фон соберутся сами', make: tplNftOwn },
  { id: 'solo', name: 'Крупным планом, сердца', desc: 'одна большая карточка на чёрно-белом фоне, номера сменяются на месте', make: tplSolo },
  { id: 'soloice', name: 'Крупным планом, лёд', desc: 'то же, но глыбы льда на ледяном фоне', make: tplSoloIce },
  { id: 'dream', name: 'Ты приснился мне', desc: 'сообщение и шесть сердец на зелёном фоне', make: tplDream },
  { id: 'dreamice', name: 'Ты приснился мне, лёд', desc: 'то же, но номера в живом льду: глыба и флаг двигаются', make: tplDreamIce },
  { id: 'xmas', name: 'Last Christmas', desc: 'семь сердец со снегом на светлом фоне', make: tplXmas },
  { id: 'fresh', name: 'Новый номер вышел', desc: 'просит номер, а прилетает сразу девять', make: tplFresh },
  { id: 'spamwar', name: 'Это спам', desc: 'спам в ответ на спам: номера сыплются, чат очищен', make: tplSpam },
  { id: 'pink', name: 'Розовый чат', desc: 'просит номер, ему отказывают, а потом дарят', make: tplPink },
  { id: 'code', name: 'Код от номера', desc: 'набирают +81, код не подходит, @covesms присылает верный', make: tplCode },
  { id: 'codeice', name: 'Код от номера, лёд', desc: 'то же в ледяном стиле, Финляндия +358', make: tplCodeIce },
  { id: 'bear', name: 'Мишки-ангелы', desc: 'мишка с крыльями и звездой, четыре страны, чёрный фон', make: tplBear },
  { id: 'bearsun', name: 'Мишки, жёлтый фон', desc: 'те же мишки на жёлтом фоне с сердцами', make: tplBearSun },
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
];
const SONGBTN = '<button class="btn" data-act="songText" style="width:100%;margin-top:8px">Вставить весь текст сразу</button>';
function blank() { const p = demo(); p.name = 'Новый ролик'; p.items = []; return p; }

let P, pid, sel = null, undo = [], redo = [], mk = null, PL;
let lt = 'script', rt = 'item', q = '', t = 0, playing = false, lastTs = 0, exporting = null, mutePrev = false;

/* ---------- хранилище ---------- */
const LS = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { } }
};
const index = () => LS.get('cs.index') || [];
let saveT = 0;
function save(now) {
  clearTimeout(saveT);
  const go = () => {
    const ok = LS.set('cs.p.' + pid, P);
    const ix = index().filter(x => x.id !== pid); ix.unshift({ id: pid, name: P.name, at: Date.now(), n: P.items.length });
    LS.set('cs.index', ix); LS.set('cs.last', pid);
    $('saved').textContent = ok ? 'сохранено · ' + P.items.length + ' ' + plural(P.items.length, 'элемент', 'элемента', 'элементов') : 'не удалось сохранить в браузере';
  };
  if (now) go(); else { $('saved').textContent = 'сохраняем…'; saveT = setTimeout(go, 400); }
}
function plural(n, a, b, c) { n = Math.abs(n) % 100; const d = n % 10; if (n > 10 && n < 20) return c; if (d > 1 && d < 5) return b; if (d === 1) return a; return c; }
function openProject(id, data) {
  stop();
  pid = id; P = data || LS.get('cs.p.' + id) || demo();
  fix(P); window.GIFTS?.need(P);
  undo = []; redo = []; mk = null; t = 0;
  sel = P.items[0]?.id || null;
  save(true); all();
}
// у некоторых тем свой узор и снег: ставим вместе с темой, а при смене темы убираем
function setTheme(c, id) {
  const was = C.THEMES[c.theme] || {}, T = C.THEMES[id] || {};
  if (T.pat) { c.pattern = T.pat; c.snow = !!T.snow; } else if (was.pat && c.pattern === was.pat) { c.pattern = ''; c.snow = false; }
  c.theme = id;
}
/* Фон под номер: у этих дизайнов есть свой похожий фон. Работает, когда все номера в ролике одного дизайна; свой фон, выбранный руками, не трогаем. */
const MATCH = { ice: 'iceberg', globe: 'winter', holo: 'opal', bow: 'love', angel: 'sun', angelheart: 'sun' };
const nums = (p = P) => p.items.filter(i => i.kind === 'nft' && /^num:/.test(i.art || ''));
function matchBg() {
  const c = P.chat; if (c.matchBg === false || c.wallImage) return;
  const D = new Set(nums().map(i => i.design || 'strip')), want = D.size === 1 ? MATCH[[...D][0]] : '';
  if (want && C.THEMES[want]) { if (c.theme === want) return; if (!c.bgWas || c.theme !== c.bgAuto) c.bgWas = { theme: c.theme, pattern: c.pattern, snow: c.snow }; setTheme(c, want); c.bgAuto = want; }
  else if (c.bgWas) { if (c.theme === c.bgAuto) Object.assign(c, c.bgWas); delete c.bgWas; delete c.bgAuto; }
}
function fix(p) {
  const d = demo();
  if (!(p.v >= 2)) { p.chat = p.chat || {}; p.chat.statusBar = false; p.chat.dots = false; p.chat.appear = 'slide'; p.v = 2; }
  if (!(p.v >= 4)) { if (p.chat && (+p.chat.fontSize || 16) >= 16) p.chat.fontSize = 14.5; p.v = 4; }
  if (!(p.v >= 5)) { (p.items || []).forEach(i => { if (i.kind === 'nft' && i.art === 'num:strip' && (i.open ?? 'box') === 'box') i.open = ''; }); p.v = 5; } // номер страны сразу с флагом, без коробки
  p.chat = Object.assign({}, d.chat, p.chat || {});
  p.chat.custom = Object.assign({}, d.chat.custom, p.chat.custom || {});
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
  if (!P.items.some(i => i.id === sel)) sel = P.items[0]?.id || null;
  save(); all(); toast(from === undo ? 'Отменено' : 'Возвращено');
}
const cur = () => P.items.find(i => i.id === sel);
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
  if (lt === 'media') renderLeft();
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
  if (AC && AC.state === 'suspended') AC.resume().catch(() => { });
  if (master) master.gain.value = muted && !exporting ? 0 : 1;
  return AC;
}
function route(el) { if (!AC || el._r) return; try { AC.createMediaElementSource(el).connect(master); el._r = 1; } catch (e) { } }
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
  const it = e.it, o = e.win && it.sound !== false ? [...(it.btn && it.btn !== '-' && !P.chat.noBtn ? [[e.win.tap, 'tick', 0.45]] : []), [e.win.open, 'whoosh', 0.4], [e.win.ok, 'tick', 0.45]] : [];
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
const cv = $('cv'), ctx = cv.getContext('2d');
// пропорции кадра: 9:16, 16:9 (ПК), 1:1, 4:5
function aspect() { const f = (P && C.FORMATS[P.chat.format]) || C.FORMATS.vertical; const g = (a, b) => b ? g(b, a % b) : a, d = g(f[0], f[1]); return [f[0] / d, f[1] / d]; }
function fmtKey() { const c = P.chat; return C.FORMATS[c.format] && c.format !== 'vertical' ? c.format : c.frame === 'tiktok' ? 'tiktok' : 'vertical'; }
function exportSize(base) { const [aw, ah] = aspect(); const s = base / Math.min(aw, ah); return [Math.round(aw * s / 2) * 2, Math.round(ah * s / 2) * 2]; }
let lastAspect = '';
function sizeCanvas() {
  const w = $('cwrap').clientWidth, h = $('cwrap').clientHeight;
  if (!w || !h) return;
  // размер холста ровно в пикселях экрана — без растяжения, текст чёткий.
  // Но не больше 2× и не больше кадра экспорта (1080×1920): на 3× экранах (iPhone) это в 2,25 раза меньше пикселей
  // на кадр, а на глаз разницы почти нет.
  const sdpr = window.devicePixelRatio || 1, dpr = Math.min(2, sdpr);
  const [aw, ah] = aspect();
  const ok = v => Math.abs(v - Math.round(v)) < 1e-4, good = k => ok(k * aw * dpr) && ok(k * ah * dpr);
  const k0 = Math.max(1, Math.floor(Math.min(w / aw, h / ah)));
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
let drawQ = 0;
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
// часы и курсор таймлайна: трогаем DOM, только когда значение изменилось; курсор двигаем transform'ом (без перерасчёта раскладки)
let clockTxt = '', headX = null;
function clockUi() {
  const s = fmt(t) + ' / ' + fmt(PL.total); if (s !== clockTxt) { clockTxt = s; $('clock').textContent = s; }
  const x = Math.round(t * pps() * 4) / 4; if (x !== headX) { const h = $('head'); if (headX === null) { h.style.left = '0px'; h.style.willChange = 'transform'; } headX = x; h.style.transform = `translateX(${x}px)`; }
}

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
    el.volume = musVol();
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
let raf = 0;
function tick(ts) {
  if (!playing) return;
  const dt = lastTs ? Math.min(exporting ? 0.3 : 0.1, (ts - lastTs) / 1000) : 0; lastTs = ts;
  const a = t; t = Math.min(PL.total, t + dt);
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
  if (t >= PL.total) { if (exporting) finishExport(); stop(); return; }
  raf = requestAnimationFrame(tick);
}
function play() {
  if (!P.items.length) { toast('Сначала добавьте сообщение'); return; }
  audio();
  if (cold()) { // ждём анимацию недолго: без сети ролик всё равно пойдёт, с картинкой
    if (giftWait) return; const w = giftWait = {}, say = setTimeout(() => giftWait === w && toast('Загружаем подарок…'), 500);
    return void Promise.race([GIFTS.need(P), sleep(6000)]).then(() => { clearTimeout(say); if (giftWait === w) { start(); } });
  }
  start();
}
function start() {
  giftWait = null; if (t >= PL.total - 0.05) t = 0;
  playing = true; lastTs = 0; document.documentElement.classList.add('ny-still'); // огоньки замирают, чтобы не отнимать кадры у ролика
  $('pIco').innerHTML = '<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/>'; $('tPlay').setAttribute('aria-label', 'Пауза');
  cancelAnimationFrame(raf); raf = requestAnimationFrame(tick);
}
function stop() {
  playing = false; giftWait = null; cancelAnimationFrame(raf); document.documentElement.classList.remove('ny-still');
  $('pIco').innerHTML = '<path d="M7 4.5v15l12.5-7.5z"/>'; $('tPlay').setAttribute('aria-label', 'Играть');
  if (PL) { syncMedia(); draw(); }
}
function seek(v) { if (!PL) PL = C.plan(P); t = clamp(v, 0, PL.total); if (playing) { lastTs = 0; } syncMedia(); draw(); }
// автопрокрутка таймлайна за курсором; размеры ленты читаем не чаще раза в 0.25 с, чтобы не форсировать раскладку каждый кадр
let fhAt = 0;
function followHead() {
  const now = performance.now(); if (now - fhAt < 250) return; fhAt = now;
  const sc = $('tscroll'), x = t * pps(); if (x > sc.scrollLeft + sc.clientWidth - 60 || x < sc.scrollLeft) sc.scrollLeft = Math.max(0, x - 80);
}

/* ---------- обновление интерфейса ---------- */
function refresh(level) {
  PL = C.plan(P); if (cold()) GIFTS.need(P);
  if (t > PL.total) t = PL.total;
  draw(); renderTl();
  if (lt === 'script') renderList(); else if (level === 'all') renderLeft();
  if (level === 'all') renderRight();
  topUi();
}
function all() { PL = C.plan(P); renderLeft(); renderRight(); renderTl(); topUi(); draw(); }
function topUi() {
  if (document.activeElement !== $('pname')) $('pname').value = P.name;
  $('undo').disabled = !undo.length; $('redo').disabled = !redo.length;
  [...$('frameSeg').children].forEach(b => b.classList.toggle('on', b.dataset.frame === fmtKey()));
  const z = +P.chat.zoom || 1; $('zoomBtn').classList.toggle('on', z > 1); $('zoomBtn').textContent = z > 1.2 ? 'Вблизи ✓' : z > 1 ? 'Ближе ✓' : 'Вблизи';
  $('safeBtn').hidden = aspect()[0] !== 9;
  $('muteBtn').innerHTML = ico(muted ? 'mute' : 'snd'); $('muteBtn').title = muted ? 'Звук превью выключен' : 'Звук превью включён';
}

/* ---------- левая панель ---------- */
/* телефон: лист «Добавить» — цветные иконки, главное сверху, редкое под «Ещё» */
const sq = (ic, col) => `<i class="sq" style="background:${col}">${ico(ic)}</i>`;
const mTray = () => {
  const b = ([at, ic, col, n]) => `<button type="button" class="tb" ${at}>${sq(ic, col)}${n}</button>`;
  return `<div class="tray"><div class="th"><b>Добавить в чат</b><button type="button" class="lnk" data-trayx="1">Закрыть</button></div>
  <button type="button" class="tnum" data-add="num"><canvas width="168" height="168"></canvas><span><b>Номер страны</b><small>Лёд, сердце, шар и другие. Страну выберете потом</small></span>${ico('next')}</button>
  <div class="tg">${[['data-add="nft"', 'nft', '#b8862b', 'Подарок'], ['data-add="choice"', 'choice', '#a5563c', 'На выбор'], ['data-add="notify"', 'notify', '#c2487a', 'Уведомление'], ['data-add="login"', 'login', '#2f7f8f', 'Ввод номера'],
    ['data-add="photo"', 'photo', '#3a7dc0', 'Фото'], ['data-add="video"', 'video', '#3f6fd0', 'Видео'], ['data-add="voice"', 'voice', '#2f9560', 'Голосовое'], ['data-add="circle"', 'circle', '#218a9a', 'Кружок'],
    ['data-add="sticker"', 'sticker', '#cf7a26', 'Стикер'], ['data-add="poll"', 'poll', '#4b6cc6', 'Опрос'], ['data-add="date"', 'date', '#66727f', 'Дата'], ['data-act="beat"', 'tap', '#c93f45', 'В такт']].map(b).join('')}</div>
  <details><summary>Ещё</summary><div class="tg">${[['data-act="over"', 'video', '#6d5bc4', 'Видео поверх'], ['data-add="lyric"', 'lyric', '#7a5a9e', 'Строчка песни'], ['data-add="flag"', 'flag', '#a5563c', 'Флаг в коробке'], ['data-add="block"', 'block', '#66727f', 'Блокировка'], ['data-swap="1"', 'swap', '#3a7dc0', 'Сменить автора']].map(b).join('')}</div></details></div>`;
};
function trayPaint() { const c = document.querySelector('.tnum canvas'); if (c) { c.width = c.width; C.nftThumb(c.getContext('2d'), c.width, c.height, P, { id: 'th', kind: 'nft', art: 'num:strip', country: 'JP', back: 'auto', num: '-' }, writer(), 'ice', M); } }
function renderLeft() {
  [...$('ltabs').children].forEach(b => b.classList.toggle('on', b.dataset.lt === lt));
  const L = $('lbody');
  L.classList.toggle('split', lt === 'script');
  if (lt === 'script') {
    const adds = `<div class="adds">${['text', 'photo', 'video', 'voice', 'circle', 'sticker'].map(k => `<button class="add" data-add="${k}" title="Добавить: ${KINDS[k]}">${ico(k)}${KINDS[k]}</button>`).join('')}
      <button class="add wide" data-add="nft" title="Тёмная карточка с предметом, номером и характеристиками">${ico('nft')}Коллекционный подарок</button>
      <button class="add wide" data-add="num" title="Коллекционный номер: флаг и код любой страны">${ico('sim')}Номер страны</button>
      <button class="add wide" data-add="choice" title="Сообщение с плитками подарков: выбирай один">${ico('choice')}Подарки на выбор</button>
      <button class="add wide" data-add="flag" title="Карточка с флагом страны и анимацией коробки">${ico('flag')}Выдача физов</button>
      <button class="add wide" data-add="notify" title="Баннер-уведомление выезжает сверху экрана">${ico('notify')}Уведомление сверху</button>
      <button class="add wide" data-add="login" title="Полный экран: набирают номер, код не подходит, вы присылаете верный">${ico('login')}Ввод номера и кода</button>
      <button class="add wide" data-act="over" title="Окошко с вашим видео поверх переписки">${ico('video')}Видео поверх чата</button>
      <button class="add wide" data-act="beat" title="Тапайте под видео или музыку — сообщения встанут в эти моменты">${ico('tap')}Сообщения в такт</button>
      <button class="add wide" data-add="lyric" title="Полный экран: слова песни по одному на зимнем фоне и номер страны">${ico('lyric')}Футаж со строчкой</button>
      <button class="add" data-add="date">${ico('date')}Дата</button><button class="add" data-add="poll">${ico('poll')}Опрос</button><button class="add" data-add="block" title="Поле ввода меняется на кнопку «Разблокировать»">${ico('block')}Блокировка</button><button class="add" data-swap="1" title="Сменить отправителя у выбранного сообщения">${ico('swap')}Сменить автора</button></div>`;
    L.innerHTML = `<div class="composer">
        ${mTray()}
        <div class="who" id="whoRow"></div>
        <div class="crow"><button class="cplus" type="button" title="Фото, голосовое, подарок и другое" aria-label="Добавить фото, подарок и другое" aria-expanded="false">${ico('plus')}</button><textarea id="cmp" rows="1" placeholder="Напишите сообщение…" aria-label="Текст сообщения" enterkeyhint="send"></textarea><button class="send" id="cmpSend" title="Отправить (Enter)" aria-label="Отправить"><svg viewBox="0 0 24 24"><path d="M4 12l16-8-6 16-2.5-6.5z"/></svg></button></div>
        <p class="hint"><kbd>Enter</kbd> отправить · <kbd>Shift+Enter</kbd> новая строка · <kbd>Tab</kbd> сменить, кто пишет</p>
      </div>
      <div class="lscroll scroll"><div class="pad">
      ${profCard()}<div class="quick"><button type="button" data-act="instant" class="${P.chat.instant ? 'on' : ''}">${ico('bolt')}Начать сразу</button><button type="button" data-act="over">${ico('video')}Видео поверх</button><button type="button" data-act="beat">${ico('tap')}В такт</button></div>
      <h3 class="adds-h">Добавить в чат</h3>
      ${adds}
      <p class="hint adds-hint">Новое появится после выбранного. Фото и видео можно просто перетащить на телефон.</p>
      <label class="search">${ico('search')}<input type="text" id="q" placeholder="Поиск по сценарию" aria-label="Поиск по сценарию" enterkeyhint="search"></label>
      <h3 id="cnt"></h3>
      <ul id="list"></ul>
    </div></div>`;
    $('q').value = q;
    renderList();
  } else if (lt === 'people') {
    L.innerHTML = `<div class="pad">${profCard()}<p class="hint" style="margin:0 0 12px">«Я» — тот, чьи сообщения справа. Остальные пишут слева. Если персонажей больше двух, включите «Группа» в настройках чата.</p>
    ${P.people.map(p => `<div class="card${p.me ? ' me' : ''}">
      <div class="row" style="flex-wrap:nowrap"><div class="av" style="background-color:${esc(p.color)};${M(p.avatar) ? `background-image:url(${M(p.avatar).url})` : ''}">${M(p.avatar) ? '' : esc([...(p.name || '?').replace(/^@/, '')][0] || '?').toUpperCase()}</div>
      <input type="text" data-f="person.${p.id}.name" value="${esc(p.name)}" aria-label="Имя персонажа"></div>
      <label class="chk" style="margin-top:6px">Это «Я» (справа)<input type="radio" name="meP" data-me="${p.id}" ${p.me ? 'checked' : ''}></label>
      <label class="f">Цвет имени и аватара</label>
      <div class="swatches">${COLORS.map(c => `<button data-pcol="${p.id}" data-col="${c}" style="background:${c}" class="${p.color === c ? 'on' : ''}" aria-label="Цвет ${c}"></button>`).join('')}<input type="color" data-f="person.${p.id}.color" value="${esc(p.color)}" aria-label="Свой цвет"></div>
      <label class="f">Аватар</label>
      ${fileBox('person.' + p.id + '.avatar', p.avatar, 'image/*', 'Фото не выбрано — будет буква')}
      <details><summary>Цвет пузырей</summary>
        <div class="row"><input type="color" data-f="person.${p.id}.bubble" value="${esc(p.bubble || (p.me ? '#ffffff' : '#ffffff'))}" aria-label="Цвет пузырей" style="flex:none"><button class="btn" data-act="bubReset:${p.id}" ${p.bubble ? '' : 'disabled'}>Как в теме</button></div>
      </details>
      ${P.people.length > 2 ? `<div class="row" style="margin-top:10px"><button class="btn del" data-act="delPerson:${p.id}">${ico('trash')}Удалить персонажа</button></div>` : ''}
    </div>`).join('')}
    <button class="btn pri" data-act="addPerson" style="width:100%">${ico('plus')}Добавить персонажа</button></div>`;
  } else {
    const list = [...MEDIA.values()];
    L.innerHTML = `<div class="pad"><div class="drophere">Перетащите сюда фото, видео и аудио<br><button class="btn pri" data-act="upload" style="margin-top:10px">${ico('file')}Загрузить файлы</button></div>
    <p class="hint" style="margin:-4px 0 12px">Файлы хранятся только в этом браузере.</p>
    ${list.length ? `<div class="mgrid">${list.map(m => `<div class="mcard"><div class="th">${m.kind === 'img' ? `<img src="${m.url}" alt="">` : m.kind === 'video' ? `<video src="${m.url}" muted preload="metadata"></video>` : ico('music')}</div><p title="${esc(m.name)}">${esc(m.name)}</p>
      <div class="row"><button class="btn" data-act="useMedia:${m.id}" title="Добавить в чат">${m.kind === 'audio' ? 'В голосовое' : 'В чат'}</button>${m.kind === 'audio' ? `<button class="btn" data-act="asMusic:${m.id}">Музыка</button>` : ''}${m.builtin ? '' : `<button class="btn del" data-act="delMedia:${m.id}" aria-label="Удалить файл" style="flex:none;width:34px">${ico('trash')}</button>`}</div></div>`).join('')}</div>` : '<div class="empty">Пока нет файлов</div>'}
    </div>`;
  }
}
/* быстрый ввод: кто пишет + текст + Enter */
let writerId = LS.get('cs.writer');
const writer = () => pp(writerId) || P.people.find(p => !p.me) || P.people[0];
function renderWho() {
  const w = $('whoRow'); if (!w) return; const cw = writer();
  w.innerHTML = `<span>Пишет:</span>` + P.people.map(p => `<button data-writer="${p.id}" class="${p.id === cw.id ? 'on' : ''}" title="${p.me ? 'Справа (это вы)' : 'Слева'}"><i style="background-color:${esc(p.color)};${M(p.avatar) ? `background-image:url(${M(p.avatar).url})` : ''}"></i>${esc(p.name)}</button>`).join('') + `<button class="plus" data-act="addPerson" title="Добавить персонажа" aria-label="Добавить персонажа">${ico('userPlus')}</button>`;
  const ta = $('cmp'); if (ta) ta.placeholder = 'Сообщение…';
}
function trayClose() { const c = document.querySelector('.composer.open'); if (c) { c.classList.remove('open'); c.querySelector('.cplus')?.setAttribute('aria-expanded', 'false'); } }
function setWriter(id) { writerId = id; LS.set('cs.writer', id); renderWho(); }
function sendCmp() {
  const ta = $('cmp'); const text = ta.value.trim(); if (!text) { ta.focus(); return; }
  addItem('text', { who: writer().id, text }, true); ta.value = ''; ta.style.height = '';
  $('cmp')?.focus();
}
function renderList() {
  renderWho();
  const ul = $('list'); if (!ul) return;
  const qq = q.trim().toLowerCase();
  const rows = PL.list.filter(e => !qq || (C.preview(e.it) || '').toLowerCase().includes(qq) || (e.p.name || '').toLowerCase().includes(qq));
  $('cnt').textContent = 'Сценарий · ' + P.items.length + ' · ' + PL.total.toFixed(1) + ' с';
  if (!P.items.length) { ul.innerHTML = `<li class="empty" style="display:block;cursor:default"><div class="big">${ico('text')}</div><b>Сценарий пуст</b>${mob() ? 'Напишите первое сообщение в поле внизу. Кнопка «+» добавит фото, голосовое или подарок.' : 'Напишите первое сообщение в поле выше или выберите, что добавить в чат.'}</li>`; return; }
  ul.innerHTML = rows.map(e => `<li data-id="${e.it.id}" class="${e.it.id === sel ? 'on' : ''}"><span class="k" ${e.sys ? '' : `data-cyc="${e.it.id}" title="Нажмите — сменить, кто пишет"`} style="background:${e.sys ? '#7a7a85' : esc(e.p.color)}">${ico(e.it.kind)}</span><span class="tx">${e.sys ? '' : `<b>${esc(e.p.name)}</b>`}${esc(C.preview(e.it)) || '<i>пусто</i>'}</span><span class="tm">${Math.max(0, e.show).toFixed(1)}с</span></li>`).join('') || '<li class="empty" style="display:block">Ничего не найдено</li>';
}
function fileBox(path, id, accept, empty) {
  const m = id && (MEDIA.get(id) || M(id));
  const th = m ? (m.kind === 'img' ? `<img src="${m.url}" alt="">` : m.kind === 'video' ? `<video src="${m.url}" muted preload="metadata"></video>` : ico('music')) : ico('file');
  return `<div class="filebox"><div class="th">${th}</div><span>${m ? esc(m.name) : esc(empty)}</span><button class="btn" data-pick="${path}" data-accept="${accept}">${m ? 'Заменить' : 'Выбрать'}</button>${m ? `<button class="btn del" data-act="clear:${path}" aria-label="Убрать файл" style="width:44px;padding:0">${ico('trash')}</button>` : ''}</div>`;
}

/* ---------- правая панель ---------- */
const F = {
  text: (lab, path, v, ph, hint) => `<label class="f" for="f_${path}">${lab}</label><input type="text" id="f_${path}" data-f="${path}" value="${esc(v)}" placeholder="${esc(ph || '')}">${hint ? `<p class="hint">${hint}</p>` : ''}`,
  area: (lab, path, v, ph) => `<label class="f" for="f_${path}">${lab}</label><textarea id="f_${path}" data-f="${path}" placeholder="${esc(ph || '')}">${esc(v)}</textarea>`,
  range: (lab, path, v, min, max, step, unit) => `<label class="f" for="f_${path}">${lab}<output>${(+v).toFixed(step < 1 ? 1 : 0)}${unit || ''}</output></label><input type="range" id="f_${path}" data-f="${path}" data-unit="${unit || ''}" min="${min}" max="${max}" step="${step}" value="${esc(v)}">`,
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
  let h = `<label class="f">Подарок</label><div style="display:flex;align-items:center;gap:12px;margin-bottom:10px"><img src="${esc('gifts/' + it.gift + '.webp')}" alt="" width="64" height="64" style="flex:none;border-radius:16px;background:var(--fill)"><span style="flex:1;min-width:0"><b style="display:block;overflow:hidden;text-overflow:ellipsis">${esc(g.name || 'Подарок')}</b><small style="color:var(--mut)">${nft ? 'NFT' + (g.num ? ' #' + esc(g.num) : '') : n ? n + ' ' + plural(n, 'звезда', 'звезды', 'звёзд') : 'Обычный подарок'}</small></span></div><button type="button" class="btn" data-act="giftSwap" style="width:100%;margin-bottom:12px">Другой подарок</button>`;
  h += F.chk('Открыть окошко', 'it.win', !!it.win) + (it.win ? F.range('Сколько держать окошко', 'it.winLen', it.winLen || 3.5, 1, 8, 0.5, ' с') : '');
  if (nft) h += F.text('Название', 'it.nftName', it.nftName || '', g.name) + F.text('Модель', 'it.model', it.model || '', g.model) + F.text('Фон', 'it.backdrop', it.backdrop || '', g.backdrop) + F.text('Узор', 'it.symbol', it.symbol || '', g.symbol, 'Меняется только подпись. «-» — скрыть строку.');
  else h += F.text('Цена в звёздах', 'it.stars', it.stars || '', 'Например: 50', 'Обмен посчитается сам. Пусто — без звёзд.') + F.area('Текст на карточке', 'it.note', it.note || '', 'Авто: про профиль и обмен. «-» — скрыть');
  h += F.text('Надпись над карточкой', 'it.label', it.label || '', 'Авто: кто отправил подарок', 'Пусто — авто. «-» — скрыть.') + F.text('Заголовок', 'it.title', it.title || '', nft ? 'Подарок от ' + (from?.me ? 'Вас' : from?.name || '') : from?.me ? 'Подарок для ' + ((P.people.find(q => !q.me) || {}).name || '') : 'Подарок от ' + (from?.name || ''));
  if (it.win) h += F.range('Когда открыть окошко', 'it.winAt', it.winAt || 0.9, 0.5, 6, 0.1, ' с') + (nft ? '' : F.text('Дата в окошке', 'it.winDate', it.winDate || '', '24.12.26 в 23:15', 'Пусто — сегодня.'));
  h += F.text('Кнопка на карточке', 'it.btn', it.btn === '-' ? '' : it.btn || '', 'Без кнопки', 'Пусто — кнопки нет.');
  if (nft) h += F.text('Номер NFT', 'it.num', it.num === '-' ? '' : it.num || '', g.num ? '#' + g.num : '', 'Пусто — без номера.') + F.text('Ленточка в углу', 'it.ribbon', it.ribbon || '', 'подарок', '«-» — без ленточки') + F.text('Цена (ценник со звездой)', 'it.price', it.price || '', 'Например: 2500', 'Пусто — без ценника.');
  return h + F.sel('Размер карточек во всём ролике', 'chat.nftK', P.chat.nftK || 1, [[1, 'Большие'], [0.8, 'Как в чате'], [0.66, 'Маленькие']]) + F.chk('Анимация один раз', 'it.once', !!it.once, 'Подарок сыграет и замрёт.');
}
function renderRight() {
  queueDesigns();
  [...$('rtabs').children].forEach(b => b.classList.toggle('on', b.dataset.rt === rt));
  const R = $('rbody');
  if (rt === 'chat') { const st = R.querySelector('.themes.strip')?.scrollLeft; R.innerHTML = chatPanel(); if (mob()) phoneChat(R, st); return; }
  const it = cur();
  if (!it) { R.innerHTML = `<div class="empty"><div class="big">${ico('text')}</div><b>Ничего не выбрано</b>Выберите сообщение в сценарии, на таймлайне или нажмите на него в телефоне.</div>`; return; }
  const e = PL.list.find(x => x.it.id === it.id);
  const idx = P.items.indexOf(it);
  const prevTime = (() => { let tm = P.chat.msgTime; for (let i = 0; i < idx; i++) if (P.items[i].time) tm = P.items[i].time; return tm; })();
  let h = `<div class="pad"><h3 style="display:flex;justify-content:space-between"><span>${KINDS[it.kind]}</span><span>${idx + 1} из ${P.items.length}</span></h3>`;
  if (it.kind !== 'date' && it.kind !== 'block') h += `<label class="f">Кто отправляет</label><div class="seg">${P.people.map(p => `<button data-who="${p.id}" class="${it.who === p.id ? 'on' : ''}"><span class="dot" style="background:${esc(p.color)}"></span>${esc(p.name)}</button>`).join('')}</div>`;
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
    h += `<p class="hint">Карточка подарка появляется по центру чата, как служебное сообщение. Коробка трясётся, открывается, вылетает флаг, с боков летит конфетти.</p>`;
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
    h += F.sel('Фон карточки', 'it.back', it.back || (it.media ? 'auto' : 'black'), Object.entries(C.BACKS).map(([k2, v]) => [k2, k2 === 'auto' && it.media ? 'Цвет подарка' : v[0]])) + (it.media ? '<p class="hint">Если у картинки есть свой фон, карточка возьмёт его.</p>' : '') + F.sel('Размер карточек во всём ролике', 'chat.nftK', P.chat.nftK || 1, [[1, 'Большие'], [0.8, 'Как в чате'], [0.66, 'Маленькие']]) + F.chk('Обычный подарок за звёзды', 'it.plain', !!it.plain, 'Тёмная карточка с подписью. У картинки не должно быть фона.') + (it.own && ownGifts().length > 1 ? '<button class="btn" data-act="plainAll" style="width:100%;margin-bottom:12px">' + (it.plain ? 'Сделать обычными все подарки' : 'Сделать все подарки NFT') + '</button>' : '');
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
    const arts = [['avatar', 'Аватар отправителя (медальон)'], ...(window.ART ? ART.list.map(a => [a.id, a.name]) : []), ...window.FLAGS.list.map(f => ['flag:' + f.code, 'Флаг: ' + f.name])];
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
    h += `<p class="hint">Баннер выезжает сверху поверх чата и не попадает в переписку. Следующее сообщение идёт сразу, не дожидаясь, пока баннер уедет.</p>`;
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
  if (k === 'date') h += F.text('Текст плашки', 'it.text', it.text, 'Например: Сегодня', 'Плашка по центру, как смена дня в чате.') + F.chk('Очистить чат перед этой датой', 'it.wipe', !!it.wipe);
  if (k === 'poll') {
    h += F.area('Вопрос', 'it.question', it.question || '', 'Ваш вопрос');
    h += `<label class="f">Варианты и голоса</label>${(it.options || []).map((o, i) => `<div class="opt"><input type="text" data-f="it.options.${i}.t" value="${esc(o.t)}" aria-label="Вариант ${i + 1}"><input type="number" min="0" data-f="it.options.${i}.v" value="${esc(o.v)}" aria-label="Голосов за вариант ${i + 1}"><button data-act="delOpt:${i}" aria-label="Удалить вариант">${ico('trash')}</button></div>`).join('')}
    <button class="btn" data-act="addOpt" style="width:100%">${ico('plus')}Добавить вариант</button><p class="hint">Проценты считаются сами и плавно растут при появлении.</p>`;
    h += F.chk('Анонимный опрос', 'it.anon', it.anon !== false);
  }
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
  h += `<div class="row" style="margin-top:18px"><button class="btn" data-act="up" ${idx === 0 ? 'disabled' : ''}>${ico('up')}Выше</button><button class="btn" data-act="down" ${idx === P.items.length - 1 ? 'disabled' : ''}>${ico('down')}Ниже</button></div>
  <div class="row" style="margin-top:8px"><button class="btn" data-act="dup">${ico('copy')}Дублировать</button><button class="btn del" data-act="del">${ico('trash')}Удалить</button></div></div>`;
  const dl = R.querySelector('.designs.strip')?.scrollLeft, same = R.dataset.it === it.id; R.innerHTML = h; R.dataset.it = it.id; if (mob()) phoneItem(R, it, same ? dl : undefined);
}
/* ---------- телефон: настройки списком разделов, как в мессенджере ---------- */
let csec = '';
const shown = v => esc(String(v || '').slice(0, 26));
const CROWS = () => { const c = P.chat, mp = P.music, F2 = { vertical: 'Телефон', tiktok: 'Кадр TikTok', wide: 'ПК 16:9', three: '3:4', portrait: '4:5', square: '1:1' }; return [
  [['Формат видео', 'frame', '#3a7dc0', 'Формат видео', F2[fmtKey()]], ['Тема чата', 'brush', '#c2487a', 'Фон, узор, снег', c.wallImage ? 'Своё фото' : c.snow ? 'Снег' : c.pattern ? C.PATS[c.pattern === true ? 'dots' : c.pattern] : ''], ['Шапка чата', 'user', '#4b6cc6', 'Шапка чата', c.type === 'group' ? 'Группа' : 'Личный чат']],
  [['Звук', 'music', '#cf7a26', 'Музыка и звуки', mp ? (mp.preset ? (window.MUSIC ? MUSIC.presets.find(x => x.id === mp.preset)?.name : '') : MEDIA.get(mp.id)?.name || 'Свой файл') : 'Без музыки'], ['Видео поверх чата', 'video', '#6d5bc4', 'Видео поверх чата', P.over ? 'Есть' : 'Нет'], '_instant', ['Ролик', 'clock', '#66727f', 'Начало и конец', '']],
  [['Сообщения', 'text', '#2f9560', 'Сообщения', { slide: 'Выезжают', fade: 'Плавно', pop: 'С зумом' }[c.appear || 'slide']], ['Телефон', 'phone', '#218a9a', 'Экран телефона', '']],
]; };
function phoneChat(R, st) {
  const pad = R.firstElementChild, secs = new Map(); let k = '';
  [...pad.children].forEach(n => { if (n.tagName === 'H3') secs.set(k = n.textContent, []); else if (k) secs.get(k).push(n); });
  const box = document.createElement('div'); box.className = 'pad mset'; const add = h => box.insertAdjacentHTML('beforeend', h);
  if (csec && secs.has(csec)) {
    const row = CROWS().flat().find(x => x[0] === csec); add(`<div class="mhead"><button type="button" class="lnk" data-act="sec:">${ico('back')}Назад</button><b>${row ? row[3] : csec}</b></div>`); box.append(...secs.get(csec)); R.replaceChildren(box); return;
  }
  csec = ''; const th = secs.get('Тема чата').find(n => n.classList.contains('themes')); th.classList.add('strip');
  box.append(pad.querySelector('.prof')); add('<h3 class="mh">Тема чата<button type="button" class="lnk" data-act="sec:Тема чата">Все</button></h3>'); box.append(th);
  CROWS().forEach(g => add(`<div class="mg">${g.map(x => x === '_instant' ? F.chk('Начать сразу', 'chat.instant', !!P.chat.instant).replace('class="chk">', 'class="chk mrow">' + sq('bolt', '#b8862b') + '<span>').replace('<input', '</span><input') : `<button type="button" class="mrow" data-act="sec:${x[0]}">${sq(x[1], x[2])}<span>${x[3]}</span><small>${shown(x[4])}</small>${ico('next')}</button>`).join('')}</div>`));
  add(`<div class="mg"><button type="button" class="mrow" data-act="ny">${sq('snow', '#2c8a62')}<span>Новогоднее оформление</span><small>${NY.on ? 'Включено' : 'Выключено'}</small></button></div>`);
  R.replaceChildren(box); const on = th.querySelector('.on'); th.scrollLeft = st !== undefined ? st : on ? on.offsetLeft - 60 : 0;
}
/* сообщение на телефоне: сначала главное, остальное свёрнуто */
const opened = new Set(), MAIN = {
  num: ['Дизайн', 'Анимация льда', 'Страна', 'Фон', 'Строчка под номером', 'Надпись над подарком', 'Анимация открытия'], nft: ['Предмет', 'Своя картинка подарка', 'Обычный подарок за звёзды', 'Цена в звёздах', 'Текст на карточке', 'Фон карточки', 'Название NFT', 'Заголовок'], notify: ['Заголовок', 'Текст уведомления', 'Флаг страны справа'],
  gift: ['Подарок', 'Открыть окошко', 'Сколько держать окошко', 'Цена в звёздах', 'Текст на карточке', 'Название', 'Модель', 'Фон', 'Узор'],
  choice: ['Плитка 1', 'Плитка 2', 'Плитка 3', 'Текст под плитками', 'Подсветить выбранный'], lyric: ['Строчка', 'Номер страны под строчкой', 'Фон'], login: ['Стиль экрана', 'Страна номера', 'Номер без кода страны', 'Надпись над клавишами', 'Верный код', 'Неверные коды'], flag: ['Страна', 'Год', 'Текст'],
};
function phoneItem(R, it, st) {
  const pad = R.firstElementChild, kids = [...pad.children], tail = kids.filter(n => n.matches('.row') && n.querySelector('[data-act=up],[data-act=del]')), secs = [[]]; let f = null;
  kids.forEach(n => { if (tail.includes(n)) return; if (n.tagName === 'H3') { secs.push([]); secs[secs.length - 1].name = n.firstChild.textContent; f = null; if (secs.length === 2) secs[1].head = n; return; } if (n.tagName === 'LABEL' || !f || n.tagName === 'DETAILS') secs[secs.length - 1].push(f = { lab: n.tagName === 'LABEL' ? n.firstChild?.textContent.trim() : '', n: [n] }); else f.n.push(n); });
  const main = secs[1] || [], M2 = MAIN[it.gift ? 'gift' : it.kind === 'nft' && /^num:/.test(it.art || '') ? 'num' : it.kind], top = M2 ? M2.map(l => main.find(x => x.lab === l)).filter(Boolean) : main, rest = main.filter(x => !top.includes(x));
  const box = document.createElement('div'); box.className = 'pad mset'; box.append(main.head); top.forEach(x => box.append(...x.n));
  const g = document.createElement('div'); g.className = 'mg'; const fold = (n, ic, col, L) => { if (!L.length) return; const d = document.createElement('details'); d.dataset.fold = n; d.open = opened.has(n); d.innerHTML = `<summary class="mrow">${sq(ic, col)}<span>${n}</span>${ico('next')}</summary>`; const b = document.createElement('div'); b.className = 'mbody'; L.forEach(x => b.append(...x.n)); d.append(b); g.append(d); };
  fold(M2 ? 'Кто отправил и другое' : 'Другое', 'dots', '#66727f', rest); fold('Пауза и время', 'clock', '#3a7dc0', secs.find(x => x.name === 'Тайминг') || []); fold('Эффект и реакция', 'star', '#cf7a26', secs.find(x => x.name === 'Оформление') || []);
  box.append(g, ...tail); R.replaceChildren(box);
  const ds = box.querySelector('.designs'); if (ds) { ds.classList.add('strip'); const on = ds.querySelector('.on'); ds.scrollLeft = st !== undefined ? st : on ? on.offsetLeft - 60 : 0; }
}
$('rbody').addEventListener('toggle', e => { const n = e.target.dataset?.fold; if (n) e.target.open ? opened.add(n) : opened.delete(n); }, true);
MOB.addEventListener?.('change', () => { if (P) { renderLeft(); renderRight(); } });
const NEWT = ['noir', 'dusk', 'winter', 'meadow', 'lemon', 'lilac', 'sky', 'gold', 'snowfall', 'cosmos', 'pink', 'frost', 'iceberg']; // эти темы первыми
function chatPanel() {
  const c = P.chat, others = P.people.filter(p => !p.me), Tm = C.THEMES;
  let h = `<div class="pad">${profCard()}<h3>Тема чата</h3><div class="themes">${Object.entries(Tm).sort((a, b) => NEWT.indexOf(b[0]) - NEWT.indexOf(a[0])).map(([k, v]) => `<button data-theme="${k}" class="${c.theme === k ? 'on' : ''}"><i style="background:${v.wall[0] === 'r' ? `radial-gradient(circle at 55% 30%,${v.wall[1]},${v.wall[2]} 50%,${v.wall[3]})` : `linear-gradient(160deg,${v.wall[1]},${v.wall[2]})`};--o:${v.other};--m:${v.me === '#fff' ? '#e8e8e8' : v.me}"></i>${v.n}</button>`).join('')}
  <button data-theme="custom" class="${c.theme === 'custom' ? 'on' : ''}"><i style="background:linear-gradient(160deg,${esc(c.custom.wallA)},${esc(c.custom.wallB)});--o:${esc(c.custom.other)};--m:${esc(c.custom.me)}"></i>Свои цвета</button></div>`;
  if (c.theme === 'custom') {
    h += `<div class="row" style="margin-top:12px">${[['wallA', 'Фон 1'], ['wallB', 'Фон 2'], ['other', 'Слева'], ['me', 'Справа'], ['accent', 'Акцент']].map(([k, l]) => `<label style="flex:none;text-align:center;font-size:12px;font-weight:600">${l}<br><input type="color" data-f="custom.${k}" value="${esc(c.custom[k])}"></label>`).join('')}</div>`;
    h += F.chk('Тёмный текст и панели', 'custom.dark', c.custom.dark ? 0 : 1, '').replace('data-re="1"', 'data-re="1" data-inv="1"');
  }
  h += F.sel('Узор поверх фона', 'chat.pattern', c.pattern === true ? 'dots' : (c.pattern || ''), [['', 'Без узора'], ...Object.entries(C.PATS)]);
  h += F.chk('Падающий снег', 'chat.snow', !!c.snow);
  if (c.pattern === 'sym') h += F.text('Символ или эмодзи для узора', 'chat.patSym', c.patSym || '', '✦', 'Например: 🎄 ❄ ⭐ $ или буква');
  h += F.sel('Зелёный фон (хромакей)', 'chat.chroma', c.chroma || '', [['', 'Выключен'], ['green', 'Зелёный'], ['blue', 'Синий']]) + `<p class="hint">Фон чата станет одного цвета — в CapCut его можно убрать («Удалить фон → Хромакей») и наложить переписку на своё видео.</p>`;
  h += `<label class="f">Обои-картинка</label>` + fileBox('chat.wallImage', c.wallImage, 'image/*', 'Не выбраны — градиент темы');
  h += F.seg('Размер текста', 'chat.fontSize', c.fontSize, [[13, 'Мелкий'], [14.5, 'Средний'], [16, 'Крупный'], [18, 'Очень крупный']]);
  h += F.seg('Шапка и поле ввода', 'chat.uiSize', c.uiSize === 'l' ? 'l' : 'm', [['m', 'Компактные'], ['l', 'Крупные']]);

  h += `<h3>Шапка чата</h3>` + F.seg('', 'chat.type', c.type || 'personal', [['personal', 'Личный чат'], ['group', 'Группа']]);
  if (c.type === 'group') {
    h += F.text('Название группы', 'chat.groupName', c.groupName || '') + F.text('Подпись под названием', 'chat.groupStatus', c.groupStatus || '', P.people.length + ' участников', 'Пусто — число участников');
  } else {
    h += F.sel('Собеседник в шапке (его аватар)', 'chat.head', c.head || others[0]?.id, P.people.map(p => [p.id, p.name]));
    h += F.text('Имя в шапке', 'chat.title', c.title || '', pp(c.head)?.name || '', 'Пусто — имя собеседника');
    h += F.text('Статус', 'chat.status', c.status || '', 'в сети');
    h += F.chk('Значок-звезда у имени', 'chat.verified', c.verified);
    h += F.text('Эмодзи после имени', 'chat.badge', c.badge || '', 'Например: 👑 🔥 🎄', 'Пусто — без эмодзи.');
  }
  h += F.range('Непрочитанные у стрелки «назад»', 'chat.unread', c.unread || 0, 0, 99, 1, '');

  const fk = fmtKey();
  h += `<h3>Формат видео</h3>` + F.seg('Размер кадра', 'chat.fmt', fk, [['vertical', 'Телефон'], ['tiktok', 'Кадр TikTok'], ['wide', 'ПК 16:9'], ['three', '3:4'], ['portrait', '4:5'], ['square', '1:1']]);
  h += `<p class="hint">${({ vertical: 'Вертикальное видео на весь экран — для TikTok, Reels, Shorts.', tiktok: 'Кадр TikTok: чат посередине, сверху и снизу чёрные полосы. На полосах можно написать текст.', wide: 'Горизонтальное видео 1920×1080 для ПК и YouTube: телефон с чатом в центре.', three: 'Кадр 3:4 (1080×1440) — чат крупно, без пустоты по краям. В TikTok встаёт по центру.', square: 'Квадрат 1080×1080 — для ленты. Чат мельче, чтобы помещалось больше сообщений.', portrait: 'Формат 4:5 (1080×1350) — для ленты Instagram.' })[fk]}</p>`;
  if (fk === 'tiktok') h += F.text('Текст сверху', 'chat.caption', c.caption || '', 'Например: когда @covesms дарит номера', 'Пусто — полоса без текста.') + F.text('Текст снизу', 'chat.caption2', c.caption2 || '', 'Например: подпишись 👇') + F.seg('Цвет полос', 'chat.outside', c.outside === 'wall' ? 'wall' : '#000', [['#000', 'Чёрные'], ['wall', 'Как фон чата']]) + F.seg('Размер текста на полосах', 'chat.capSize', c.capSize || 21, [[17, 'Мелкий'], [21, 'Обычный'], [25, 'Крупный']]) + F.range('Полоса сверху', 'chat.barTop', c.barTop ?? 16, 0, 35, 1, '%') + F.range('Полоса снизу', 'chat.barBottom', c.barBottom ?? 16, 0, 35, 1, '%') + F.chk('Скруглить углы чата', 'chat.frameRound', !!c.frameRound, 'Чат как карточка с отступом по бокам.');
  if (fk === 'wide') h += F.chk('Рамка телефона', 'chat.device', c.device !== false) + F.text('Текст сбоку', 'chat.caption', c.caption || '', 'Например: @covesms дарит номера', 'Крупная надпись слева от телефона. Пусто — нет.');
  if (fk === 'square' || fk === 'portrait' || fk === 'three') h += F.chk('Показать как телефон в центре', 'chat.device', !!c.device, 'Выключено — чат на весь кадр.');
  h += F.seg('Масштаб чата', 'chat.zoom', +c.zoom || 1, C.ZOOMS) + `<p class="hint">«Вблизи» — всё крупнее: текст, сообщения, шапка. Удобно смотреть с телефона.</p>`;
  h += `<h3>Телефон</h3>`;
  h += F.chk('Строка статуса (время, батарея)', 'chat.statusBar', c.statusBar !== false);
  if (c.statusBar !== false) h += `<div class="row">${F.text('Время', 'chat.clock', c.clock).replace('<label', '<div><label') + '</div>'}${F.text('Сеть', 'chat.net', c.net).replace('<label', '<div><label') + '</div>'}</div>` + F.range('Заряд батареи', 'chat.battery', c.battery, 1, 100, 1, '%');
  h += F.seg('Кнопка справа от поля ввода', 'chat.rightIcon', c.rightIcon || 'cam', [['cam', 'Камера'], ['mic', 'Микрофон']]);
  h += F.chk('Значок подарка в поле ввода', 'chat.giftIcon', c.giftIcon !== false);
  h += F.chk('Размытие под шапкой', 'chat.topBlur', c.topBlur !== false, 'Сообщения мягко тают в дымке, когда уезжают вверх.');
  h += F.text('Метка под шапкой', 'chat.staged', c.staged || '', 'инсценировка', 'Маленькая плашка слева: сразу видно, что переписка постановочная. Пусто — без метки.');
  h += F.chk('Только сообщения (без шапки и поля ввода)', 'chat.hideUi', c.hideUi) + F.chk('Одна карточка на экране', 'chat.solo', !!c.solo, 'Новый номер встаёт на место прошлого, без прокрутки.');

  h += `<h3>Сообщения</h3>` + F.chk('Время и галочки у сообщений', 'chat.showTime', c.showTime, 'Выключено — пузыри без времени.');
  if (c.showTime) h += F.text('Время первого сообщения', 'chat.msgTime', c.msgTime, '23:44', 'Потом время меняется только там, где вы его зададите.');
  h += F.seg('Появление сообщений', 'chat.appear', c.appear || 'slide', [['slide', 'Выезжает'], ['fade', 'Плавно'], ['pop', 'С зумом']]);
  h += F.chk('«печатает…» в шапке', 'chat.typing', c.typing !== false) + F.chk('Пузырь с точками в чате', 'chat.dots', c.dots === true);
  h += F.chk('Мои сообщения набираются в поле ввода', 'chat.typeInput', c.typeInput !== false);
  if (c.typeInput !== false) h += F.range('Скорость набора', 'chat.cps', c.cps || 16, 4, 40, 1, ' симв/с');

  h += `<h3>Видео поверх чата</h3>` + fileBox('over.id', P.over?.id, 'video/*,image/*', 'Не выбрано');
  if (P.over) {
    h += F.seg('Форма окошка', 'over.shape', P.over.shape || 'round', [['round', 'Квадрат'], ['circle', 'Круг'], ['src', 'Как в файле']]) + F.range('Размер', 'over.w', P.over.w || 0.42, 0.15, 1, 0.05, '');
    if (P.over.dur) h += F.chk('Звук этого видео', 'over.sound', P.over.sound !== false) + F.chk('Ролик не короче этого видео', 'over.fit', P.over.fit !== false);
    h += `<p class="hint">На превью окошко можно двигать пальцем, а за белый уголок менять размер.</p>`;
  } else h += `<p class="hint">Окошко с вашим видео будет стоять поверх переписки, а сообщения можно расставить ему в такт.</p>`;
  h += `<div class="row" style="margin-top:10px"><button class="btn" data-act="beat">${ico('tap')}Расставить сообщения в такт</button></div>`;

  h += `<h3>Звук</h3>` + F.chk('Звуки сообщений', 'chat.sfx', c.sfx !== false);
  if (c.sfx !== false) h += (window.SFX ? F.sel('Звук входящего сообщения', 'chat.sndIn', c.sndIn || 'msg', SFX.kinds.filter(k2 => k2.id !== 'sent').map(k2 => [k2.id, k2.name])) : '') + F.range('Громкость звуков', 'chat.sfxVol', c.sfxVol ?? 60, 0, 100, 1, '%');
  const mp = P.music ? (P.music.preset || '_file') : '';
  h += F.sel('Фоновая музыка', 'music.preset', mp, [['', 'Без музыки'], ...(window.MUSIC ? MUSIC.presets.map(x => [x.id, x.name + ' — ' + x.desc]) : []), ['_file', 'Свой файл (mp3 / mp4)…']]);
  if (mp === '_file') h += fileBox('music.id', P.music?.id, 'audio/*,video/*', 'Файл не выбран');
  if (P.music && (P.music.preset || P.music.id)) h += F.range('Громкость музыки', 'music.vol', P.music.vol ?? 70, 0, 100, 1, '%') + F.range('Начать трек с', 'music.off', P.music.off || 0, 0, P.music.preset ? 60 : Math.max(1, Math.floor(MEDIA.get(P.music.id)?.dur || 60)), 0.5, ' с');
  if (P.music?.preset) h += `<p class="hint">Музыка встроенная: её синтезирует сам редактор, поэтому авторских прав на неё ни у кого нет. Нажмите «Играть», чтобы послушать. В конце ролика она плавно затихает.</p>`;

  h += `<h3>Ролик</h3>` + F.chk('Начать сразу', 'chat.instant', !!c.instant, 'Первое сообщение стоит уже на первом кадре: без паузы и без набора текста.') + (c.instant ? '' : F.range('Пауза в начале', 'chat.startPause', c.startPause ?? 0.4, 0, 5, 0.1, ' с')) + F.range('Пауза в конце', 'chat.endPause', c.endPause ?? 1.5, 0, 8, 0.1, ' с');
  h += F.chk('Затемнение в конце', 'chat.fadeOut', c.fadeOut !== false);
  const oc = c.outro || {};
  h += F.chk('Концовка «Найди в поиске @ник»', 'chat.outro.on', !!oc.on, 'В конце ролика — аватар и строка поиска, в которой набирается ник.');
  if (oc.on) h += F.text('Ник в поиске', 'chat.outro.text', oc.text || '', c.title || '@covesms') + F.text('Надпись', 'chat.outro.title', oc.title || '', 'Найди в поиске', '«-» — без надписи') + F.range('Длительность концовки', 'chat.outro.len', oc.len || 3, 1.5, 8, 0.5, ' с');
  if (fk !== 'tiktok' && fk !== 'wide') h += F.text('Текст над чатом', 'chat.caption', c.caption || '', 'Например: когда выиграл в розыгрыше', 'Крупная подпись поверх видео. Пусто — нет.');
  return h + '</div>';
}

/* ---------- таймлайн ---------- */
let PPS = LS.get('cs.zoom') || 60;
let IW = innerWidth; addEventListener('resize', () => { IW = innerWidth; });
const pps = () => (IW < 600 ? Math.min(PPS, 44) : PPS);
function lanesSpec() {
  const L = P.people.map(p => ({ id: p.id, label: p.name, p }));
  if (P.items.some(i => i.kind === 'date' || i.kind === 'notify' || i.kind === 'block' || i.kind === 'lyric' || i.kind === 'login')) L.push({ id: '_date', label: 'Даты, баннеры, футажи' });
  if (P.over && MEDIA.get(P.over.id)) L.push({ id: '_ov', label: 'Видео поверх' });
  L.push({ id: '_mus', label: 'Музыка' });
  return L;
}
function renderTl() {
  const s = pps(), L = lanesSpec();
  const W = Math.max((PL.total + 4) * s, $('tscroll').clientWidth);
  $('track').style.width = W + 'px';
  let r = ''; const step = s < 35 ? 2 : 1;
  for (let i = 0; i * s < W; i += step) r += `<span style="left:${i * s}px">${i}s</span>`;
  $('ruler').innerHTML = r;
  $('labs').innerHTML = '<div>Дорожки</div>' + L.map(l => `<div>${l.p ? `<span class="av" style="background-color:${esc(l.p.color)};${M(l.p.avatar) ? `background-image:url(${M(l.p.avatar).url})` : ''}">${M(l.p.avatar) ? '' : esc([...(l.p.name || '?').replace(/^@/, '')][0] || '').toUpperCase()}</span>` : ico(l.id === '_mus' ? 'music' : l.id === '_ov' ? 'video' : 'date')}<span>${esc(l.label)}${l.p && l.p.me ? ' (я)' : ''}</span></div>`).join('');
  $('lanes').innerHTML = L.map(l => {
    if (l.id === '_ov') return `<div class="lane" data-lane="_ov"><button class="blk mus" data-ov="1" style="left:0;width:${Math.max(1, Math.min(P.over.dur || PL.total, PL.total)) * s}px">${ico('video')}<span>${esc(MEDIA.get(P.over.id).name)}</span></button></div>`;
    if (l.id === '_mus') {
      if (P.music?.preset) return `<div class="lane" data-lane="_mus"><button class="blk mus" data-mus="1" style="left:0;width:${PL.total * s}px">${ico('music')}<span>${esc(presetName(P.music.preset))}</span></button></div>`;
      const mu = P.music && MEDIA.get(P.music.id);
      if (!mu) return `<div class="lane" data-lane="_mus"><button class="addmus" data-act="musPreset">${ico('plus')}Встроенная музыка</button><button class="addmus" data-pick="music.id" data-accept="audio/*,video/*">${ico('plus')}Свой файл (mp3 / mp4)</button></div>`;
      const len = Math.max(0.5, (mu.dur || 0) - (+P.music.off || 0));
      return `<div class="lane" data-lane="_mus"><button class="blk mus" data-mus="1" style="left:0;width:${len * s}px">${ico('music')}<span>${esc(mu.name)}</span></button></div>`;
    }
    const es = PL.list.filter(e => l.id === '_date' ? e.sys : (!e.sys && e.p.id === l.id));
    return `<div class="lane" data-lane="${l.id}">${es.map(e => {
      const x = Math.max(0, e.start) * s, w = Math.max(26, (e.show - e.start + Math.max(e.len, 0.6, e.win ? e.win.end - e.show : 0)) * s), a = (e.show - e.start) * s / w * 100;
      return `<button class="blk${e.it.id === sel ? ' on' : ''}" data-id="${e.it.id}" style="left:${x}px;width:${w}px;background:${e.sys ? '#7a7a85' : esc(e.p.color)};--a:${a.toFixed(1)}%" title="${esc(C.preview(e.it))}">${ico(e.it.kind)}<span>${esc(C.preview(e.it))}</span></button>`;
    }).join('')}</div>`;
  }).join('');
  $('endMark').style.left = PL.total * s + 'px';
  clockUi();
}

/* ---------- действия ---------- */
function addItem(kind, extra, stay) {
  if (kind === 'num') { kind = 'nft'; extra = Object.assign({ art: 'num:strip', country: 'JP', design: 'ice', move: 'shake', back: 'auto', open: '' }, extra || {}); }
  const idx = P.items.findIndex(i => i.id === sel);
  const prev = idx >= 0 ? P.items[idx] : P.items[P.items.length - 1];
  const others = P.people.filter(p => !p.me);
  let who = prev ? prev.who : (others[0] || P.people[0]).id;
  if (kind === 'text' && prev && prev.kind !== 'date') { const pPrev = pp(prev.who); who = pPrev && pPrev.me ? (others[0] || P.people[0]).id : meP().id; }
  if (kind === 'flag' || kind === 'nft' || kind === 'choice' || kind === 'poll' || kind === 'notify' || kind === 'lyric' || kind === 'login') who = (others[0] || P.people[0]).id;
  if (kind === 'choice') extra = Object.assign({ text: 'выбирай, но не ошибись с выбором' }, extra || {});
  if (kind === 'notify') extra = Object.assign({ text: 'Вам подарили аккаунт +1 🎁' }, extra || {});
  if (kind === 'lyric') extra = Object.assign({ text: 'ваша строчка', scene: 'tree', country: 'US', len: 3, gap: 0 }, extra || {});
  if (kind === 'login') extra = Object.assign({ style: 'black', country: 'JP', phone: '90 0000 2013', from: 'DE', code: '20138', bad: '12345, 00000', hook: 'номер мечты', gap: 0 }, extra || {});
  if (extra?.art === 'num:strip' && !extra.label && who === heroOf(P).id) extra.label = nickOf(P) + ' дарит вам номер';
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
  rt = 'item'; renderRight();
  if (mob() && !stay) pane('settings');
  if (!stay) setTimeout(() => { const f = $('f_it.text') || $('f_it.question'); if (f && !mob()) f.focus(); }, 30);
  return it;
}
function select(id, seekTo) {
  sel = id;
  if (seekTo) { const e = PL.list.find(x => x.it.id === id); if (e) { stop(); t = Math.min(PL.total, e.win ? e.win.tap - 0.32 : e.it.kind === 'nft' ? e.reveal + 1.3 : e.show + 0.6 + (e.len || 0) * 0.3); syncMedia(); } }
  if (rt !== 'item') rt = 'item';
  draw(); renderList(); renderRight(); renderTl();
  const b = document.querySelector(`.blk[data-id="${id}"]`); if (b) b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  const li = document.querySelector(`#list li[data-id="${id}"]`); if (li) li.scrollIntoView({ block: 'nearest' });
}
function setPath(path, v) {
  const parts = path.split('.');
  let obj;
  if (parts[0] === 'it' && /^pick\d$/.test(parts[1])) { const it = cur(), a = String(it.picks || 'stocking,lamp,crystal').split(','); a[+parts[1][4]] = v; it.picks = a.slice(0, 3).filter(Boolean).join(','); return; }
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
  if (path === 'music.preset') {
    const base = { vol: P.music?.vol ?? 70, off: 0 };
    P.music = v === '' ? null : v === '_file' ? Object.assign(base, { preset: '', id: P.music?.preset ? null : P.music?.id }) : Object.assign(base, { preset: v });
  }
}
let pickPath = null;
// фото человека: подарок, NFT или свой файл (окно выбора живёт в catalog.js)
async function facePick(cur, own, file, set) {
  if (!window.CATALOG?.face || !window.GIFTS?.list.length) return file();
  CATALOG.face(async id => { if (id === 'file') return file(); if (/^gift:/.test(id || '')) await GIFTS.media(id.slice(5))?.p; set(id); }, { cur, own });
}
function pick(path, accept) { pickPath = path; const f = $('file'); f.accept = accept || ''; f.multiple = path === '_upload' || path === '_gifts'; f.value = ''; f.click(); }
$('file').onchange = async e => {
  const files = [...e.target.files]; if (!files.length) return;
  const ms = await addFiles(files); if (!ms.length) return;
  if (pickPath === '_upload') { toast('Добавлено файлов: ' + ms.length); renderLeft(); return; }
  if (pickPath === '_gifts') { setGifts(ms.filter(m => m.kind === 'img')); return; }
  const m = ms[0];
  if (pickPath.startsWith('_pf.')) { if (PF) { PF[pickPath.slice(4)] = m.id; profile(true); } return; }
  change(() => {
    setPath(pickPath, m.id);
    const it = cur();
    if (pickPath === 'it.media' && it && m.dur) { if (it.kind === 'voice' || it.kind === 'circle') it.len = Math.round(m.dur * 10) / 10; }
    if (pickPath === 'over.id') { rt = 'chat'; setTimeout(() => { if (mob()) pane('video'); seek(0.5); toast('Двигайте окошко пальцем, за уголок — размер'); }, 60); }
    if (pickPath === 'music.id') { P.music.vol = P.music.vol ?? 70; P.music.off = 0; P.music.preset = ''; }
  }, null);
};
async function dropFiles(files) {
  const ms = await addFiles(files);
  for (const m of ms) {
    if (m.kind === 'img') addItem('photo', { media: m.id });
    else if (m.kind === 'video') addItem('video', { media: m.id });
    else addItem('voice', { media: m.id, len: Math.round((m.dur || 5) * 10) / 10 });
  }
  if (ms.length) toast('Добавлено в чат: ' + ms.length);
}

/* ---------- события ---------- */
$('ltabs').onclick = e => { const b = e.target.closest('[data-lt]'); if (!b) return; lt = b.dataset.lt; renderLeft(); };
$('rtabs').onclick = e => { const b = e.target.closest('[data-rt]'); if (!b) return; rt = b.dataset.rt; csec = ''; renderRight(); $('rbody').scrollTop = 0; };
$('pname').oninput = e => change(() => P.name = e.target.value, 'name', 'soft');
$('undo').onclick = () => hist(undo, redo);
$('redo').onclick = () => hist(redo, undo);
$('tPlay').onclick = () => playing ? stop() : play();
$('tStart').onclick = () => { seek(0); $('tscroll').scrollLeft = 0; };
$('tBack').onclick = () => seek(t - 1);
$('tFwd').onclick = () => seek(t + 1);
$('zoom').value = PPS;
$('zoom').oninput = e => { PPS = +e.target.value; LS.set('cs.zoom', PPS); renderTl(); };
$('frameSeg').onclick = e => { const b = e.target.closest('[data-frame]'); if (b) change(() => setPath('chat.fmt', b.dataset.frame)); };
$('zoomBtn').onclick = () => change(() => { const z = +P.chat.zoom || 1; P.chat.zoom = z < 1.1 ? 1.15 : z < 1.25 ? 1.3 : 1; });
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
function bigView(on) { $('stage').classList.toggle('big', on); $('bigBtn').classList.toggle('on', on); $('bigBtn').textContent = on ? 'Свернуть' : 'Крупно'; if (on) toast('Нажмите на видео — играть / пауза'); requestAnimationFrame(sizeCanvas); }
$('bigBtn').onclick = () => bigView(!$('stage').classList.contains('big'));
cv.addEventListener('dblclick', () => bigView(!$('stage').classList.contains('big')));
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('stage').classList.contains('big')) bigView(false); });
$('safeBtn').onclick = () => { safe = !safe; LS.set('cs.safe', safe); $('safeBtn').classList.toggle('on', safe); draw(); };
$('safeBtn').classList.toggle('on', safe);
$('muteBtn').onclick = () => { muted = !muted; LS.set('cs.muted', muted); audio(); topUi(); toast(muted ? 'Звук превью выключен' : 'Звук превью включён'); };
$('mnav').onclick = e => { if (e.target.closest('#mExp')) { $('expBtn').click(); return; } const b = e.target.closest('[data-pane]'); if (b) pane(b.dataset.pane); };
function pane(p) { if (p === 'settings') queueDesigns(); // меню дизайнов рисуется, только когда его видно
  $('app').dataset.pane = p; [...$('mnav').children].forEach(b => b.classList.toggle('on', b.dataset.pane === p)); if (p === 'video') setTimeout(() => { sizeCanvas(); renderTl(); }, 0); }

$('lbody').addEventListener('keydown', e => {
  if (e.target.id !== 'cmp') return;
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); sendCmp(); }
  else if (e.key === 'Tab') { e.preventDefault(); const i = P.people.indexOf(writer()); setWriter(P.people[(i + (e.shiftKey ? P.people.length - 1 : 1)) % P.people.length].id); }
});
$('lbody').addEventListener('input', e => { if (e.target.id === 'cmp') { e.target.style.height = ''; e.target.style.height = Math.min(120, e.target.scrollHeight) + 'px'; } });
$('lbody').addEventListener('click', e => {
  const cp = e.target.closest('.cplus'); if (cp) { const c = cp.closest('.composer'), o = c.classList.toggle('open'); cp.setAttribute('aria-expanded', o); if (o) { document.activeElement?.blur?.(); trayPaint(); } return; }
  if (e.target.closest('[data-trayx]') || e.target.matches('.composer.open')) { trayClose(); return; }
  if (e.target.closest('.tray [data-act]')) trayClose();
  const a = e.target.closest('[data-add]'); if (a) { trayClose(); addItem(a.dataset.add); return; }
  const wb = e.target.closest('[data-writer]'); if (wb) { setWriter(wb.dataset.writer); $('cmp')?.focus(); return; }
  if (e.target.closest('#cmpSend')) { sendCmp(); return; }
  const kk = e.target.closest('#list li[data-id] .k[data-cyc]'); if (kk) { const it = P.items.find(i => i.id === kk.dataset.cyc); if (it && it.kind !== 'date') { const i = P.people.findIndex(p => p.id === it.who); change(() => it.who = P.people[(i + 1) % P.people.length].id); toast('Пишет: ' + pp(it.who).name); } return; }
  if (e.target.closest('[data-swap]')) {
    trayClose();
    const it = cur(); if (!it || it.kind === 'date') { toast('Выберите сообщение'); return; }
    const i = P.people.findIndex(p => p.id === it.who); change(() => it.who = P.people[(i + 1) % P.people.length].id); return;
  }
  const li = e.target.closest('#list li[data-id]'); if (li) { select(li.dataset.id, true); if (mob()) pane('settings'); return; }
  const col = e.target.closest('[data-pcol]'); if (col) { change(() => pp(col.dataset.pcol).color = col.dataset.col); return; }
  handleAct(e);
});
$('lbody').addEventListener('input', e => { if (e.target.id === 'q') { q = e.target.value; renderList(); return; } handleInput(e); });
$('lbody').addEventListener('change', e => {
  if (e.target.dataset.me) { const id = e.target.dataset.me; change(() => P.people.forEach(p => p.me = p.id === id)); return; }
  handleChange(e);
});
$('rbody').addEventListener('click', e => {
  const w = e.target.closest('[data-who]'); if (w) { change(() => cur().who = w.dataset.who); return; }
  const dz = e.target.closest('[data-design]'); if (dz) { change(() => { const it = cur(); it.design = dz.dataset.design; if (C.MOVES[it.design] && it.move === undefined) it.move = 'shake'; matchBg(); }); return; }
  const th = e.target.closest('[data-theme]'); if (th) { change(() => { setTheme(P.chat, th.dataset.theme); P.chat.matchBg = false; delete P.chat.bgWas; delete P.chat.bgAuto; }); return; }
  const s = e.target.closest('[data-set]'); if (s) { let v = s.dataset.val; if (/^\d+(\.\d+)?$/.test(v)) v = +v; change(() => setPath(s.dataset.set, v)); if (s.dataset.set === 'it.move') showMove(); return; }
  handleAct(e);
});
$('rbody').addEventListener('input', handleInput);
$('rbody').addEventListener('change', handleChange);
$('tl').addEventListener('click', e => { const p = e.target.closest('[data-pick]'); if (p) pick(p.dataset.pick, p.dataset.accept); if (e.target.closest('#tl [data-act]')) { handleAct(e); if (mob()) pane('settings'); return; } const mu = e.target.closest('[data-mus],[data-ov]'); if (mu) { rt = 'chat'; csec = mu.dataset.ov ? 'Видео поверх чата' : 'Звук'; renderRight(); if (mob()) pane('settings'); } });

function readVal(el) {
  if (el.type === 'checkbox') return el.dataset.inv ? !el.checked : el.checked;
  if (el.type === 'range' || el.type === 'number') return el.value === '' ? '' : +el.value;
  return el.value;
}
function handleInput(e) {
  const el = e.target, f = el.dataset.f; if (!f || el.type === 'checkbox' || el.tagName === 'SELECT') return;
  const v = readVal(el);
  change(() => setPath(f, v), f + ':' + (f.startsWith('it.') ? sel : ''), 'soft');
  if (el.type === 'range') { const o = el.previousElementSibling && el.previousElementSibling.querySelector('output'); if (o) o.textContent = (+v).toFixed(el.step < 1 ? 1 : 0) + (el.dataset.unit || ''); }
}
function handleChange(e) {
  const el = e.target, f = el.dataset.f; if (!f) return;
  if (el.type === 'checkbox' || el.tagName === 'SELECT') {
    let v = readVal(el);
    if (f === 'it.manualAct') { const it = cur(), ex = PL.list.find(x => x.it.id === it.id); change(() => { if (v) it.act = Math.round((ex ? ex.act : 1) * 10) / 10; else delete it.act; }); return; }
    change(() => { setPath(f, v); if (f === 'it.plain') { const it = cur(); it.label = v ? '' : '-'; if (v && !it.stars) it.stars = '50'; } });
  } else if (el.type === 'color') { renderLeft(); }
}
// выбрали движение — сразу показываем его на превью
let mvT = 0;
function showMove() { const e = PL.list.find(x => x.it.id === sel); if (!e) return; stop(); seek(Math.max(0, e.show - 0.1)); play(); clearTimeout(mvT); mvT = setTimeout(() => { if (playing) stop(); }, 1900); }
function handleAct(e) {
  const pk = e.target.closest('[data-pick]'); if (pk) { const w = /^person\.(.+)\.avatar$/.exec(pk.dataset.pick), file = () => pick(pk.dataset.pick, pk.dataset.accept); if (!w) return file(); const who = P.people.find(x => x.id === w[1]); facePick(who?.avatar, ['builtin:covesms'], () => { closeDlg(); file(); }, id => { closeDlg(); change(() => { const x = P.people.find(x => x.id === w[1]); if (x) x.avatar = id; }); }); return; }
  const b = e.target.closest('[data-act]'); if (!b) return;
  const [a, arg] = b.dataset.act.split(/:(.*)/s);
  const it = cur(), i = P.items.indexOf(it);
  if (a === 'sec') { csec = arg || ''; renderRight(); $('rbody').scrollTop = 0; return; }
  if (a === 'up' && i > 0) change(() => { P.items.splice(i, 1); P.items.splice(i - 1, 0, it); });
  else if (a === 'down' && i < P.items.length - 1) change(() => { P.items.splice(i, 1); P.items.splice(i + 1, 0, it); });
  else if (a === 'dup') { const c = JSON.parse(JSON.stringify(it)); c.id = uid(); change(() => P.items.splice(i + 1, 0, c)); select(c.id, true); }
  else if (a === 'del') { change(() => P.items.splice(i, 1)); sel = P.items[Math.min(i, P.items.length - 1)]?.id || null; refresh('all'); toast('Удалено · Ctrl+Z — вернуть'); }
  else if (a === 'songText') songText();
  else if (a === 'giftPics') giftDlg();
  else if (a === 'giftSwap') { window.APP.swap = sel; typeof giftsTab === 'function' ? pane('gifts') : window.CATALOG?.gifts?.(); } // витрина заменит подарок у этого сообщения
  else if (a === 'plainAll') { const it = cur(), n = ownGifts().length; change(() => ownGifts().forEach(i => { i.plain = it.plain; i.stars = it.stars; i.label = it.label; })); toast('Готово, карточек: ' + n); }
  else if (a === 'sameDesign') { const it = cur(); change(() => { nums().forEach(i => { i.design = it.design; i.move = it.move; i.back = it.back; }); matchBg(); }); toast('Дизайн поставлен всем номерам'); }
  else if (a === 'profile') profile();
  else if (a === 'beat') beatOpen();
  else if (a === 'ny') { NY.set(!NY.on); renderRight(); }
  else if (a === 'over') pick('over.id', 'video/*,image/*');
  else if (a === 'instant') { change(() => P.chat.instant = !P.chat.instant); renderLeft(); seek(0); toast(P.chat.instant ? 'Первое сообщение теперь с первого кадра' : 'Пауза в начале возвращена'); }
  else if (a === 'addOpt') change(() => (it.options = it.options || []).push({ t: 'Вариант', v: 10 }));
  else if (a === 'delOpt') change(() => it.options.splice(+arg, 1));
  else if (a === 'clear') change(() => setPath(arg, null));
  else if (a === 'addPerson') { const np = person('Персонаж ' + P.people.length, COLORS[P.people.length % COLORS.length]); change(() => P.people.push(np)); if (P.people.length > 2 && P.chat.type !== 'group') toast('Персонажей больше двух — можно включить «Группа» в настройках чата'); }
  else if (a === 'delPerson') {
    const victim = pp(arg); if (!victim) return;
    const rest = P.people.filter(p => p.id !== arg); const to = rest.find(p => p.me === victim.me) || rest[0];
    change(() => { P.people = rest; if (victim.me) to.me = true; P.items.forEach(x => { if (x.who === arg) x.who = to.id; }); if (P.chat.head === arg) P.chat.head = rest.find(p => !p.me)?.id; });
    toast('Реплики переданы: ' + to.name);
  }
  else if (a === 'bubReset') change(() => pp(arg).bubble = '');
  else if (a === 'upload') pick('_upload', 'image/*,video/*,audio/*');
  else if (a === 'useMedia') { const m = MEDIA.get(arg); if (!m) return; lt = 'script'; renderLeft(); if (m.kind === 'img') addItem('photo', { media: m.id }); else if (m.kind === 'video') addItem('video', { media: m.id }); else addItem('voice', { media: m.id, len: Math.round((m.dur || 5) * 10) / 10 }); }
  else if (a === 'musPreset') { change(() => { P.music = { preset: 'lofi', vol: 70, off: 0 }; }); rt = 'chat'; csec = 'Звук'; renderRight(); toast('Добавлена музыка — выберите трек справа в «Звук»'); }
  else if (a === 'asMusic') { change(() => { P.music = { id: arg, vol: 70, off: 0 }; }); toast('Музыка добавлена'); }
  else if (a === 'delMedia') {
    const used = P.items.some(x => x.media === arg) || P.people.some(p => p.avatar === arg) || P.music?.id === arg || P.chat.wallImage === arg || P.over?.id === arg;
    if (used && b.dataset.sure !== '1') { b.dataset.sure = '1'; b.innerHTML = 'Точно?'; b.style.width = 'auto'; toast('Файл используется в проекте — нажмите ещё раз, чтобы удалить'); return; }
    const m = MEDIA.get(arg); if (m && m.builtin) { toast('Это встроенная аватарка, её нельзя удалить'); return; }
    if (m) { URL.revokeObjectURL(m.url); MEDIA.delete(arg); }
    dbDo('readwrite', s => s.delete(arg)); renderLeft(); draw(); renderTl();
  }
}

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
  if ($('stage').classList.contains('big')) { playing ? stop() : play(); return; }
  if (playing) { stop(); return; }
  const r = cv.getBoundingClientRect(), y = (e.clientY - r.top) / r.height;
  if (LAST && !P.chat.hideUi && (e.clientY - r.top) * cv.height / r.height < LAST.S.y + (P.chat.statusBar !== false ? 104 : 62) * LAST.u) { profile(); return; } // шапка чата — ник и фото
  const vis = PL.list.filter(x => x.show <= t);
  if (!vis.length) return;
  // грубо: нижние сообщения внизу экрана
  const k = clamp(1 - (y - 0.12) / 0.75, 0, 1), idx = Math.max(0, vis.length - 1 - Math.round(k * Math.min(vis.length - 1, 8)));
  sel = vis[idx].it.id; rt = 'item'; draw(); renderList(); renderRight(); renderTl();
});

/* таймлайн: перемотка и перетаскивание */
const tsc = $('tscroll');
function tFromX(clientX) { const r = $('track').getBoundingClientRect(); return (clientX - r.left) / pps(); }
$('ruler').addEventListener('pointerdown', e => {
  $('ruler').setPointerCapture(e.pointerId); seek(tFromX(e.clientX));
  const mv = ev => seek(tFromX(ev.clientX)); $('ruler').addEventListener('pointermove', mv);
  $('ruler').addEventListener('pointerup', () => $('ruler').removeEventListener('pointermove', mv), { once: true });
});
$('lanes').addEventListener('pointerdown', e => {
  const b = e.target.closest('.blk[data-id]');
  if (!b) { if (!e.target.closest('button')) seek(tFromX(e.clientX)); return; }
  const id = b.dataset.id, it = P.items.find(x => x.id === id), x0 = e.clientX, g0 = +it.gap || 0;
  let moved = false;
  b.setPointerCapture(e.pointerId);
  const mv = ev => {
    const dx = ev.clientX - x0; if (!moved && Math.abs(dx) < 4) return;
    if (!moved) { undo.push(JSON.stringify(P)); redo = []; moved = true; mk = null; }
    it.gap = Math.max(0, Math.round((g0 + dx / pps()) * 10) / 10);
    PL = C.plan(P); renderTl(); draw();
  };
  b.addEventListener('pointermove', mv);
  b.addEventListener('pointerup', () => { b.removeEventListener('pointermove', mv); if (moved) { save(); refresh('all'); toast('Пауза перед сообщением: ' + it.gap.toFixed(1) + ' с'); } else select(id, true); }, { once: true });
});
tsc.addEventListener('scroll', () => { $('labs').scrollTop = tsc.scrollTop; });

/* перетаскивание файлов */
let dragN = 0;
addEventListener('dragenter', e => { if ([...(e.dataTransfer?.types || [])].includes('Files')) { dragN++; $('cwrap').classList.add('over'); } });
addEventListener('dragleave', () => { dragN = Math.max(0, dragN - 1); if (!dragN) $('cwrap').classList.remove('over'); });
addEventListener('dragover', e => { if ([...(e.dataTransfer?.types || [])].includes('Files')) e.preventDefault(); });
addEventListener('drop', e => {
  if (!e.dataTransfer?.files?.length) return; e.preventDefault(); dragN = 0; $('cwrap').classList.remove('over');
  if (lt === 'media' && e.target.closest('#left')) addFiles([...e.dataTransfer.files]).then(ms => ms.length && toast('Добавлено файлов: ' + ms.length));
  else dropFiles([...e.dataTransfer.files]);
});

/* клавиши */
addEventListener('keydown', e => {
  const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) && !['range', 'checkbox', 'radio'].includes(document.activeElement.type);
  if ($('dlg').open) return;
  if (BEAT) { if (e.code === 'Space' && !e.repeat) { e.preventDefault(); beatTap(); } else if (e.key === 'Escape') beatEnd(false); return; }
  const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && (k === 'z' || k === 'я') && !typing) { e.preventDefault(); e.shiftKey ? hist(redo, undo) : hist(undo, redo); }
  else if ((e.ctrlKey || e.metaKey) && (k === 'y' || k === 'н') && !typing) { e.preventDefault(); hist(redo, undo); }
  else if (typing) return;
  else if (e.code === 'Space') { e.preventDefault(); playing ? stop() : play(); }
  else if (e.key === 'ArrowLeft') seek(t - (e.shiftKey ? 5 : 1));
  else if (e.key === 'ArrowRight') seek(t + (e.shiftKey ? 5 : 1));
  else if (e.key === 'Home') seek(0);
  else if ((e.key === 'Delete' || e.key === 'Backspace') && cur()) { e.preventDefault(); const i = P.items.indexOf(cur()); change(() => P.items.splice(i, 1)); sel = P.items[Math.min(i, P.items.length - 1)]?.id || null; refresh('all'); toast('Удалено · Ctrl+Z — вернуть'); }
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
  const m = LS.get('cs.me'); if (!m || p.own) return p;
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
  openDlg(`<div id="pfBox"><div class="pfTop"><button type="button" class="pfAv" data-pf="avatar" aria-label="Сменить фото">${avHtml(PF.avatar, PF.nick, 'xl')}<i>${ico('photo')}</i></button><button type="button" class="lnk" data-pf="avatar">Сменить фото</button></div>
  <label class="f" for="pfNick">Ник</label><input type="text" id="pfNick" value="${esc(PF.nick)}" maxlength="40" autocapitalize="off" autocomplete="off" spellcheck="false"><p class="hint">Поменяется сразу везде: в шапке, на карточках и в уведомлениях.</p>
  ${PF.status === null ? '' : `<label class="f" for="pfStat">Подпись под ником</label><input type="text" id="pfStat" value="${esc(PF.status)}" placeholder="в сети" maxlength="40">`}
  <h3>Тот, кто получает номер</h3><div class="pfMe"><button type="button" data-pf="myAvatar" aria-label="Сменить фото получателя">${avHtml(PF.myAvatar, PF.myName)}</button><input type="text" id="pfMy" value="${esc(PF.myName)}" maxlength="40" aria-label="Имя получателя"></div>
  <label class="chk">Ставить во все новые ролики<input type="checkbox" id="pfAll" ${PF.all ? 'checked' : ''}></label>
  <div class="row"><button class="btn pri" data-d="pfSave">Сохранить</button><button class="btn" data-d="close">Отмена</button></div></div>`);
}
function pfRead() { if (!PF || !$('pfNick')) return; PF.nick = $('pfNick').value.trim() || PF.nick; if ($('pfStat')) PF.status = $('pfStat').value.trim(); PF.myName = $('pfMy').value.trim() || PF.myName; PF.all = $('pfAll').checked; }
function pfSave() {
  pfRead(); const f = PF;
  change(() => { const h = heroOf(P), me = P.people.find(x => x.me); renick(P, f.nick); h.avatar = f.avatar; if (f.status !== null) P.chat.status = f.status || 'в сети'; if (me) { me.name = f.myName; me.avatar = f.myAvatar; } });
  if (f.all) LS.set('cs.me', { nick: f.nick, avatar: f.avatar, status: f.status, myName: f.myName, myAvatar: f.myAvatar });
  PF = null; closeDlg(); toast(f.all ? 'Сохранено, поставлю и в новые ролики' : 'Сохранено');
}

/* ---------- сообщения в такт ----------
   Включаем видео или музыку, человек тапает в нужные моменты: первый тап — первое сообщение, второй — второе. */
const beatItems = () => P.items.filter(i => i.kind !== 'date');
// расставить сообщения по времени тапов; остальные идут следом со своими паузами
function beatApply(items, times) {
  const Q = Object.assign({}, P, { chat: Object.assign({}, P.chat, { instant: false, startPause: 0 }), items: [] });
  const probe = { id: '_', kind: 'text', who: P.people[0].id, text: '', gap: 0, act: 0 }, at = () => { const L = C.plan(Object.assign({}, Q, { items: [...Q.items, probe] })).list; return L[L.length - 1].start; };
  let n = 0;
  for (const src of items) {
    const it = JSON.parse(JSON.stringify(src)); if (it.actSync) { delete it.act; delete it.actSync; } if (it.holdSync) { delete it.hold; delete it.holdSync; }
    if (it.kind === 'date') { if (n < times.length) it.gap = 0; Q.items.push(it); continue; }
    if (n >= times.length) { if (times.live) break; Q.items.push(it); n++; continue; }
    const cur = at(), room = Math.max(0, times[n] - cur), auto = C.plan(Object.assign({}, Q, { items: [it] })).list[0].act;
    it.gap = Math.max(0, room - auto); if (auto > room) { it.act = room; it.actSync = 1; }
    Q.items.push(it); n++;
    if (it.kind === 'nft' && n < times.length && at() > times[n]) { it.hold = Math.max(0.1, times[n] - times[n - 1]); it.holdSync = 1; }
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
const dlg = $('dlg');
function openDlg(html) { dlg.classList.remove('cat'); $('dlgBody').innerHTML = html; if (!dlg.open) { try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); } } }
function closeDlg() { try { dlg.close(); } catch (e) { dlg.removeAttribute('open'); } }
dlg.addEventListener('click', e => { if (e.target === dlg && !exporting) closeDlg(); });
dlg.addEventListener('cancel', e => { if (exporting) e.preventDefault(); });

/* вход и инструкция живут в tour.js, здесь — то, что им нужно от студии */
const tourShots = new Map();
const tourApi = {
  themes: Object.entries(C.THEMES).map(([k, v]) => [k, v.n || k]),
  render(canvas, tid, th, at) {
    const key = tid + '|' + th; let s = tourShots.get(key);
    if (!s) { const tp = TEMPLATES.find(x => x.id === tid) || TEMPLATES[0], p = mine(tp.make('nft')); p.chat.format = 'vertical'; fix(p); if (th) { setTheme(p.chat, th); p.chat.wallImage = null; p.chat.custom = {}; } s = { p, pl: C.plan(p) }; tourShots.set(key, s); }
    C.render(canvas.getContext('2d'), s.p, Math.min(at, s.pl.total), { media: M, plan: s.pl }); return s.pl.total;
  },
  pane: p => { if (mob()) pane(p); }, mob, projects: () => window.CATALOG ? CATALOG.songs() : projects(), play: () => { seek(0); play(); }, stop: () => stop(),
  openChatSettings() { rt = 'chat'; csec = ''; renderRight(); if (mob()) pane('settings'); },
  openProfile: () => profile(), closeProfile: () => { if (dlg.open) closeDlg(); },
  useTemplate(id) { const tp = TEMPLATES.find(x => x.id === id); if (tp) openProject(uid('pr'), mine(tp.make('nft'))); },
  done: () => { LS.set('cs.welcomed', 1); tourShots.clear(); },
};
function help(first) {
  const m = mob();
  openDlg(`<h2>${first ? 'Добро пожаловать!' : 'Как сделать ролик'}</h2><p>Редактор переписок для TikTok, Reels и Shorts. Три шага:</p>
  <div class="steps">
    <div><b>1</b><div><strong>Соберите переписку</strong><p>${m ? 'Во вкладке «Чат» выберите, кто пишет, и отправьте сообщение. Кнопка «+» рядом с полем добавит фото, голосовое или подарок.' : 'Слева выберите, кто пишет, и отправьте сообщение. Ниже — фото, голосовые, подарки. Справа меняйте текст и оформление.'}</p></div></div>
    <div><b>2</b><div><strong>Посмотрите</strong><p>${m ? 'Нажмите круглую кнопку воспроизведения. Во вкладке «Видео» превью крупнее, там же формат кадра.' : 'Нажмите круглую кнопку внизу или пробел. Блоки на дорожках можно тянуть, чтобы менять паузы.'}</p></div></div>
    <div><b>3</b><div><strong>Сохраните видео</strong><p>Кнопка «Скачать» сохраняет ролик со звуком в MP4 1080×1920 — сразу для TikTok.</p></div></div>
  </div>
  <h3>Подарки</h3><p class="hint"><b>Подарки на выбор</b> — плитки с подарками и текстом. <b>Коллекционный подарок</b> — чёрная карточка с аватаркой или предметом, названием, номером и характеристиками; коробка трясётся и открывается, летит конфетти, звучат колокольчики. <b>Уведомление сверху</b> — баннер «@бот: вам подарили…». Музыку выберите в «Настройки → Весь чат → Музыка и звуки», а кнопка «Зоны TikTok» покажет, что закроют кнопки TikTok.</p>
  ${first || m ? '' : `<h3>Горячие клавиши</h3><div class="keys"><kbd>Пробел</kbd><span>Играть / пауза</span><kbd>← →</kbd><span>На секунду назад / вперёд (с Shift — на 5)</span><kbd>↑ ↓</kbd><span>Предыдущее / следующее сообщение</span><kbd>Ctrl+Z</kbd><span>Отменить</span><kbd>Ctrl+Shift+Z</kbd><span>Вернуть</span><kbd>Delete</kbd><span>Удалить выбранное</span></div><p style="margin-top:12px">Проекты и файлы сохраняются в этом браузере. Чтобы перенести проект на другое устройство, скачайте его файл в «Проектах».</p>`}
  ${first ? '' : `<label class="chk" style="margin-top:14px">Новогоднее оформление<input type="checkbox" id="nyOn" data-d="ny" ${NY.on ? 'checked' : ''}></label>`}
  <div class="row" style="margin-top:16px">${first ? `<button class="btn" data-d="blank">Начать с нуля</button><button class="btn pri" data-d="close">Открыть пример</button>` : `${window.TOUR ? `<button class="btn pri" data-d="tour">Показать на экране</button>` : ''}<button class="btn${window.TOUR ? '' : ' pri'}" data-d="close">Понятно</button>`}</div>`);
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
  const p = x.make('nft'); fix(p); const c = document.createElement('canvas'); c.width = c.height = 168; const g = c.getContext('2d'), T = C.THEMES[p.chat.theme] || C.THEMES.black, gr = g.createLinearGradient(0, 0, 60, 168); gr.addColorStop(0, T.wall[1]); gr.addColorStop(1, T.wall[2]); g.fillStyle = gr; g.fillRect(0, 0, 168, 168);
  const one = p.items.find(i => i.gift); if (one && window.GIFTS && !GIFTS.has(one.gift)) GIFTS.load(one.gift).then(ok => { if (ok) g.drawImage(tplPic(x), 0, 0); }); // анимация доедет — картинка обновится
  const it = p.items.find(i => i.kind === 'nft') || { id: 'x', kind: 'nft', art: 'num:strip', country: p.items.find(i => i.kind === 'flag' || i.country)?.country || 'US', back: 'auto', num: '-' };
  C.nftThumb(g, 168, 168, p, it, p.people.find(q => q.id === it.who) || p.people[0], it.design || (/^num:/.test(it.art || '') ? 'strip' : undefined), M); return c;
}
function tplPaint() {
  const el = [...document.querySelectorAll('#dlgBody .tpic:empty')].find(n => n.getBoundingClientRect().top - dlg.getBoundingClientRect().top < innerHeight + 300); if (!dlg.open || !el) return;
  const x = TEMPLATES.find(q => q.id === el.dataset.pic); try { if (!tplPics.has(x.id)) tplPics.set(x.id, tplPic(x)); el.append(tplPics.get(x.id)); } catch (e) { el.textContent = ' '; } requestAnimationFrame(tplPaint);
}
let ptab = 'song';
const SONGS = ['gbear', 'gstars', 'gnft', 'gwin', 'nftnum', 'nftown', 'solo', 'soloice', 'dream', 'dreamice', 'xmas', 'fresh', 'spamwar', 'bear', 'bearsun', 'code', 'codeice', 'pass', 'box', 'want', 'glass', 'please', 'sms', 'ice', 'cash', 'toast', 'snowtwo', 'winter', 'love', 'repeat', 'party', 'wrong', 'yours', 'hearts', 'lines'];
function projects(tab) {
  const ix = index(); ptab = typeof tab === 'string' ? tab : ptab === 'mine' ? 'song' : ptab; const TL = TEMPLATES.filter(x => ptab === 'song' ? SONGS.includes(x.id) : !SONGS.includes(x.id));
  openDlg(`<div class="phead"><h2>Сценарии</h2><button type="button" class="lnk" data-d="close">Закрыть</button></div>
  <div class="seg ptabs">${[['song', 'Под музыку'], ['chat', 'Переписки'], ['mine', 'Мои · ' + ix.length]].map(([k, n]) => `<button type="button" data-d="ptab:${k}" class="${ptab === k ? 'on' : ''}">${n}</button>`).join('')}</div>
  ${ptab !== 'mine' ? `<div class="tlist"><div class="trow"><button type="button" class="tgo" data-d="new"><span class="tpic plus">${ico('plus')}</span><span class="tt"><b>С нуля</b><small>Пустой чат, всё напишете сами</small></span></button></div>
  ${TL.map(x => `<div class="trow"><button type="button" class="tgo" data-d="tpl:${x.id}${x.two ? ':nft' : ''}"><span class="tpic" data-pic="${x.id}"></span><span class="tt"><b>${esc(x.name)}</b><small>${esc(x.desc[0].toUpperCase() + x.desc.slice(1))}</small></span></button>${x.two ? `<button type="button" class="tmail" data-d="tpl:${x.id}:mail" title="Та же история, но номер приходит уведомлением сверху">${ico('notify')}Письмом</button>` : ''}</div>`).join('')}</div>`
  : `<div class="plist">${ix.map(x => `<div class="card${x.id === pid ? ' cur' : ''}"><div><strong>${esc(x.name || 'Без названия')}</strong><small>${new Date(x.at).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} · ${x.n} ${plural(x.n, 'элемент', 'элемента', 'элементов')}</small></div>
    ${x.id === pid ? '<small>открыт</small>' : `<button class="btn" data-d="open:${x.id}">Открыть</button>`}<button class="btn" data-d="copy:${x.id}" aria-label="Копия">${ico('copy')}</button><button class="btn del" data-d="rm:${x.id}" aria-label="Удалить">${ico('trash')}</button></div>`).join('')}</div>
  <p class="hint">Ролики хранятся только на этом устройстве.</p>
  <h3>Перенос на другое устройство</h3>
  <div class="row"><button class="btn" data-d="exportJson" ${DL ? '' : 'disabled'}>Скачать файл проекта</button><button class="btn" data-d="importJson">Открыть файл .json</button></div>
  <p class="hint">${DL ? 'В файл попадут и картинки, и звуки проекта.' : 'Скачивание недоступно в этом окне.'}</p>`}`);
  requestAnimationFrame(tplPaint);
}
function tplOpen(tid, end) { // новый ролик из готового сценария
  const tp = TEMPLATES.find(x => x.id === tid); if (!tp) return; const own = LS.get('cs.song.' + tid);
  openProject(uid('pr'), mine(withSong(tp.make(end || 'nft'), tid))); toast(own ? 'Сценарий создан с вашим текстом' : 'Сценарий «' + tp.name + '» создан');
  if (!own && tid !== 'spamwar' && tid !== 'fresh' && P.silent && songItems().length > 1) songText();
  if (tid === 'nftown') giftDlg();
}
function projCopy(id) { const d = LS.get('cs.p.' + id); if (!d) return; d.name = (d.name || '') + ' (копия)'; openProject(uid('pr'), d); toast('Копия создана'); }
function projDel(id) { LS.del('cs.p.' + id); LS.set('cs.index', index().filter(x => x.id !== id)); if (id === pid) { const nx = index()[0]; nx ? openProject(nx.id) : openProject(uid('pr'), mine(demo())); } }
$('dlgBody').addEventListener('scroll', () => requestAnimationFrame(tplPaint)); dlg.addEventListener('scroll', () => requestAnimationFrame(tplPaint));
$('helpBtn').onclick = () => help(false);
$('projBtn').onclick = () => window.CATALOG ? CATALOG.home() : projects();
$('dlgBody').addEventListener('click', async e => {
  const pf = e.target.closest('[data-pf]'); if (pf) { pfRead(); const k = pf.dataset.pf, f = PF; facePick(f[k], k === 'avatar' ? ['builtin:covesms'] : [], () => { PF = f; profile(true); pick('_pf.' + k, 'image/*'); }, id => { PF = f; f[k] = id; profile(true); }); return; }
  const b = e.target.closest('[data-d]'); if (!b) return;
  const [a, arg] = b.dataset.d.split(/:(.*)/s);
  if (a === 'close') { closeDlg(); LS.set('cs.welcomed', 1); }
  else if (a === 'blank') { LS.set('cs.welcomed', 1); closeDlg(); openProject(uid('pr'), mine(blank())); }
  else if (a === 'new') { closeDlg(); openProject(uid('pr'), mine(blank())); toast('Новый проект'); }
  else if (a === 'gifts') pick('_gifts', 'image/*');
  else if (a === 'songSave') { const { L, T, same, extra } = songPlan(); closeDlg(); if (same || !T.length) return; change(() => sing(L, T)); if (P.tpl) LS.set('cs.song.' + P.tpl, L.map(lineOf)); toast(extra ? 'Лишние строки не вошли: карточек ' + L.length : 'Текст заменён'); }
  else if (a === 'ptab') { projects(arg); $('dlgBody').scrollTop = 0; }
  else if (a === 'ny') { NY.set(!NY.on); const b = $('nyOn'); if (b) b.checked = NY.on; }
  else if (a === 'tour') { closeDlg(); TOUR.start(tourApi); }
  else if (a === 'pfSave') pfSave();
  else if (a === 'toBot') sendToBot(b);
  else if (a === 'demo') { closeDlg(); openProject(uid('pr'), mine(demo())); }
  else if (a === 'tpl') { closeDlg(); tplOpen(...arg.split(':')); }
  else if (a === 'open') { closeDlg(); openProject(arg); }
  else if (a === 'copy') { closeDlg(); projCopy(arg); }
  else if (a === 'rm') {
    if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Точно?'; return; }
    projDel(arg);
    projects('mine');
  }
  else if (a === 'exportJson') exportJson(b);
  else if (a === 'importJson') { const f = $('file'); f.accept = '.json,application/json'; f.multiple = false; f.value = ''; pickPath = '_json'; f.click(); }
  else if (a === 'rec') exportVideo(arg === '720' ? 720 : 1080, arg === '1080x60' ? 60 : 30);
  else if (a === 'cancelRec') cancelExport();
  else if (a === 'tiktok') toTikTok(b);
  else if (a === 'save') saveVideo(b);
  else if (a === 'share') shareVideo();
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
    closeDlg(); openProject(uid('pr'), proj); toast('Проект открыт: ' + (proj.name || ''));
  } catch (er) { toast('Не удалось прочитать файл проекта'); }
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
  try { await DL.save({ filename: (P.name || 'проект') + '.json', data: JSON.stringify({ app: 'cove-chat-studio', project: P, media }) }); toast('Файл проекта сохранён'); }
  catch (er) { toast(er && er.code === 'declined' ? 'Сохранение отменено' : 'Не удалось сохранить файл'); }
  b.disabled = false; b.textContent = 'Скачать файл проекта';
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
function exportDlg() {
  stop();
  const exact = canExact(), can = exact || !!(window.MediaRecorder && HTMLCanvasElement.prototype.captureStream), share = canShareVideo();
  const done = `${lastVideo ? `<h2>Видео готово</h2><video src="${lastVideo.url}" controls playsinline></video>${lastVideo.info ? `<p class="hint">${esc(lastVideo.info)}</p>` : ''}<div class="row"><button class="btn pri" data-d="tiktok">Опубликовать в TikTok</button></div><p class="hint" id="ttHint">${canTikTokShare() ? 'Откроется список приложений — выберите TikTok, видео уже будет внутри.' : BOT && BOT.inTg ? 'Видео придёт в чат с ботом, под ним будет кнопка TikTok.' : 'Видео скачается, и откроется страница загрузки TikTok.'}</p>${BOT ? `<div class="row"><button class="btn" data-d="toBot">Отправить в чат с ботом</button></div>${BOT.inTg ? '<p class="hint">Видео придёт файлом, без потери качества.</p>' : ''}` : ''}<div class="row"${BOT && BOT.inTg ? ' hidden' : ''}>${share ? '<button class="btn" data-d="share">Сохранить / поделиться</button>' : ''}<button class="btn" data-d="save" ${DL ? '' : 'disabled'}>Скачать .${lastVideo.ext}</button></div>${share ? '<p class="hint">На iPhone: «Сохранить / поделиться» → «Сохранить видео» — ролик появится в «Фото», оттуда его можно выложить в TikTok.</p>' : ''}${DL || share ? '' : '<p class="hint">Скачивание недоступно в этом окне — откройте страницу на claude.ai в браузере.</p>'}` : ''}`;
  openDlg(`${done}<h2${lastVideo ? ' class="again"' : ''}>${lastVideo ? 'Собрать заново' : 'Скачать видео'}</h2>${exact ? `<p>Ролик ${fmt(PL.total)} соберётся кадр за кадром — ровно, без рывков и «телепортов» в TikTok и CapCut.</p>` : can ? `<p>Браузер устарел, поэтому ролик ${fmt(PL.total)} запишется в реальном времени в 720p — возможны рывки. Для ровного видео обновите iOS или откройте страницу в Chrome.</p>` : ''}<p class="hint">Формат: <b>${({ vertical: '9:16', tiktok: 'Кадр TikTok', wide: 'ПК 16:9', square: '1:1', portrait: '4:5', three: '3:4' })[fmtKey()]}</b> — ${exportSize(1080).join('×')}. Поменять можно в «Чат → Формат видео» или кнопками над превью.</p>
  ${BOT ? `<p class="hint" id="botNote">Готовый ролик сам придёт в чат с ботом.${(BOT.told = BOT.copy) ? ' Копию видит владелец студии.' : ''}</p>` : ''}
  <label class="chk">Без звука (только картинка)<input type="checkbox" id="silentChk" ${isSilent() ? 'checked' : ''}></label>
  ${!can ? '<p>Этот браузер не умеет записывать видео. Откройте страницу в Chrome или Safari.</p>' : exact ? `<div class="row"><button class="btn${lastVideo ? '' : ' pri'}" data-d="rec:1080">1080p · 30 к/с</button><button class="btn" data-d="rec:1080x60">1080p · 60 к/с</button><button class="btn" data-d="rec:720">720p · быстрее</button></div><p class="hint">Для TikTok лучше всего 1080p · 30 к/с. 60 к/с — плавнее, но файл больше и собирается дольше.</p>` : `<div class="row"><button class="btn pri" data-d="rec:720">Записать 720p</button></div><p class="hint">Не переключайте вкладку и не блокируйте экран, пока идёт запись.</p>`}
  <div class="row" style="margin-top:14px"><button class="btn" data-d="close">Закрыть</button></div>`);
}
$('expBtn').onclick = exportDlg;
// тема студии: тёмная по умолчанию, светлую можно включить кнопкой в шапке
function uiTheme(dark) {
  document.documentElement.classList.toggle('dark', dark);
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = dark ? '#0b0d10' : '#ffffff';
}
uiTheme(LS.get('cs.ui') !== 'light');
$('uiBtn').onclick = () => { const dark = !document.documentElement.classList.contains('dark'); LS.set('cs.ui', dark ? 'dark' : 'light'); uiTheme(dark); toast(dark ? 'Тёмная тема' : 'Светлая тема'); };
function setLastVideo(blob, ext, info) {
  if (lastVideo) URL.revokeObjectURL(lastVideo.url);
  const name = (P.name || 'ролик').replace(/[\\/:*?"<>|]/g, '').trim() || 'ролик';
  lastVideo = { blob, url: URL.createObjectURL(blob), ext, info, file: new File([blob], name + '.' + ext, { type: blob.type }) };
}
/* запасной путь для старых браузеров без VideoEncoder: запись в реальном времени */
function startExport(res, fps = 30) {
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
  if (!mime) { ec.remove(); toast('Браузер не поддерживает запись видео'); return; }
  let rec;
  try { rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: Math.min(res[0], res[1]) >= 1080 ? 16e6 : 8e6, audioBitsPerSecond: 192e3 }); } catch (e) { ec.remove(); toast('Не удалось начать запись'); return; }
  const chunks = [];
  rec.ondataavailable = ev => ev.data && ev.data.size && chunks.push(ev.data);
  const X = exporting = { rec, cv: ec, ctx: ectx, mime, chunks, cancelled: false, track, fps, fi: -1, last: 0, n: 0, raf: 0 };
  rec.onstop = () => {
    cancelAnimationFrame(X.raf); exporting = null; ec.remove(); audio();
    if (X.cancelled) { draw(); return; }
    const type = mime.split(';')[0], ext = type.includes('mp4') ? 'mp4' : 'webm';
    setLastVideo(new Blob(chunks, { type }), ext, `${ext.toUpperCase()} · ${res.join('×')} · запись в реальном времени`);
    chunks.length = 0;
    draw(); exportDlg(); toast('Видео готово');
  };
  openDlg(`<h2>Записываем видео</h2><p id="expLab">Подготовка…</p><div class="prog"><i id="expBar"></i></div><p class="hint">Браузер устарел, поэтому запись идёт в реальном времени. Не переключайте вкладку и не блокируйте экран.</p><div class="row"><button class="btn" data-d="cancelRec">Отменить</button></div>`);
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
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(X.cv, 0, 0, cv.width, cv.height); ctx.restore();
    const bar = $('expBar'); if (bar) bar.style.width = (t / PL.total * 100).toFixed(1) + '%';
    const lab = $('expLab'); if (lab) lab.textContent = 'Записываем… ' + fmt(t) + ' из ' + fmt(PL.total);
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
async function exportVideo(base = 1080, fps = 30) {
  if (!P.items.length) { toast('Сначала добавьте сообщения'); return; }
  if (exporting) return;
  if (!canExact()) { if (cold()) { toast('Загружаем подарок…'); await GIFTS.need(P); } startExport(exportSize(720), 30); return; } // старый браузер — запись в реальном времени
  const silent = isSilent();
  stop(); PL = C.plan(P);
  const X = exporting = { exact: true, cancelled: false, hid: false };
  const lab = s => { const el = $('expLab'); if (el) el.textContent = s; };
  const onVis = () => { if (document.hidden) X.hid = true; }; document.addEventListener('visibilitychange', onVis);
  openDlg(`<h2>Собираем видео</h2><p id="expLab">Подготовка…</p><div class="prog"><i id="expBar"></i></div><p class="hint">Каждый кадр рисуется отдельно — видео будет ровным даже на слабом телефоне. Не закрывайте вкладку и не блокируйте экран.</p><div class="row"><button class="btn" data-d="cancelRec">Отменить</button></div>`);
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
        if (!document.hidden) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(ec, 0, 0, cv.width, cv.height); ctx.restore(); clockUi(); }
        const bar = $('expBar'); if (bar) bar.style.width = ((i + 1) / N * 100).toFixed(1) + '%';
        const left = (now - t0) / 1000 / (i + 1) * (N - i - 1);
        lab(`Кадр ${i + 1} из ${N}` + (i > 15 ? ` · осталось ~${Math.max(1, Math.round(left))} с` : ''));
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
  exporting = null; if (window.GIFTS) GIFTS.exact = false; t = 0; draw();
  if (X.cancelled) { closeDlg(); toast('Запись отменена'); return; }
  if (fail) { failDlg(base, fps, fail, X.hid); return; }
  setLastVideo(blob, ext, info); blob = null;
  exportDlg(); toast('Видео готово');
  if (BOT && BOT.inTg) { const b = document.querySelector('[data-d=toBot]'); if (b) sendToBot(b); } // внутри Telegram ролик сразу уходит в чат
}
function failDlg(base, fps, e, hid) {
  const why = String((e && (e.message || e.name)) || e || '').slice(0, 160);
  openDlg(`<h2>Видео не собралось</h2><p>${hid ? 'Похоже, вкладку свернули или экран заблокировался — браузер остановил сборку.' : 'Что-то пошло не так при сборке видео.'} Попробуйте ещё раз${base > 720 ? ', а если снова не выйдет — выберите 720p' : ''}.</p>${why ? `<p class="hint">Причина: ${esc(why)}</p>` : ''}
  <div class="row"><button class="btn pri" data-d="rec:${base > 720 ? (fps > 30 ? '1080x60' : '1080') : '720'}">Повторить</button>${base > 720 ? '<button class="btn" data-d="rec:720">Собрать в 720p</button>' : ''}<button class="btn" data-d="close">Закрыть</button></div>`);
}
function finishExport() { if (exporting && exporting.rec.state !== 'inactive') setTimeout(() => exporting && exporting.rec.state !== 'inactive' && exporting.rec.stop(), 300); }
function cancelExport() { if (!exporting) return; exporting.cancelled = true; if (exporting.exact) return; cancelAnimationFrame(exporting.raf); stop(); exporting.rec.stop(); closeDlg(); toast('Запись отменена'); }
async function sendToBot(b) {
  if (!lastVideo || !BOT) return false;
  let ok = false;
  if (lastVideo.blob.size > BOT.max) { toast('Файл больше 49 МБ: соберите в 720p'); return false; }
  b.disabled = true; b.textContent = 'Отправляем…';
  try { await BOT.send(lastVideo.file); toast('Видео отправлено в чат с ботом'); b.textContent = 'Отправлено'; lastVideo.sent = ok = true; }
  catch (er) { toast(er.message || 'Не удалось отправить'); b.textContent = 'Отправить ещё раз'; }
  b.disabled = false; return ok;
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
let kbT = 0;
function fitKb() {
  const app = $('app'), el = document.activeElement;
  const field = el && (el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || (el.tagName === 'INPUT' && !['range', 'checkbox', 'radio', 'color', 'file'].includes(el.type)));
  const kb = !!(VV && mob() && field && app.contains(el) && VV.height < innerHeight - 120);
  const mode = !kb ? '' : el.id === 'cmp' ? 'cmp' : el.id === 'pname' ? 'h' : 'f';
  if ((app.dataset.kb || '') !== mode) { if (mode) app.dataset.kb = mode; else delete app.dataset.kb; }
  app.style.height = kb ? Math.round(VV.height) + 'px' : '';
  app.style.transform = kb && VV.offsetTop > 0 ? `translateY(${Math.round(VV.offsetTop)}px)` : '';
  if (kb && mode === 'f') requestAnimationFrame(() => el.scrollIntoView({ block: 'nearest' }));
}
const fitKbSoon = () => { clearTimeout(kbT); kbT = setTimeout(fitKb, 60); };
if (VV) { VV.addEventListener('resize', fitKbSoon); VV.addEventListener('scroll', fitKbSoon); }
document.addEventListener('focusin', fitKbSoon);
document.addEventListener('focusout', fitKbSoon);
/* нижний лист: потянуть за верх вниз — закрыть */
dlg.addEventListener('pointerdown', e => {
  if (!mob() || exporting || e.pointerType === 'mouse') return;
  const r = dlg.getBoundingClientRect(); if (e.clientY - r.top > 40) return;
  const y0 = e.clientY; let dy = 0;
  dlg.classList.add('drag');
  const mv = ev => { dy = Math.max(0, ev.clientY - y0); dlg.style.transform = `translateY(${dy}px)`; };
  const up = () => {
    removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
    dlg.classList.remove('drag'); dlg.style.transform = '';
    if (dy > 90) closeDlg();
  };
  addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
});

/* ---------- прочее ---------- */
let toastT = 0;
function toast(s) { const el = $('toast'); el.textContent = s; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2200); }
document.addEventListener('visibilitychange', () => { if (document.hidden && exporting) toast('Вкладка скрыта — запись может прерваться'); });

const ro = new ResizeObserver(() => sizeCanvas()); ro.observe($('cwrap'));
const ro2 = new ResizeObserver(() => P && renderTl()); ro2.observe($('tscroll'));

/* ---------- чем пользуются другие файлы студии (catalog.js) ---------- */
window.APP = {
  swap: null, // id сообщения, у которого витрина меняет подарок
  $, esc, uid, ico, plural, fmt, mob, LS, C, M, toast, tap: () => window.COVE_BOT?.tap?.(),
  get P() { return P; }, get PL() { return PL || (PL = C.plan(P)); }, get pid() { return pid; }, get t() { return t; }, get playing() { return playing; },
  change, draw, cur, select, seek, play, stop, pane, add: addItem, // add(вид, поля, остаться на месте) → новый элемент
  hero: () => heroOf(P), nick: () => nickOf(P), person: pp, me: meP, avatar: avHtml,
  TEMPLATES, SONGS, thumb: tplPic, tpl: tplOpen, fix, mine, blank,
  projects: { list: index, load: id => LS.get('cs.p.' + id), open: openProject, fresh: p => openProject(uid('pr'), mine(p || blank())), copy: projCopy, remove: projDel },
  dlg: openDlg, closeDlg, profile, help, exportDlg, pick, giftPics: giftDlg, tour: () => window.TOUR && TOUR.start(tourApi), theme: uiTheme
};
async function boot(hot) {
  // файлы
  const recs = await Promise.race([dbDo('readonly', s => s.getAll()), new Promise(r => setTimeout(() => r([]), 3000))]) || [];
  recs.forEach(mediaFromRec); await Promise.race([giftTpls, sleep(2500)]);
  try { await Promise.all(['400', '500', '600', '700', '800'].map(w => document.fonts.load(w + ' 20px Inter'))); document.fonts.addEventListener('loadingdone', () => { PL = null; draw(); }); } catch (e) { }
  if (hot && hot.P) { pid = hot.pid || uid('pr'); P = hot.P; fix(P); sel = hot.sel; t = hot.t || 0; save(true); all(); }
  else {
    const last = LS.get('cs.last');
    if (!LS.get('cs.demo7') && !(last && LS.get('cs.p.' + last))) { LS.set('cs.demo7', 1); const p = TEMPLATES[0].make('nft'); p.chat.instant = true; openProject(uid('pr'), mine(p)); }
    else if (last && LS.get('cs.p.' + last)) openProject(last);
    else openProject(uid('pr'), mine(demo()));
  }
  pane($('app').dataset.pane);
  sizeCanvas();
  if (window.CATALOG && !(hot && hot.P)) { await Promise.race([window.GIFTS?.ready, new Promise(r => setTimeout(r, 900))]); CATALOG.start(); }
  if (!LS.get('cs.welcomed') && !(hot && hot.P)) window.TOUR ? TOUR.welcome(tourApi) : help(true);
  try { DL = await (window.claude && window.claude.use ? window.claude.use('downloads') : null); } catch (e) { DL = null; }
  // на обычном сайте (не в Claude) — скачивание через ссылку браузера
  if (!DL) DL = { async save({ filename, data }) { const blob = data instanceof Blob ? data : new Blob([data], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); } };
}
try { window.claude?.hot?.snapshot?.(() => ({ P, pid, sel, t })); } catch (e) { }
const hotReady = window.claude?.hot?.ready;
if (hotReady) { try { window.claude.hot.ready(d => boot(d)); } catch (e) { boot(null); } } else boot(window.claude?.hot?.data || null);
dlg.addEventListener('change', e => { if (e.target.id === 'silentChk') { LS.set('cs.silent', e.target.checked); P.silent = e.target.checked; save(); toast(e.target.checked ? 'Видео запишется без звука' : 'Видео запишется со звуком'); } });
}
