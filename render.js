/* © 2026 Cove (@covesms). Все права защищены: код и дизайн студии нельзя копировать без разрешения автора. All rights reserved, see LICENSE. */
/* Рендер чата на холсте: всё рисуется как функция от времени t, поэтому превью и экспорт совпадают. */
(function () {
  const FONT = '-apple-system, "SF Pro Text", Inter, "Segoe UI", Roboto, sans-serif';

  // soft — мягкие темы: цельный цвет, плоские плашки; фон 'm' — градиент с двумя цветными пятнами
  const THEMES = {
    deep: { banner: '#0f1c33', soft: 1, gloss: 0, n: 'Глубина', wall: ['m', '#0b1830', '#060b18', '#173a6b', '#2a1f5c'], other: '#13233c', me: '#2f6bb0', ink: '#fff', oTime: '#6f86a6', mTime: '#b9d6f7', link: '#7dbcff', tick: '#cfe6ff', glass: 'rgba(8,18,36,0.86)', gLine: 'rgba(130,175,235,0.22)', gInk: '#ffffff', gSub: '#6fb0ff', status: '#fff', pill: 'rgba(7,16,33,0.86)', pillInk: '#fff', accent: '#4a9dff', inputInk: '#7f93b0', quote: '#7dbcff' },
    mandarin: { soft: 1, gloss: 0, n: 'Мандарин', wall: ['m', '#f9b571', '#c4633b', '#ffd79a', '#a9472f'], other: '#fff', me: '#fff1d2', ink: '#2a160a', oTime: '#a3907f', mTime: '#a97b45', link: '#b5521b', tick: '#b5521b', glass: '#fde8cb', gLine: 'rgba(255,255,255,0.35)', gInk: '#2b1608', gSub: '#91491a', status: '#2b1608', pill: 'rgba(132,64,26,0.86)', pillInk: '#fff', accent: '#d9650f', inputInk: '#a7774f', quote: '#b5521b' },
    lavender: { soft: 1, gloss: 0, n: 'Лаванда', wall: ['m', '#c3b2f7', '#7057c6', '#e6d3ff', '#5742ad'], other: '#fff', me: '#ebe1ff', ink: '#1c1433', oTime: '#968fa8', mTime: '#8a76c4', link: '#6440c9', tick: '#6440c9', glass: '#eee7ff', gLine: 'rgba(255,255,255,0.35)', gInk: '#21163f', gSub: '#6b51b8', status: '#21163f', pill: 'rgba(66,44,128,0.8)', pillInk: '#fff', accent: '#7a52e0', inputInk: '#8a7bb5', quote: '#6440c9' },
    neon: { soft: 1, gloss: 0, n: 'Неон', wall: ['m', '#7a3cf0', '#4a35f5', '#e61be0', '#5b2bff'], other: '#fff', me: '#2b1a9c', ink: '#1c1433', oTime: '#968fa8', mTime: '#d3ccff', meInk: '#ffffff', link: '#6440c9', tick: '#e4deff', glass: '#f3dcff', gLine: 'rgba(255,255,255,0.35)', gInk: '#21163f', gSub: '#6b51b8', status: '#21163f', pill: 'rgba(66,44,128,0.8)', pillInk: '#fff', accent: '#7a52e0', inputInk: '#8a7bb5', quote: '#6440c9' },
    clouds: { soft: 1, gloss: 0, n: 'Облака', wall: ['m', '#7fb4f5', '#8f86ee', '#6fd3f5', '#d987e6'], other: '#fff', me: '#e6f3ff', ink: '#1c1433', oTime: '#968fa8', mTime: '#7b98bd', link: '#2f6fd0', tick: '#2f6fd0', glass: '#ebe9ff', gLine: 'rgba(255,255,255,0.35)', gInk: '#21163f', gSub: '#4a64b0', status: '#21163f', pill: 'rgba(44,72,150,0.75)', pillInk: '#fff', accent: '#2f7df0', inputInk: '#8a7bb5', quote: '#2f6fd0' },
    mint: { soft: 1, gloss: 0, n: 'Мята', wall: ['m', '#9be3c8', '#2f8a78', '#d3f7dc', '#1f6d68'], other: '#fff', me: '#dcfbe6', ink: '#0c261f', oTime: '#8a9e97', mTime: '#5aa384', link: '#12805f', tick: '#12805f', glass: '#e2f8ee', gLine: 'rgba(255,255,255,0.35)', gInk: '#0d2b23', gSub: '#2c7d64', status: '#0d2b23', pill: 'rgba(18,84,70,0.8)', pillInk: '#fff', accent: '#12a37a', inputInk: '#6b9a89', quote: '#12805f' },
    sunset: { soft: 1, gloss: 0, n: 'Закат', wall: ['m', '#ffa58f', '#8a4cc0', '#ffd0a1', '#d14e8e'], other: '#fff', me: '#ffe2ec', ink: '#2b1022', oTime: '#a78f9c', mTime: '#c0759a', link: '#b52f78', tick: '#b52f78', glass: '#ffe9e6', gLine: 'rgba(255,255,255,0.35)', gInk: '#34122a', gSub: '#a63d74', status: '#34122a', pill: 'rgba(104,36,96,0.78)', pillInk: '#fff', accent: '#e0457f', inputInk: '#b0788e', quote: '#b52f78' },
    ice: { soft: 1, gloss: 0, n: 'Иней', wall: ['m', '#b7e0fb', '#4678bf', '#eef9ff', '#2f5fa6'], other: '#fff', me: '#d9eeff', ink: '#0c1f35', oTime: '#8b9bab', mTime: '#6493bf', link: '#1f6fc2', tick: '#1f6fc2', glass: '#e6f4ff', gLine: 'rgba(255,255,255,0.35)', gInk: '#0f2742', gSub: '#3a74ad', status: '#0f2742', pill: 'rgba(28,70,122,0.78)', pillInk: '#fff', accent: '#2380e0', inputInk: '#6f93b4', quote: '#1f6fc2' },
    aurora: { banner: '#17303a', soft: 1, gloss: 0, n: 'Сияние', wall: ['m', '#12343f', '#0f1330', '#1c9a84', '#5a3fb8'], other: '#17303a', me: '#1b7566', ink: '#fff', oTime: '#83a3a8', mTime: '#a5dccf', link: '#6fe3c8', tick: '#6fe3c8', glass: '#13262f', gLine: 'rgba(255,255,255,0.08)', gInk: '#ffffff', gSub: '#74cdb9', status: '#ffffff', pill: 'rgba(12,30,40,0.82)', pillInk: '#fff', accent: '#1fae90', inputInk: '#7f9ca3', quote: '#6fe3c8' },
    glass: { n: 'Серое стекло', wall: ['r', '#a3a3a3', '#555', '#1f1f1f'], other: '#fff', me: '#e4f5fc', ink: '#000', oTime: '#8e8e93', mTime: '#8e8e93', link: '#2a5bb5', tick: '#5a8fd8', glass: 'rgba(235,235,235,0.72)', gLine: 'rgba(255,255,255,0.85)', gInk: '#000', gSub: '#6d6d72', status: '#000', pill: 'rgba(25,25,25,0.6)', pillInk: '#fff', accent: '#2f8cf2', inputInk: '#8e8e93', quote: '#2f8cf2' },
    classic: { n: 'Классика', wall: ['l', '#8fb9df', '#cfe3d0'], other: '#fff', me: '#e3fdd1', ink: '#000', oTime: '#a0a6ad', mTime: '#5fae57', link: '#2481cc', tick: '#4fae4e', glass: 'rgba(255,255,255,0.82)', gLine: 'rgba(255,255,255,0.95)', gInk: '#000', gSub: '#7d8790', status: '#000', pill: 'rgba(60,100,130,0.45)', pillInk: '#fff', accent: '#2481cc', inputInk: '#9aa1a8', quote: '#2481cc' },
    night: { banner: '#1a2533', gloss: 0.04, n: 'Ночь', wall: ['l', '#0e1a26', '#1d2b3a'], other: '#1f2c3a', me: '#2b5278', ink: '#fff', oTime: '#7f91a4', mTime: '#8cb3d9', link: '#6ab3f3', tick: '#6ab3f3', glass: 'rgba(30,40,52,0.78)', gLine: 'rgba(255,255,255,0.14)', gInk: '#fff', gSub: '#8a9bb0', status: '#fff', pill: 'rgba(0,0,0,0.4)', pillInk: '#fff', accent: '#5eb5f7', inputInk: '#7f91a4', quote: '#6ab3f3' },
    black: { banner: '#1c1c1f', gloss: 0.04, n: 'Чёрный', wall: ['l', '#000', '#101012'], other: '#232326', me: '#3478f6', ink: '#fff', oTime: '#8d8d93', mTime: '#cfe0ff', link: '#62a8ff', tick: '#fff', glass: 'rgba(40,40,44,0.8)', gLine: 'rgba(255,255,255,0.12)', gInk: '#fff', gSub: '#8d8d93', status: '#fff', pill: 'rgba(60,60,64,0.7)', pillInk: '#fff', accent: '#3478f6', inputInk: '#8d8d93', quote: '#62a8ff' },
    midnight: { banner: '#121a2b', gloss: 0, n: 'Полночь', wall: ['r', '#1c2c4a', '#111b31', '#070b16'], other: '#1b2536', me: '#2b5592', ink: '#fff', oTime: '#7d8aa3', mTime: '#a9c6ee', link: '#6cb2ff', tick: '#8cc2ff', glass: 'rgba(14,20,34,0.92)', gLine: 'rgba(255,255,255,0.13)', gInk: '#fff', gSub: '#5ea6ff', status: '#fff', pill: 'rgba(22,30,48,0.82)', pillInk: '#fff', accent: '#4f9bff', inputInk: '#7d8aa3', quote: '#6cb2ff' },
    peach: { n: 'Персик', wall: ['l', '#f7d9c4', '#eea58f'], other: '#fff', me: '#fff1e6', ink: '#1d1d1f', oTime: '#a08f86', mTime: '#c9805f', link: '#d1542f', tick: '#d1542f', glass: 'rgba(255,248,242,0.78)', gLine: 'rgba(255,255,255,0.95)', gInk: '#1d1d1f', gSub: '#8c7b72', status: '#1d1d1f', pill: 'rgba(120,60,40,0.45)', pillInk: '#fff', accent: '#e8643d', inputInk: '#a08f86', quote: '#e8643d' },
  };

  // чем заменить тему, которой в этой студии нет: старые ролики и готовые сценарии на неё ссылаются
  const LIKE = { pink: 'opal', sun: 'mandarin', meadow: 'classic', winter: 'classic', dusk: 'sunset', love: 'black', cosmos: 'black', snowfall: 'black', frost: 'ice', iceberg: 'ice', noir: 'black', gold: 'black', sky: 'clouds', lilac: 'lavender', orange: 'mandarin', silver: 'glass', lemon: 'peach', berry: 'sunset', eve: 'deep', air: 'clouds', azure: 'sapphire', fuchsia: 'cherry', grape: 'amethyst', ultra: 'amethyst', dawn: 'powder', iris: 'toneViolet', haze: 'morning', magenta: 'tonePink' };
  const themeOf = id => THEMES[id] ? id : LIKE[id] || id;
  const mk = (from, o) => Object.assign({}, THEMES[from], o);
  THEMES.electric = mk('deep', { n: 'Электрик', wall: ['m', '#0a6cff', '#0a22e0', '#12b4ff', '#1410c8'], glass: 'rgba(6,26,120,0.72)', pill: 'rgba(4,18,96,0.72)', gLine: 'rgba(150,200,255,0.28)', gSub: '#8fd0ff', inputInk: '#9cc4ff', other: '#0b2a9c', me: '#3f8dff' });
  THEMES.candy = mk('clouds', { n: 'Леденец', wall: ['m', '#5b8cff', '#c06cff', '#45c4ff', '#d98bff'] });
  THEMES.opal = mk('clouds', { n: 'Опал', wall: ['m', '#a9b6f2', '#e3a3dc', '#8fdcea', '#f0b4d8'], pill: 'rgba(70,80,150,0.62)' });
  THEMES.paper = mk('clouds', { n: 'Белый', wall: ['l', '#ffffff', '#e8ebf2'], glass: 'rgba(255,255,255,0.94)', gLine: 'rgba(0,0,0,0.07)', gInk: '#15171c', gSub: '#80858f', status: '#15171c', pill: 'rgba(96,102,116,0.82)', me: '#3a3e49', meInk: '#ffffff', mTime: '#c3c8d3', tick: '#dfe5f0', inputInk: '#8b909b' });
  const ROSE = mk('clouds', { n: 'Розовый', gloss: 0, wall: ['l', '#f3c5f1', '#f3c5f1'], other: '#ffffff', me: '#fbe6f3', meInk: '#17121a', ink: '#17121a', oTime: '#a99fab', mTime: '#b98fb0', link: '#d63d98', tick: '#d63d98', accent: '#df459f', quote: '#d63d98', glass: '#ffffff', gLine: 'rgba(120,40,110,0.06)', gInk: '#17121a', gSub: '#d63d98', status: '#17121a', pill: 'rgba(196,146,201,0.88)', pillInk: '#ffffff', inputInk: '#8d8790' }); // основа всех светлых тем: нужна и там, где самой темы «Розовый» нет
  /* own */ // темы хозяина: в студию бота они не попадают, build.mjs вырезает всё между этими метками
  THEMES.pink = ROSE;

  // темы из наших роликов: pat и snow ставятся вместе с темой
  THEMES.sun = mk('pink', { n: 'Солнечный', wall: ['l', '#ffd54a', '#ffbf1f'], pat: 'rings', me: '#fff4cf', meInk: '#2a1c02', ink: '#2a1c02', gInk: '#2a1c02', status: '#2a1c02', accent: '#b56a00', link: '#b56a00', tick: '#b56a00', quote: '#b56a00', gSub: '#a86400', mTime: '#a9853a', glass: '#fff6da', gLine: 'rgba(120,80,0,0.08)', pill: 'rgba(122,78,8,0.86)', inputInk: '#a08445' });
  THEMES.meadow = mk('classic', { n: 'Зелёный чат', soft: 1, gloss: 0, wall: ['g', '#cfd08a', '#84b488', '#b4cc8c', '#a4d0a2'], pat: 'doodle', me: '#e4ffcd', glass: 'rgba(224,240,196,0.8)', gLine: 'rgba(255,255,255,0.4)', gInk: '#15200d', status: '#15200d', gSub: '#1c6a94', pill: 'rgba(84,126,50,0.74)', inputInk: '#54745a', accent: '#3f9a3c', frost: 'rgba(94,142,44,0.62)' });
  THEMES.winter = mk('classic', { n: 'Зимний чат', soft: 1, gloss: 0, wall: ['g', '#e8eaed', '#d6dfe3', '#dfe5e0', '#cbd2d8'], pat: 'lace', snow: 1, me: '#e2f0f3', glass: 'rgba(244,247,248,0.86)', gLine: 'rgba(255,255,255,0.5)', gInk: '#17212b', status: '#17212b', gSub: '#456a75', pill: 'rgba(100,112,117,0.8)', inputInk: '#6d767c' });
  THEMES.dusk = mk('sunset', { n: 'Розовый закат', wall: ['g', '#ffae84', '#e052b4', '#7a5fd0', '#9c2fb8'], me: '#e4ffcd', meInk: '#0f1a0a', mTime: '#5fae57', tick: '#4fae4e', gSub: '#2f7fd6', accent: '#2f7fd6', glass: 'rgba(255,226,244,0.74)', pill: 'rgba(140,40,116,0.62)', inputInk: '#7d6292' });
  THEMES.love = mk('black', { n: 'Сердца', wall: ['l', '#3a3a3d', '#2a2a2c'], pat: 'rings', pill: 'rgba(38,38,40,0.94)' });
  THEMES.cosmos = mk('black', { n: 'Космос', wall: ['l', '#000', '#000'], pat: 'space' });
  THEMES.snowfall = mk('black', { n: 'Снегопад', wall: ['l', '#05070b', '#111823'], pat: 'snow', snow: 1 });
  THEMES.frost = mk('ice', { n: 'Лёд', wall: ['m', '#8ccbf0', '#1f6aa8', '#e2f6ff', '#17507f'], pat: 'snow', me: '#d3efff', accent: '#1b7fc4', pill: 'rgba(12,58,98,0.8)' });
  THEMES.iceberg = mk('ice', { n: 'Ледяной', wall: ['i', '#8fd4ea', '#4fa9d4', '#2c80b6', '#17598f'], me: '#d6efff', ink: '#0a2238', gInk: '#0a2238', status: '#0a2238', oTime: '#5f778b', mTime: '#3f6c90', gSub: '#155f9b', link: '#1261a8', tick: '#1261a8', accent: '#1163ad', quote: '#1261a8', glass: 'rgba(232,247,255,0.88)', gLine: 'rgba(255,255,255,0.7)', pill: 'rgba(12,64,108,0.8)', inputInk: '#44657d' });
  THEMES.noir = mk('black', { n: 'Чёрно-белый', wall: ['n', '#0b0b0b', '#f4f2ee'], banner: '#1a1a19', soft: 1, gloss: 0, me: '#2b2b2a', meInk: '#ffffff', mTime: '#b5b4b2', other: '#f3f2ef', ink: '#121211', oTime: '#676665', link: '#6a6968', tick: '#999896', accent: '#8a8987', quote: '#6a6968', glass: 'rgba(16,16,16,0.92)', gLine: 'rgba(255,255,255,0.16)', gInk: '#ffffff', gSub: '#bab9b7', status: '#ffffff', pill: 'rgba(20,20,20,0.88)', pillInk: '#ffffff', inputInk: '#b1b0ae' });
  THEMES.berry = mk('sunset', { n: 'Ягодный', wall: ['g', '#ee93c6', '#5c48b8', '#e58ccb', '#6b52c2'], pat: 'doodle', me: '#fbeafc', meInk: '#1c1020', mTime: '#a877b0', tick: '#a05cc0', frost: 'rgba(92,30,122,0.38)' });
  THEMES.eve = mk('deep', { n: 'Зимняя ночь', wall: ['g', '#3b3f9e', '#151b4d', '#7a4bb5', '#1d2a72'], pat: 'snow', other: '#272c66', me: '#6a55d8', ink: '#fff', meInk: '#fff', oTime: '#9aa0d6', mTime: '#d6ceff', tick: '#d6ceff', accent: '#a9b4ff', gSub: '#a9b4ff', glass: 'rgba(26,30,82,0.72)', gLine: 'rgba(190,196,255,0.22)', pill: 'rgba(24,26,74,0.72)', inputInk: '#a6abda', frost: 'rgba(24,26,74,0.5)' });
  THEMES.gold = mk('black', { n: 'Золото', wall: ['m', '#2a1d07', '#0b0803', '#6b4a12', '#1c1204'], other: '#2b2110', me: '#b98a2c', meInk: '#1b1202', mTime: '#5b420f', tick: '#3b2a06', link: '#f1c65c', accent: '#dba93a', gSub: '#d8b461', glass: 'rgba(30,22,9,0.86)', gLine: 'rgba(240,200,110,0.2)', pill: 'rgba(66,48,16,0.82)', quote: '#f1c65c', banner: '#2b2110' });
  const flat = (n, wall, ac, pill, ink) => mk('pink', { n, wall: ['l', wall, wall], me: ink[1], meInk: ink[0], ink: ink[0], gInk: ink[0], status: ink[0], accent: ac, link: ac, tick: ac, quote: ac, gSub: ac, mTime: ink[2], pill });
  THEMES.sky = Object.assign(flat('Голубой', '#bfe0fa', '#1f7fd0', 'rgba(96,150,196,0.88)', ['#0f1b26', '#e6f4ff', '#6d9cc2']), { frost: 'rgba(46,112,172,0.68)' });
  THEMES.air = mk('sky', { n: 'Небо', soft: 1, wall: ['g', '#a6e0f2', '#58aee2', '#8fd3ee', '#74c0ea'], pat: 'doodle', glass: 'rgba(52,122,152,0.62)', gLine: 'rgba(255,255,255,0.3)', gInk: '#fff', gSub: '#e6f6fd', status: '#fff', inputInk: '#e6f6fd', pill: 'rgba(38,98,126,0.8)', frost: 'rgba(20,84,114,0.5)' });
  THEMES.lilac = Object.assign(flat('Сиреневый', '#d3c6f7', '#7a4fe0', 'rgba(136,118,196,0.88)', ['#17122a', '#efe9ff', '#9483c4']), { frost: 'rgba(104,82,168,0.7)' });
  THEMES.orange = mk('mandarin', { n: 'Апельсин', wall: ['l', '#efa662', '#dc8f49'], glass: '#fdebcd', pill: 'rgba(140,84,40,0.8)' });
  THEMES.silver = mk('pink', { n: 'Серебро', wall: ['m', '#b4b4b7', '#8f8f93', '#d2d2d5', '#7f7f84'], me: '#26262a', meInk: '#fff', mTime: '#b6b6bb', tick: '#e2e2e6', accent: '#3a3a3f', link: '#3a3a3f', quote: '#3a3a3f', gSub: '#7a7a80', glass: 'rgba(236,236,239,0.92)', gLine: 'rgba(255,255,255,0.5)', pill: 'rgba(98,98,103,0.85)', inputInk: '#6d6d73' });
  THEMES.lemon = flat('Лимонный', '#fbe9a4', '#b57a00', 'rgba(180,146,58,0.88)', ['#211a06', '#fff7da', '#b39a4c']);
  /* /own */

  /* Цветные темы: по одной на каждый цвет. deepHue — насыщенные тёмные, paleHue — светлые; frost — тон матовых карточек */
  const deepHue = (n, wall, other, me, acc, low, pat) => mk('deep', { n, wall: ['g', ...wall], pat, other, me, ink: '#fff', meInk: '#fff', oTime: 'rgba(255,255,255,0.55)', mTime: 'rgba(255,255,255,0.72)', tick: 'rgba(255,255,255,0.85)', accent: acc, link: acc, quote: acc, gSub: acc, gInk: '#fff', status: '#fff', inputInk: 'rgba(255,255,255,0.62)', glass: `rgba(${low},0.66)`, gLine: 'rgba(255,255,255,0.18)', pill: `rgba(${low},0.74)`, frost: `rgba(${low},0.46)`, banner: other });
  const paleHue = (n, wall, me, ink, acc, mid, pat) => Object.assign({}, ROSE, { n, wall: ['g', ...wall], pat, other: '#fff', me, meInk: ink, ink, gInk: ink, status: ink, accent: acc, link: acc, tick: acc, quote: acc, gSub: acc, mTime: acc, glass: 'rgba(255,255,255,0.82)', gLine: 'rgba(255,255,255,0.7)', inputInk: `rgb(${mid})`, pill: `rgba(${mid},0.86)`, frost: `rgba(${mid},0.62)` });
  THEMES.sapphire = deepHue('Сапфир', ['#3f86f0', '#0e2468', '#2f6fe0', '#16358c'], '#18347a', '#3f7dff', '#a9cbff', '10,26,84', 'doodle');
  /* own */ THEMES.azure = Object.assign(deepHue('Лазурь', ['#0a62f4', '#2ad2f0', '#0a8cf6', '#0b3cf0'], '#0a3566', '#4d7496', '#bfeaff', '6,48,86', ''), { frost: 'rgba(8,58,92,0.72)', pill: 'rgba(8,52,86,0.72)', glass: 'rgba(10,70,110,0.6)' }); /* /own */
  THEMES.emerald = deepHue('Изумруд', ['#2fb588', '#06392f', '#1f9d74', '#0a5344'], '#0d4a3e', '#1ea679', '#a6f0d2', '4,48,38', 'doodle');
  THEMES.ruby = deepHue('Рубин', ['#e2506a', '#4d0a22', '#c9334f', '#7a1536'], '#5e1430', '#dd4562', '#ffc0cb', '70,8,30', 'hearts');
  THEMES.amethyst = deepHue('Аметист', ['#a566f0', '#2a1163', '#8347dc', '#43208f'], '#3b1f7d', '#9560f4', '#dcc4ff', '38,16,92', 'stars');
  THEMES.amber = deepHue('Янтарь', ['#f5ad48', '#7d3409', '#e88f2c', '#a65212'], '#74370b', '#e58d22', '#ffe2ae', '92,38,4', 'doodle');
  THEMES.lagoon = deepHue('Бирюза', ['#3fcfca', '#07454f', '#22b0b4', '#0c6470'], '#0c525c', '#16a3aa', '#b6f5f0', '4,60,68', 'doodle');
  THEMES.cherry = deepHue('Вишня', ['#d63d7c', '#2f0722', '#b0235f', '#5c1040'], '#4e1037', '#cf3673', '#ffbdd8', '52,6,36', 'rings');
  THEMES.cocoa = deepHue('Какао', ['#b07f58', '#2c1911', '#8f6040', '#4a2c1d'], '#44291b', '#a8734b', '#f2d3b5', '48,28,18', 'doodle');
  /* own */ THEMES.fuchsia = deepHue('Фуксия', ['#c914d6', '#0d000f', '#9a0bab', '#2c0433'], '#2a1030', '#b13cc4', '#f3b6ff', '28,4,34', ''); /* /own */
  /* own */ THEMES.grape = Object.assign(deepHue('Виноград', ['#8a4bff', '#4a1fc4', '#7a35f2', '#5a27d6'], '#1b1230', '#a83a8e', '#d9c4ff', '30,12,82', 'doodle'), { frost: 'rgba(40,14,120,0.5)', send: '#c2459f' }); /* /own */
  // фоны роликов: персик в сирень, ровная сирень, светлый голубой, яркий розовый
  /* own */ THEMES.ultra = Object.assign(deepHue('Ультра', ['#8557f2', '#7a4ce8', '#8154ee', '#774ae6'], '#1b1230', '#a83a8e', '#d9c4ff', '30,12,82', 'doodle'), { frost: 'rgba(76,44,150,0.6)', send: '#c2459f' }); /* /own */
  /* own */ THEMES.dawn = Object.assign(paleHue('Персик и сирень', ['#f3bd97', '#c98fd8', '#e5a2c6', '#b781d2'], '#f3e2ff', '#23122e', '#8a3fb4', '150,86,156', 'doodle'), { frost: 'rgba(146,74,152,0.72)', pill: 'rgba(146,78,152,0.82)', glass: 'rgba(253,233,247,0.86)' }); /* /own */
  /* own */ THEMES.iris = Object.assign(paleHue('Ирис', ['#b7a2ff', '#9f86f6', '#ab96fb', '#9a80f2'], '#f0eaff', '#1c1238', '#6a45e0', '104,78,196', ''), { frost: 'rgba(84,54,176,0.6)', pill: 'rgba(112,84,206,0.82)', glass: 'rgba(243,238,255,0.88)' }); /* /own */
  /* own */ THEMES.haze = Object.assign(paleHue('Светлый голубой', ['#dfeaf5', '#c2d2e4', '#d5e2f0', '#b9cbdf'], '#dcf9b9', '#0f1a22', '#2a83d6', '118,138,158', 'doodle'), { mTime: '#58a64c', tick: '#4ea945', meInk: '#0c1608', send: '#1c86ee', glass: 'rgba(240,245,250,0.86)', pill: 'rgba(124,143,162,0.86)' }); /* /own */
  /* own */ THEMES.magenta = Object.assign(paleHue('Маджента', ['#ff78fb', '#f457f2', '#fb68f8', '#ee4bee'], '#a546f2', '#24082a', '#b02fd0', '176,60,190', ''), { meInk: '#fff', mTime: '#e6c8ff', tick: '#f3e3ff', send: '#d24fe6', frost: 'rgba(150,38,172,0.6)', pill: 'rgba(168,50,186,0.8)', glass: 'rgba(255,230,255,0.88)' }); /* /own */
  // «Один стиль»: десять тем с одинаковой яркостью, меняется только цвет. Цвета считаем в OKLCH, чтобы яркость была ровной (жёлтый и лайм чуть светлее, иначе они мутные, красный глубже)
  const lch = (L, c, h) => { const a = c * Math.cos(h * Math.PI / 180), b = c * Math.sin(h * Math.PI / 180), l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, z = (L - 0.0894841775 * a - 1.291485548 * b) ** 3; return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * z, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * z, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * z]; };
  const okl = (L, c, h) => { let v = lch(L, c, h); while (c > 0.01 && v.some(x => x < -0.002 || x > 1.002)) v = lch(L, c -= 0.004, h); return v.map(x => Math.round(255 * clampU(x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055))); };
  const clampU = x => Math.min(1, Math.max(0, x)), hx = (L, c, h) => '#' + okl(L, c, h).map(v => v.toString(16).padStart(2, '0')).join('');
  for (const [k, n, h, up = 0] of [['Red', 'Красный', 24, -0.08], ['Orange', 'Оранжевый', 52, 0.02], ['Yellow', 'Жёлтый', 92, 0.1], ['Lime', 'Лайм', 126, 0.07], ['Green', 'Зелёный', 152], ['Mint', 'Мятный', 178], ['Sky', 'Небесный', 226], ['Blue', 'Синий', 262], ['Violet', 'Фиолетовый', 298], ['Pink', 'Фуксия', 350]]) {
    const acc = hx(0.5, 0.17, h), low = okl(0.46, 0.13, h).join(',');
    THEMES['tone' + k] = Object.assign(paleHue(n, [hx(0.8 + up, 0.15, h), hx(0.7 + up, 0.17, h), hx(0.76 + up, 0.16, h), hx(0.68 + up, 0.17, h)], hx(0.95, 0.045, h), hx(0.24, 0.05, h), acc, okl(0.52, 0.12, h).join(','), 'doodle'), { frost: `rgba(${low},0.6)`, pill: `rgba(${low},0.8)`, glass: `rgba(${okl(0.97, 0.02, h).join(',')},0.88)`, send: hx(0.56, 0.18, h) });
  }
  THEMES.graphite = deepHue('Графит', ['#768196', '#14171e', '#525c6e', '#262c38'], '#2b313d', '#5b6880', '#cdd8ea', '22,26,34', 'dots');
  THEMES.powder = paleHue('Пудра', ['#fde3e4', '#f2a8c0', '#fbd0d9', '#e9b2d2'], '#fff1f5', '#2b1220', '#c8407c', '176,92,128', 'hearts');
  THEMES.matcha = paleHue('Матча', ['#eef6d2', '#9fcb93', '#d6e9b8', '#8cc0a0'], '#f1fbdf', '#16240f', '#3f8a3a', '86,130,84', 'doodle');
  THEMES.apricot = paleHue('Абрикос', ['#fff0cf', '#f5a57c', '#ffd8a6', '#ef9c93'], '#fff6e4', '#2e1808', '#c65a1c', '176,104,62', 'doodle');
  THEMES.morning = paleHue('Морозное утро', ['#f2fafe', '#a4cdea', '#dbeefa', '#9bbde4'], '#eef8ff', '#0f2233', '#2473b8', '84,128,170', 'snow');

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
  const glide = k => { const q = Math.pow(clamp(k, 0, 1), 1.55); return 1 - Math.pow(1 - q, 2.5); }; // мягкий старт и долгая остановка
  const back = k => { k = clamp(k, 0, 1); const c = 1.6; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
  function hash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rnd(seed) { let x = seed || 1; return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 100000) / 100000; }; }

  /* ---------- кэш статичных слоёв ----------
     Фон, рамка телефона, шапка, поле ввода, эмодзи-спрайты рисуются один раз в offscreen-холст
     и дальше копируются drawImage — тени, градиенты и узоры не пересчитываются каждый кадр. */
  const LAYERS = {}, LIMIT = { scene: 6, wall: 2, dev: 2, outro: 1, top: 6, input: 4, emoji: 160, spr: 40 };
  function layer(slot, key, w, h, paint) {
    const map = LAYERS[slot] || (LAYERS[slot] = new Map());
    let c = map.get(key);
    if (c) { map.delete(key); map.set(key, c); return c; }
    c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h);
    paint(c.getContext('2d'));
    map.set(key, c);
    if (map.size > (LIMIT[slot] || 8)) { const k = map.keys().next().value, old = map.get(k); map.delete(k); old.width = old.height = 0; }
    return c;
  }
  // Спрайт «мягкого» содержимого (градиенты, тени, фото — без мелкого текста): paint рисует в тех же координатах,
  // что и вызывающий код; спрайт кэшируется по key и ставится на место drawImage. pad — запас под тень.
  function sprite(ctx, key, x, y, w, h, pad, paint) {
    const x0 = Math.floor(x) - pad, y0 = Math.floor(y) - pad, fx = x - Math.floor(x), fy = y - Math.floor(y);
    const c = layer('spr', key, Math.ceil(w + fx) + pad * 2, Math.ceil(h + fy) + pad * 2, c2 => { c2.translate(-x0, -y0); paint(c2); });
    if (!c._f) c._f = [fx, fy];
    ctx.drawImage(c, x0 + fx - c._f[0], y0 + fy - c._f[1]);
  }
  function clearLayers() { for (const s in LAYERS) { LAYERS[s].forEach(c => { c.width = c.height = 0; }); LAYERS[s].clear(); } }
  // эмодзи как спрайт: fillText цветных эмодзи дорогой (особенно в Safari), рисуем глиф один раз
  // (x,y) — та же точка привязки, что у fillText с textAlign=center и указанным textBaseline
  let mctx = null;
  function emoji(ctx, ch, px, x, y, base) {
    px = Math.max(1, Math.round(px));
    const mid = base === 'middle', key = ch + '|' + px + '|' + (mid ? 'm' : 'a');
    let c = LAYERS.emoji && LAYERS.emoji.get(key);
    if (!c) {
      mctx = mctx || document.createElement('canvas').getContext('2d');
      mctx.font = font(px, 400);
      const w = Math.ceil(Math.max(mctx.measureText(ch).width, px) * 1.3) + 4;
      const ay = mid ? Math.ceil(px * 0.8) + 2 : Math.ceil(px * 1.15) + 2, h = ay + Math.ceil(px * (mid ? 0.8 : 0.45)) + 2;
      c = layer('emoji', key, w, h, c2 => { c2.font = font(px, 400); c2.textAlign = 'center'; c2.textBaseline = mid ? 'middle' : 'alphabetic'; c2.fillText(ch, w / 2, ay); });
      c._ay = ay;
    }
    ctx.drawImage(c, x - c.width / 2, y - c._ay);
  }

  function theme(P) {
    const base = THEMES[themeOf(P.chat.theme)] || THEMES.glass;
    if (P.chat.theme !== 'custom') return base;
    const c = P.chat.custom || {};
    const dark = !!c.dark, b = dark ? THEMES.night : THEMES.glass;
    return Object.assign({}, b, { wall: ['l', c.wallA || '#888', c.wallB || '#333'], me: c.me || b.me, other: c.other || b.other, accent: c.accent || b.accent, link: c.accent || b.link, tick: c.accent || b.tick, quote: c.accent || b.quote });
  }

  /* ---------- тайминг ---------- */
  const ACT = { choice: 'выбирает подарки', nft: 'отправляет подарок', photo: 'отправляет фото', video: 'отправляет видео', voice: 'записывает голосовое', circle: 'записывает видео', sticker: 'выбирает стикер', poll: 'создаёт опрос', flag: 'печатает…', text: 'печатает…' };

  // Окошко подарка: лист выезжает сам, а если на карточке есть кнопка — по нажатию на неё, держится и уходит сам. Всё это — часть длины сообщения
  function winPlan(it, reveal) { if (!it.win || !it.gift) return null; const tap = reveal + (+it.winAt || 0.9), open = tap + 0.14, ok = open + 0.6 + Math.max(0.5, +(it.winLen ?? 3.5) || 3.5), close = ok + 0.14; return { tap, open, ok, close, end: close + 0.36 }; }
  /* Живой набор: буквы идут рывками, как у человека, — слово очередью, перед новым словом заминка, иногда палец ищет букву.
     at[i] — когда появляется i-я буква, len — весь набор вместе с паузой перед отправкой. Средняя скорость — cps знаков в секунду. */
  const typeMemo = new Map(), CPS = 12;
  function typing(text, cps, vary = 1) { // vary: 0 — ровно, 1 — живо, больше — заметнее заминки
    const key = cps + '|' + vary + '|' + text; let q = typeMemo.get(key); if (q) return q;
    const s = [...text], n = s.length; let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0;
    const rnd = () => { h = Math.imul(h ^ h >>> 15, 2246822519) + 0x9e3779b9 >>> 0; return ((h ^ h >>> 13) >>> 0) / 4294967296; };
    let run = 0; const w = s.map((c, i) => { // во сколько раз буква дольше обычной
      if (!i) return 0; const p = s[i - 1], r = rnd(); if (c === p) return 0.6; if (p === ' ') { run = 0; return 1.35 + r * 1.1; } if (/[^\p{L}\p{N} ]/u.test(c)) return 1.5 + r * 0.7;
      if (++run >= 3 && rnd() < 0.3) { run = 0; return 1.6 + r * 0.8; } return 0.62 + r * 0.5; }).map((x, i) => i ? Math.max(0.3, 1 + (x - 1) * vary) : 0);
    const sum = w.reduce((a, b) => a + b, 0) || 1, all = Math.max(0, n - 1) / cps; let t = 0.12; const at = w.map(x => t += x / sum * all);
    q = { at, len: t + 0.3 }; if (typeMemo.size > 200) typeMemo.clear(); typeMemo.set(key, q); return q;
  }
  const typedAt = (P, it, k) => { const s = [...(it.text || '')], q = typing(it.text || '', clamp(+P.chat.cps || CPS, 2, 60), P.chat.typeVar ?? 1), x = clamp(k, 0, 1) * q.len; let n = 0; while (n < s.length && q.at[n] <= x) n++; return s.slice(0, n).join(''); };
  const wid = k => !!window.WIDGETS && WIDGETS.has(k); // виджет чата: рулетка, таймер и другие (widgets.js)
  function plan(P) {
    const ppl = {}; P.people.forEach(p => ppl[p.id] = p);
    const me0 = P.people.find(p => p.me) || P.people[0];
    const inst = !!P.chat.instant; let lead = inst, cur = P.items[0] && (P.items[0].kind === 'lyric' || P.items[0].kind === 'login') ? 0 : inst ? -0.5 : +(P.chat.startPause ?? 0.4) || 0, time = P.chat.msgTime || '12:00';
    const out = [];
    for (const it of P.items) {
      const p = ppl[it.who] || P.people.find(p => !p.me) || me0;
      const me = !!p.me, sys = it.kind === 'date' || it.kind === 'notify' || it.kind === 'block' || it.kind === 'lyric' || it.kind === 'login';
      let act = 0, actKind = null, actText = '';
      if (!sys) {
        if (it.kind === 'text') {
          const n = [...(it.text || '')].length;
          if (me) { if (P.chat.typeInput !== false) { act = clamp(typing(it.text || '', clamp(+P.chat.cps || CPS, 2, 60), P.chat.typeVar ?? 1).len, 0.4, 12); actKind = 'input'; } }
          else if (P.chat.typing !== false) { act = clamp(0.5 + n / 15, 0.7, 3) * clamp(+P.chat.typeK || 1, 0.3, 3); actKind = 'typing'; actText = 'печатает…'; }
        } else if (it.kind === 'flag') { if (it.open === 'big') { act = 2.4; actKind = 'box'; } }
        else if (it.kind === 'nft') { }
        else if (!me && P.chat.typing !== false) { act = 1.1; actKind = 'status'; actText = ACT[it.kind] || wid(it.kind) && WIDGETS.KIND[it.kind].act || 'печатает…'; }
      }
      if (it.act !== undefined && it.act !== null && it.act !== '') act = Math.max(0, +it.act);
      if (it.pass && it.kind === 'nft' && me && it.gift && it.passDlg !== false) { act = clamp(+it.passLen || 3.2, 2, 8); actKind = 'pass'; }
      if (it.time) time = it.time;
      if (it.late) lead = false; // первая карточка со своим временем: не прижимать к первому кадру
      if (lead) act = 0;
      const start = cur + (lead ? 0 : +it.gap || 0), show = start + act; if (it.kind !== 'date' || it.wipe) lead = false; // «сразу»: первое сообщение уже стоит на первом кадре
      const len = it.kind === 'login' ? LOGIN.len(it) : it.kind === 'lyric' ? Math.max(0.8, +it.len || 3) : (it.kind === 'voice' || it.kind === 'circle') ? Math.max(0.5, +it.len || 5) : wid(it.kind) ? WIDGETS.len(it) : 0;
      const gift = it.kind === 'flag' || it.kind === 'nft', open = it.open ?? (it.kind === 'nft' ? 'box' : '');
      const opening = gift && open && open !== 'big';
      const reveal = gift ? show + (opening ? 0.4 + (open === 'box' ? 1.0 : 0.05) : 0) : show;
      const hold = gift ? (it.hold !== undefined && it.hold !== '' ? +it.hold : (opening ? 2.4 : 1.2)) : it.kind === 'choice' ? 0.6 : wid(it.kind) ? 0.9 : 0;
      cur = it.kind === 'notify' ? show + 0.6 : show + len + hold; const win = winPlan(it, reveal); if (win) cur = Math.max(cur, win.end + 0.15);
      out.push(Object.assign({ it, p, me, sys, act, actKind, actText, start, show, len, time, reveal }, win && { win }));
    }
    let end = cur + (+P.chat.endPause || 1.5); if (P.over && P.over.id && P.over.fit !== false && +P.over.dur) end = Math.max(end, +P.over.dur); const oc = P.chat.outro;
    if (window.WIDGETS) for (const e of out) if (WIDGETS.FX[e.it.fx]) end = Math.max(end, e.show + WIDGETS.FX[e.it.fx][1] * 0.9); // большой эффект успевает доиграть
    for (const e of out) if (e.it.kind === 'notify') end = Math.max(end, e.show + Math.max(1, +e.it.len || 3.5) + 0.5);
    return { list: out, end, total: end + (oc && oc.on ? clamp(+oc.len || 3, 1.5, 8) : 0) };
  }

  /* ---------- примитивы ---------- */
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function bubble(ctx, x, y, w, h, r, me, tail, u, color) {
    // тонкая тень снизу и лёгкий вертикальный перелив: пузырь выглядит объёмнее, а не плоской заливкой
    ctx.fillStyle = 'rgba(0,0,0,0.11)'; rr(ctx, x, y + 1.1 * u, w, h, r); ctx.fill();
    if (/^#[0-9a-f]{6}$/i.test(color)) { const n = parseInt(color.slice(1), 16), dark = (n >> 16) + (n >> 8 & 255) + (n & 255) < 480, g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, tone(color, dark ? 0.09 : 0.25)); g.addColorStop(1, dark ? tone(color, -0.1) : color); ctx.fillStyle = g; } else ctx.fillStyle = color;
    rr(ctx, x, y, w, h, r); ctx.fill();
    if (!tail) return;
    ctx.beginPath();
    if (!me) {
      ctx.moveTo(x + 10 * u, y + h - 16 * u);
      ctx.bezierCurveTo(x + 9 * u, y + h - 5 * u, x + 3 * u, y + h - 1 * u, x - 6 * u, y + h);
      ctx.bezierCurveTo(x + 4 * u, y + h + 1 * u, x + 12 * u, y + h - 1 * u, x + 18 * u, y + h - 5 * u);
    } else {
      const R = x + w;
      ctx.moveTo(R - 10 * u, y + h - 16 * u);
      ctx.bezierCurveTo(R - 9 * u, y + h - 5 * u, R - 3 * u, y + h - 1 * u, R + 6 * u, y + h);
      ctx.bezierCurveTo(R - 4 * u, y + h + 1 * u, R - 12 * u, y + h - 1 * u, R - 18 * u, y + h - 5 * u);
    }
    ctx.closePath(); ctx.fill();
  }
  function glass(ctx, x, y, w, h, r, T, u) {
    ctx.save();
    ctx.shadowColor = T.soft ? 'rgba(0,0,0,0.1)' : 'rgba(0,0,0,0.22)'; ctx.shadowBlur = (T.soft ? 8 : 14) * u; ctx.shadowOffsetY = (T.soft ? 1.5 : 3) * u;
    rr(ctx, x, y, w, h, r); ctx.fillStyle = T.glass; ctx.fill();
    ctx.restore();
    if (T.soft) { ctx.lineWidth = 1 * u; ctx.strokeStyle = T.gLine; rr(ctx, x, y, w, h, r); ctx.stroke(); return; }
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, 'rgba(255,255,255,' + (T.gloss ?? 0.38) + ')'); g.addColorStop(0.55, 'rgba(255,255,255,0)');
    rr(ctx, x, y, w, h, r); ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = 1.2 * u; ctx.strokeStyle = T.gLine; ctx.stroke();
  }
  function font(px, wt) { return `${wt || 400} ${px}px ${FONT}`; }
  function cover(ctx, src, sw, sh, x, y, w, h) {
    if (!src || !sw || !sh) return false;
    const s = Math.max(w / sw, h / sh), dw = sw * s, dh = sh * s;
    try { ctx.drawImage(src, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh); return true; } catch (e) { return false; }
  }
  let midN = 0;
  const mediaId = m => (m.el._cid || (m.el._cid = ++midN)) + ':' + m.w + 'x' + m.h;
  function avatar(ctx, p, cx, cy, r, M) {
    const m = p && p.avatar && M(p.avatar);
    // фото-аватар — спрайт (уменьшать большую картинку каждый кадр дорого); буквенный рисуем как есть
    if (m && m.el && m.el.tagName !== 'VIDEO' && m.w && m.h) {
      sprite(ctx, ['av', mediaId(m), r, m.star ? p.color : ''].join('|'), cx - r, cy - r, 2 * r, 2 * r, 1, ctx => { ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.clip(); if (m.star) { ctx.fillStyle = shade(p.color, 20); ctx.fillRect(cx - r, cy - r, 2 * r, 2 * r); } const q = m.star ? r * 0.86 : r; cover(ctx, m.el, m.w, m.h, cx - q, cy - q, 2 * q, 2 * q); ctx.restore(); });
      return;
    }
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.clip();
    if (!(m && cover(ctx, m.el, m.w, m.h, cx - r, cy - r, 2 * r, 2 * r))) {
      const g = ctx.createLinearGradient(0, cy - r, 0, cy + r);
      g.addColorStop(0, shade(p ? p.color : '#888', 30)); g.addColorStop(1, p ? p.color : '#888');
      ctx.fillStyle = g; ctx.fillRect(cx - r, cy - r, 2 * r, 2 * r);
      ctx.fillStyle = '#fff'; ctx.font = font(r * 0.9, 700); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText([...(p && p.name || '?').replace(/^@/, '')][0]?.toUpperCase() || '?', cx, cy + r * 0.04);
    }
    ctx.restore();
  }
  function shade(hex, amt) {
    let m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex || ''); if (!m) return hex;
    let hx = m[1]; if (hx.length === 3) hx = hx.split('').map(c => c + c).join('');
    const n = parseInt(hx, 16); let r = (n >> 16) + amt, g = (n >> 8 & 255) + amt, b = (n & 255) + amt;
    return `rgb(${clamp(r, 0, 255)},${clamp(g, 0, 255)},${clamp(b, 0, 255)})`;
  }

  /* ---------- текст ---------- */
  const LINK = /^(@[\w\dа-яё_]+|https?:\/\/\S+|t\.me\/\S+|#[\wа-яё_]+)/i;
  const wrapCache = new Map();
  if (document.fonts) document.fonts.addEventListener('loadingdone', () => { wrapCache.clear(); clearLayers(); });
  if (window.FLAGS) window.FLAGS.onready(clearLayers);
  function wrap(ctx, text, maxW, f) {
    const key = f + '|' + maxW + '|' + text;
    if (wrapCache.has(key)) return wrapCache.get(key);
    ctx.font = f;
    const lines = []; let line = [], lw = 0;
    const push = () => { lines.push({ segs: line, w: lw }); line = []; lw = 0; };
    const tokens = String(text).split(/(\n| +)/).filter(s => s !== '');
    for (let tk of tokens) {
      if (tk === '\n') { push(); continue; }
      const sp = /^ +$/.test(tk);
      let w = ctx.measureText(tk).width;
      if (sp) { if (line.length) { line.push({ s: tk, w, l: 0 }); lw += w; } continue; }
      const l = LINK.test(tk) ? 1 : 0;
      if (lw + w > maxW && line.length) {
        while (line.length && /^ +$/.test(line[line.length - 1].s)) lw -= line.pop().w;
        push();
      }
      while (w > maxW) {
        let cut = tk.length; const chars = [...tk];
        let acc = '';
        for (let i = 0; i < chars.length; i++) { if (ctx.measureText(acc + chars[i]).width > maxW - lw) { cut = i; break; } acc += chars[i]; }
        if (cut === 0 && line.length) { push(); continue; }
        cut = Math.max(1, cut);
        const head = chars.slice(0, cut).join('');
        line.push({ s: head, w: ctx.measureText(head).width, l }); lw += line[line.length - 1].w; push();
        tk = chars.slice(cut).join(''); w = ctx.measureText(tk).width;
      }
      if (tk) { line.push({ s: tk, w, l }); lw += w; }
    }
    push();
    if (wrapCache.size > 3000) wrapCache.clear();
    wrapCache.set(key, lines);
    return lines;
  }
  // ссылка в моём пузыре: если пузырь насыщенный/тёмный — белая с подчёркиванием, иначе цвет темы
  function meLink(T, ink) {
    const h = String(T.me || '').replace('#', ''); if (h.length < 6) return T.link;
    const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) < 150 ? ink : T.link;
  }
  function drawLines(ctx, lines, x, y, lh, ink, link, f) {
    ctx.font = f; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    lines.forEach((ln, i) => {
      let cx = x;
      for (const s of ln.segs) {
        ctx.fillStyle = s.l ? link : ink; const by = y + i * lh + lh * 0.76; ctx.fillText(s.s, cx, by);
        if (s.l && link === ink) ctx.fillRect(cx, by + lh * 0.1, s.w, Math.max(1, lh * 0.05)); // ссылка того же цвета — подчёркиваем
        cx += s.w;
      }
    });
  }
  function ticks(ctx, x, y, u, color, two) {
    ctx.strokeStyle = color; ctx.lineWidth = 1.4 * u; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(x, y - 3.5 * u); ctx.lineTo(x + 3 * u, y); ctx.lineTo(x + 9 * u, y - 8 * u);
    if (two) { ctx.moveTo(x + 6 * u, y - 1 * u); ctx.lineTo(x + 7 * u, y); ctx.lineTo(x + 13 * u, y - 8 * u); }
    ctx.stroke();
  }

  function clockMark(ctx, cx, cy, u, color, t) { // «ещё отправляется»: кружок с двумя стрелками (поле it.clock — сколько секунд его показывать)
    ctx.save(); ctx.translate(cx, cy); ctx.strokeStyle = color; ctx.lineWidth = 1.1 * u; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 0, 4.7 * u, 0, 7); ctx.stroke();
    ctx.beginPath(); for (const [v, l] of [[1.1, 2.9], [0.28, 2.1]]) { const a = t * v * 6.28 - 1.57; ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * l * u, Math.sin(a) * l * u); } ctx.stroke(); ctx.restore();
  }

  /* ---------- блоки сообщений ---------- */
  // Возвращает {w,h,draw(ctx,x,y)} ; x — левый край блока
  function block(ctx, e, env) {
    const { u, T, P, M, t, S } = env;
    const it = e.it, me = e.me;
    const fs = (+P.chat.fontSize || 18) * u, lh = fs * 1.28;
    const fText = font(fs, 500), fTime = font(fs * 0.68, 500), fBold = font(fs * 0.9, 600);
    const maxW = S.w * (it.kind === 'text' ? +P.chat.textW || 0.78 : 0.72); // chat.textW — предел ширины текстового пузыря в долях экрана
    const padX = 13 * u, padY = 7 * u;
    const bColor = (e.p.bubble) || (me ? T.me : T.other);
    const ink = (me && T.meInk) || T.ink, timeInk = me ? T.mTime : T.oTime;
    const timeStr = P.chat.showTime ? (e.time || '') : '';
    ctx.font = fTime;
    const tW = timeStr ? ctx.measureText(timeStr).width + (me ? 18 * u : 0) + 8 * u : 0;
    const group = env.group && !me;
    const nameH = group && e.first ? fs * 1.1 : 0;
    const react = it.react ? 30 * u : 0;
    const timeAt = (x, y, onMedia) => {
      if (!timeStr) return;
      ctx.font = fTime; ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
      let rx = x;
      if (onMedia) {
        const w = ctx.measureText(timeStr).width + (me ? 18 * u : 0) + 12 * u;
        ctx.fillStyle = 'rgba(0,0,0,0.45)'; rr(ctx, x - w + 4 * u, y - fs * 0.78, w, fs * 0.95, fs * 0.5); ctx.fill();
        rx -= 2 * u;
      }
      const col = onMedia ? '#fff' : timeInk;
      if (me && +it.clock > 0 && t - e.show < +it.clock) { clockMark(ctx, rx - 7.5 * u, y - 6 * u, u, col, t); rx -= 18 * u; }
      else if (me) { ticks(ctx, rx - 14 * u, y - 2 * u, u, onMedia ? '#fff' : (it.read === false ? timeInk : T.tick), it.read !== false && !(+it.seen > 0 && t - e.show < +it.seen)); rx -= 18 * u; }
      ctx.fillStyle = col; ctx.fillText(timeStr, rx, y - 2 * u);
    };
    const nameAt = (x, y) => { if (!nameH) return; ctx.font = fBold; ctx.fillStyle = e.p.color; ctx.textAlign = 'left'; ctx.fillText(e.p.name, x, y + fs * 0.85); };
    const reactAt = (x, y) => {
      if (!react) return;
      ctx.font = font(fs * 0.82, 600);
      const label = it.react + (it.reactN > 1 ? ' ' + it.reactN : '');
      const w = ctx.measureText(label).width + 16 * u;
      ctx.fillStyle = me ? 'rgba(0,0,0,0.08)' : (T.ink === '#fff' ? 'rgba(255,255,255,0.12)' : 'rgba(47,140,242,0.14)');
      rr(ctx, x, y, w, 24 * u, 12 * u); ctx.fill();
      ctx.fillStyle = ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(label, x + 8 * u, y + 12.5 * u);
      ctx.textBaseline = 'alphabetic';
    };

    if (it.kind === 'date') {
      ctx.font = font(fs * 0.8, 600);
      const s = it.text || '', w = ctx.measureText(s).width + 22 * u, h = fs * 1.45;
      return { w, h: h + 6 * u, center: 1, draw(ctx, x, y) {
        ctx.fillStyle = T.pill; rr(ctx, x, y + 3 * u, w, h, h / 2); ctx.fill();
        ctx.fillStyle = T.pillInk; ctx.font = font(fs * 0.8, 600); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, x + w / 2, y + 3 * u + h / 2 + 1); ctx.textBaseline = 'alphabetic';
      } };
    }

    if (it.kind === 'text') {
      let quote = null;
      if (it.reply) { const q = env.byId[it.reply]; if (q) quote = q; }
      const qH = quote ? fs * 2.5 : 0;
      const lines = wrap(ctx, it.text || ' ', maxW - padX * 2, fText);
      const last = lines[lines.length - 1];
      let w = Math.max(...lines.map(l => l.w)), h = lines.length * lh;
      const inline = last.w + tW <= maxW - padX * 2;
      if (inline) w = Math.max(w, last.w + tW); else { h += fs * 0.9; w = Math.max(w, tW); }
      ctx.font = fBold; if (nameH) w = Math.max(w, ctx.measureText(e.p.name).width);
      if (quote) { ctx.font = fBold; w = Math.max(w, Math.min(maxW - padX * 2, ctx.measureText(quote.p.name).width + 14 * u, 180 * u)); }
      if (react) w = Math.max(w, 60 * u);
      const W = w + padX * 2, H = h + padY * 2 + nameH + qH + react;
      return { w: W, h: H, padX, fs, draw(ctx, x, y, f) { // f — пузырь в полёте: dx сдвиг левого края, al непрозрачность подложки, xa — текста, ta — времени, q масштаб текста
        const W1 = f ? W - f.dx : W; if (f) { x += f.dx; ctx.globalAlpha = f.al; }
        if (!f || f.al > 0) bubble(ctx, x, y, W1, H, 18 * u, me, e.tail, u, bColor);
        if (f) ctx.globalAlpha = 1;
        nameAt(x + padX, y + padY);
        let ty = y + padY + nameH;
        if (quote) {
          const qx = x + padX, qw = W1 - padX * 2, qh = qH - 6 * u, qc = quote.p.color || T.quote;
          ctx.save(); rr(ctx, qx, ty + 2 * u, qw, qh, 6 * u); ctx.clip();
          ctx.fillStyle = qc; ctx.globalAlpha = 0.14; ctx.fillRect(qx, ty, qw, qh + 4 * u); ctx.globalAlpha = 1; ctx.fillRect(qx, ty, 3 * u, qh + 4 * u);
          ctx.font = font(fs * 0.78, 600); ctx.fillStyle = qc; ctx.textAlign = 'left'; ctx.fillText(quote.p.name, qx + 9 * u, ty + fs * 0.95);
          ctx.font = font(fs * 0.78, 400); ctx.fillStyle = ink; ctx.fillText(preview(quote.it), qx + 9 * u, ty + fs * 1.95);
          ctx.restore();
          ty += qH;
        }
        if (f) ctx.globalAlpha = f.xa; if (f && f.q !== 1) { ctx.save(); ctx.translate(x + padX, ty + h / 2); ctx.scale(f.q, f.q); ctx.translate(-x - padX, -ty - h / 2); }
        drawLines(ctx, lines, x + padX, ty, lh, ink, e.me ? meLink(T, ink) : T.link, fText);
        if (f && f.q !== 1) ctx.restore();
        if (f) ctx.globalAlpha = f.ta;
        if (react) reactAt(x + padX, ty + h + 4 * u);
        timeAt(x + W1 - padX + 4 * u, y + H - padY); if (f) ctx.globalAlpha = 1;
      } };
    }

    if (it.kind === 'photo' || it.kind === 'video') {
      const m = it.media && M(it.media);
      const mw = m && m.w || 4, mh = m && m.h || 3;
      let iw = Math.min(maxW, 280 * u), ih = iw * mh / mw;
      if (ih > 360 * u) { ih = 360 * u; iw = Math.max(160 * u, ih * mw / mh); }
      const cap = it.caption ? wrap(ctx, it.caption, iw - padX * 2, fText) : null;
      const capH = cap ? cap.length * lh + padY * 2 + (cap[cap.length - 1].w + tW > iw - padX * 2 ? fs * 0.9 : 0) : 0;
      const pad = 3 * u, W = iw + pad * 2, H = ih + pad * 2 + capH + nameH + react;
      return { w: W, h: H, draw(ctx, x, y) {
        bubble(ctx, x, y, W, H, 18 * u, me, e.tail, u, bColor);
        nameAt(x + padX, y + 4 * u);
        const ix = x + pad, iy = y + pad + nameH;
        ctx.save(); rr(ctx, ix, iy, iw, ih, 15 * u); ctx.clip();
        if (!(m && cover(ctx, m.el, m.w, m.h, ix, iy, iw, ih))) {
          ctx.fillStyle = '#c9ced6'; ctx.fillRect(ix, iy, iw, ih);
          ctx.fillStyle = '#8a929e'; ctx.font = font(fs * 0.85, 600); ctx.textAlign = 'center'; ctx.fillText(it.kind === 'video' ? 'Видео не выбрано' : 'Фото не выбрано', ix + iw / 2, iy + ih / 2);
        }
        if (it.kind === 'video') {
          const d = m && m.dur ? m.dur : 0, pt = Math.max(0, t - e.show);
          const lab = fmtDur(d ? Math.max(0, d - pt) : 0);
          ctx.font = font(fs * 0.7, 600); const lw = ctx.measureText(lab).width + 14 * u;
          ctx.fillStyle = 'rgba(0,0,0,0.45)'; rr(ctx, ix + 8 * u, iy + 8 * u, lw, fs * 1.1, fs * 0.55); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.fillText(lab, ix + 15 * u, iy + 8 * u + fs * 0.78);
          if (!m) { ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.arc(ix + iw / 2, iy + ih / 2 + 30 * u, 22 * u, 0, 7); ctx.fill(); }
        }
        ctx.restore();
        if (cap) {
          drawLines(ctx, cap, ix + padX - pad, iy + ih + padY, lh, ink, T.link, fText);
          timeAt(x + W - padX + 4 * u, y + H - padY - react);
        } else timeAt(ix + iw - 6 * u, iy + ih - 7 * u, true);
        if (react) reactAt(x + padX, y + H - react - 2 * u);
      } };
    }

    if (it.kind === 'voice') {
      const W = Math.min(maxW, 250 * u), H = 58 * u + nameH + react;
      const n = 30, rand = rnd(hash(it.id)); const bars = Array.from({ length: n }, () => 0.2 + rand() * 0.8);
      return { w: W, h: H, draw(ctx, x, y) {
        bubble(ctx, x, y, W, H, 18 * u, me, e.tail, u, bColor);
        nameAt(x + padX, y + 4 * u);
        const cy = y + nameH + 29 * u, cx = x + 10 * u + 21 * u;
        ctx.fillStyle = me && T.me !== '#fff' && T.me !== '#ffffff' ? T.tick : T.accent;
        ctx.beginPath(); ctx.arc(cx, cy, 21 * u, 0, 7); ctx.fill();
        const playing = t >= e.show && t < e.show + e.len;
        ctx.fillStyle = '#fff';
        if (playing) { ctx.fillRect(cx - 6 * u, cy - 7 * u, 4 * u, 14 * u); ctx.fillRect(cx + 2 * u, cy - 7 * u, 4 * u, 14 * u); }
        else { ctx.beginPath(); ctx.moveTo(cx - 5 * u, cy - 8 * u); ctx.lineTo(cx + 8 * u, cy); ctx.lineTo(cx - 5 * u, cy + 8 * u); ctx.fill(); }
        const wx = cx + 30 * u, ww = W - (wx - x) - 14 * u, bw = ww / n;
        const prog = clamp((t - e.show) / e.len, 0, 1);
        bars.forEach((b, i) => {
          const bh = Math.max(3 * u, b * 20 * u);
          ctx.fillStyle = i / n < prog ? (T.accent) : (T.ink === '#fff' ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.22)');
          rr(ctx, wx + i * bw, cy - 4 * u - bh / 2, Math.max(2 * u, bw * 0.55), bh, 1.5 * u); ctx.fill();
        });
        ctx.font = fTime; ctx.fillStyle = timeInk; ctx.textAlign = 'left';
        ctx.fillText(fmtDur(playing ? t - e.show : e.len), wx, cy + 20 * u);
        if (react) reactAt(x + padX, y + H - react - 2 * u);
        timeAt(x + W - 10 * u, y + H - 6 * u);
      } };
    }

    if (it.kind === 'circle') {
      const D = Math.min(S.w * 0.62, 240 * u), H = D + 6 * u + react;
      const m = it.media && M(it.media);
      return { w: D, h: H, noBubble: 1, draw(ctx, x, y) {
        ctx.save(); ctx.beginPath(); ctx.arc(x + D / 2, y + D / 2, D / 2, 0, 7); ctx.clip();
        if (!(m && cover(ctx, m.el, m.w, m.h, x, y, D, D))) { ctx.fillStyle = '#9aa3ad'; ctx.fillRect(x, y, D, D); ctx.fillStyle = '#fff'; ctx.font = font(fs * 0.8, 600); ctx.textAlign = 'center'; ctx.fillText('Кружок', x + D / 2, y + D / 2); }
        ctx.restore();
        const prog = clamp((t - e.show) / e.len, 0, 1);
        if (prog > 0 && prog < 1) { ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 3 * u; ctx.beginPath(); ctx.arc(x + D / 2, y + D / 2, D / 2 - 4 * u, -Math.PI / 2, -Math.PI / 2 + prog * Math.PI * 2); ctx.stroke(); }
        const lab = fmtDur(prog > 0 && prog < 1 ? e.len - (t - e.show) : e.len);
        ctx.font = font(fs * 0.7, 600); const lw = ctx.measureText(lab).width + 14 * u;
        ctx.fillStyle = 'rgba(0,0,0,0.45)'; rr(ctx, x + D * 0.12, y + D - 30 * u, lw, fs * 1.1, fs * 0.55); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.fillText(lab, x + D * 0.12 + 7 * u, y + D - 30 * u + fs * 0.78);
        timeAt(x + D - 2 * u, y + D - 8 * u, true);
        if (react) reactAt(x + D * 0.3, y + D + 4 * u);
      } };
    }

    if (it.kind === 'sticker') {
      const m = it.media && M(it.media);
      const sz = 150 * u;
      return { w: sz, h: sz + 22 * u, noBubble: 1, draw(ctx, x, y) {
        const k = clamp((t - e.show) / 0.5, 0, 1), bounce = 1 + Math.sin(k * Math.PI) * 0.08;
        ctx.save(); ctx.translate(x + sz / 2, y + sz / 2); ctx.scale(bounce, bounce);
        if (m) { const s = Math.min(sz / m.w, sz / m.h); try { ctx.drawImage(m.el, -m.w * s / 2, -m.h * s / 2, m.w * s, m.h * s); } catch (er) { } }
        else if (FACE[it.emoji]) { ctx.scale(sz / 200, sz / 200); FACE[it.emoji](ctx, Math.max(0, t - e.show)); }
        else emoji(ctx, it.emoji || '😎', sz * 0.78, 0, sz * 0.04, 'middle');
        ctx.restore();
        timeAt(x + sz, y + sz + 18 * u, true);
      } };
    }

    if (it.kind === 'nft') return nftCard(ctx, e, env);
    if (it.kind === 'choice') {
      const ids = String(it.picks || 'stocking,lamp,crystal').split(',').map(x => x.trim()).filter(Boolean).slice(0, 4);
      const nums = String(it.nums || '').split(',').map(x => x.trim());
      const n = Math.max(1, ids.length), pad = 4 * u, gapT = 4 * u;
      ctx.font = fText; const W = Math.min(S.w * 0.86, Math.max((318 - 143 * (1 - (+P.chat.nftK || NFTK))) * u, Math.min(318 * u, it.text ? ctx.measureText(it.text).width + tW + padX * 2 : 0))), ts = (W - pad * 2 - gapT * (n - 1)) / n; // меньше вместе с карточками, но подпись остаётся в одну строку
      const lines = it.text ? wrap(ctx, it.text, W - padX * 2, fText) : [];
      const H = pad + nameH + ts + (lines.length ? 6 * u + lines.length * lh + padY + (timeStr ? fs * 0.2 : 0) : pad) + react;
      return { w: W, h: H, draw(ctx, x, y) {
        bubble(ctx, x, y, W, H, 18 * u, me, e.tail, u, bColor);
        nameAt(x + 12 * u, y + 4 * u);
        const ty = y + pad + nameH, pk = it.pick ? +it.pick - 1 : -1, pa = clamp((t - e.show - (+it.pickAt || 1.2)) / 0.4, 0, 1);
        ids.forEach((id, i) => {
          const tx = x + pad + i * (ts + gapT), av = id === 'avatar', m = av ? M(e.p.avatar) : id.startsWith('img:') ? M(id.slice(4)) : null;
          const ac = artColor(id), gg = id.startsWith('gift:') && window.GIFTS ? GIFTS.get(id.slice(5)) || { id: id.slice(5) } : null, gc = gg && gg.c && gg.c.length > 2 ? gg.c : null, bk = gc ? [gg.backdrop || '', gc[0], gc[1]] : backOf(it.back, id.startsWith('flag:') ? id.slice(5) : null);
          ctx.save(); rr(ctx, tx, ty, ts, ts, (i === 0 ? 14 : 8) * u); ctx.clip();
          // фон плитки (два градиента) — из спрайта
          sprite(ctx, ['tile', ts, u, i === 0, bk[1], bk[2], ac].join('|'), tx, ty, ts, ts, 1, ctx => {
            rr(ctx, tx, ty, ts, ts, (i === 0 ? 14 : 8) * u); ctx.clip();
            const g = ctx.createRadialGradient(tx + ts / 2, ty + ts * 0.45, 2 * u, tx + ts / 2, ty + ts / 2, ts * 0.75);
            g.addColorStop(0, bk[1]); g.addColorStop(1, bk[2]);
            ctx.fillStyle = g; ctx.fillRect(tx, ty, ts, ts);
            const gw = ctx.createRadialGradient(tx + ts / 2, ty + ts / 2, 0, tx + ts / 2, ty + ts / 2, ts * 0.5); gw.addColorStop(0, hexA(ac, 0.3)); gw.addColorStop(1, hexA(ac, 0));
            ctx.fillStyle = gw; ctx.fillRect(tx, ty, ts, ts);
          });
          if (gc) symRings(ctx, tx + ts / 2, ty + ts / 2, u * 0.55, bk, id, { x: tx, y: ty, w: ts, h: ts }, 1, GIFTS.sym(gg.id, gc[2], Math.ceil(26 * u)), gc); else motifs(ctx, tx + 6 * u, ty + 6 * u, ts, ts, u * 0.6, t, hash(it.id) + i);
          if (gg) giftPic(ctx, { gift: gg.id }, tx + ts / 2, ty + ts / 2 + 1.5 * u, ts * 0.8, Math.max(0, t - e.show));
          else drawArt(ctx, m && !av ? '' : id, m, tx + ts / 2, ty + ts / 2 + 2 * u, ts * 0.78, t, u, i * 1.7, av);
          const num = nums[i] !== undefined && nums[i] !== '' ? (nums[i] === '-' ? '' : nums[i]) : '#' + (hash(it.id + i) % (i === 1 ? 90000 : 900) + 1);
          if (num) { ctx.save(); ctx.translate(tx + ts, ty); ctx.rotate(Math.PI / 4); ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(-40 * u, 13 * u, 80 * u, 15 * u); ctx.font = font(9.5 * u, 700); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(num, 0, 20.8 * u); ctx.restore(); }
          if (pk >= 0 && pa > 0 && i !== pk) { ctx.fillStyle = 'rgba(0,0,0,' + 0.5 * pa + ')'; ctx.fillRect(tx, ty, ts, ts); }
          ctx.restore();
          if (pk === i && pa > 0) { ctx.save(); ctx.globalAlpha = pa; ctx.strokeStyle = T.accent; ctx.lineWidth = 3 * u; rr(ctx, tx + 1.5 * u, ty + 1.5 * u, ts - 3 * u, ts - 3 * u, (i === 0 ? 13 : 7) * u); ctx.stroke();
            ctx.fillStyle = T.accent; ctx.beginPath(); ctx.arc(tx + 15 * u, ty + 15 * u, 10 * u * back(pa), 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.2 * u; ctx.beginPath(); ctx.moveTo(tx + 10.5 * u, ty + 15 * u); ctx.lineTo(tx + 14 * u, ty + 18.5 * u); ctx.lineTo(tx + 19.5 * u, ty + 11.5 * u); ctx.stroke(); ctx.restore(); }
        });
        if (lines.length) drawLines(ctx, lines, x + padX, ty + ts + 6 * u, lh, ink, T.link, fText);
        timeAt(x + W - 10 * u, y + H - 5 * u - react);
        reactAt(x + padX, y + H - react - 2 * u);
      } };
    }
    if (it.kind === 'flag') {
      if (it.open === 'big') {
        // старый вид: карточка в пузыре
        const W = Math.min(maxW, 272 * u), pad = 3 * u, cw = W - pad * 2, ch = cw * 0.7;
        const sub = it.caption ? wrap(ctx, it.caption, cw - 20 * u, font(fs * 0.85, 400)) : [];
        const H = pad + nameH + ch + 10 * u + fs * 1.3 + sub.length * fs * 1.15 + 8 * u + react;
        return { w: W, h: H, draw(ctx, x, y) {
          bubble(ctx, x, y, W, H, 18 * u, me, e.tail, u, bColor);
          nameAt(x + 12 * u, y + 4 * u);
          let cy = y + pad + nameH;
          prizeCard(ctx, it, x + pad, cy, cw, ch, u, (t - e.show) / 1.1, M, 15 * u, t);
          cy += ch + 10 * u;
          ctx.font = font(fs * 1.02, 700); ctx.fillStyle = ink; ctx.textAlign = 'left'; ctx.fillText(prizeName(it), x + 12 * u, cy + fs * 0.95); cy += fs * 1.3;
          if (sub.length) drawLines(ctx, sub, x + 12 * u, cy - fs * 0.1, fs * 1.15, timeInk, T.link, font(fs * 0.85, 400));
        } };
      }
      return giftCard(ctx, e, env);
    }

    if (it.kind === 'poll') {
      const W = Math.min(maxW, 290 * u), iw = W - padX * 2;
      const q = wrap(ctx, it.question || 'Вопрос', iw, font(fs, 700));
      const opts = (it.options || []).filter(o => o && o.t);
      const sum = opts.reduce((a, o) => a + (+o.v || 0), 0) || 1;
      const rowH = fs * 2.3;
      const H = padY * 2 + nameH + q.length * lh + fs * 1.3 + opts.length * rowH + fs * 1.4 + react;
      return { w: W, h: H, draw(ctx, x, y) {
        bubble(ctx, x, y, W, H, 18 * u, me, e.tail, u, bColor);
        nameAt(x + padX, y + 4 * u);
        let cy = y + padY + nameH;
        drawLines(ctx, q, x + padX, cy, lh, ink, T.link, font(fs, 700)); cy += q.length * lh;
        ctx.font = font(fs * 0.72, 400); ctx.fillStyle = timeInk; ctx.textAlign = 'left'; ctx.fillText(it.anon === false ? 'Публичный опрос' : 'Анонимный опрос', x + padX, cy + fs * 0.9); cy += fs * 1.3;
        const k = ease((t - e.show - 0.3) / 1.1);
        const acc = me && T.me !== '#fff' ? T.tick : T.accent;
        opts.forEach(o => {
          const pct = Math.round((+o.v || 0) / sum * 100);
          ctx.font = font(fs * 0.85, 700); ctx.fillStyle = ink; ctx.textAlign = 'right';
          ctx.fillText(Math.round(pct * k) + '%', x + padX + 38 * u, cy + fs * 0.95);
          ctx.font = font(fs * 0.9, 400); ctx.textAlign = 'left';
          let label = o.t; while (label.length > 1 && ctx.measureText(label).width > iw - 48 * u) label = label.slice(0, -2) + '…';
          ctx.fillText(label, x + padX + 46 * u, cy + fs * 0.95);
          ctx.fillStyle = acc; rr(ctx, x + padX + 46 * u, cy + fs * 1.4, Math.max(5 * u, (iw - 46 * u) * pct / 100 * k), 5 * u, 2.5 * u); ctx.fill();
          cy += rowH;
        });
        ctx.font = font(fs * 0.72, 400); ctx.fillStyle = timeInk; ctx.textAlign = 'center';
        const votes = opts.reduce((a, o) => a + (+o.v || 0), 0);
        ctx.fillText(it.votesLabel || (votes + ' ' + plural(votes, 'голос', 'голоса', 'голосов')), x + W / 2 - 20 * u, cy + fs * 0.8);
        if (react) reactAt(x + padX, y + H - react - padY);
        timeAt(x + W - padX + 4 * u, y + H - padY);
      } };
    }
    if (wid(it.kind)) { const tr = timeStr ? 13 * u : 0; return WIDGETS.block(ctx, e, env, WH, { fs, nameH, react: react + tr, ink, sub: timeInk, color: bColor, name: nameAt, reactAt: (x, y) => { if (react) reactAt(x, y); if (tr) timeAt(x + Math.min(S.w * 0.76, 288 * u) - 26 * u + 4 * u, y + react + tr - 2 * u); } }); }
    return { w: 10, h: 10, draw() { } };
  }
  const WH = { rr: (...a) => rr(...a), font: (...a) => font(...a), wrap: (...a) => wrap(...a), drawLines: (...a) => drawLines(...a), bubble: (...a) => bubble(...a), avatar: (...a) => avatar(...a), tone: (...a) => tone(...a) };
  function plural(n, a, b, c) { n = Math.abs(n) % 100; const d = n % 10; if (n > 10 && n < 20) return c; if (d > 1 && d < 5) return b; if (d === 1) return a; return c; }
  function fmtDur(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function preview(it) {
    const fl = window.FLAGS.list.find(f => f.code === it.country);
    return ({ login: 'Ввод номера: ' + (fl ? fl.name + ' +' + fl.dial : ''), lyric: 'Футаж: ' + String(it.text || '').replace(/\n/g, ' '), block: 'Блокировка чата', text: it.text, photo: it.caption || 'Фото', video: it.caption || 'Видео', voice: 'Голосовое ' + fmtDur(+it.len || 5), circle: 'Видеосообщение', sticker: (it.emoji || '') + ' Стикер', flag: it.countryName || (fl ? fl.name : it.country || ''), notify: (it.title ? it.title + ': ' : '') + (it.text || ''), nft: isStrip(it) ? 'Номер: ' + (it.nftName || (fl || {}).name || '') + ' ' + (it.phone || (fl && fl.dial ? '+' + fl.dial : '')) : 'Подарок: ' + (it.nftName || (it.gift && it.g && it.g.name) || artName(it.art || 'planet')), choice: it.text || 'Подарки на выбор', poll: it.question || 'Опрос', date: it.text })[it.kind] || (wid(it.kind) ? WIDGETS.KIND[it.kind].n + (it.title ? ': ' + it.title : '') : '');
  }

  /* ---------- иконки ---------- */
  function icon(ctx, name, cx, cy, s, color) {
    ctx.save(); ctx.translate(cx, cy); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = s * 0.074; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    if (name === 'search') { ctx.arc(-s * 0.08, -s * 0.08, s * 0.3, 0, 7); ctx.moveTo(s * 0.14, s * 0.14); ctx.lineTo(s * 0.4, s * 0.4); ctx.lineWidth = s * 0.11; ctx.stroke(); }
    else if (name === 'back') { ctx.moveTo(s * 0.12, -s * 0.32); ctx.lineTo(-s * 0.2, 0); ctx.lineTo(s * 0.12, s * 0.32); ctx.stroke(); }
    else if (name === 'clip') { ctx.rotate(0.75); ctx.moveTo(-s * 0.08, s * 0.28); ctx.lineTo(-s * 0.08, -s * 0.2); ctx.arc(s * 0.04, -s * 0.2, s * 0.12, Math.PI, 0); ctx.lineTo(s * 0.16, s * 0.3); ctx.arc(-s * 0.02, s * 0.3, s * 0.18, 0, Math.PI); ctx.lineTo(-s * 0.2, -s * 0.24); ctx.stroke(); }
    else if (name === 'cam') { rr(ctx, -s * 0.3, -s * 0.3, s * 0.6, s * 0.6, s * 0.16); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, s * 0.14, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(s * 0.17, -s * 0.17, s * 0.025, 0, 7); ctx.fill(); }
    else if (name === 'mic') { ctx.scale(1.25, 1.25); ctx.lineWidth = s * 0.062; rr(ctx, -s * 0.1, -s * 0.32, s * 0.2, s * 0.4, s * 0.1); ctx.stroke(); ctx.beginPath(); ctx.arc(0, -s * 0.02, s * 0.2, 0.15, Math.PI - 0.15); ctx.moveTo(0, s * 0.18); ctx.lineTo(0, s * 0.3); ctx.stroke(); }
    else if (name === 'stick') { ctx.arc(0, 0, s * 0.3, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(0, s * 0.02, s * 0.15, 0.25, Math.PI - 0.25); ctx.stroke(); ctx.beginPath(); ctx.arc(-s * 0.1, -s * 0.08, s * 0.04, 0, 7); ctx.arc(s * 0.1, -s * 0.08, s * 0.04, 0, 7); ctx.fill(); }
    else if (name === 'gift') { rr(ctx, -s * 0.31, -s * 0.15, s * 0.62, s * 0.15, s * 0.04); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-s * 0.25, 0); ctx.lineTo(-s * 0.25, s * 0.26); ctx.arcTo(-s * 0.25, s * 0.31, -s * 0.2, s * 0.31, s * 0.05); ctx.lineTo(s * 0.2, s * 0.31); ctx.arcTo(s * 0.25, s * 0.31, s * 0.25, s * 0.26, s * 0.05); ctx.lineTo(s * 0.25, 0); ctx.moveTo(0, -s * 0.15); ctx.lineTo(0, s * 0.31); ctx.moveTo(0, -s * 0.15); ctx.bezierCurveTo(-s * 0.05, -s * 0.36, -s * 0.26, -s * 0.34, -s * 0.2, -s * 0.2); ctx.bezierCurveTo(-s * 0.18, -s * 0.15, -s * 0.08, -s * 0.15, 0, -s * 0.15); ctx.bezierCurveTo(s * 0.05, -s * 0.36, s * 0.26, -s * 0.34, s * 0.2, -s * 0.2); ctx.bezierCurveTo(s * 0.18, -s * 0.15, s * 0.08, -s * 0.15, 0, -s * 0.15); ctx.stroke(); }
    else if (name === 'send') { ctx.moveTo(0, s * 0.26); ctx.lineTo(0, -s * 0.24); ctx.moveTo(-s * 0.2, -s * 0.04); ctx.lineTo(0, -s * 0.26); ctx.lineTo(s * 0.2, -s * 0.04); ctx.stroke(); }
    ctx.restore();
  }

  /* ---------- эффекты ---------- */
  const CONF = ['#ff5a36', '#ffd23f', '#3ec300', '#2f8cf2', '#ff4fa3', '#ffffff', '#8a5cf6'];
  function confetti(ctx, S, a, seed, u) {
    if (a < 0 || a > 3) return;
    const r = rnd(seed); ctx.save();
    for (let i = 0; i < 110; i++) {
      const x0 = r() * S.w, vx = (r() - 0.5) * 160 * u, vy = (120 + r() * 260) * u, rot = r() * 6, vr = (r() - 0.5) * 10, w = (5 + r() * 6) * u, c = CONF[i % CONF.length];
      const delay = r() * 0.35, aa = a - delay; if (aa < 0) continue;
      const x = S.x + x0 + vx * aa + Math.sin(aa * 4 + i) * 12 * u, y = S.y - 20 * u + vy * aa + 140 * u * aa * aa;
      if (y > S.y + S.h) continue;
      ctx.globalAlpha = clamp(3 - a, 0, 1);
      ctx.translate(x, y); ctx.rotate(rot + vr * aa); ctx.fillStyle = c; ctx.fillRect(-w / 2, -w / 4, w, w / 2); ctx.setTransform(1, 0, 0, 1, 0, 0);
    }
    ctx.restore();
  }
  function giftRain(ctx, S, a, seed, u) {
    if (a < 0 || a > 3.2) return;
    const r = rnd(seed); ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let i = 0; i < 30; i++) {
      const x0 = r() * S.w, sp = (260 + r() * 300) * u, sz = (20 + r() * 22) * u, d = r() * 1.1, aa = a - d; if (aa < 0) continue;
      const y = S.y - 30 * u + sp * aa + 160 * u * aa * aa;
      if (y > S.y + S.h + 40 * u) continue;
      ctx.globalAlpha = clamp(3.2 - a, 0, 1);
      ctx.save(); ctx.translate(S.x + x0 + Math.sin(aa * 2.5 + i) * 14 * u, y); ctx.rotate(Math.sin(aa * 3 + i) * 0.5);
      emoji(ctx, ['🎁', '🎁', '⭐', '💎', '🎄'][i % 5], sz, 0, 0, 'middle'); ctx.restore();
    }
    ctx.restore();
  }
  function hearts(ctx, S, a, seed, u) {
    if (a < 0 || a > 2.6) return;
    const r = rnd(seed); ctx.save(); ctx.textAlign = 'center';
    for (let i = 0; i < 26; i++) {
      const x0 = r() * S.w, sp = (220 + r() * 260) * u, sz = (22 + r() * 26) * u, d = r() * 0.6, aa = a - d; if (aa < 0) continue;
      const y = S.y + S.h + 20 * u - sp * aa;
      ctx.globalAlpha = clamp(2.6 - a, 0, 1) * clamp(aa * 4, 0, 1);
      emoji(ctx, ['❤️', '💖', '💛', '💙'][i % 4], sz, S.x + x0 + Math.sin(aa * 3 + i) * 18 * u, y);
    }
    ctx.restore();
  }
  function giftHead(e, P) {
    const it = e.it;
    if (it.label !== undefined && it.label !== null && it.label !== '' && it.label !== 'Выдача') return it.label === '-' ? '' : it.label;
    if (e.me) return 'Вы отправили подарок';
    return P.chat.type === 'group' ? (e.p.name + ' отправил(а) подарок') : 'Вы получили подарок';
  }
  function giftCard(ctx, e, env) {
    const { u, T, P, M, t } = env, it = e.it;
    const head = giftHead(e, P);
    const W = Math.min(240 * u, env.S.w - 26 * u), iw = W - 8 * u;
    const nm = prizeName(it) + (it.dial === false || it.showDial === false ? '' : dialOf(it));
    const nameLines = wrap(ctx, nm, iw - 24 * u, font(18 * u, 700)).slice(0, 3);
    const sub = it.caption || ('Подарок от ' + (e.me ? 'Вас' : e.p.name));
    const subLines = wrap(ctx, sub, iw - 28 * u, font(14 * u, 500)).slice(0, 3);
    const headH = head ? 30 * u : 0;
    const ch = 132 * u + nameLines.length * 22 * u + subLines.length * 18 * u + 14 * u;
    const H = headH + ch + 8 * u;
    return { w: W, h: H, center: 1, draw(ctx, x, y) {
      const cx = x + W / 2;
      if (head) {
        ctx.font = font(14 * u, 600);
        const hw = Math.min(W + 60 * u, ctx.measureText(head).width + 20 * u);
        ctx.fillStyle = T.pill; rr(ctx, cx - hw / 2, y, hw, 24 * u, 12 * u); ctx.fill();
        ctx.fillStyle = T.pillInk; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(head, cx, y + 12.5 * u); ctx.textBaseline = 'alphabetic';
      }
      const py = y + headH;
      const ix = x + 4 * u, iy = py + 4 * u;
      // фон карточки (подложка, градиент, ореол) — из спрайта; ореол белый, как и искры, порядок наложения не важен
      const col = window.FLAGS.main(it.country || 'US');
      sprite(ctx, ['gift', W, ch, u, T.pill, col].join('|'), x, py, W, ch + 8 * u, 2, ctx => {
        ctx.fillStyle = T.pill; rr(ctx, x, py, W, ch + 8 * u, 24 * u); ctx.fill();
        ctx.save(); rr(ctx, ix, iy, iw, ch, 21 * u); ctx.clip();
        const g = ctx.createRadialGradient(cx, iy + 70 * u, 6 * u, cx, iy + 90 * u, iw * 0.85);
        g.addColorStop(0, shade(col, 70)); g.addColorStop(0.45, shade(col, 0)); g.addColorStop(1, tone(col, -85));
        ctx.fillStyle = g; ctx.fillRect(ix, iy, iw, ch);
        fxHalo(ctx, cx, iy + 62 * u, 78 * u, { x: ix, y: iy, w: iw, h: ch });
        ctx.restore();
      });
      ctx.save(); rr(ctx, ix, iy, iw, ch, 21 * u); ctx.clip();
      // узор из искр по краям
      const rd = rnd(hash(it.country || 'x') + 3);
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 26; i++) {
        const px = ix + rd() * iw, py2 = iy + rd() * ch, sr = (2.5 + rd() * 4.5) * u, ph = rd() * 6;
        if (Math.abs(px - cx) < 78 * u && py2 < iy + 112 * u) continue;
        ctx.globalAlpha = 0.16 + 0.14 * Math.sin(t * 2.2 + ph); sparkle(ctx, px, py2, sr);
      }
      ctx.globalAlpha = 1;
      // раскрытие
      const fcx = cx, fcy = iy + 62 * u;
      openFx(ctx, e, env, cx, iy + 62 * u, iy + 110 * u, 78 * u, { x: ix, y: iy, w: iw, h: ch, noHalo: 1 }, (sc, al) => {
        const m = it.media && M(it.media);
        const fw = 116 * u, fh = 74 * u;
        ctx.save(); ctx.globalAlpha = al; ctx.translate(cx, iy + 62 * u); ctx.scale(sc, sc);
        // флаг/картинка с тенью — из спрайта (видео рисуем вживую)
        const paint = ctx => {
          ctx.save(); ctx.shadowColor = 'rgba(8,12,40,0.45)'; ctx.shadowBlur = 14 * u; ctx.shadowOffsetY = 5 * u;
          ctx.fillStyle = 'rgba(0,0,0,0.25)'; rr(ctx, -fw / 2, -fh / 2, fw, fh, 8 * u); ctx.fill(); ctx.restore();
          ctx.save(); rr(ctx, -fw / 2, -fh / 2, fw, fh, 8 * u); ctx.clip();
          if (!(m && cover(ctx, m.el, m.w, m.h, -fw / 2, -fh / 2, fw, fh))) window.FLAGS.draw(ctx, it.country || 'US', -fw / 2, -fh / 2, fw, fh);
          const gl = ctx.createLinearGradient(0, -fh / 2, 0, fh / 2); gl.addColorStop(0, 'rgba(255,255,255,0.22)'); gl.addColorStop(0.5, 'rgba(255,255,255,0)'); ctx.fillStyle = gl; ctx.fillRect(-fw / 2, -fh / 2, fw, fh);
          ctx.restore();
          ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 1.3 * u; rr(ctx, -fw / 2, -fh / 2, fw, fh, 8 * u); ctx.stroke();
        };
        if (m && m.el.tagName === 'VIDEO') paint(ctx);
        else sprite(ctx, ['gflag', u, m ? mediaId(m) : it.country || 'US'].join('|'), -fw / 2, -fh / 2, fw, fh, Math.ceil(26 * u) + 2, paint);
        ctx.restore();
      });
      // текст
      let ty = iy + 128 * u;
      drawLinesC(ctx, nameLines, cx, ty, 22 * u, '#fff', font(18 * u, 700)); ty += nameLines.length * 22 * u + 2 * u;
      drawLinesC(ctx, subLines, cx, ty, 18 * u, 'rgba(255,255,255,0.88)', font(14 * u, 500));
      ctx.restore();
    } };
  }
  /* Общая анимация открытия подарка: лучи, коробка, появление предмета, блик по карточке. */
  function openFx(ctx, e, env, fcx, fcy, boxY, boxS, card, drawItem) {
    const { u, t } = env, it = e.it;
    const open = it.open ?? (it.kind === 'nft' ? 'box' : ''), since = t - e.show, revealAge = t - e.reveal;
    if (!card.noHalo) fxHalo(ctx, fcx, fcy, boxS, card);
    if ((open === 'rays' || open === 'box') && revealAge > -0.4 && revealAge < 1.4) {
      const ra = open === 'rays' ? (revealAge < 0 ? 1 : 1 - revealAge / 1.4) : clamp(1 - Math.abs(revealAge) / 1.2, 0, 1), R = boxS * 1.25;
      ctx.save(); ctx.translate(fcx, fcy); ctx.rotate(t * 1.2); ctx.fillStyle = 'rgba(255,224,140,' + (0.55 * ra) + ')';
      for (let i = 0; i < 14; i++) { const an = i * Math.PI / 7; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(an - 0.09) * R, Math.sin(an - 0.09) * R); ctx.lineTo(Math.cos(an + 0.09) * R, Math.sin(an + 0.09) * R); ctx.fill(); }
      ctx.restore();
    }
    let sc = 1, al = 1;
    if (open === 'box') {
      if (revealAge < 0) al = 0; else { sc = back(revealAge / 0.5); al = clamp(revealAge * 4, 0, 1); }
      if (revealAge < 0.3) {
        const shakeK = clamp((since - 0.4) / 1.0, 0, 1), rot = Math.sin(since * 34) * 0.12 * shakeK * shakeK, lk = clamp(revealAge / 0.3, 0, 1);
        ctx.save(); ctx.globalAlpha = 1 - lk;
        ctx.translate(fcx, boxY); ctx.rotate(rot); const sq = 1 + 0.06 * Math.sin(since * 17) * shakeK; ctx.scale(sq, 2 - sq);
        giftBoxShape(ctx, boxS, it.boxColor || '#eef1f7', { x: lk * 30 * u, y: -lk * 60 * u, r: lk * 0.7 });
        ctx.restore();
      }
    } else if (open === 'reveal') {
      if (revealAge < 0) al = 0; else { sc = 1.45 - 0.45 * clamp(revealAge / 0.55, 0, 1); al = clamp(revealAge * 3, 0, 1); }
    }
    const how = card.pop && !open ? env.P.chat.giftIn || 'soft' : ''; // подарок на карточке: soft — мягко вырастает, flash — со вспышкой, calm — просто стоит
    if (how && how !== 'calm' && revealAge < 1.7) {
      const a = revealAge - 0.04, q = clamp(a / 0.62, 0, 1); sc = a <= 0 ? 0.5 : 1 - 0.5 * Math.exp(-7.5 * a) * Math.cos(10.5 * a); al = clamp(a / 0.14, 0, 1); if (q >= 1) sc = 1 - 0.5 * Math.exp(-7.5 * a) * Math.cos(10.5 * a);
      ctx.save(); rr(ctx, card.x, card.y, card.w, card.h, card.pop); ctx.clip();
      const gk = how === 'flash' ? 1 : 0.5, ga = gk * Math.pow(1 - clamp(a / 0.75, 0, 1), 1.6) * clamp(a / 0.08, 0, 1); // свет за подарком расходится и гаснет
      if (ga > 0.004) { const R = boxS * (0.7 + 1.5 * glide(a / 0.75)), g = ctx.createRadialGradient(fcx, fcy, 0, fcx, fcy, R), c = tone(card.col, 0.7); g.addColorStop(0, hexA(c, 0.85 * ga)); g.addColorStop(0.45, hexA(c, 0.4 * ga)); g.addColorStop(1, hexA(c, 0)); ctx.fillStyle = g; ctx.fillRect(card.x, card.y, card.w, card.h); }
      if (how === 'flash' && a > 0 && a < 1) { ctx.translate(fcx, fcy); ctx.rotate(a * 0.7); ctx.fillStyle = hexA(tone(card.col, 0.75), 0.42 * Math.pow(1 - a, 1.4)); const R = boxS * (0.5 + 1.5 * glide(a)); for (let i = 0; i < 12; i++) { const an = i * Math.PI / 6; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(an - 0.08) * R, Math.sin(an - 0.08) * R); ctx.lineTo(Math.cos(an + 0.08) * R, Math.sin(an + 0.08) * R); ctx.fill(); } }
      ctx.restore();
    }
    if (al > 0) drawItem(sc, al);
    if (how && how !== 'calm' && revealAge > 0.42 && revealAge < 1.32) { // один блик по карточке
      const k = (revealAge - 0.42) / 0.9, q = k * k * (3 - 2 * k), sw = card.w * 0.42, sx = card.x - sw * 1.6 + q * (card.w + sw * 3.2); ctx.save(); rr(ctx, card.x, card.y, card.w, card.h, card.pop); ctx.clip(); ctx.translate(sx, card.y + card.h / 2); ctx.rotate(0.38);
      const g = ctx.createLinearGradient(-sw / 2, 0, sw / 2, 0), m = how === 'flash' ? 0.34 : 0.2; g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, `rgba(255,255,255,${m})`); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(-sw / 2, -card.h, sw, card.h * 2); ctx.restore();
    }
    if (open && !card.noShine && revealAge > 0 && revealAge < 1) {
      const sx = card.x - card.w * 0.5 + revealAge * card.w * 2;
      ctx.save(); ctx.translate(sx, card.y); ctx.rotate(0.35);
      const sg = ctx.createLinearGradient(-40 * u, 0, 40 * u, 0); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,0.3)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sg; ctx.fillRect(-40 * u, -card.h, 80 * u, card.h * 3); ctx.restore();
    }
  }
  function fxHalo(ctx, fcx, fcy, boxS, card) {
    const halo = ctx.createRadialGradient(fcx, fcy, 0, fcx, fcy, boxS * 1.25);
    halo.addColorStop(0, 'rgba(255,255,255,0.3)'); halo.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = halo; ctx.fillRect(card.x, card.y, card.w, card.h);
  }
  /* Рисует предмет подарка: своя картинка, флаг или иллюстрация из ART. */
  function drawArt(ctx, id, media, cx, cy, size, t, u, seed, round) {
    if (media && round) {
      // аватар как круглый медальон с блестящей рамкой
      const r = size * 0.42, bob = Math.sin(t * 2 + seed) * size * 0.015;
      ctx.save(); ctx.translate(cx, cy + bob);
      // медальон (тень, кольцо, фото, блик) — из спрайта: масштабировать фото каждый кадр дорого
      const R = r + size * 0.035, still = media.el.tagName !== 'VIDEO';
      const paint = ctx => {
        ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(0, r + size * 0.06, r * 0.8, r * 0.12, 0, 0, 7); ctx.fill();
        const ring = ctx.createLinearGradient(-r, -r, r, r); ring.addColorStop(0, '#fff6d6'); ring.addColorStop(0.35, '#e8b64a'); ring.addColorStop(0.7, '#a86f12'); ring.addColorStop(1, '#ffe29a');
        ctx.fillStyle = ring; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill();
        ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.clip(); cover(ctx, media.el, media.w, media.h, -r, -r, r * 2, r * 2);
        const gl = ctx.createLinearGradient(0, -r, 0, r); gl.addColorStop(0, 'rgba(255,255,255,0.28)'); gl.addColorStop(0.45, 'rgba(255,255,255,0)'); ctx.fillStyle = gl; ctx.fillRect(-r, -r, r * 2, r * 2);
        ctx.restore();
      };
      if (still) sprite(ctx, ['medal', mediaId(media), size].join('|'), -R, -R, R * 2, R + r + size * 0.06 + r * 0.12, 2, paint); else paint(ctx);
      ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 3 + seed); sparkle(ctx, r * 0.62, -r * 0.7, size * 0.05); ctx.globalAlpha = 1;
      ctx.restore(); return;
    }
    if (media) { const k = Math.min(size / media.w, size / media.h); ctx.drawImage(media.el, cx - media.w * k / 2, cy - media.h * k / 2, media.w * k, media.h * k); return; }
    if (id && id.startsWith('flag:')) {
      cloth(ctx, id.slice(5), cx, cy, size * 0.9, t + seed); return;
    }
    if (window.ART && ART.list.some(a => a.id === id)) { ART.draw(ctx, id, cx, cy, size, t + seed); return; }
    ctx.save(); ctx.translate(cx, cy + size * 0.32); giftBoxShape(ctx, size * 0.62, '#eef1f7', { x: 0, y: 0, r: 0 }); ctx.restore();
  }
  const flagInfo = cc => window.FLAGS.list.find(f => f.code === cc) || {};
  const artName = id => id === 'phone' ? 'Номер' : id === 'avatar' ? 'Аватар' : id && id.startsWith('flag:') ? ((window.FLAGS.list.find(f => f.code === id.slice(5)) || {}).name || 'Флаг') : ((window.ART && ART.list.find(a => a.id === id)) || {}).name || 'Подарок';
  const artColor = id => id === 'avatar' || id === 'phone' ? '#e8b64a' : id && id.startsWith('flag:') ? window.FLAGS.main(id.slice(5)) : ((window.ART && ART.list.find(a => a.id === id)) || {}).color || '#6c5cff';
  /* Фоны коллекционных подарков */
  const BACKS = { glass: ['Стекло', '#2a4a9c', '#101c5c'], smoke: ['Дымка', '#7d7d82', '#4e4e53'], coal: ['Графит', '#3a3a3d', '#242426'], soot: ['Чёрный дым', '#6f6b6b', '#171213'], leaf: ['Зелёное стекло', '#6f9a48', '#4d7532'], mist: ['Зимнее стекло', '#8894a0', '#69757f'], berry: ['Ягодное стекло', '#b23fa6', '#7f2482'], skyb: ['Небесный', '#4f7fc0', '#2c5290'], lilac: ['Сиреневый', '#9565c2', '#613d8c'], clay: ['Глина', '#b4615e', '#7d3f43'], sea: ['Морской', '#2f8c74', '#1c5c4e'], amber: ['Янтарь', '#c2873c', '#7e5220'], black: ['Чёрный', '#26272c', '#050506'], onyx: ['Оникс', '#3a3b42', '#111216'], midnight: ['Полночь', '#22345a', '#0a1122'], violet: ['Фиалка', '#5b3fa0', '#160c2e'], emerald: ['Изумруд', '#1f7a5a', '#06231a'], ruby: ['Рубин', '#a3233f', '#2a0711'], gold: ['Золото', '#b0862a', '#2c1e05'], ocean: ['Океан', '#1e6fa8', '#04192c'], pink: ['Розовый', '#c04f8e', '#2e0b20'], lagoon: ['Лагуна', '#4fb3a6', '#1f6f78'], indigo: ['Индиго', '#8a6bf0', '#3b3a9c'], coral: ['Коралл', '#ff9a7a', '#b8405a'], sky: ['Небо', '#7cc4f5', '#2c62b0'], lime: ['Лайм', '#a6d56a', '#3d7a3a'], auto: ['Цвет флага', '#4a6fb5', '#16264a'] };
  const backOf = (id, cc) => { if (id !== 'auto') return BACKS[id] || BACKS.black; const c = cc ? window.FLAGS.main(cc) : '#4a6fb5'; return ['Цвет флага', tone(c, 0.12), tone(c, -0.6)]; };
  function rich(hex, sk, vk) { // тот же цвет, но насыщеннее (sk) и светлее или темнее (vk)
    const n = parseInt(hex.slice(1), 16), c = [n >> 16 & 255, n >> 8 & 255, n & 255], hi = Math.max(...c), lo = Math.min(...c), v = Math.min(255, hi * vk), sat = hi ? Math.min(1, (hi - lo) / hi * sk) : 0;
    return '#' + c.map(x => Math.round(hi === lo ? v : v * (1 - sat * (hi - x) / (hi - lo))).toString(16).padStart(2, '0')).join('');
  }
  function ribbon(ctx, x, y, w, text, col, u) {
    if (!text) return;
    ctx.save(); ctx.translate(x + w, y); ctx.rotate(Math.PI / 4);
    if (Array.isArray(col)) { const g = ctx.createLinearGradient(-32 * u, 0, 32 * u, 0); g.addColorStop(0, col[1]); g.addColorStop(0.5, col[0]); g.addColorStop(1, col[1]); col = g; }
    ctx.fillStyle = col; ctx.fillRect(-60 * u, 22 * u, 120 * u, 20 * u);
    ctx.font = font(11.5 * u, 700); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, 32.5 * u);
    ctx.restore();
  }
  function motifs(ctx, x, y, w, h, u, t, seed, skip) {
    const r = rnd(seed); ctx.fillStyle = '#fff';
    for (let row = 0; row * 34 * u < h + 34 * u; row++) for (let col = 0; col * 34 * u < w + 34 * u; col++) {
      const px = x + col * 34 * u + (row % 2 ? 17 * u : 0), py = y + row * 34 * u, ph = r() * 6;
      if (skip && skip(px, py)) continue;
      ctx.globalAlpha = 0.07 + 0.05 * Math.sin(t * 1.6 + ph); sparkle(ctx, px, py, (3 + r() * 2.5) * u);
    }
    ctx.globalAlpha = 1;
  }
  /* Коллекционный подарок: тёмная карточка с предметом, номером и характеристиками */
  // «номер»: металлическая карточка с крупными цифрами
  function phoneArt(ctx, phone, S, a, u) {
    const w = S * 1.12, h = S * 0.7, x = -w / 2, y = -h / 2, r = 16 * u;
    const cx0 = x + 16 * u, cy0 = y + 14 * u, cw = 22 * u, chh = 16 * u;
    ctx.save();
    // рамка с тенью, фон и чип — статичны, из спрайта (тень с большим размытием — самое дорогое здесь)
    sprite(ctx, 'phone|' + S + '|' + u, x, y, w, h, Math.ceil(42 * u) + 2, ctx => {
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 22 * u; ctx.shadowOffsetY = 8 * u;
      const rim = ctx.createLinearGradient(x, y, x + w, y + h);
      rim.addColorStop(0, '#f6e3a8'); rim.addColorStop(0.35, '#b88a2c'); rim.addColorStop(0.65, '#fff1c4'); rim.addColorStop(1, '#8a6420');
      ctx.fillStyle = rim; rr(ctx, x, y, w, h, r); ctx.fill(); ctx.shadowColor = 'transparent';
      const bg = ctx.createLinearGradient(x, y, x, y + h); bg.addColorStop(0, '#1b1c22'); bg.addColorStop(1, '#0a0a0d');
      ctx.fillStyle = bg; rr(ctx, x + 2.5 * u, y + 2.5 * u, w - 5 * u, h - 5 * u, r - 2 * u); ctx.fill();
      // чип
      const cg = ctx.createLinearGradient(cx0, cy0, cx0 + cw, cy0 + chh); cg.addColorStop(0, '#f3d98b'); cg.addColorStop(1, '#a7792a');
      ctx.fillStyle = cg; rr(ctx, cx0, cy0, cw, chh, 4 * u); ctx.fill();
      ctx.strokeStyle = 'rgba(60,40,0,0.55)'; ctx.lineWidth = 1 * u; ctx.beginPath();
      ctx.moveTo(cx0 + cw / 3, cy0); ctx.lineTo(cx0 + cw / 3, cy0 + chh); ctx.moveTo(cx0 + cw * 2 / 3, cy0); ctx.lineTo(cx0 + cw * 2 / 3, cy0 + chh); ctx.moveTo(cx0, cy0 + chh / 2); ctx.lineTo(cx0 + cw, cy0 + chh / 2); ctx.stroke();
      ctx.restore();
    });
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.font = font(9.5 * u, 700);
    ctx.fillText('НОМЕР', x + w - 14 * u, cy0 + chh / 2);
    // цифры: код страны отдельно, остальное крупно
    const m = phone.match(/^(\+\d{1,4})\s*(.*)$/) || [0, '', phone];
    const gold = ctx.createLinearGradient(0, y + h * 0.4, 0, y + h * 0.9); gold.addColorStop(0, '#fff6d8'); gold.addColorStop(1, '#e2b557');
    ctx.textAlign = 'center'; ctx.fillStyle = gold;
    ctx.font = font(15 * u, 700); ctx.fillText(m[1], 0, y + h * 0.5);
    let fs = 24 * u; ctx.font = font(fs, 800); const tw = ctx.measureText(m[2]).width; if (tw > w - 26 * u) { fs *= (w - 26 * u) / tw; ctx.font = font(fs, 800); }
    ctx.fillText(m[2], 0, y + h * 0.75);
    ctx.textBaseline = 'alphabetic';
    // блик
    const sp = ((a * 0.45) % 1.6) - 0.3, bx = x + w * sp;
    ctx.save(); rr(ctx, x, y, w, h, r); ctx.clip();
    const sh = ctx.createLinearGradient(bx - 40 * u, 0, bx + 40 * u, 0); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.5, 'rgba(255,255,255,0.16)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
    const sx0 = Math.max(x, bx - 40 * u), sx1 = Math.min(x + w, bx + 40 * u); // за пределами полосы градиент прозрачный
    if (sx1 > sx0) { ctx.fillStyle = sh; ctx.fillRect(sx0, y, sx1 - sx0, h); } ctx.restore();
    ctx.restore();
  }
  // ценник: «⭐ 2 500» в углу карточки
  function priceTag(ctx, x, y, price, u) {
    const s = String(price).trim(), txt = /^[\d\s.,]+$/.test(s) ? Number(s.replace(/[\s,]/g, '')).toLocaleString('ru-RU') : s;
    ctx.save(); ctx.font = font(12.5 * u, 700); const w = ctx.measureText(txt).width + 32 * u, h = 24 * u;
    ctx.fillStyle = 'rgba(0,0,0,0.42)'; rr(ctx, x, y, w, h, h / 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,102,0.5)'; ctx.lineWidth = 1 * u; ctx.stroke();
    ctx.fillStyle = '#ffd666'; ctx.save(); ctx.translate(x + 13 * u, y + h / 2); star5(ctx, 6.5 * u); ctx.restore();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x + 23 * u, y + h / 2 + 0.5 * u);
    ctx.restore();
  }
  // светлее (k > 0) или темнее (k < 0), на выходе hex
  function tone(hex, k) { const n = parseInt(hex.slice(1), 16), f = v => clamp(Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)), 0, 255).toString(16).padStart(2, '0'); return '#' + f(n >> 16 & 255) + f(n >> 8 & 255) + f(n & 255); }
  // светлее (k > 0) или темнее (k < 0), на выходе hex
  function tone(hex, k) { const n = parseInt(hex.slice(1), 16), f = v => clamp(Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)), 0, 255).toString(16).padStart(2, '0'); return '#' + f(n >> 16 & 255) + f(n >> 8 & 255) + f(n & 255); }
  function fitText(ctx, s, x, y, maxW, px, wt) { ctx.font = font(px, wt); const w = ctx.measureText(s).width; if (w > maxW) ctx.font = font(px * maxW / w, wt); ctx.fillText(s, x, y); }

  /* Развевающийся флаг: плоский флаг режем на вертикальные полоски и сдвигаем по волне, складки — градиентом поверх. */
  let clothC = null;
  function cloth(ctx, cc, cx, cy, w, t) {
    const h = w * 0.68, amp = w * 0.045, cw = Math.max(4, Math.ceil(w)), sh = Math.max(4, Math.ceil(h)), ch = Math.ceil(h + amp * 4), waves = 1.3, ph0 = t * 2.3;
    const flat = layer('spr', ['flat', cc, cw, sh].join('|'), cw, sh, c => window.FLAGS.draw(c, cc, 0, 0, cw, sh));
    clothC = fitCanvas(clothC, cw, ch); const c = clothC.getContext('2d'), st = Math.max(1, Math.round(cw / 90));
    const at = k => { const p = k * waves * Math.PI * 2 - ph0, e = 0.3 + 0.7 * k; return [Math.sin(p) * amp * e + amp * 2, Math.cos(p) * e]; };
    // каждая полоска ещё и наклонена по касательной к волне — край флага гладкий, без ступенек
    for (let i = 0; i < cw; i += st) { const b = Math.min(st + 1, cw - i), y0 = at(i / cw)[0], k = (at((i + st) / cw)[0] - y0) / st; c.setTransform(1, k, 0, 1, i, y0); c.drawImage(flat, i, 0, b, sh, 0, 0, b, sh); }
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'source-atop'; const g = c.createLinearGradient(0, 0, cw, 0);
    for (let i = 0; i <= 14; i++) { const q = at(i / 14)[1]; g.addColorStop(i / 14, q > 0 ? `rgba(255,255,255,${(q * 0.24).toFixed(3)})` : `rgba(0,0,0,${(-q * 0.34).toFixed(3)})`); }
    c.fillStyle = g; c.fillRect(0, 0, cw, ch); c.globalCompositeOperation = 'source-over';
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.05);
    sprite(ctx, ['clothsh', cw].join('|'), -w / 2, -h / 2, w, h, Math.ceil(w * 0.2), c2 => { c2.shadowColor = 'rgba(0,0,0,0.5)'; c2.shadowBlur = w * 0.09; c2.shadowOffsetY = w * 0.05; c2.fillStyle = 'rgba(0,0,0,0.5)'; c2.fillRect(-w / 2 + w * 0.04, -h / 2 + h * 0.08, w * 0.92, h * 0.86); });
    ctx.drawImage(clothC, -w / 2, -h / 2 - amp * 2, w, ch); ctx.restore();
  }

  function numPattern(ctx, x, y, W, H, u, pat, code) {
    if (pat === 'none') return;
    ctx.save(); ctx.fillStyle = ctx.strokeStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 1 * u;
    for (let r = 0; r * 21 * u < H; r++) for (let q = 0; q * 30 * u < W + 30 * u; q++) {
      const a = x + (q + (r % 2 ? 0.5 : 0)) * 30 * u, b = y + 9 * u + r * 21 * u; ctx.globalAlpha = pat === 'code' ? 0.085 : 0.15;
      if (pat === 'code') { ctx.font = font(8 * u, 800); ctx.fillText(code.split(' ')[0], a, b); }
      else if (pat === 'snow') { ctx.beginPath(); for (let k = 0; k < 3; k++) { const an = k * Math.PI / 3, dx = Math.cos(an) * 5.5 * u, dy = Math.sin(an) * 5.5 * u; ctx.moveTo(a - dx, b - dy); ctx.lineTo(a + dx, b + dy); } ctx.stroke(); }
      else sparkle(ctx, a, b, 4 * u);
    }
    ctx.restore();
  }

  /* NFT-номер страны: компактная полоска — флаг слева, название, код и число справа. Фон, узор и все надписи меняются. */
  const isStrip = it => /^num:/.test(it.art || '');
  const NUM_PATS = { code: 'Код страны', snow: 'Снежинки', stars: 'Искры', none: 'Без узора' };
  function numInfo(e) {
    const it = e.it, cc = it.country || 'BY', f = flagInfo(cc);
    return { cc, f, bk: backOf(it.back || 'auto', cc), code: (it.phone || '').trim() || (f.dial ? '+' + f.dial : cc), name: (it.nftName || '').trim() || f.name || cc,
      num: it.num === '-' ? '' : (it.num || '#' + (1000 + hash(it.id) % 9000)), label: it.label === '-' ? '' : (it.label || (e.me ? 'Вы подарили номер' : e.p.name + ' дарит вам номер')) };
  }
  // длинная подпись в две строки: плашки слиты в одну фигуру
  function labelRows(ctx, s, u, maxW) { return wrap(ctx, s, maxW, font(12.6 * u, 500)).slice(0, 3).map(l => l.segs.map(g => g.s).join('').trim()); }
  function labelDraw(ctx, T, u, rows, cx, y) {
    ctx.font = font(12.6 * u, 500); const p = new Path2D(); rows.forEach((s, i) => { const w = ctx.measureText(s).width + 18 * u, top = y + (i ? i * 17 - 4 : 0) * u, h = (i ? 25 : 21) * u; p.roundRect(cx - w / 2, top, w, h, 10 * u); });
    ctx.fillStyle = T.pill; ctx.fill(p); ctx.fillStyle = T.pillInk; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; rows.forEach((s, i) => ctx.fillText(s, cx, y + (10.8 + i * 17) * u)); ctx.textBaseline = 'alphabetic';
  }
  function numLabel(ctx, T, u, label, cx, y, maxW) {
    ctx.font = font(12.5 * u, 600); const s = fit(ctx, label, maxW), hw = ctx.measureText(s).width + 24 * u;
    ctx.fillStyle = T.pill; rr(ctx, cx - hw / 2, y, hw, 25 * u, 12.5 * u); ctx.fill(); ctx.fillStyle = T.pillInk; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, cx, y + 12.9 * u); ctx.textBaseline = 'alphabetic';
  }
  const DESIGNS = { nft: 'Коллекционный', strip: 'Полоска', card: 'Карточка', mini: 'Плитка', full: 'Весь флаг', clean: 'Без рамки', holo: 'Голограмма', globe: 'Снежный шар', gift: 'Подарок', line: 'Со строчкой', bow: 'Сердце с бантом', heart: 'Сердце, маленькая карточка' };
  const HOLO = ['#8ff5ff', '#b79bff', '#ff9fe0', '#ffe59a', '#9dffc4', '#8fb8ff'], GOLD5 = ['#fff1bd', '#d19c38', '#fff4cf', '#b27a20', '#f1cf78'];
  const bands = (ctx, w, h, list) => { const g = ctx.createLinearGradient(0, 0, w, h); list.forEach((c, i) => g.addColorStop(i / (list.length - 1), c)); return g; };
  const glow2 = (ctx, bk, w, h, fy, r) => { const g = ctx.createRadialGradient(w / 2, fy, 0, w / 2, fy, r); g.addColorStop(0, bk[1]); g.addColorStop(1, bk[2]); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); };
  const txt = (ctx, s, x, y, maxW, px, wt, c, al) => { ctx.textAlign = al || 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = c; fitText(ctx, s, x, y, maxW, px, wt); };
  /* Дизайны номера. Размеры — в условных точках (умножаются на u). fill — что под флагом (один раз, из спрайта),
     flag — [x, y, ширина], over — стекло и блики поверх флага, text — надписи после открытия. */
  // строчка под номером: до двух строк, чтобы влезала целиком — шрифт уменьшаем
  function songLine(c, s, cx, y, maxW, px, col, max) { // max = 3: длинный текст ложится в три строки, а не мельчает
    if (!s) return; let ls = wrap(c, s, maxW, font(px, 600)); const P0 = px; while (ls.length > 2 && px > (max ? 11.5 : 9)) { px -= 0.5; ls = wrap(c, s, maxW, font(px, 600)); }
    if (max && ls.length > 2) for (px = Math.min(P0, 13); px > 8; px -= 0.5) { ls = wrap(c, s, maxW, font(px, 600)); if (ls.length <= max) break; }
    for (let w = maxW - 6; ls.length === 2 && w > maxW * 0.5; w -= 6) { const q = wrap(c, s, w, font(px, 600)); if (q.length > 2) break; ls = q; } // ровные строки без одинокого слова
    ls = ls.slice(0, max || 2); c.font = font(px, 600); c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle';
    ls.forEach((l, i) => c.fillText(l.segs.map(g => g.s).join('').trim(), cx, y + (i - (ls.length - 1) / 2) * px * 1.28));
  }
  function heartPath(c, s) { c.beginPath(); c.moveTo(0, -0.24 * s); c.bezierCurveTo(-0.1 * s, -0.5 * s, -0.56 * s, -0.5 * s, -0.54 * s, -0.08 * s); c.bezierCurveTo(-0.52 * s, 0.2 * s, -0.16 * s, 0.34 * s, 0, 0.52 * s); c.bezierCurveTo(0.16 * s, 0.34 * s, 0.52 * s, 0.2 * s, 0.54 * s, -0.08 * s); c.bezierCurveTo(0.56 * s, -0.5 * s, 0.1 * s, -0.5 * s, 0, -0.24 * s); c.closePath(); }
  // сердце из флага, которое на глазах перевязывают золотой лентой
  function bowHeart(ctx, cc, s, a, t, still) { // still: сердце сразу на месте, только лёгкий толчок
    const inn = still ? 0.9 + 0.1 * back(clamp(a / 0.3, 0, 1)) : back(clamp(a / 0.45, 0, 1)), band = ease((a - 0.4) / 0.5), knot = back(clamp((a - 0.8) / 0.45, 0, 1)), squeeze = 1 - 0.06 * Math.sin(clamp((a - 0.75) / 0.4, 0, 1) * Math.PI);
    ctx.save(); ctx.rotate(Math.sin(t * 1.5) * 0.035); ctx.scale(inn * squeeze, inn * (2 - squeeze));
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 7; ctx.fillStyle = '#222'; heartPath(ctx, s); ctx.fill(); ctx.restore();
    ctx.save(); heartPath(ctx, s); ctx.clip(); window.FLAGS.draw(ctx, cc, -0.7 * s, -0.5 * s, 1.4 * s, 1.05 * s);
    let g = ctx.createRadialGradient(-0.2 * s, -0.25 * s, 0.05 * s, 0, 0, 0.75 * s); g.addColorStop(0, 'rgba(255,255,255,0.35)'); g.addColorStop(0.45, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,0.42)'); ctx.fillStyle = g; ctx.fillRect(-s, -s, 2 * s, 2 * s);
    ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.ellipse(-0.3 * s, -0.26 * s, 0.13 * s, 0.055 * s, -0.7, 0, 7); ctx.fill(); ctx.restore();
    const gold = (y0, y1) => { const q = ctx.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, '#ffe98a'); q.addColorStop(0.45, '#ffc51f'); q.addColorStop(1, '#c97f06'); return q; };
    if (band > 0) {
      const y = 0.03 * s, h = 0.14 * s, w = 0.545 * s; ctx.save(); ctx.beginPath(); ctx.rect(-w - 2, -s, (w * 2 + 4) * band, 2 * s); ctx.clip();
      ctx.beginPath(); ctx.moveTo(-w, y - h / 2 - 0.05 * s); ctx.quadraticCurveTo(0, y - h / 2 + 0.07 * s, w, y - h / 2 - 0.05 * s); ctx.lineTo(w * 0.94, y + h / 2 - 0.03 * s); ctx.quadraticCurveTo(0, y + h / 2 + 0.07 * s, -w * 0.94, y + h / 2 - 0.03 * s); ctx.closePath(); ctx.fillStyle = gold(y - h, y + h); ctx.fill(); ctx.restore();
    }
    if (a > 0.8) {
      ctx.save(); ctx.translate(0, 0.07 * s); ctx.scale(knot, knot); ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(140,84,0,0.55)'; ctx.lineWidth = 0.012 * s;
      for (const d of [-1, 1]) {
        ctx.save(); ctx.scale(d, 1);
        ctx.fillStyle = gold(0, 0.36 * s); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(0.1 * s, 0.14 * s, 0.14 * s, 0.34 * s); ctx.lineTo(0.21 * s, 0.27 * s); ctx.lineTo(0.29 * s, 0.29 * s); ctx.quadraticCurveTo(0.22 * s, 0.1 * s, 0.05 * s, -0.02 * s); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = gold(-0.2 * s, 0.13 * s); ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(0.08 * s, -0.24 * s, 0.36 * s, -0.27 * s, 0.35 * s, -0.05 * s); ctx.bezierCurveTo(0.34 * s, 0.14 * s, 0.12 * s, 0.13 * s, 0, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(150,88,0,0.5)'; ctx.beginPath(); ctx.moveTo(0.07 * s, -0.01 * s); ctx.bezierCurveTo(0.14 * s, -0.13 * s, 0.27 * s, -0.14 * s, 0.27 * s, -0.04 * s); ctx.bezierCurveTo(0.26 * s, 0.05 * s, 0.15 * s, 0.05 * s, 0.07 * s, -0.01 * s); ctx.fill(); ctx.restore();
      }
      ctx.fillStyle = gold(-0.08 * s, 0.09 * s); rr(ctx, -0.075 * s, -0.075 * s, 0.15 * s, 0.155 * s, 0.05 * s); ctx.fill(); ctx.stroke(); ctx.restore();
    }
    ctx.restore();
  }
  // карточка-подарок: рамка, мягкий свет за флагом, снежинки по углам, ленточка и кнопка
  const SHEER = { Стекло: 'rgba(8,20,92,0.42)', Дымка: 'rgba(38,38,42,0.44)', Графит: 'rgba(36,36,38,0.95)', 'Зелёное стекло': 'rgba(102,137,66,0.88)', 'Зимнее стекло': 'rgba(130,141,146,0.88)', 'Ягодное стекло': 'rgba(118,12,98,0.4)', 'Чёрный дым': '#171213' };
  function sheer(c, o, w, h) { let f = SHEER[o.bk[0]]; if (o.bk[0] === 'Чёрный дым') { f = c.createLinearGradient(w * 0.2, h * 0.92, w * 1.02, -h * 0.04); [['#0e0a0b', 0], ['#171213', 0.42], ['#332d2e', 0.68], ['#7a7576', 1]].forEach(([k, v]) => f.addColorStop(v, k)); } c.fillStyle = f; c.fillRect(0, 0, w, h); }
  function giftBack(c, o, w, h, fy) {
    if (SHEER[o.bk[0]]) { // полупрозрачная карточка: цвет берёт у обоев
      sheer(c, o, w, h); const q = c.createRadialGradient(w / 2, fy, 0, w / 2, fy, w * 0.6); q.addColorStop(0, 'rgba(255,255,255,0.13)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(0, 0, w, h); if (o.ribbon) ribbon(c, 0, 0, w, o.ribbon, 'rgba(5,10,60,0.6)', 1.2); return;
    }
    c.fillStyle = '#3c3f47'; c.fillRect(0, 0, w, h); c.save(); rr(c, 4, 4, w - 8, h - 8, 22); c.clip(); const g = c.createRadialGradient(w / 2, fy + 14, 0, w / 2, fy + 30, w * 0.78); g.addColorStop(0, tone(o.bk[1], 0.1)); g.addColorStop(0.5, o.bk[1]); g.addColorStop(1, o.bk[2]); c.fillStyle = g; c.fillRect(0, 0, w, h); o.pic(c);
    c.strokeStyle = tone(o.bk[2], -0.35); c.lineCap = 'round';
    [[40, 30, 9, 0.6], [24, 62, 6, 0.45], [44, 92, 8, 0.5], [212, 96, 8, 0.5], [236, 70, 6, 0.4], [204, 34, 6, 0.4], [20, 122, 8, 0.45], [240, 132, 9, 0.45], [22, h - 40, 9, 0.5], [238, h - 34, 8, 0.45]].forEach(([x, y, r, a], i) => { c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate(i); c.lineWidth = r * 0.17; for (let k = 0; k < 6; k++) { c.rotate(Math.PI / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, r); c.moveTo(-r * 0.25, r * 0.82); c.lineTo(0, r * 0.55); c.lineTo(r * 0.25, r * 0.82); c.stroke(); } c.restore(); });
    if (o.ribbon) ribbon(c, 4, 4, w - 8, o.ribbon, tone(o.bk[2], -0.28), 1.2);
    c.restore();
  }
  function giftBtn(c, o, cx, cy, t, sm) {
    if (!o.btn) return; const bw = sm ? 124 : 136, bh = sm ? 32 : 36; c.fillStyle = o.bk[0] === 'Чёрный дым' ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.17)'; rr(c, cx - bw / 2, cy - bh / 2, bw, bh, bh / 2); c.fill(); txt(c, o.btn, cx, cy + 0.5, bw - 16, sm ? 14.2 : 16, 700, '#fff'); c.fillStyle = '#fff';
    const al = c.globalAlpha; for (let i = 0; i < (sm ? 4 : 12); i++) { const p = (t * 0.45 + i * 0.381) % 1, x = cx + ((i * 0.618) % 1 - 0.5) * (bw - 8), y = cy + ((i * 0.37) % 1 - 0.5) * 32 - p * 5; c.globalAlpha = al * Math.sin(p * Math.PI) * 0.9; sparkle(c, x, y, 1.4 + (i % 3) * 0.6); } c.globalAlpha = al;
  }
  const NUMD = {
    line: { w: 256, h: 216, r: 28, line: 1, flag: [128, 72, 122], fill(c, o) { glow2(c, o.bk, 256, 216, 70, 190); o.pic(c); o.pattern(c); },
      text(c, o) { txt(c, o.name + '  ' + o.code, 128, 143, 224, 20, 800, '#fff'); songLine(c, o.line, 128, 179, 224, 14.5, 'rgba(255,255,255,0.9)'); if (o.num) txt(c, o.num, 18, 24, 70, 12.5, 700, 'rgba(255,255,255,0.85)', 'left'); }, stars: [[36, 60], [222, 34], [214, 116]] },
    gift: { w: 260, h: 234, r: 26, line: 1, frame: 1, flag: [130, 64, 114], flat: 1, fill(c, o) { giftBack(c, o, 260, 234 - o.cut, 64); },
      text(c, o, t) { txt(c, o.name + ' [' + o.code + ']', 130, 128, 230, 18.5, 700, '#fff'); songLine(c, o.line, 130, 155, 232, 14, 'rgba(255,255,255,0.92)'); giftBtn(c, o, 130, 196, t); }, stars: [] },
    // без строчки название и кнопка сдвигаются к центру
    bow: { w: 260, h: 290, r: 26, line: 1, frame: 1, flag: [130, 90, 128], art: 1, fill(c, o) { giftBack(c, o, 260, 290 + o.more - o.cut, 90); },
      text(c, o, t) { const e = o.line ? 0 : 1; txt(c, o.name + ' [' + o.code + ']', 130, 184 + e * 9, 230, 18.5 + e * 1.5, 700, '#fff'); if (o.big) bigDraw(c, o.big, 130, 199, o.age); else songLine(c, o.line, 130, 211, 232, 14 * (o.tk || 1), 'rgba(255,255,255,0.92)'); giftBtn(c, o, 130, 252 + o.more - e * 9, t); }, stars: [] },
    heart: { w: 212, h: 238, r: 27, line: 1, frame: 1, grow: 1, flag: [106, 76, 104], art: 1, fill(c, o) { const H = 238 + o.more - o.cut; if (SHEER[o.bk[0]]) sheer(c, o, 212, H); else giftBack(c, o, 212, H, 76); const g = c.createRadialGradient(106, 76, 10, 106, 76, 96); g.addColorStop(0, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 212, 180); },
      text(c, o, t) { txt(c, (o.head || o.name + '  ' + o.code).replace(/^-$/, ''), 106, 149.5, 190, 16.5, 700, '#fff'); c.font = font(12.6, 500); c.fillStyle = 'rgba(255,255,255,0.96)'; c.textAlign = 'center'; c.textBaseline = 'middle'; o.rows.forEach((l, i) => c.fillText(l, 106, 168.5 + i * 15.5)); giftBtn(c, o, 106, 204 + o.more, t, 1); }, stars: [] },
    mini: { w: 184, h: 200, r: 30, flag: [92, 78, 128], fill(c, o) { glow2(c, o.bk, 184, 200, 74, 160); o.pic(c); o.pattern(c); },
      text(c, o) { txt(c, o.name, 92, 149, 160, 19, 800, '#fff'); txt(c, o.code + (o.num ? '  ·  ' + o.num : ''), 92, 173, 160, 13.5, 600, 'rgba(255,255,255,0.75)'); }, stars: [[26, 28], [158, 122], [160, 26]] },
    full: { w: 236, h: 160, r: 26, rim: 'gold', flag: [118, 78, 268], fill(c, o) { glow2(c, o.bk, 236, 160, 76, 170); },
      over(c) { const g = c.createLinearGradient(0, 70, 0, 160); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.8)'); c.fillStyle = g; c.fillRect(0, 0, 236, 160); },
      text(c, o) { txt(c, o.name, 18, 112, 130, 14, 700, 'rgba(255,255,255,0.88)', 'left'); txt(c, o.code, 18, 136, 145, 27, 800, '#fff', 'left'); txt(c, o.num, 219, 137, 54, 14, 700, 'rgba(255,255,255,0.88)', 'right'); }, stars: [[208, 24], [30, 28]] },
    clean: { w: 230, h: 204, bare: 1, flag: [115, 84, 184], fill() { },
      text(c, o) { c.save(); c.shadowColor = 'rgba(0,0,0,0.25)'; c.shadowBlur = 16; c.shadowOffsetY = 4; c.fillStyle = '#fff'; rr(c, 18, 160, 194, 40, 20); c.fill(); c.restore(); txt(c, o.code, 34, 180.5, 78, 18, 800, tone(window.FLAGS.main(o.cc), -0.25), 'left'); txt(c, o.name, 197, 180.5, 82, 14.5, 700, '#23262e', 'right'); if (o.num) { c.fillStyle = 'rgba(0,0,0,0.5)'; rr(c, 178, 8, 50, 21, 10.5); c.fill(); txt(c, o.num, 203, 19, 42, 11.5, 700, '#fff'); } }, stars: [[16, 30], [222, 60], [206, 138]] },
    holo: { w: 176, h: 232, r: 24, rim: 'holo', flag: [88, 100, 126], fill(c, o) { c.fillStyle = '#14161d'; c.fillRect(0, 0, 176, 232); c.globalAlpha = 0.4; c.fillStyle = bands(c, 176, 232, HOLO); c.fillRect(0, 0, 176, 232); c.globalAlpha = 1; const g = c.createRadialGradient(88, 98, 12, 88, 98, 150); g.addColorStop(0, hexA(o.bk[1], 0.55)); g.addColorStop(1, o.bk[2]); c.fillStyle = g; c.globalAlpha = 0.85; c.fillRect(0, 0, 176, 232); c.globalAlpha = 1; o.pic(c); o.pattern(c); },
      text(c, o) { txt(c, o.num, 18, 25, 110, 12.5, 700, 'rgba(255,255,255,0.9)', 'left'); txt(c, o.code, 88, 173, 144, 32, 800, '#fff'); txt(c, o.name, 88, 203, 144, 15, 600, 'rgba(255,255,255,0.8)'); }, stars: [[153, 25], [28, 152], [150, 146]] },
    globe: { w: 196, h: 226, bare: 1, ball: [98, 92, 90], flag: [98, 88, 124],
      fill(c, o) {
        c.save(); c.shadowColor = 'rgba(0,0,0,0.4)'; c.shadowBlur = 18; c.shadowOffsetY = 8; c.fillStyle = bands(c, 196, 0, ['#5b2410', '#b3622e', '#8a431c', '#481a0a']); c.beginPath(); c.moveTo(34, 158); c.lineTo(162, 158); c.lineTo(178, 212); c.quadraticCurveTo(98, 226, 18, 212); c.closePath(); c.fill(); c.restore();
        c.save(); c.beginPath(); c.arc(98, 92, 90, 0, 7); c.clip(); glow2(c, o.bk, 196, 200, 80, 110); o.pic(c); c.fillStyle = 'rgba(255,255,255,0.1)'; c.fillRect(0, 0, 196, 200); c.restore();
      },
      over(c) {
        c.save(); c.beginPath(); c.arc(98, 92, 90, 0, 7); c.clip(); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(98, 176, 86, 27, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(150,180,220,0.35)'; c.beginPath(); c.ellipse(116, 186, 70, 21, 0, 0, 7); c.fill();
        const g = c.createRadialGradient(68, 56, 45, 68, 56, 122); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,0.42)'); c.fillStyle = g; c.fillRect(0, 0, 196, 200); c.restore();
        c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 2; c.beginPath(); c.arc(98, 92, 89, 0, 7); c.stroke(); c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.arc(98, 92, 76, Math.PI * 1.12, Math.PI * 1.34); c.stroke();
        c.fillStyle = bands(c, 196, 0, GOLD5); rr(c, 32, 180, 132, 26, 7); c.fill();
      },
      text(c, o) { txt(c, o.code + ' · ' + o.name, 98, 193.5, 118, 14, 800, '#3a2205'); if (o.num) txt(c, o.num, 98, 163, 80, 12, 800, 'rgba(40,60,95,0.75)'); }, stars: [] },
  };
  // дополнительные дизайны и анимации номеров — в numfx.js
  const HX = { clamp, ease, back, hash, rnd, font, rr, txt, fitText, songLine, bands, glow2, tone, hexA, sparkle, star5, cloth, sprite, layer, giftBtn, giftBack, wrap, cover, GOLD5, HOLO, numLabel, numInfo, fitCanvas: (...a) => fitCanvas(...a), bigDraw: (...a) => bigDraw(...a) };
  const FXN = Object.assign({ designs: {}, names: {} }, window.NUMFX && window.NUMFX(HX));
  const LOGIN = window.PHONEFX({ clamp, rr, FONT, layer: (...a) => layer(...a) }); // сцена «Ввод номера» — в phonefx.js
  Object.assign(NUMD, FXN.designs); Object.assign(DESIGNS, FXN.names);
  const BIGS = { bow: 1, angel: 1, angelheart: 1, mammoth: 1 }; // дизайны, где строчка бывает крупной
  function numDesign(ctx, e, env, d) {
    const { u, T, M, t } = env, it = e.it, ttl = (env.P.chat.title || '').trim(), o = Object.assign(numInfo(e), { from: e.p.id === env.P.chat.head && ttl ? ttl : e.p.nick || e.p.name, line: (it.line || '').trim(), btn: btnOf(it, env.P), ribbon: it.ribbon === '-' || it.design === 'heart' ? '' : (it.ribbon || 'подарок') }), lab = d.grow && o.label ? labelRows(ctx, o.label, u, env.S.w * 0.86) : null; o.more = 0; o.age = t - e.show; o.tk = clamp(+env.P.chat.txtK || 1, 0.7, 1.4); o.big = BIGS[it.design] ? bigRows(ctx, it, env.P, 236, 1) : null; if (o.big) { o.more = Math.max(0, o.big.h - 21); d = Object.assign({}, d, { h: d.h + o.more }); } o.move = it.move; o.skin = it.skin; o.head = (it.head || '').trim();
    if (d.grow) { const cut = w => wrap(ctx, o.line, w, font(12.6, 500)).slice(0, 6).map(l => l.segs.map(g => g.s).join('').trim()); o.rows = o.line ? cut(186) : []; for (let w = 180, n = o.rows.length; n > 1 && [...o.rows[n - 1]].length < 4 && w > 110; w -= 6) { const q = cut(w); if (q.length > n) break; o.rows = q; } // смайлик не остаётся один на строке
      o.more = o.rows.length ? (o.rows.length - 1) * 15.5 : -18; d = Object.assign({}, d, { h: d.h + o.more }); }
    o.cut = o.btn ? 0 : { gift: o.line ? 38 : 62, bow: o.line ? 46 : 56, heart: 40 }[it.design] || 0; if (o.cut) d = Object.assign({}, d, { h: d.h - o.cut }); // без кнопки карточка ниже
    const W = d.w * u, H = d.h * u, headH = lab ? (lab.length * 17 + 14) * u : o.label ? 33 * u : 0, bgM = it.media && M(it.media), pat = it.pat || 'code';
    o.pattern = c => numPattern(c, 0, 0, d.w, d.h, 1, pat, o.code);
    o.pic = c => { if (bgM) { cover(c, bgM.el, bgM.w, bgM.h, 0, 0, d.w, d.h); c.fillStyle = 'rgba(0,0,0,0.38)'; c.fillRect(0, 0, d.w, d.h); } };
    const maxW = Math.min(330 * u, env.S.w - 40 * u);
    return { w: W, h: headH + H, center: 1, draw(ctx, x, y) {
      if (lab) labelDraw(ctx, T, u, lab, x + W / 2, y); else if (o.label) numLabel(ctx, T, u, o.label, x + W / 2, y, maxW);
      const py = y + headH, fx = x + d.flag[0] * u, cy = py + d.flag[1] * u, fw = d.flag[2] * u;
      const local = f => c => { c.save(); c.translate(x, py); c.scale(u, u); f(c); c.restore(); };
      const mo = d.moves && d.moves[it.move], ag = t - e.show, live = mo && (mo.loop || ag < mo.len); // короткое движение всей карточки
      ctx.save(); if (live) { ctx.translate(x, py); ctx.scale(u, u); mo.pre(ctx, ag, t, o); ctx.scale(1 / u, 1 / u); ctx.translate(-x, -py); }
      const key = [it.design, o.ribbon, u, o.bk[1], o.bk[2], pat, o.code, o.cc, o.more, o.cut, bgM ? mediaId(bgM) : ''].join('|'), pad = Math.ceil(24 * u);
      sprite(ctx, 'nd|' + key, x, py, W, H, pad, local(c => {
        if (d.bare) { d.fill(c, o); return; }
        if (!SHEER[o.bk[0]]) { c.save(); c.shadowColor = 'rgba(0,0,0,0.36)'; c.shadowBlur = 18 * u; c.shadowOffsetY = 7 * u; c.fillStyle = o.bk[2]; rr(c, 0, 0, d.w, d.h, d.r); c.fill(); c.restore(); }
        c.save(); rr(c, 0, 0, d.w, d.h, d.r); c.clip(); d.fill(c, o); c.restore();
      }));
      const open = it.open ?? 'box', age = open ? t - e.reveal : 9, mv = open ? ease((age - 0.25) / 0.45) : 1;
      if (it.design === 'clean' && mv > 0) { // мягкое сияние и медленные лучи вместо карточки
        ctx.save(); ctx.globalAlpha *= mv; ctx.translate(fx, cy); const R = 112 * u, g = ctx.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g; ctx.fillRect(-R, -R, R * 2, R * 2); ctx.rotate(t * 0.25); for (let i = 0; i < 14; i++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R, i * Math.PI / 7, (i + 0.42) * Math.PI / 7); ctx.fill(); } ctx.restore();
      }
      ctx.save();
      if (d.ball) { ctx.beginPath(); ctx.arc(x + d.ball[0] * u, py + d.ball[1] * u, d.ball[2] * u, 0, 7); ctx.clip(); } else if (!d.bare) { rr(ctx, x, py, W, H, d.r * u); ctx.clip(); }
      openFx(ctx, e, env, fx, cy, cy + 38 * u, 66 * u, { x, y: py, w: W, h: H, noHalo: 1, noShine: d.noShine || it.design === 'clean' }, (sc, al) => {
        ctx.save(); ctx.globalAlpha *= al; ctx.translate(fx, cy); if (it.design !== 'full') ctx.scale(sc, sc); if (typeof d.art === 'function') { ctx.scale(u, u); d.art(ctx, o, open ? t - e.reveal : t - e.show, t); } else if (d.art) { ctx.scale(u, u); bowHeart(ctx, o.cc, d.flag[2], open ? t - e.reveal : t - e.show, t, env.P.chat.solo); }
        else if (d.flat) { const fh = fw * 0.66, R = 7 * u; sprite(ctx, ['nflat', o.cc, fw].join('|'), -fw / 2, -fh / 2, fw, fh, Math.ceil(16 * u), c => { c.save(); c.shadowColor = 'rgba(0,0,0,0.35)'; c.shadowBlur = 12 * u; c.shadowOffsetY = 4 * u; c.fillStyle = '#222'; rr(c, -fw / 2, -fh / 2, fw, fh, R); c.fill(); c.restore(); c.save(); rr(c, -fw / 2, -fh / 2, fw, fh, R); c.clip(); window.FLAGS.draw(c, o.cc, -fw / 2, -fh / 2, fw, fh); c.restore(); }); } else cloth(ctx, o.cc, 0, 0, fw, t); ctx.restore();
      });
      if (d.ball) { ctx.fillStyle = '#fff'; for (let i = 0; i < 30; i++) { const a = (i * 0.618) % 1, v = (i * 0.37 + t * (0.05 + (i % 5) * 0.012)) % 1; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.arc(x + (10 + a * 176 + Math.sin(t + i) * 4) * u, py + v * 184 * u, (1 + (i % 4) * 0.5) * u, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
      ctx.restore();
      if (d.over && (it.design !== 'full' || mv > 0)) { ctx.save(); if (it.design === 'full') ctx.globalAlpha *= mv; sprite(ctx, 'no|' + key, x, py, W, H, 2, local(c => { if (!d.bare) { rr(c, 0, 0, d.w, d.h, d.r); c.clip(); } d.over(c, o); })); ctx.restore(); }
      if (!d.bare && !d.frame) { const lw = d.rim ? 3.6 * u : 1.2 * u; ctx.lineWidth = lw; ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.save(); ctx.translate(x, py); if (d.rim) ctx.strokeStyle = bands(ctx, W, H, d.rim === 'gold' ? GOLD5 : HOLO); rr(ctx, lw / 2, lw / 2, W - lw, H - lw, d.r * u - lw / 2); ctx.stroke(); ctx.restore(); }
      if (mv > 0) {
        ctx.save(); ctx.globalAlpha *= mv; ctx.translate(x, py + (1 - mv) * 8 * u); ctx.scale(u, u); d.text(ctx, o, t);
        ctx.fillStyle = '#fff'; d.stars.forEach(([a, b], i) => { const k = Math.max(0, Math.sin(t * 2.2 + i * 2)); if (k > 0) { ctx.globalAlpha = k * 0.9 * mv; sparkle(ctx, a, b, 5.5); } }); ctx.restore(); ctx.textBaseline = 'alphabetic';
      }
      if (live && mo.top) local(c => mo.top(c, ag, t, o))(ctx);
      ctx.restore(); if (live && mo.post) local(c => mo.post(c, ag, t, o))(ctx);
    } };
  }
  /* Миниатюра дизайна для меню в редакторе */
  function nftThumb(ctx, w, h, P, it, who, design, M) {
    const i2 = Object.assign({}, it, { design, label: '-', open: '', line: '' }), e = { it: i2, p: who, me: who.me, show: 0, reveal: 0 };
    const mk = u => nftCard(ctx, e, { u, T: theme(P), P, M, t: 0.9, S: { x: 0, y: 0, w: 390 * u, h: 700 * u } }), b1 = mk(1), u = Math.min(w * 0.9 / b1.w, h * 0.88 / b1.h), b = mk(u);
    ctx.save(); b.draw(ctx, (w - b.w) / 2, (h - b.h) / 2); ctx.restore();
  }

  /* ---------- футаж со строчками: слова по одному поверх зимней сцены, ниже — номер страны ---------- */
  const SCENES = { tree: 'Ёлка в огнях', night: 'Снежная ночь', fire: 'Камин', city: 'Город и снег', gold: 'Гирлянда', black: 'Чёрный' };
  const glowDot = (c, x, y, r, col, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, hexA(col, a)); g.addColorStop(0.55, hexA(col, a * 0.5)); g.addColorStop(1, hexA(col, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
  const bokeh = (c, x, y, r, col, a) => { c.globalAlpha = a; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, hexA(col, 0.6)); g.addColorStop(0.8, hexA(col, 0.85)); g.addColorStop(0.93, hexA(col, 0.6)); g.addColorStop(1, hexA(col, 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.globalAlpha = 1; };
  const LIGHTS = ['#ffd27a', '#ffb347', '#ff7a45', '#ffe9b8', '#ff5a4d'];
  function fir(c, x, y, h, dark, snow, r) { // ель слоями лап
    const w = h * 0.5; c.lineCap = 'round';
    for (let k = 0; k < 11; k++) { const q = k / 10, yy = y - h + h * (0.06 + q * 0.92), ww = w * (0.08 + q * 0.92);
      for (let i = 0; i < 26; i++) { const a = (i / 25 - 0.5) * 2, ex = x + a * ww * (0.85 + r() * 0.2), ey = yy + Math.abs(a) * h * 0.05 + r() * h * 0.03; c.strokeStyle = dark[(i + k) % dark.length]; c.lineWidth = h * 0.016; c.beginPath(); c.moveTo(x + a * ww * 0.15, yy - h * 0.05); c.quadraticCurveTo(x + a * ww * 0.6, yy - h * 0.025, ex, ey); c.stroke();
        if (snow && r() < 0.6) { c.strokeStyle = `rgba(225,236,250,${0.25 + r() * 0.5})`; c.lineWidth = h * 0.01; c.beginPath(); c.moveTo(x + a * ww * 0.55, yy - h * 0.028); c.lineTo(ex, ey - h * 0.012); c.stroke(); } } }
  }
  function scenePaint(c, W, H, id, seed) {
    const r = rnd(seed), U = Math.min(W, H), lin = (...l) => { const g = c.createLinearGradient(0, 0, 0, H); l.forEach((q, i) => g.addColorStop(i / (l.length - 1), q)); c.fillStyle = g; c.fillRect(0, 0, W, H); };
    if (id === 'tree') {
      lin('#1c0f08', '#2a150a', '#120804'); glowDot(c, W * 0.52, H * 0.5, U * 0.9, '#c96a1e', 0.42);
      for (let i = 0; i < 26; i++) bokeh(c, r() * W, r() * H, U * (0.02 + r() * 0.05), LIGHTS[i % 5], 0.1 + r() * 0.16);
      const th = Math.min(H * 0.86, W * 1.45), tx = W * 0.5, ty = H * 0.97; fir(c, tx, ty, th, ['#0f2413', '#17331a', '#0a1a0d', '#224423'], false, r);
      for (let i = 0; i < 150; i++) { const q = Math.sqrt(r()), x = tx + (r() - 0.5) * th * 0.96 * q, y = ty - th + th * q; glowDot(c, x, y, U * (0.014 + r() * 0.03), LIGHTS[i % 4], 0.85); }
      for (let i = 0; i < 24; i++) { const q = 0.25 + 0.7 * Math.sqrt(r()), x = tx + (r() - 0.5) * th * 0.8 * q, y = ty - th + th * q, b = U * 0.022, g = c.createRadialGradient(x - b * 0.3, y - b * 0.3, 0, x, y, b); g.addColorStop(0, '#ffe2b0'); g.addColorStop(0.35, i % 2 ? '#c8261c' : '#d99a2b'); g.addColorStop(1, i % 2 ? '#4a0806' : '#5b3706'); c.fillStyle = g; c.beginPath(); c.arc(x, y, b, 0, 7); c.fill(); }
      glowDot(c, tx, ty - th, U * 0.16, '#ffdf8f', 0.9); c.save(); c.translate(tx, ty - th); c.fillStyle = '#fff3c4'; star5(c, U * 0.042); c.fill(); c.restore();
    } else if (id === 'night') {
      lin('#0a1430', '#1b2e58', '#4a6493', '#93a7c8'); glowDot(c, W * 0.72, H * 0.2, U * 0.5, '#dfe9ff', 0.5); c.fillStyle = '#f4f7ff'; c.beginPath(); c.arc(W * 0.72, H * 0.2, U * 0.06, 0, 7); c.fill();
      for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(255,255,255,${0.2 + r() * 0.5})`; c.fillRect(r() * W, r() * H * 0.5, U * 0.003, U * 0.003); }
      for (let i = 0; i < 9; i++) fir(c, (i + r() * 0.5) * W / 8, H * 0.86, U * (0.34 + r() * 0.2), ['#22375f', '#2a426d'], true, r);
      [[0.08, 0.95], [0.93, 1.05], [0.3, 0.6]].forEach(([a, k]) => fir(c, W * a, H * 0.95, U * k, ['#0b1a2c', '#10243a', '#081322'], true, r));
      const g = c.createLinearGradient(0, H * 0.82, 0, H); g.addColorStop(0, '#c9d7ee'); g.addColorStop(1, '#6f86b0'); c.fillStyle = g; c.beginPath(); c.moveTo(0, H * 0.88); c.quadraticCurveTo(W * 0.3, H * 0.82, W * 0.6, H * 0.88); c.quadraticCurveTo(W * 0.85, H * 0.92, W, H * 0.86); c.lineTo(W, H); c.lineTo(0, H); c.fill();
    } else if (id === 'fire') {
      lin('#140705', '#1f0a05', '#0c0402'); const fx = W * 0.5, fy = H * 0.74, fw = Math.min(W * 0.56, H * 0.6), fh = fw * 0.72;
      for (let y = 0, k = 0; y < H; y += U * 0.05, k++) for (let x = k % 2 ? -U * 0.06 : 0; x < W; x += U * 0.12) { c.fillStyle = `rgba(${70 + r() * 40},${28 + r() * 14},14,0.5)`; rr(c, x + 1, y + 1, U * 0.115, U * 0.045, U * 0.006); c.fill(); }
      c.fillStyle = '#090302'; rr(c, fx - fw / 2, fy - fh / 2, fw, fh, U * 0.03); c.fill(); glowDot(c, fx, fy + fh * 0.2, fw * 1.25, '#ff7a1c', 0.7);
      for (let i = 0; i < 46; i++) { const x = fx + (r() - 0.5) * fw * 0.62, k = 1 - Math.abs(x - fx) / (fw * 0.36), h = fh * (0.25 + 0.6 * k * r()), b = fy + fh * 0.4, w = fw * 0.055, g = c.createLinearGradient(0, b - h, 0, b); g.addColorStop(0, 'rgba(255,90,10,0)'); g.addColorStop(0.5, 'rgba(255,140,30,0.55)'); g.addColorStop(1, 'rgba(255,236,170,0.9)'); c.fillStyle = g; c.beginPath(); c.moveTo(x - w, b); c.quadraticCurveTo(x - w * 0.8, b - h * 0.5, x + (r() - 0.5) * w, b - h); c.quadraticCurveTo(x + w, b - h * 0.45, x + w, b); c.fill(); }
      c.strokeStyle = '#1d0b05'; c.lineWidth = fh * 0.1; c.lineCap = 'round'; [[-0.3, 0.44, 0.24, 0.36], [-0.24, 0.36, 0.3, 0.44]].forEach(q => { c.beginPath(); c.moveTo(fx + fw * q[0], fy + fh * q[1]); c.lineTo(fx + fw * q[2], fy + fh * q[3]); c.stroke(); });
      const my = fy - fh / 2 - U * 0.09; c.fillStyle = '#3b1a0c'; c.fillRect(fx - fw * 0.68, my, fw * 1.36, U * 0.045); c.fillStyle = 'rgba(255,190,110,0.25)'; c.fillRect(fx - fw * 0.68, my, fw * 1.36, U * 0.006);
      for (let i = 0; i < 260; i++) { const q = r(), x = fx - fw * 0.68 + q * fw * 1.36, y = my + Math.abs(Math.sin(q * Math.PI * 3)) * U * 0.05 + r() * U * 0.03; c.strokeStyle = i % 2 ? '#16331a' : '#0c2010'; c.lineWidth = U * 0.006; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * U * 0.05, y + (r() - 0.3) * U * 0.03); c.stroke(); }
      for (let i = 0; i <= 26; i++) { const q = i / 26; glowDot(c, fx - fw * 0.68 + q * fw * 1.36, my + Math.abs(Math.sin(q * Math.PI * 3)) * U * 0.05 + U * 0.015, U * 0.03, LIGHTS[i % 4], 0.95); }
    } else if (id === 'city') {
      lin('#070b1c', '#141b38', '#2b2740', '#17131f');
      for (let i = 0; i < 9; i++) { const w = W * (0.1 + r() * 0.1), x = i * W / 8 - w / 2, h = H * (0.3 + r() * 0.35); c.fillStyle = `rgb(${10 + r() * 10},${14 + r() * 10},${30 + r() * 14})`; c.fillRect(x, H * 0.86 - h, w, h); }
      for (let i = 0; i < 120; i++) bokeh(c, r() * W, H * (0.32 + r() * 0.52), U * (0.008 + r() * 0.02), r() < 0.75 ? '#ffc46b' : '#9fc4ff', 0.25 + r() * 0.45);
      for (let i = 0; i < 26; i++) bokeh(c, r() * W, H * (0.5 + r() * 0.4), U * (0.03 + r() * 0.055), ['#ffb347', '#ff6a4d', '#ffe0a0', '#7fb2ff'][i % 4], 0.22 + r() * 0.3);
      const g = c.createLinearGradient(0, H * 0.84, 0, H); g.addColorStop(0, 'rgba(200,190,215,0.0)'); g.addColorStop(0.3, 'rgba(150,140,175,0.55)'); g.addColorStop(1, 'rgba(60,54,84,0.9)'); c.fillStyle = g; c.fillRect(0, H * 0.84, W, H * 0.16);
    } else if (id === 'gold') {
      lin('#160b05', '#2b1708', '#0f0703'); glowDot(c, W * 0.3, H * 0.3, U * 0.9, '#b8641a', 0.4);
      for (let i = 0; i < 60; i++) bokeh(c, r() * W, r() * H, U * (0.02 + r() * 0.075), LIGHTS[i % 5], 0.12 + r() * 0.3);
      for (let k = 0; k < 4; k++) { const y0 = H * (0.08 + k * 0.27), dip = H * 0.09; c.strokeStyle = 'rgba(30,18,8,0.9)'; c.lineWidth = U * 0.004; c.beginPath(); c.moveTo(0, y0); c.quadraticCurveTo(W / 2, y0 + dip * 2, W, y0 + (k % 2 ? -1 : 1) * dip * 0.4); c.stroke();
        for (let i = 0; i <= 14; i++) { const q = i / 14, x = 2 * q * (1 - q) * W / 2 + q * q * W, y = (1 - q) * (1 - q) * y0 + 2 * q * (1 - q) * (y0 + dip * 2) + q * q * (y0 + (k % 2 ? -1 : 1) * dip * 0.4); glowDot(c, x, y + U * 0.012, U * 0.055, '#ffc15a', 0.85); c.fillStyle = '#fff6dc'; c.beginPath(); c.ellipse(x, y + U * 0.012, U * 0.006, U * 0.01, 0, 0, 7); c.fill(); } }
    } else lin('#101114', '#050506');
    // тёмная виньетка: на ней буквы читаются
    c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(0, 0, W, H); const v = c.createRadialGradient(W / 2, H / 2, U * 0.3, W / 2, H / 2, Math.hypot(W, H) * 0.56); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.62)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
  }
  function lyric(ctx, S, e, t, M, idx) {
    const it = e.it, a = t - e.show, u = Math.min(S.w / 390, S.h / 390), m = it.media && M(it.media), id = SCENES[it.scene] ? it.scene : 'tree', cx = S.x + S.w / 2, W = Math.ceil(S.w), H = Math.ceil(S.h);
    ctx.save(); ctx.fillStyle = '#000'; ctx.fillRect(S.x, S.y, S.w, S.h);
    const z = 1.03 + 0.07 * clamp(a / 6, 0, 1); // медленный наезд, как у футажей
    ctx.save(); ctx.translate(cx, S.y + S.h / 2); ctx.scale(z, z);
    if (m && cover(ctx, m.el, m.w, m.h, -S.w / 2, -S.h / 2, S.w, S.h)) { ctx.fillStyle = 'rgba(0,0,0,0.38)'; ctx.fillRect(-S.w / 2, -S.h / 2, S.w, S.h); }
    else ctx.drawImage(layer('scene', [id, W, H].join('|'), W, H, c => scenePaint(c, W, H, id, hash(id))), -S.w / 2, -S.h / 2, S.w, S.h);
    ctx.restore();
    const r = rnd(hash(it.id) || 1);
    if (id !== 'black' || m) {
      const dot = layer('spr', 'glow|' + (id === 'night' || id === 'city' ? 1 : 0), 64, 64, c => glowDot(c, 32, 32, 32, id === 'night' || id === 'city' ? '#ffffff' : '#ffcf7d', 1));
      if (id === 'night' || id === 'city') for (let i = 0; i < 90; i++) { const d = 0.3 + r() * 0.7, x = S.x + ((r() + t * 0.012 * d) % 1) * S.w + Math.sin(t * 0.9 + i) * 10 * u * d, y = S.y + ((r() + t * 0.075 * d) % 1) * S.h, q = (2 + d * d * 7) * u; ctx.globalAlpha = 0.35 + d * 0.5; ctx.drawImage(dot, x - q / 2, y - q / 2, q, q); }
      else if (id === 'fire') { ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 34; i++) { const p = (r() + t * (0.12 + r() * 0.14)) % 1, x = cx + (r() - 0.5) * S.w * 0.5 + Math.sin(t * 1.6 + i) * 14 * u, y = S.y + S.h * (0.82 - p * 0.75), q = (3 + r() * 4) * u; ctx.globalAlpha = (1 - p) * 0.9; ctx.drawImage(dot, x - q, y - q, q * 2, q * 2); } const q = S.w * (0.95 + 0.05 * Math.sin(t * 9) * Math.sin(t * 5.3)); ctx.globalAlpha = 0.16 + 0.05 * Math.sin(t * 11) * Math.sin(t * 4.1); ctx.drawImage(dot, cx - q / 2, S.y + S.h * 0.76 - q / 2, q, q); }
      else { ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 26; i++) { const x = S.x + (0.12 + r() * 0.76) * S.w, y = S.y + (0.12 + r() * 0.8) * S.h, k = Math.max(0, Math.sin(t * (1 + r()) * 1.6 + i * 1.7)), q = (8 + r() * 18) * u; ctx.globalAlpha = k * 0.75; ctx.drawImage(dot, x - q, y - q, q * 2, q * 2); } }
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    }
    // строка: место каждого слова известно заранее, поэтому текст не прыгает
    const txt0 = (it.text || '').trim().toUpperCase(), SQ = 0.86; let px = clamp(+it.size || 40, 20, 64) * u, f = font(px, 900), ls = [];
    const words = txt0.split(/\s+/).filter(Boolean), maxW = (S.w - 44 * u) / SQ, F = window.FLAGS.list.find(q => q.code === it.country);
    if (words.length) { ctx.font = f; const big = Math.max(...words.map(w => ctx.measureText(w).width)); if (big > maxW) { px *= maxW / big * 0.98; f = font(px, 900); } ls = wrap(ctx, txt0, maxW, f); while (ls.length > 4 && px > 16 * u) { px *= 0.9; f = font(px, 900); ls = wrap(ctx, txt0, maxW, f); } }
    const lh = px * 1.12, numH = F ? 128 * u : 0, th = ls.length * lh, gap = F && th ? 20 * u : 0, top = S.y + S.h * 0.47 - (th + gap + numH) / 2, talk = Math.min(e.len * 0.62, words.length * 0.42), step = words.length > 1 ? talk / words.length : 0;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = f; let n = 0;
    ls.forEach((l, i) => {
      const line = l.segs.map(g => g.s).join('').trim(); ctx.save(); ctx.translate(cx, top + lh * (i + 0.5)); ctx.scale(SQ, 1); ctx.font = f; let x = -ctx.measureText(line).width / 2;
      const sp = ctx.measureText(' ').width;
      line.split(/ +/).forEach(w => { const k = clamp((a - n * step) / 0.12, 0, 1); n++; if (k > 0) { ctx.globalAlpha = k; ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 9 * u; ctx.shadowOffsetY = 2 * u; ctx.fillStyle = '#fff'; ctx.fillText(w, x, (1 - k) * 4 * u); } x += ctx.measureText(w).width + sp; });
      ctx.restore();
    });
    if (F) {
      const k = ease((a - talk) / 0.4), y = top + th + gap; if (k > 0) {
        ctx.save(); ctx.globalAlpha = k; const code = (it.phone || '').trim() || (F.dial ? '+' + F.dial : F.code), fw = 132 * u, cp = 50 * u; ctx.font = font(cp, 900); const cw = Math.min(ctx.measureText(code).width, S.w - fw - 64 * u), full = fw + 18 * u + cw, x = cx - full / 2, s = 0.9 + 0.1 * back(clamp((a - talk) / 0.45, 0, 1));
        ctx.translate(cx, y + numH / 2); ctx.scale(s, s); ctx.translate(-cx, -(y + numH / 2)); cloth(ctx, F.code, x + fw / 2, y + numH * 0.5, fw, t);
        ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 9 * u; ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; fitText(ctx, code, x + fw + 18 * u, y + numH * 0.42, cw, cp, 900);
        ctx.fillStyle = 'rgba(255,255,255,0.82)'; fitText(ctx, F.name, x + fw + 19 * u, y + numH * 0.42 + 36 * u, Math.max(cw, S.w - (x - S.x) - fw - 40 * u), 17 * u, 700); ctx.restore();
      }
    }
    const foot = it.foot === '-' ? '' : (it.foot || e.p.name || '').trim();
    if (foot) { ctx.globalAlpha = 0.75; ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 6 * u; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; fitText(ctx, foot, cx, S.y + S.h - 26 * u, S.w - 40 * u, 15 * u, 700); }
    ctx.restore(); ctx.textBaseline = 'alphabetic';
  }

  function numStrip(ctx, e, env) {
    const { u, T, M, t } = env, it = e.it, { cc, bk, code, name, num, label } = numInfo(e);
    const W = Math.min(336 * u, env.S.w - 24 * u), H = 122 * u, headH = label ? 32 * u : 0, R = 28 * u, bgM = it.media && M(it.media), pat = it.pat || 'code';
    return { w: W, h: headH + H, center: 1, draw(ctx, x, y) {
      if (label) numLabel(ctx, T, u, label, x + W / 2, y, W - 24 * u);
      const py = y + headH, fx = x + 80 * u, cy = py + H / 2, cx = x + W / 2;
      const card = c => { rr(c, x, py, W, H, R); };
      sprite(ctx, ['strip', W, H, u, bk[1], bk[2], pat, pat === 'code' ? code : '', bgM ? mediaId(bgM) : ''].join('|'), x, py, W, H, Math.ceil(22 * u), ctx => {
        ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.34)'; ctx.shadowBlur = 16 * u; ctx.shadowOffsetY = 6 * u; ctx.fillStyle = bk[2]; card(ctx); ctx.fill(); ctx.restore();
        ctx.save(); card(ctx); ctx.clip();
        if (bgM) { cover(ctx, bgM.el, bgM.w, bgM.h, x, py, W, H); const g = ctx.createLinearGradient(x, 0, x + W, 0); g.addColorStop(0, 'rgba(0,0,0,0.12)'); g.addColorStop(0.5, 'rgba(0,0,0,0.5)'); g.addColorStop(1, 'rgba(0,0,0,0.62)'); ctx.fillStyle = g; ctx.fillRect(x, py, W, H); }
        else { const g = ctx.createRadialGradient(fx, cy, 0, fx, cy, W * 0.86); g.addColorStop(0, bk[1]); g.addColorStop(1, bk[2]); ctx.fillStyle = g; ctx.fillRect(x, py, W, H); }
        numPattern(ctx, x, py, W, H, u, pat, code);
        ctx.globalAlpha = 1; ctx.textBaseline = 'alphabetic';
        const gl = ctx.createLinearGradient(0, py, 0, py + H); gl.addColorStop(0, 'rgba(255,255,255,0.14)'); gl.addColorStop(0.45, 'rgba(255,255,255,0)'); ctx.fillStyle = gl; ctx.fillRect(x, py, W, H);
        ctx.restore(); ctx.strokeStyle = 'rgba(255,255,255,0.26)'; ctx.lineWidth = 1.2 * u; rr(ctx, x + 0.6 * u, py + 0.6 * u, W - 1.2 * u, H - 1.2 * u, R - 0.6 * u); ctx.stroke();
      });
      const open = it.open ?? 'box', age = open ? t - e.reveal : 9, mv = open ? ease((age - 0.35) / 0.5) : 1, px = cx + (fx - cx) * mv, tx = x + 158 * u, tw = x + W - 20 * u - tx;
      ctx.save(); card(ctx); ctx.clip();
      openFx(ctx, e, env, px, cy, cy + 34 * u, 60 * u, { x, y: py, w: W, h: H, noHalo: 1 }, (sc, al) => {
        ctx.save(); ctx.globalAlpha *= al; ctx.translate(px, cy); ctx.scale(sc, sc); cloth(ctx, cc, 0, 0, 114 * u, t); ctx.restore();
      });
      if (mv > 0) {
        ctx.globalAlpha *= mv; const d = (1 - mv) * 14 * u; ctx.textAlign = 'left'; ctx.fillStyle = '#fff';
        fitText(ctx, name, tx + d, py + 40 * u, tw, 18 * u, 700);
        fitText(ctx, code, tx + d, py + 74 * u, tw, 33 * u, 800);
        if (num) { ctx.font = font(12.5 * u, 700); const s = fit(ctx, num, tw - 18 * u), nw = ctx.measureText(s).width + 18 * u; ctx.fillStyle = 'rgba(255,255,255,0.18)'; rr(ctx, tx + d, py + 85 * u, nw, 22 * u, 11 * u); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(s, tx + d + 9 * u, py + 96.4 * u); ctx.textBaseline = 'alphabetic'; }
        ctx.fillStyle = '#fff'; [[22, 24, 0], [142, 94, 2], [132, 20, 4]].forEach(([a, b, p]) => { const k = Math.max(0, Math.sin(t * 2.2 + p)); if (k > 0) { ctx.save(); ctx.globalAlpha *= k * 0.9; sparkle(ctx, x + a * u, py + b * u, 5 * u); ctx.restore(); } });
      }
      ctx.restore();
    } };
  }

  // строчка из песни под номером: у «Со строчкой» и «Сердца» она внутри карточки, у остальных — плашкой снизу
  /* Своя картинка подарка. Если у неё есть фон (картинка со страницы подарка), она ложится на весь верх карточки, а цвета карточки
     берутся с её краёв; если фона нет — это просто предмет, и цвет карточки можно взять от него. */
  const shots = new Map(); let shotC = null;
  function shotOf(m) {
    const k = m.key || mediaId(m); if (shots.has(k)) return shots.get(k); let o = null;
    try {
      const c = document.createElement('canvas'), n = 40; c.width = c.height = n; const g = c.getContext('2d', { willReadFrequently: true }), q = Math.min(m.w, m.h); if (!q) return null; g.drawImage(m.el, (m.w - q) / 2, (m.h - q) / 2, q, q, 0, 0, n, n);
      const d = g.getImageData(0, 0, n, n).data, hex = L => '#' + [0, 1, 2].map(j => Math.round(L.reduce((a, i) => a + d[i + j], 0) / L.length).toString(16).padStart(2, '0')).join(''), at = (x, y) => (y * n + x) * 4;
      const cor = [at(1, 1), at(n - 2, 1), at(1, n - 2), at(n - 2, n - 2)], mid = [at(n / 2, 1), at(n / 2 - 1, n - 2), at(1, n / 2), at(n - 2, n / 2)];
      if (cor.every(i => d[i + 3] > 250)) o = { full: true, mid: hex(mid), edge: hex(cor) };
      else { let best = [], bs = -1; const B = {}; for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 200) continue; const mx = Math.max(d[i], d[i + 1], d[i + 2]), sat = mx - Math.min(d[i], d[i + 1], d[i + 2]), h = (d[i] >> 6) + '-' + (d[i + 1] >> 6) + '-' + (d[i + 2] >> 6); (B[h] = B[h] || { s: 0, L: [] }).s += sat + 4; B[h].L.push(i); } for (const b of Object.values(B)) if (b.s > bs) { bs = b.s; best = b.L; } o = { full: false, mid: best.length ? hex(best) : '#4a6fb5' }; }
    } catch (e) { return null; }
    if (shots.size > 60) shots.clear(); shots.set(k, o); return o;
  }
  function shotDraw(ctx, m, x, y, w, cy, u) { // верх карточки из картинки, к надписям растворяется
    const top = cy - y - w / 2, h = Math.ceil(top + w), W = Math.ceil(w), paint = c => {
      shotC = fitCanvas(shotC, W, h); const g = shotC.getContext('2d'), q = Math.min(m.w, m.h); g.globalCompositeOperation = 'source-over'; g.imageSmoothingQuality = 'high'; g.drawImage(m.el, (m.w - q) / 2, (m.h - q) / 2, q, q, 0, top, w, w);
      const f = g.createLinearGradient(0, cy - y + 66 * u, 0, h - 1); f.addColorStop(0, '#000'); f.addColorStop(0.5, 'rgba(0,0,0,0.42)'); f.addColorStop(1, 'rgba(0,0,0,0)'); g.globalCompositeOperation = 'destination-in'; g.fillStyle = f; g.fillRect(0, 0, W, h); g.globalCompositeOperation = 'source-over'; c.drawImage(shotC, x, y);
    };
    if (m.el.tagName === 'IMG') sprite(ctx, ['shot', mediaId(m), W, h].join('|'), x, y, W, h, 0, paint); else paint(ctx);
  }
  /* Узор коллекционной карточки: значки подарка кольцами вокруг предмета, к краям мельче и бледнее. k — раскрытие 0…1 */
  function symRings(ctx, cx, cy, u, bk, art, card, k, sym, gc) { // sym — значок узора из файла NFT
    if (gc && !sym) return; const f = sym ? (c, z) => c.drawImage(sym, -z * 0.68, -z * 0.68, z * 1.36, z * 1.36) : (window.ART && ART.sym && ART.sym[art]) || (/^flag:/.test(art) ? (c, z) => { heartPath(c, z * 0.92); c.fill(); } : art === 'avatar' ? (c, z) => star5(c, z * 0.5) : (c, z) => sparkle(c, 0, 0, z * 0.56));
    const n = parseInt(bk[1].slice(1), 16), dark = (n >> 16 & 255) * 0.3 + (n >> 8 & 255) * 0.59 + (n & 255) * 0.11 < 120, al = ctx.globalAlpha, pa = card.pat ?? 1; if (pa <= 0) return;
    ctx.save(); ctx.fillStyle = dark ? tone(bk[1], 0.62) : tone(bk[2], -0.12);
    for (let j = 0; j < 7; j++) {
      const N = [10, 10, 14, 14, 18, 22, 26][j], R = (80 + j * 31) * u * (0.4 + 0.6 * k), z = (19 - j * 1.5) * u;
      for (let i = 0; i < N; i++) {
        const a = (i + (j % 2) / 2) / N * Math.PI * 2 - Math.PI / 2, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R * 0.97;
        if (x < card.x - z * 0.3 || x > card.x + card.w + z * 0.3 || y < card.y - z * 0.3 || y > card.y + card.h + z * 0.3) continue;
        ctx.globalAlpha = Math.min(1, al * k * pa * (sym ? 0.4 : dark ? 0.32 : 0.36) * Math.pow(0.76, j)); ctx.save(); ctx.translate(x, y); f(ctx, z); ctx.restore();
      }
    }
    ctx.restore();
  }
  function nftCard(ctx, e, env) {
    const b = nftCard0(ctx, e, env), s = (e.it.line || '').trim(), u = env.u;
    if (!s || !isStrip(e.it) || e.it.design === 'nft' || (NUMD[e.it.design] || {}).line) return b;
    return Object.assign({}, b, { h: b.h + 33 * u, draw(c, x, y) { b.draw(c, x, y); numLabel(c, env.T, u, s, x + b.w / 2, y + b.h + 8 * u, env.S.w - 40 * u); } });
  }
  /* Обычный подарок за звёзды: ровная тёмная карточка, строка сверху и подпись про обмен */
  const starWord = (n, a, b, c) => { const q = n % 100, d = n % 10; return n + ' ' + (q > 10 && q < 20 ? c : d === 1 ? a : d > 1 && d < 5 ? b : c); };
  const BACKSTARS = { 15: 13, 25: 21, 50: 43, 100: 85 };
  function boldLines(ctx, text, maxW, size, w) { // **слова** жирнее; переносит по словам
    const L = [[]]; let x = 0, b = false;
    text.split(/(\*\*|\s+)/).forEach(k => {
      if (k === '**') { b = !b; return; } if (!k || !k.trim()) return; const f = font(size, b ? 750 : w); ctx.font = f; const m = ctx.measureText(k).width, sp = ctx.measureText(' ').width, L1 = L[L.length - 1], glue = L1.length && /^[.,!?:;)»]+$/.test(k);
      if (L1.length && !glue && x + sp + m > maxW) { L.push([{ k, f, x: 0, m }]); x = m; } else { const at = L1.length ? x + (glue ? 0 : sp) : 0; L1.push({ k, f, x: at, m }); x = at + m; }
    });
    return L.map(l => ({ l, w: l.length ? l[l.length - 1].x + l[l.length - 1].m : 0 }));
  }
  const boldDraw = (ctx, L, cx, y, lh) => { ctx.textAlign = 'left'; L.forEach((o, i) => o.l.forEach(s => { ctx.font = s.f; ctx.fillText(s.k, cx - o.w / 2 + s.x, y + i * lh); })); };
  /* Крупная строчка под музыку (chat.lineBig — размер, 1 = обычный крупный). it.lineAt — через сколько секунд после появления карточки
     приходит каждое слово; без него видна вся строчка сразу. Строка каждый миг стоит по центру: новое слово раздвигает её мягко */
  function bigRows(ctx, it, P, maxW, one) { // one — сколько точек в единице размера
    const s = (it.line || '').trim(), K = +P.chat.lineBig || 0; if (!s || !K) return null; const W = s.split(/\s+/), px0 = 27 * one * Math.min(K, 1.6);
    const lay = (px, w) => { ctx.font = font(px, 800); const sp = px * 0.26, R = [[]]; let x = 0; W.forEach((k, i) => { const m = ctx.measureText(k).width; if (R[R.length - 1].length && x + m > w) { R.push([]); x = 0; } R[R.length - 1].push({ k, i, x, m }); x += m + sp; }); return R; };
    const wide = R => Math.max(...R.map(q => q[q.length - 1].x + q[q.length - 1].m)); let px = px0, R = lay(px, maxW);
    if (R.length === 2 && wide(lay(px * 0.86, maxW)) <= maxW && lay(px * 0.86, maxW).length === 1) while (R.length > 1) R = lay(px *= 0.98, maxW); // чуть не влезло в одну строку — ужимаем
    while ((R.length > 2 || wide(R) > maxW) && px > px0 * 0.5) R = lay(px *= 0.97, maxW);
    for (let w = maxW * 0.97, n = R.length; n === 2 && w > maxW * 0.5; w *= 0.97) { const q = lay(px, w); if (q.length > n || wide(q) > w) break; R = q; }
    return { px, R, lh: px * 1.16, h: R.length * px * 1.16, at: Array.isArray(it.lineAt) ? it.lineAt : null };
  }
  function bigDraw(ctx, B, cx, y, a) { // y — верх строчки, a — секунды от появления карточки
    const T0 = i => B.at ? +(B.at[i] ?? B.at[B.at.length - 1]) || 0 : -9, D = 0.13; ctx.save(); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.font = font(B.px, 800); const al = ctx.globalAlpha;
    B.R.forEach((row, j) => { let w = 0; row.forEach(q => { const k = ease((a - T0(q.i)) / D); w += (q.x + q.m - w) * (k > 0 ? k : 0); }); row.forEach(q => { const k = clamp((a - T0(q.i)) / D, 0, 1); if (k <= 0) return; ctx.globalAlpha = al * Math.min(1, k * 1.6); ctx.fillText(q.k, cx - w / 2 + q.x + (1 - ease(k)) * B.px * 0.35, y + (j + 0.5) * B.lh); }); });
    ctx.restore();
  }
  /* Подарок с родной анимацией из gifts.js: it.gift — какой, it.g — его запись */
  const giftOf = it => it.gift && window.GIFTS ? it.g || GIFTS.get(it.gift) || { kind: 'star' } : null;
  let PICS = null; // пока не null, сюда записывается место каждой картинки подарка: [it, матрица, x, y, размер, время]
  const giftPic = (ctx, it, x, y, size, t) => PICS ? void PICS.push([it, ctx.getTransform(), x, y, size, t]) : GIFTS.draw(ctx, it.gift, x, y, size, t, { once: !!it.once, fast: true });
  const spot = (ctx, x, y) => { const m = ctx.getTransform(); return [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]; };
  const toWho = P => (P.people.find(q => !q.me) || {}).name || '';
  function giftNote(it, e, P) { // что сказано про обмен
    const n = parseInt(it.stars, 10) || 0, g = giftOf(it), back = g && g.back && +g.stars === n ? g.back : BACKSTARS[n] || Math.round(n * 0.85), st = '**' + starWord(back, 'звезду', 'звезды', 'звёзд') + '**.';
    return it.line ? it.line : it.note === '-' || (!it.note && !n) ? '' : it.note || (e.me ? toWho(P) + ' может добавить этот подарок в профиль или обменять на ' + st : 'Вы добавили подарок в свой профиль. Вы также можете обменять его на ' + st);
  }
  // кнопка под карточкой. У подарков и NFT её нет, пока не вписали текст; у остальных «Посмотреть». chat.noBtn убирает её у всех карточек ролика
  const btnOf = (it, P) => P.chat.noBtn || P.chat.btns === 'none' ? '' : P.chat.btns === 'all' ? (it.btn && it.btn !== '-' ? it.btn : 'Посмотреть') : it.btn === '-' ? '' : it.btn || (it.gift ? '' : 'Посмотреть');
  const pressed = (e, t) => !!e.win && t >= e.win.tap && t < e.win.tap + 0.22;
  /* Матовое стекло (chat.frost): снимок обоев, размытый уменьшением и увеличением — ctx.filter на айфоне не работает */
  let frostC = null, frostK = '';
  function frostSnap(ctx, u, key) {
    if (frostK === key) return; frostK = key; const src = ctx.canvas; let w = src.width, h = src.height, c = src; const mk = (w, h, from) => { const n = document.createElement('canvas'); n.width = w; n.height = h; const g = n.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(from, 0, 0, w, h); return n; };
    const min = Math.max(6, w / (44 * u)), W0 = w, H0 = h; while (w / 2 > min) { w = Math.max(2, Math.round(w / 2)); h = Math.max(2, Math.round(h / 2)); c = mk(w, h, c); }
    while (w * 2 < W0) { w *= 2; h *= 2; c = mk(w, h, c); } frostC = mk(W0, H0, c);
  }
  const frost = (ctx, col) => { if (frostC) { ctx.save(); ctx.clip(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(frostC, 0, 0, ctx.canvas.width, ctx.canvas.height); ctx.restore(); } ctx.fillStyle = col; ctx.fill(); }; // контур уже задан
  function frostGift(ctx, e, env) {
    const { u, P, T, t } = env, it = e.it, n = parseInt(it.stars, 10) || 0, W = Math.min(262 * u, env.S.w - 26 * u), artS = 146 * u * clamp(+P.chat.artK || 1, 0.6, 1.3), z = legible(env), hs = z(14, 12.4), ts = z(18, 14.6), px = z(16, 13.4), bs = z(15.5, 12.8), v = env.v, a = t - e.reveal, col = T.frost || (T.ink === '#fff' ? 'rgba(66,66,78,0.62)' : 'rgba(20,24,36,0.42)');
    const head = it.label === '-' || env.P.chat.noHead ? '' : it.label || (e.me ? 'Вы отправили подарок' + (n ? ' за **' + starWord(n, 'звезду', 'звезды', 'звёзд') + '**' : '') : '**' + e.p.name + '** отправил(а) Вам подарок' + (n ? ' стоимостью **' + starWord(n, 'звезда', 'звезды', 'звёзд') + '**' : ''));
    const HL = head ? boldLines(ctx, head, Math.min(env.S.w - 70 * v, Math.max(W + 34 * u, 262 * v)), hs, 560) : [], hl = hs * 18 / 14, headH = HL.length ? HL.length * hl + 7 * v + 9 * u : 0, title = it.title || (e.me ? 'Подарок для ' + toWho(P) : 'Подарок от ' + e.p.name), btn = btnOf(it, P);
    const BG = bigRows(ctx, it, P, W - 24 * u, u), lh = px * 1.3, text = BG ? '' : (it.line || '').trim() || (it.sing ? '' : giftNote(it, e, P)); let LS = text ? boldLines(ctx, text, W - 26 * u, px, 500) : []; for (let m = W - 32 * u; LS.length > 1 && m > W * 0.4; m -= 6 * u) { const q = boldLines(ctx, text, m, px, 500); if (q.length > LS.length) break; LS = q; } // ровные строки
    const bh = bs * 40 / 15.5, ch = 14 * u + artS + ts * 20 / 18 + 8 * u + (LS.length ? LS.length * lh + 3 * u : 0) + (BG ? BG.h + 5 * u : 0) + (btn ? 13 * u + bh : 0) + 15 * u;
    return { w: W, h: headH + ch, center: 1, draw(ctx, x, y) {
      const cx = x + W / 2, py = y + headH, R = 28 * u, acy = py + 14 * u + artS / 2;
      if (HL.length) { const hw = Math.max(...HL.map(l => l.w)) + 24 * v, hh = HL.length * hl + 7 * v; rr(ctx, cx - hw / 2, y, hw, hh, Math.min(hh / 2, 14 * v)); frost(ctx, col); ctx.fillStyle = '#fff'; boldDraw(ctx, HL, cx, y + hs * 0.98 + 3.5 * v, hl); }
      rr(ctx, x, py, W, ch, R); frost(ctx, col); if (it.ribbon && it.ribbon !== '-' && !P.chat.noRibbon) { ctx.save(); rr(ctx, x, py, W, ch, R); ctx.clip(); ribbon(ctx, x, py, W, it.ribbon, 'rgba(0,0,0,0.3)', u * 1.1); ctx.restore(); }
      ctx.strokeStyle = 'rgba(255,255,255,0.13)'; ctx.lineWidth = 0.8 * u; rr(ctx, x, py, W, ch, R); ctx.stroke();
      openFx(ctx, e, env, cx, acy, acy + artS * 0.42, 96 * u, { x, y: py, w: W, h: ch, noHalo: true, pop: R, col: '#ffffff' }, (sc, al) => { ctx.save(); ctx.globalAlpha *= al; ctx.translate(cx, acy); ctx.scale(sc, sc); giftPic(ctx, it, 0, 0, artS, Math.max(0, a)); ctx.restore(); });
      let ty = py + 14 * u + artS + ts * 20 / 18; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = font(ts, 700); { const w = ctx.measureText(title).width; if (w > W - 24 * u) ctx.font = font(ts * Math.max(0.78, (W - 24 * u) / w), 700); } ctx.fillText(fit(ctx, title, W - 23 * u), cx, ty); ty += 8 * u;
      if (LS.length) { boldDraw(ctx, LS, cx, ty + px * 1.02, lh); ty += LS.length * lh + 3 * u; } if (BG) { bigDraw(ctx, BG, cx, ty + 3 * u, t - e.show); ty += BG.h + 5 * u; ctx.fillStyle = '#fff'; }
      if (btn) { ty += 13 * u; ctx.font = font(bs, 700); const bw = Math.max(146 * u, ctx.measureText(btn).width + 40 * u); ctx.fillStyle = 'rgba(255,255,255,0.15)'; rr(ctx, cx - bw / 2, ty, bw, bh, bh / 2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(btn, cx, ty + bh / 2 + 0.5 * u); ctx.textBaseline = 'alphabetic'; }
    } };
  }
  function plainGift(ctx, e, env, own) {
    if (env.P.chat.frost && giftOf(e.it)) return frostGift(ctx, e, env);
    const { u, P, M, t } = env, it = e.it, n = parseInt(it.stars, 10) || 0, me = e.me, to = toWho(P), live = !!giftOf(it), col = 'rgba(38,38,38,0.96)', z = legible(env), v = env.v, hs = z(16, 12.6), ts = z(19, 14.6), ns = z(16, 12.4), bs = z(18, 13.4), W = Math.min(284 * u, env.S.w - 26 * u);
    const auto = me ? 'Вы отправили подарок' + (n ? ' за **' + starWord(n, 'звезду', 'звезды', 'звёзд') + '**' : '') : e.p.name + ' отправил(а) Вам подарок' + (n ? ' стоимостью **' + starWord(n, 'звезда', 'звезды', 'звёзд') + '**' : '');
    const head = it.label === '-' || env.P.chat.noHead ? '' : it.label || auto, title = it.title || (me ? 'Подарок для ' + to : 'Подарок от ' + e.p.name);
    const note = giftNote(it, e, P);
    const HL = head ? boldLines(ctx, head, Math.min(env.S.w - 70 * v, Math.max(W + 44 * u, 262 * v)), hs, 540) : [], hl = hs * 20.5 / 16, headH = head ? HL.length * hl + 20 * u : 0, NL = note ? boldLines(ctx, note, W - 34 * u, ns, 480) : [], nl = ns * 20.5 / 16, btn = btnOf(it, P), artS = 158 * u * clamp(+P.chat.artK || 1, 0.6, 1.3);
    const bh = bs * 44 / 18, ch = 26 * u + artS + ts * 26 / 19 + 8 * u + (NL.length ? NL.length * nl + 5 * u : 0) + (btn ? 16 * u + bh : 0) + 24 * u, H = headH + ch;
    return { w: W, h: H, center: 1, draw(ctx, x, y) {
      const cx = x + W / 2, py = y + headH, acy = py + 26 * u + artS / 2, art = it.art || 'avatar', av = art === 'avatar' && !it.media, m = av ? M(e.p.avatar) : own;
      if (head) { const hw = Math.max(...HL.map(l => l.w)) + 26 * u, hh = HL.length * hl + 9 * u; ctx.fillStyle = col; rr(ctx, cx - hw / 2, y, hw, hh, Math.min(hh / 2, 16 * u)); ctx.fill(); ctx.fillStyle = '#fff'; boldDraw(ctx, HL, cx, y + 4.5 * u + hs * 0.97, hl); }
      ctx.fillStyle = col; rr(ctx, x, py, W, ch, 34 * u); ctx.fill();
      openFx(ctx, e, env, cx, acy, acy + artS * 0.42, 96 * u, { x, y: py, w: W, h: ch, noHalo: true, pop: 34 * u, col: '#ffffff' }, (sc, al) => {
        ctx.save(); ctx.globalAlpha = al; ctx.translate(cx, acy); ctx.scale(sc, sc); if (live) giftPic(ctx, it, 0, 0, artS, t - e.reveal); else drawArt(ctx, art, m, 0, 0, artS, t - e.reveal, u, hash(it.id) % 7, av); ctx.restore();
      });
      let ty = py + 26 * u + artS + ts * 26 / 19; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = font(ts, 700); ctx.fillText(fit(ctx, title, W - 28 * u), cx, ty); ty += 8 * u;
      if (NL.length) { ctx.fillStyle = 'rgba(255,255,255,0.96)'; boldDraw(ctx, NL, cx, ty + ns * 15 / 16, nl); ty += NL.length * nl + 5 * u; }
      if (btn) {
        ty += 14 * u; ctx.font = font(bs, 700); const bw = Math.max(168 * u, ctx.measureText(btn).width + 44 * u); ctx.fillStyle = pressed(e, t) ? 'rgba(255,255,255,0.24)' : 'rgba(255,255,255,0.11)'; rr(ctx, cx - bw / 2, ty, bw, bh, bh / 2); ctx.fill(); if (e.win) e.win.at = spot(ctx, cx + bw * 0.12, ty + bh * 0.56);
        ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(btn, cx, ty + bh / 2 + 0.5 * u); ctx.textBaseline = 'alphabetic';
      }
    } };
  }
  const giftRows = (it, g) => [['Модель', it.model || g.model], ['Фон', it.backdrop || g.backdrop], ['Узор', it.symbol || g.symbol]].filter(a => a[1] && a[1] !== '-');
  const NFTK = 0.8, legible = env => { const k = clamp(+env.P.chat.txtK || 1, 0.7, 1.5); return (px, min) => Math.max(px * env.u, min * env.v) * k; }; // карточка меньше, а подписи не мельче min точек экрана
  function nftCard0(ctx, e, env) {
    const isNum = isStrip(e.it), ds = e.it.design || 'strip';
    const nk = +env.P.chat.nftK || NFTK, small = isNum && ds !== 'nft'; env = Object.assign({}, env, { u: env.u * (small ? 1 - (1 - nk) * 0.35 : nk), v: env.u }); // размер карточек в этом ролике; номера уменьшаются слабее — на них строчка песни
    if (isNum && NUMD[ds]) return numDesign(ctx, e, env, NUMD[ds]);
    if (isNum && ds !== 'card' && ds !== 'nft') return numStrip(ctx, e, env);
    const { u, T, P, M, t } = env, it = e.it, ni = isNum ? numInfo(e) : null, coll = isNum && ds === 'nft'; // coll — номер страны коллекционной карточкой
    const art = isNum ? 'flag:' + ni.cc : it.art || 'avatar', gf = isNum ? null : giftOf(it), own = !isNum && !gf && it.media ? M(it.media) : null, shot = own ? shotOf(own) : null, full = !!shot && shot.full;
    if (!isNum && (gf ? gf.kind !== 'nft' : it.plain) && !full) return plainGift(ctx, e, env, own);
    const gc = gf && gf.c && gf.c.length > 2 ? gf.c : null, bk = isNum ? ni.bk : gc ? [gf.backdrop || '', gc[0], gc[1]] : full ? ['Свой', shot.mid, shot.edge] : shot && (it.back || 'auto') === 'auto' ? ['Цвет подарка', shot.mid, tone(shot.mid, -0.62)] : backOf(it.back, /^flag:/.test(art) ? art.slice(5) : null);
    const from = e.me ? 'Вас' : e.p.name;
    let head = it.label;
    if (isNum) head = ni.label || '-';
    const pass = it.pass || P.chat.giftWord === 'pass'; if (!head) head = e.me ? 'Вы ' + (pass ? 'передали' : 'отправили') + ' уникальный коллекционный подарок' : e.p.name + (pass ? ' передал(а)' : ' отправил(а)') + ' вам уникальный коллекционный подарок';
    if (head === '-' || P.chat.noHead) head = '';
    const W = Math.min(262 * u, env.S.w - 26 * u), iw = W - 8 * u;
    const z = legible(env), v = env.v, hs = z(13.5, 12.4), hl = hs * 17 / 13.5, ts = z(18, 14.6), ss = z(13.5, 11.6), as0 = z(13.5, 11.6), al = as0 * 25 / 13.5, bs = z(15, 12.6), ls = z(14.5, 12.6), ll = ls * 19 / 14.5;
    const headLines = head ? wrap(ctx, head, Math.max(W + 10 * u, 250 * v * clamp(+P.chat.txtK || 1, 1, 1.3)), font(hs, 600)).slice(0, 3) : [];
    const headH = head ? headLines.length * hl + 14 * u : 0;
    const isPh = art === 'phone', phone = (it.phone || '+888 0 777 7777').trim();
    const title = it.title || (coll ? ni.name + '  ' + ni.code : 'Подарок от ' + from);
    const num = it.num === '-' || (gf && !it.num) ? '' : it.num || ('#' + (1000 + hash(it.id) % 9000).toLocaleString('ru-RU'));
    const sub = coll ? 'Коллекционный номер' + (ni.num ? ' ' + ni.num : '') : isNum ? ni.name + (ni.num ? ' ' + ni.num : '') : gf ? ((it.nftName || gf.name || 'Коллекционный подарок') + ' ' + num).trim() : isPh && !it.nftName ? 'Коллекционный номер · ' + num : (it.nftName || (own ? 'Коллекционный подарок' : art === 'avatar' ? e.p.name : artName(art))) + ' ' + num;
    let attrs = (it.attrs ?? '').trim() ? it.attrs.split('\n').map(l => { const i = l.indexOf(':'); return i < 0 ? ['', l.trim()] : [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }).filter(a => a[0] || a[1]).slice(0, 4)
      : coll ? [['Модель', 'Сердце с бантом'], ['Фон', bk[0]], ['Узор', 'Сердечки']]
      : isNum ? [['Страна', ni.f.name || ni.name], [it.phone ? 'Номер' : 'Код', ni.code], ['Фон', bk[0]]]
      : gf ? giftRows(it, gf) : own ? [] : isPh ? [['Код', (phone.match(/^\+\d+/) || ['+888'])[0]], ['Тип', 'Анонимный'], ['Фон', bk[0]]]
      : [['Модель', art === 'avatar' ? e.p.name : artName(art)], ['Фон', bk[0]], ['Узор', window.ART && ART.sym && ART.sym[art] ? 'Свой значок' : 'Звёзды']];
    if (it.attrs === '-' || P.chat.noAttrs) attrs = [];
    const BG = (coll || gf) && bigRows(ctx, it, P, W - 24 * u, u), song = !BG && (coll || gf) && (it.line || '').trim() ? wrap(ctx, it.line.trim(), W - 30 * u, font(ls, 600)).slice(0, 4).map(l => l.segs.map(g => g.s).join('').trim()) : null; if (song || BG) attrs = []; // строчка песни вместо характеристик
    const btn = btnOf(it, P);
    const artK = clamp(+P.chat.artK || 1, 0.6, 1.3), artS = 150 * u * artK;
    const bh = bs * 38 / 15, ch = 14 * u + artS + 8 * u + ts + 6 * u + ss * 20 / 13.5 + (song ? 8 * u + song.length * ll : 0) + (BG ? 8 * u + BG.h : 0) + (attrs.length ? 10 * u + attrs.length * al : 0) + (btn ? 14 * u + bh : 0) + 16 * u;
    const H = headH + ch + 8 * u;
    return { w: W, h: H, center: 1, draw(ctx, x, y) {
      const cx = x + W / 2;
      if (head) {
        ctx.font = font(hs, 600);
        const hw = Math.min(Math.max(W + 40 * u, 280 * v), Math.max(...headLines.map(l => ctx.measureText(l.segs.map(s => s.s).join('')).width)) + 26 * u);
        ctx.fillStyle = T.pill; rr(ctx, cx - hw / 2, y, hw, headH - 6 * u, 14 * u); ctx.fill();
        drawLinesC(ctx, headLines, cx, y + 4 * u + hs * 14 / 13.5, hl, T.pillInk, font(hs, 600));
      }
      const py = y + headH;
      const ix = x + 4 * u, iy = py + 4 * u;
      const acy = iy + 14 * u + artS / 2;
      // подложка, фон-градиент, свечение и ореол вокруг предмета — статичны, из спрайта
      // (ореол белый, как искры и лента, поэтому порядок наложения не важен; ценник — не белый, с ним ореол рисуем как раньше)
      const halo = !it.price, sym = gc && GIFTS.sym(it.gift, gc[2], Math.ceil(26 * u)), card = { x: ix, y: iy, w: iw, h: ch }, kr = ease((t - e.reveal) / 0.7), rest = kr >= 1, bn = parseInt(bk[1].slice(1), 16), lite = (bn >> 16 & 255) * 0.3 + (bn >> 8 & 255) * 0.59 + (bn & 255) * 0.11 > 150, dim = lite ? 'rgba(255,255,255,0.9)' : tone(rich(bk[1], 1.05, 1.25), 0.6), rib = [rich(bk[2], 1.4, 0.86), rich(bk[2], 1.22, 1.02)]; card.pat = P.chat.patA ?? 1; // lite: светлый фон — подписи ярче; rest: узор раскрылся — дальше берём его из спрайта
      sprite(ctx, ['nft', W, ch, u, T.pill, bk[1], bk[2], gc ? it.gift + gc[2] + !!sym : art, halo, rest, full, card.pat, !!P.chat.noFrame].join('|'), x, py, W, ch + 8 * u, 2, ctx => {
        if (!P.chat.noFrame) { ctx.fillStyle = T.pill; rr(ctx, x, py, W, ch + 8 * u, 27 * u); ctx.fill(); }
        ctx.save(); rr(ctx, ix, iy, iw, ch, 23 * u); ctx.clip();
        const g = full ? ctx.createRadialGradient(cx, acy, 0, cx, acy, ch * 0.8) : ctx.createRadialGradient(cx, iy + 95 * u, 10 * u, cx, iy + 120 * u, ch * 0.95);
        if (full) { const a = iw * 0.5 / (ch * 0.8); g.addColorStop(0, tone(bk[1], 0.06)); g.addColorStop(a, bk[1]); g.addColorStop(Math.min(1, a * 1.42), bk[2]); g.addColorStop(1, tone(bk[2], -0.16)); } else {
        g.addColorStop(0, tone(bk[1], lite ? 0.06 : 0.14)); g.addColorStop(lite ? 0.2 : 0.3, bk[1]); g.addColorStop(0.78, bk[2]); g.addColorStop(1, tone(bk[2], lite ? -0.14 : -0.08)); }
        ctx.fillStyle = g; ctx.fillRect(ix, iy, iw, ch);
        if (halo && !full && !gc) { const gl = ctx.createRadialGradient(cx, acy, 0, cx, acy, artS * 0.86), c = tone(bk[1], 0.42); gl.addColorStop(0, hexA(c, 0.62)); gl.addColorStop(0.5, hexA(c, 0.26)); gl.addColorStop(1, hexA(c, 0)); ctx.fillStyle = gl; ctx.fillRect(ix, iy, iw, ch); }
        if (rest && !full) symRings(ctx, cx, acy, u, bk, art, card, 1, sym, gc);
        ctx.restore();
      });
      ctx.save(); rr(ctx, ix, iy, iw, ch, 23 * u); ctx.clip();
      if (!rest && kr > 0 && !full) symRings(ctx, cx, acy, u, bk, art, card, kr, sym, gc);
      ribbon(ctx, ix, iy, iw, it.ribbon === '-' || P.chat.noRibbon ? '' : (it.ribbon || 'подарок'), rib, u * 1.14 * Math.max(1, Math.min(1.18, 0.86 * v / u)));
      if (it.price) priceTag(ctx, ix + 12 * u, iy + 12 * u, it.price, u);
      const av = art === 'avatar' && !it.media, m = av ? M(e.p.avatar) : (!isNum && it.media && M(it.media));
      openFx(ctx, e, env, cx, acy, acy + artS * 0.42, 96 * u, { x: ix, y: iy, w: iw, h: ch, noHalo: halo, pop: 23 * u, col: bk[1] }, (sc, al) => {
        if (full) { ctx.save(); ctx.globalAlpha = al; shotDraw(ctx, own, ix, iy, iw, acy, u); ctx.restore(); return; }
        ctx.save(); ctx.globalAlpha = al; ctx.translate(cx, acy); ctx.scale(sc, sc); if (own && !own.live) { const q = t - e.reveal; ctx.translate(0, Math.sin(q * 1.7) * 2.2 * u); ctx.rotate(Math.sin(q * 1.2) * 0.025); ctx.shadowColor = 'rgba(0,0,0,0.38)'; ctx.shadowBlur = 16 * u; ctx.shadowOffsetY = 7 * u; }
        if (coll) { ctx.scale(u, u); bowHeart(ctx, ni.cc, 118, t - e.reveal, t, true); } else if (gf) giftPic(ctx, it, 0, 0, artS, t - e.reveal); else if (isPh) phoneArt(ctx, phone, artS, t - e.reveal, u); else drawArt(ctx, art, m, 0, 0, artS, t - e.reveal, u, hash(it.id) % 7, av);
        ctx.restore();
      });
      let ty = iy + 14 * u + artS + 8 * u + ts;
      ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; const tw = iw - Math.min(24 * u, 14 * v); for (let f = ts; f >= Math.min(ts * 13 / 18, 10 * v); f -= ts / 36) { ctx.font = font(f, 700); if (ctx.measureText(title).width <= tw) break; } ctx.fillText(fit(ctx, title, tw), cx, ty);
      ty += 6 * u + ss * 15 / 13.5; ctx.font = font(ss, 400); ctx.fillStyle = dim; ctx.fillText(fit(ctx, sub, iw - 24 * u), cx, ty);
      if (song) { ty += 8 * u; ctx.font = font(ls, 600); ctx.fillStyle = '#fff'; song.forEach((l, i) => ctx.fillText(l, cx, ty + ls * 15 / 14.5 + i * ll)); ty += song.length * ll; } if (BG) { bigDraw(ctx, BG, cx, ty + 8 * u, t - e.show); ty += 8 * u + BG.h; }
      if (attrs.length) {
        ty += 10 * u;
        let as = as0; const wide = f => { ctx.font = font(f, 400); const k = Math.max(...attrs.map(a => ctx.measureText(a[0]).width)); ctx.font = font(f, 700); return k + 12 * u + Math.max(...attrs.map(a => ctx.measureText(a[1]).width)); }; while (as > as0 * 0.8 && wide(as) > iw - 16 * u) as -= as0 / 40; // длинные названия — чуть мельче, а не с многоточием
        ctx.font = font(as, 400); const kw = Math.max(...attrs.map(a => ctx.measureText(a[0]).width));
        ctx.font = font(as, 700); const vw = Math.max(...attrs.map(a => ctx.measureText(a[1]).width));
        const tot = Math.min(iw - 14 * u, kw + 12 * u + vw), kx = cx - tot / 2 + kw;
        attrs.forEach((a, i) => {
          const yy = ty + as * 19 / 13.5 + i * al;
          ctx.textAlign = 'right'; ctx.font = font(as, 400); ctx.fillStyle = dim; ctx.fillText(a[0], kx, yy);
          ctx.textAlign = 'left'; ctx.font = font(as, 700); ctx.fillStyle = '#fff'; ctx.fillText(fit(ctx, a[1], cx + tot / 2 - kx - 12 * u + 3 * u), kx + 12 * u, yy);
        });
        ty += attrs.length * al;
      }
      if (btn) {
        ty += 14 * u;
        ctx.font = font(bs, 700); const bw = Math.max(130 * u, ctx.measureText(btn).width + 44 * u);
        ctx.fillStyle = pressed(e, t) ? 'rgba(255,255,255,0.3)' : parseInt(bk[2].slice(1, 3), 16) + parseInt(bk[2].slice(3, 5), 16) + parseInt(bk[2].slice(5, 7), 16) < 170 ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.15)'; rr(ctx, cx - bw / 2, ty, bw, bh, bh / 2); ctx.fill(); if (e.win) e.win.at = spot(ctx, cx + bw * 0.12, ty + 21 * u);
        ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(btn, cx, ty + bh / 2 + 0.5 * u); ctx.textBaseline = 'alphabetic';
        // искорки на кнопке
        ctx.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { const ph = (t * 0.7 + i / 3) % 1; ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.8; sparkle(ctx, cx - bw / 2 + 14 * u + ((i * 0.37 + 0.2) % 1) * (bw - 28 * u), ty + 8 * u + ((i * 0.61) % 1) * 22 * u, 2.6 * u); }
        ctx.globalAlpha = 1;
      }
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,0.1)'; ctx.lineWidth = 1 * u; rr(ctx, ix, iy, iw, ch, 23 * u); ctx.stroke();
    } };
  }
  /* Окошко подарка: лист снизу. Размеры сняты с экрана 375 точек, v — одна такая точка */
  function touch(ctx, x, y, a, v) { // палец: кружок появляется, сжимается при нажатии и тает
    if (a < -0.3 || a > 0.32) return; const k = clamp((a + 0.3) / 0.18, 0, 1) * clamp((0.32 - a) / 0.2, 0, 1), r = 19 * v * (1.25 - 0.25 * ease((a + 0.3) / 0.3) - 0.12 * Math.max(0, 1 - Math.abs(a - 0.05) / 0.1));
    ctx.save(); ctx.globalAlpha *= k; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = 'rgba(150,150,158,0.5)'; ctx.fill(); ctx.lineWidth = 1.6 * v; ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.stroke(); ctx.restore();
  }
  function goldStar(ctx, x, y, r) {
    ctx.save(); ctx.translate(x, y); ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * 0.5 : r * 0.9; ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q); } ctx.closePath();
    const g = ctx.createLinearGradient(0, -r, 0, r); g.addColorStop(0, '#ffd34d'); g.addColorStop(1, '#ff9a1f'); ctx.fillStyle = ctx.strokeStyle = g; ctx.lineJoin = 'round'; ctx.lineWidth = r * 0.34; ctx.stroke(); ctx.fill(); ctx.restore();
  }
  const winDate = (it, e) => it.winDate || (d => [d.getDate(), d.getMonth() + 1, d.getFullYear() % 100].map(n => String(n).padStart(2, '0')).join('.') + ' в ' + e.time)(new Date());
  /* Передача NFT: перед карточкой всплывает окно «кому» — подарок, стрелки, аватарка — и палец нажимает «Передать» */
  function passWin(ctx, S, e, env) {
    const { P, M, t, T } = env, L = e.act, a = t - e.start; if (e.actKind !== 'pass' || L <= 0 || a < 0 || a > L) return;
    const it = e.it, g = giftOf(it) || {}, v = env.u, dark = T.ink === '#fff', to = P.people.find(p => p.id === P.chat.head && !p.me) || P.people.find(p => !p.me) || e.p, who = (to.id === P.chat.head && (P.chat.title || '').trim()) || to.name;
    const tap = L - 0.62, out = clamp((a - (L - 0.3)) / 0.26, 0, 1), k = glide(a / 0.4) * (1 - out), sc = a < 0.45 ? 0.9 + 0.1 * back(a / 0.42) : 1 - 0.05 * ease(out);
    const W = Math.min(300 * v, S.w - 40 * v), pad = 18 * v, ink = dark ? '#fff' : '#111', sub = dark ? 'rgba(235,235,245,0.6)' : 'rgba(60,60,67,0.62)', rows = giftRows(it, g), name = (it.nftName || g.name || 'подарок') + (it.num && it.num !== '-' ? ' ' + it.num : ''), TL = boldLines(ctx, 'Новым владельцем **' + name + '** станет **' + who + '**', W - pad * 2, 15.5 * v, 430);
    const tl = 20.5 * v, rh = 33 * v, H = 24 * v + 76 * v + 20 * v + 24 * v + 6 * v + TL.length * tl + 14 * v + (rows.length ? rows.length * rh + 16 * v : 0) + 48 * v + 18 * v, x = S.x + (S.w - W) / 2, y = S.y + (S.h - H) / 2, cx = x + W / 2;
    ctx.save(); ctx.fillStyle = `rgba(0,0,0,${0.5 * k})`; ctx.fillRect(S.x, S.y, S.w, S.h); ctx.globalAlpha *= k; ctx.translate(cx, y + H / 2); ctx.scale(sc, sc); ctx.translate(-cx, -(y + H / 2));
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 34 * v; ctx.shadowOffsetY = 12 * v; ctx.fillStyle = dark ? '#1e1e23' : '#fff'; rr(ctx, x, y, W, H, 30 * v); ctx.fill(); ctx.restore(); if (dark) { ctx.strokeStyle = 'rgba(255,255,255,0.09)'; ctx.lineWidth = v; rr(ctx, x, y, W, H, 30 * v); ctx.stroke(); }
    // подарок → получатель
    const cy = y + 24 * v + 38 * v, gx = cx - 70 * v, ax = cx + 70 * v, z = 76 * v, bk = g.c && g.c.length > 2 ? g.c : ['#6d7bd8', '#4450a8', '#2b3270'], sym = g.c && g.c[2] ? GIFTS.sym(it.gift, g.c[2], Math.ceil(12 * v)) : null;
    ctx.save(); rr(ctx, gx - z / 2, cy - z / 2, z, z, 20 * v); ctx.clip(); const bg = ctx.createRadialGradient(gx, cy, 0, gx, cy, z * 0.75); bg.addColorStop(0, tone(bk[0], 0.12)); bg.addColorStop(1, bk[1]); ctx.fillStyle = bg; ctx.fillRect(gx - z / 2, cy - z / 2, z, z);
    if (sym) for (let i = 0; i < 12; i++) { const q = i / 12 * Math.PI * 2, R = (i % 2 ? 43 : 34) * v, s = (i % 2 ? 9 : 11) * v; ctx.save(); ctx.globalAlpha *= 0.4; ctx.drawImage(sym, gx + Math.cos(q) * R - s * 0.68, cy + Math.sin(q) * R - s * 0.68, s * 1.36, s * 1.36); ctx.restore(); } ctx.restore();
    giftPic(ctx, it, gx, cy, 62 * v, a);
    avatar(ctx, to, ax, cy, z / 2, M);
    ctx.lineWidth = 3 * v; ctx.lineCap = ctx.lineJoin = 'round'; for (let i = 0; i < 3; i++) { const q = (a * 1.5 - i * 0.17) % 1, al = 0.22 + 0.7 * Math.max(0, Math.sin(Math.PI * clamp(q < 0 ? 0 : q, 0, 1))); ctx.strokeStyle = dark ? `rgba(255,255,255,${al})` : `rgba(60,60,67,${al * 0.8})`; const px = cx - 11 * v + i * 10 * v; ctx.beginPath(); ctx.moveTo(px - 2.6 * v, cy - 6.5 * v); ctx.lineTo(px + 3.4 * v, cy); ctx.lineTo(px - 2.6 * v, cy + 6.5 * v); ctx.stroke(); }
    // текст, свойства
    let ty = y + 24 * v + 76 * v + 20 * v + 17 * v; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = ink; ctx.font = font(19 * v, 700); ctx.fillText('Передать подарок?', cx, ty); ty += 13 * v;
    boldDraw(ctx, TL, cx, ty + 15 * v, tl); ty += TL.length * tl + 14 * v;
    if (rows.length) { ctx.fillStyle = dark ? 'rgba(255,255,255,0.06)' : 'rgba(118,118,128,0.1)'; rr(ctx, x + pad, ty, W - pad * 2, rows.length * rh, 14 * v); ctx.fill(); rows.forEach((q, i) => { const yy = ty + i * rh; if (i) { ctx.fillStyle = dark ? 'rgba(255,255,255,0.08)' : 'rgba(60,60,67,0.12)'; ctx.fillRect(x + pad + 13 * v, yy, W - pad * 2 - 13 * v, Math.max(1, 0.6 * v)); } ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillStyle = sub; ctx.font = font(14.5 * v, 430); ctx.fillText(q[0], x + pad + 13 * v, yy + rh / 2 + 0.5 * v); ctx.textAlign = 'right'; ctx.fillStyle = ink; ctx.font = font(14.5 * v, 600); ctx.fillText(fit(ctx, q[1], W * 0.55), x + W - pad - 13 * v, yy + rh / 2 + 0.5 * v); }); ty += rows.length * rh + 16 * v; }
    const bw = (W - pad * 2 - 10 * v) / 2, bh = 48 * v, down = a >= tap && a < tap + 0.2; [['Отмена', x + pad, dark ? 'rgba(255,255,255,0.1)' : 'rgba(118,118,128,0.14)', ink], ['Передать', x + pad + bw + 10 * v, down ? '#1b74d6' : '#2f8cf2', '#fff']].forEach(([s, bx, c, q]) => { ctx.fillStyle = c; rr(ctx, bx, ty, bw, bh, bh / 2); ctx.fill(); ctx.fillStyle = q; ctx.font = font(16 * v, 650); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, bx + bw / 2, ty + bh / 2 + 0.5 * v); });
    ctx.textBaseline = 'alphabetic'; ctx.restore(); touch(ctx, x + pad + bw * 1.5 + 14 * v, ty + bh * 0.56, a - tap, v);
  }
  function giftWin(ctx, S, e, env) {
    const w = e.win, { P, T, M, t } = env, it = e.it, g = giftOf(it); if (!g || t < w.tap - 0.3 || t >= w.end) return; const pt = S.w / 375;
    if (t >= w.open) {
      const nft = g.kind === 'nft', lum = hx => { const n = parseInt(hx.slice(1), 16); return (n >> 16 & 255) * 0.3 + (n >> 8 & 255) * 0.59 + (n & 255) * 0.11; }, gi = T.gInk || '#fff', dark = !/^#[0-9a-f]{6}$/i.test(gi) || lum(gi) > 140, ink = dark ? '#fff' : '#15171c', gray = dark ? '#a3a3a3' : '#8a8f98', line = dark ? 'rgba(255,255,255,0.075)' : 'rgba(0,0,0,0.09)';
      const note = giftNote(it, e, P), LINK = ['Подробнее', 'о', 'звёздах', '›'], lines = v => note ? boldLines(ctx, note + ' ' + LINK.join(' '), 290 * v, 15 * v, 500) : [], n = parseInt(it.stars, 10) || 0;
      const rows = nft ? [['Владелец', e.me ? toWho(P) : (P.people.find(q => q.me) || {}).name || 'Вы'], ...giftRows(it, g)] : [['От', e.p.name, e.p], ['Дата', winDate(it, e)], ...(n ? [['Стоимость', String(n), 'star']] : [])], hr = 39.7, count = nft ? 0 : lines(pt).length;
      const tab = nft ? 288 : count ? 221 + (count - 1) * 20 + 30 : 204, but = tab + rows.length * hr + 23, H0 = but + 52 + 32, v = Math.min(pt, S.h / (H0 + 26)), w0 = Math.min(S.w - 12 * v, 440 * v), h = H0 * v, k = (t - w.open) / 0.6, out = clamp((t - w.close) / 0.34, 0, 1), pos = (1 - Math.exp(-6.2 * k) * Math.cos(k * 3.1)) * (1 - out * out * (1.6 - 0.6 * out));
      ctx.fillStyle = 'rgba(0,0,0,' + 0.52 * clamp(k * 1.7, 0, 1) * (1 - out) + ')'; ctx.fillRect(S.x - 40 * pt, S.y - 40 * pt, S.w + 80 * pt, S.h + 80 * pt);
      const x = S.x + (S.w - w0) / 2, y = S.y + S.h - 6 * v - h + (1 - pos) * (h + 16 * v), cx = x + w0 / 2, px = 22 * v, tw = w0 - px * 2;
      ctx.save(); ctx.fillStyle = dark ? '#2b2b2b' : '#ffffff'; rr(ctx, x, y, w0, h, 44 * v); ctx.fill(); ctx.clip(); ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'center';
      if (nft) {
        const c = g.c || ['#7d8796', '#3a404b', '#2a2f38'], th = 268 * v, gy = 110 * v, W = Math.ceil(w0), has = GIFTS.has(it.gift);
        sprite(ctx, ['win', it.gift, W, v, c.join(), has].join('|'), x, y, W, Math.ceil(th), 0, ctx => { const q = ctx.createRadialGradient(cx, y + gy, 0, cx, y + gy, w0 * 0.62); q.addColorStop(0, c[0]); q.addColorStop(1, c[1]); ctx.fillStyle = q; ctx.fillRect(x, y, W, th); ctx.save(); ctx.beginPath(); ctx.rect(x, y, W, th); ctx.clip(); GIFTS.ground(ctx, it.gift, cx, y + gy, Math.max(w0, 330 * v)); ctx.restore(); });
        giftPic(ctx, it, cx, y + gy, 186 * v, t - w.open - 0.1);
        ctx.fillStyle = '#fff'; ctx.font = font(22 * v, 750); ctx.fillText(fit(ctx, it.nftName || g.name || 'Подарок', tw), cx, y + 229 * v); ctx.font = font(14.5 * v, 500); ctx.fillStyle = 'rgba(255,255,255,0.78)'; ctx.fillText('Коллекционный подарок', cx, y + 250 * v);
      } else {
        giftPic(ctx, it, cx, y + 93 * v, 138 * v, t - w.open - 0.1); ctx.fillStyle = ink; ctx.font = font(20 * v, 780); ctx.fillText('Подарок', cx, y + 181 * v);
        const L = lines(v), all = L.reduce((s, l) => s + l.l.length, 0); let i = 0; ctx.textAlign = 'left'; L.forEach((l, j) => l.l.forEach(s => { ctx.fillStyle = i++ >= all - LINK.length ? gray : ink; ctx.font = s.f; ctx.fillText(s.k, cx - l.w / 2 + s.x, y + (221 + j * 20) * v); }));
      }
      const ty = y + tab * v, rh = hr * v, kx = x + px + 104.5 * v; ctx.strokeStyle = line; ctx.lineWidth = Math.max(1, v); rr(ctx, x + px, ty, tw, rows.length * rh, 13 * v); ctx.stroke(); ctx.beginPath(); for (let i = 1; i < rows.length; i++) { ctx.moveTo(x + px, ty + i * rh); ctx.lineTo(x + px + tw, ty + i * rh); } ctx.moveTo(kx, ty); ctx.lineTo(kx, ty + rows.length * rh); ctx.stroke();
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; rows.forEach(([a, b, z], i) => {
        const my = ty + (i + 0.5) * rh + 0.5 * v; let vx = kx + 12.6 * v; ctx.font = font(15 * v, 500); ctx.fillStyle = ink; ctx.fillText(a, x + px + 12 * v, my); const who = z && z !== 'star';
        if (who) { avatar(ctx, z, vx + 11 * v, my - 0.5 * v, 11 * v, M); vx += 28 * v; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = font(15 * v, 500); ctx.fillStyle = gray; }
        const s = fit(ctx, b, x + px + tw - 12 * v - vx); ctx.fillText(s, vx, my); if (z === 'star') goldStar(ctx, vx + ctx.measureText(s).width + 11 * v, my - 0.6 * v, 7.6 * v);
      });
      // крестик и «ОК»
      const qx = x + 38 * v, qy = y + 38 * v; ctx.beginPath(); ctx.arc(qx, qy, 21.5 * v, 0, 7); ctx.fillStyle = nft ? 'rgba(255,255,255,0.2)' : dark ? 'rgba(255,255,255,0.13)' : 'rgba(0,0,0,0.055)'; ctx.fill(); ctx.lineWidth = v; ctx.strokeStyle = nft || dark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.05)'; ctx.stroke();
      ctx.strokeStyle = nft || dark ? '#fff' : ink; ctx.lineWidth = 2 * v; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(qx - 7.6 * v, qy - 7.6 * v); ctx.lineTo(qx + 7.6 * v, qy + 7.6 * v); ctx.moveTo(qx + 7.6 * v, qy - 7.6 * v); ctx.lineTo(qx - 7.6 * v, qy + 7.6 * v); ctx.stroke();
      const by = y + (but + 26) * v, bw = w0 - 60 * v; ctx.save(); ctx.translate(cx, by); ctx.fillStyle = dark ? '#b2b2b2' : T.accent || '#3b8df0'; rr(ctx, -bw / 2, -26 * v, bw, 52 * v, 26 * v); ctx.fill(); ctx.lineWidth = v; ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.stroke(); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = font(17 * v, 750); ctx.fillText('ОК', 0, v * 0.8); ctx.restore();
      ctx.restore();
    }
    if (w.at && t < w.open + 0.4) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); touch(ctx, w.at[0], w.at[1], t - w.tap, pt); ctx.restore(); }
  }
  function fit(ctx, s, w) { s = String(s || ''); if (ctx.measureText(s).width <= w) return s; while (s.length > 1 && ctx.measureText(s + '…').width > w) s = s.slice(0, -1); return s + '…'; }
  function hexA(hex, a) { const h = hex.replace('#', ''); const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; }
  function drawLinesC(ctx, lines, cx, y, lh, col, f) {
    ctx.font = f; ctx.fillStyle = col; ctx.textAlign = 'center';
    lines.forEach((ln, i) => ctx.fillText(ln.segs.map(s => s.s).join(''), cx, y + i * lh));
  }
  function dialOf(it) { const f = window.FLAGS.list.find(f => f.code === it.country); return f && f.dial ? ' [+' + f.dial + ']' : ''; }
  // Конфетти струями с боков экрана
  const JET = ['#169dff', '#ff8b16', '#51d469', '#ff5aa5', '#ffd23f'];
  const behind = (e, P) => P.chat.confBack !== false; // конфетти летит за карточкой: слова не закрывает
  function boom(ctx, S, a, e, P, u) { // конфетти подарка: chat.confetti — вид, chat.confK — сколько
    const v = P.chat.confetti, k = clamp(+P.chat.confK || 1, 0.2, 2); if (v === 'off') return; if (v === 'rain') return rain(ctx, S, a, hash(e.it.id), u, k); if (v !== 'round' && v !== 'tint') return jets(ctx, S, a, hash(e.it.id), u, k);
    const g = v === 'tint' ? giftOf(e.it) : null, c = g && g.c && g.c.length > 2 ? [rich(g.c[0], 1.2, 1.25), rich(g.c[1], 1.2, 1.2), tone(g.c[0], 0.5), '#ffffff'] : v === 'tint' ? ['#ffd35c', '#ffb02e', '#fff1c4', '#ffffff'] : null; jetsRound(ctx, S, a, hash(e.it.id), u, k, c);
  }
  const RAIN = ['#ff2f6d', '#35c8ff', '#19dba6', '#ffcf3f', '#ffffff', '#ff8a3c', '#7d5cff'];
  function rain(ctx, S, a, seed, u, many) { // хлопья разом разлетаются по всему чату и медленно падают, кувыркаясь
    if (a < 0 || a > 3.4) return; const r = rnd(seed + 5), end = clamp((3.4 - a) / 0.6, 0, 1); ctx.save();
    for (let i = 0; i < 120 * many; i++) { const x1 = r(), y1 = r() * 1.02 - 0.16, sp = 0.09 + r() * 0.13, w = r() * 6.3, sz = (2.1 + r() * 2.7) * u, q = 5 + r() * 7, round = r() < 0.28, k = 1 - Math.exp(-6.5 * a), x0 = i % 2 ? 1.04 : -0.04, y0 = 0.62, x = S.x + S.w * (x0 + (x1 - x0) * k) + Math.sin(a * 2.1 + w) * 9 * u, y = S.y + S.h * (y0 + (y1 - y0) * k + sp * a + 0.03 * a * a);
      if (y > S.y + S.h + 6 * u) continue; ctx.save(); ctx.globalAlpha = end * Math.min(1, a / 0.06); ctx.translate(x, y); ctx.fillStyle = RAIN[i % RAIN.length]; if (round) { ctx.beginPath(); ctx.arc(0, 0, sz * 0.62, 0, 7); ctx.fill(); } else { ctx.rotate(w + a * q * 0.5); ctx.scale(1, 0.25 + 0.75 * Math.abs(Math.cos(a * q + w))); ctx.fillRect(-sz * 0.62, -sz, sz * 1.24, sz * 2); } ctx.restore(); }
    ctx.restore();
  }
  /* Живые смайлики-стикеры: нарисованы здесь, поэтому одинаковы на любом телефоне. Размер — 200 на 200, центр в нуле */
  function ball(c) { const g = c.createRadialGradient(-22, -34, 8, 0, 4, 88); g.addColorStop(0, '#fff3a0'); g.addColorStop(0.55, '#ffd23c'); g.addColorStop(1, '#f39a1b'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 80, 0, 7); c.fill(); c.lineCap = 'round'; c.lineJoin = 'round'; }
  function drop(c, x, y, s) { if (s <= 0) return; c.save(); c.translate(x, y); c.scale(s, s); const g = c.createLinearGradient(0, -20, 0, 18); g.addColorStop(0, '#c9f1ff'); g.addColorStop(1, '#2f9bea'); c.fillStyle = g; c.beginPath(); c.moveTo(0, -24); c.bezierCurveTo(5, -10, 14, -3, 14, 7); c.arc(0, 7, 14, 0, Math.PI); c.bezierCurveTo(-14, -3, -5, -10, 0, -24); c.fill(); c.fillStyle = 'rgba(255,255,255,0.75)'; c.beginPath(); c.ellipse(-5, 7, 3, 6, 0.3, 0, 7); c.fill(); c.restore(); }
  const FACE = {
    '😢': (c, a) => { const q = a % 2.4 / 2.4, sob = Math.sin(a * 5.2) * 1.6, shut = q > 0.62 && q < 0.76 ? 0.12 : 1; c.save(); c.translate(0, sob); c.rotate(Math.sin(a * 1.6) * 0.05); ball(c); c.strokeStyle = c.fillStyle = '#5b3310'; c.lineWidth = 7;
      for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 20, -40 - sob); c.quadraticCurveTo(s * 34, -38, s * 48, -26); c.stroke(); c.beginPath(); c.ellipse(s * 29, -7, 9.5, 14 * shut, 0, 0, 7); c.fill(); if (shut === 1) { c.save(); c.fillStyle = '#fff'; c.beginPath(); c.arc(s * 29 - 3, -12, 3.6, 0, 7); c.fill(); c.restore(); } }
      c.lineWidth = 7.5; c.beginPath(); c.moveTo(-22, 44 + sob); c.quadraticCurveTo(0, 24, 22, 44 + sob); c.stroke(); const f = Math.max(0, q - 0.3) / 0.7; drop(c, -33 - f * 5, 16 + f * f * 78, Math.min(1, q / 0.25) * (f > 0.86 ? (1 - f) / 0.14 : 1)); c.restore(); },
    '🤣': (c, a) => { const h = Math.abs(Math.sin(a * 9)); c.save(); c.rotate(-0.2 + Math.sin(a * 4.5) * 0.14); c.translate(0, -h * 7); ball(c); c.strokeStyle = '#5b3310'; c.lineWidth = 7.5;
      for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 46, -28); c.lineTo(s * 20, -17); c.lineTo(s * 46, -5); c.stroke(); }
      c.save(); c.beginPath(); c.moveTo(-46, 8); c.quadraticCurveTo(0, 17, 46, 8); c.bezierCurveTo(46, 44 + h * 14, 22, 60 + h * 10, 0, 60 + h * 10); c.bezierCurveTo(-22, 60 + h * 10, -46, 44 + h * 14, -46, 8); c.closePath(); c.fillStyle = '#6b1f16'; c.fill(); c.clip(); c.fillStyle = '#fff'; c.fillRect(-50, 0, 100, 23); c.fillStyle = '#f0566a'; c.beginPath(); c.ellipse(0, 66 + h * 8, 28, 22, 0, 0, 7); c.fill(); c.restore();
      for (const s of [-1, 1]) { c.save(); c.translate(s * (62 + h * 9), -2 - h * 5); c.rotate(-s * 1.9); drop(c, 0, 0, 0.85 + h * 0.35); c.restore(); } c.restore(); },
  };
  const LOLS = [['ХА', '#ff7a1a'], ['ЛОЛ', '#2f7bff'], ['ХА', '#22c04a'], ['ЛОЛ', '#f0324a'], ['ХА', '#a13cf0']];
  function laughs(ctx, S, a, seed, u) { // взрыв смеха: лица и надутые слова вылетают от стикера справа и разлетаются по чату
    if (a > 2.3) return; const r = rnd(seed + 9), x0 = S.x + S.w * 0.76, y0 = S.y + S.h * 0.62, end = clamp((2.3 - a) / 0.35, 0, 1);
    if (a < 0.3) { const k = a / 0.3, R = (30 + 130 * ease(k)) * u; ctx.save(); ctx.globalAlpha = 1 - k; ctx.translate(x0, y0); ctx.fillStyle = '#fff6c4'; ctx.beginPath(); for (let i = 0; i < 28; i++) { const q = i / 28 * Math.PI * 2, d = i % 2 ? R : R * 0.55; ctx.lineTo(Math.cos(q) * d, Math.sin(q) * d); } ctx.closePath(); ctx.fill(); ctx.restore(); }
    for (let i = 0; i < 62; i++) { const big = i < 22, an = r() * Math.PI * 2, far = 0.15 + r() * 0.85, k = 1 - Math.exp(-(big ? 3.2 : 4.6) * a), spin = (r() - 0.5) * 5, sz = (big ? 34 + r() * 22 : 3 + r() * 4) * u, dl = r() * 0.4, tx = S.x + S.w * (0.06 + r() * 0.88), x = x0 + (tx - x0) * k + Math.cos(an) * 14 * u * k, y = y0 + Math.sin(an) * S.h * 0.36 * far * k + S.h * 0.11 * a * a * (0.4 + dl);
      ctx.save(); ctx.globalAlpha = end * (big ? clamp((2.05 - dl - a) / 0.25, 0, 1) : 1); ctx.translate(x, y); ctx.rotate(big ? Math.sin(a * 3 + spin) * 0.45 : a * spin * 2); const pop = big ? back(clamp(a / 0.32, 0, 1)) : 1; ctx.scale(pop, pop);
      if (!big) { ctx.fillStyle = JET[i % JET.length]; ctx.fillRect(-sz / 2, -sz / 3, sz, sz * 0.66); }
      else if (i % 2) { ctx.scale(sz / 170, sz / 170); FACE['🤣'](ctx, a + i); }
      else { const [w, col] = LOLS[(i >> 1) % 5]; ctx.font = font(sz * 0.62, 900); if ('letterSpacing' in ctx) ctx.letterSpacing = sz * 0.05 + 'px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = sz * 0.22; ctx.strokeStyle = tone(col, -0.28); ctx.strokeText(w, 0, sz * 0.03); ctx.fillStyle = tone(col, 0.12); ctx.fillText(w, 0, 0); if ('letterSpacing' in ctx) ctx.letterSpacing = '0px'; }
      ctx.restore(); }
  }
  function jetsRound(ctx, S, a, seed, u, many = 1, cols = null) { // кружочки и хлопья: вылетают с двух сторон вверх, потом сыплются
    a -= 0.12; if (a < 0 || a > 2.5) return; const r = rnd(seed), C = cols || ['#1484ff', '#ff7a35', '#3fc46c', '#c072da']; ctx.save(); ctx.globalAlpha = a > 2.1 ? (2.5 - a) / 0.4 : 1;
    for (let i = 0; i < 72 * many; i++) { const side = i % 2 ? 1 : -1, reach = 0.04 + Math.pow(r(), 1.35) * 0.62, up = 0.1 + r() * 0.4, y0 = 0.62 + r() * 0.16, sz = (2.2 + r() * 3) * u, sp = 0.8 + r() * 0.5, w = r() * 6, fl = r() < 0.3, k = 1 - Math.exp(-3.4 * a * sp), f = Math.max(0, a - 0.55);
      const x = S.x + S.w * (side < 0 ? reach * k * 1.02 - 0.02 : 1.02 - reach * k * 1.02) + Math.sin(a * 2.4 + w) * 7 * u * Math.min(1, a), y = S.y + S.h * (y0 - up * k + (0.2 + sp * 0.12) * Math.pow(f, 1.35)); if (y > S.y + S.h + 8 * u) continue; ctx.fillStyle = C[i % 4];
      if (fl) { const l = (1.6 + 3 * Math.abs(Math.sin(a * 7 + i))) * u, q = a * 5 + i; ctx.save(); ctx.translate(x, y); ctx.rotate(q); rr(ctx, -0.9 * u, -l / 2, 1.8 * u, l, 0.8 * u); ctx.fill(); ctx.restore(); } else { ctx.beginPath(); ctx.arc(x, y, sz, 0, 7); ctx.fill(); } }
    ctx.restore();
  }
  function jets(ctx, S, a, seed, u, many = 1) {
    if (a < 0 || a > 2.8) return;
    const r = rnd(seed), fade = a > 2.5 ? (2.8 - a) / 0.3 : 1;
    ctx.save(); ctx.globalAlpha = fade;
    for (let i = 0; i < 130 * Math.max(1, many); i++) {
      const side = i % 2 ? 1 : -1, fall = i % 130 >= 100, hide = many < 1 && (i * 37 % 100) / 100 >= many;
      const sp = (40 + r() * 300) * u, vy0 = r(), spread = (r() - 0.5), sz = (2 + r() * 3.4) * u, round = r() < 0.3, spin = 6 + r() * 9, c = JET[i % JET.length], st = r() * 1.3, wob = r() * 6;
      let x, y;
      if (!fall) {
        const tt = a;
        x = side < 0 ? S.x + sp * tt * (1 - tt * 0.18) : S.x + S.w - sp * tt * (1 - tt * 0.18);
        const band = S.y + S.h * (0.45 + (tt < 0.46 ? 1.95 : 0.86) * (tt - 0.46) * (tt - 0.46) * 0.9);
        y = band + spread * S.h * (0.26 + Math.min(1, tt) * 0.13) + vy0 * 0;
        if (tt > 2.6) continue;
      } else {
        const d = a - 0.45 - st; if (d < 0) continue;
        x = S.x + vy0 * S.w + Math.sin(d * 3 + wob) * 14 * u; y = S.y + S.h * (0.47 * d + 0.6 * d * d) - 10 * u;
      }
      if (hide || y > S.y + S.h + 10 * u || y < S.y - 20 * u) continue;
      ctx.fillStyle = c;
      if (i % 6 === 0) { ctx.translate(x, y); ctx.rotate(a * spin * 0.4 + i); star5(ctx, sz * 1.9); ctx.setTransform(1, 0, 0, 1, 0, 0); }
      else if (round) { ctx.beginPath(); ctx.arc(x, y, sz * 0.9, 0, 7); ctx.fill(); }
      else { ctx.translate(x, y); ctx.rotate(a * spin + i); const l = (2 + 5 * Math.abs(Math.sin(a * spin * 0.7 + i))) * u; ctx.fillRect(-0.95 * u, -l / 2, 1.9 * u, l); ctx.setTransform(1, 0, 0, 1, 0, 0); }
    }
    ctx.restore();
  }
  function star5(ctx, r) { ctx.beginPath(); for (let k = 0; k < 10; k++) { const rr2 = k % 2 ? r * 0.45 : r, an = k * Math.PI / 5 - Math.PI / 2; ctx.lineTo(Math.cos(an) * rr2, Math.sin(an) * rr2); } ctx.closePath(); ctx.fill(); }
  function prizeName(it) { return it.countryName || (window.FLAGS.list.find(f => f.code === it.country) || {}).name || ''; }
  function sparkle(ctx, x, y, r) { ctx.beginPath(); ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r); ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r); ctx.fill(); }
  // Коллекционная карточка: градиент в цветах флага, узор из звёздочек, флаг-медальон, блик
  function prizeCard(ctx, it, x, y, w, h, u, shine, M, r, t) {
    const col = window.FLAGS.main(it.country || 'US');
    const m = it.media && M(it.media);
    ctx.save(); rr(ctx, x, y, w, h, r); ctx.clip();
    // фон с ореолом (ореол белый, как искры — порядок не важен) и флаг в рамке с тенью — из спрайтов
    sprite(ctx, ['prize', w, h, r, u, col].join('|'), x, y, w, h, 1, ctx => {
      rr(ctx, x, y, w, h, r); ctx.clip();
      const g = ctx.createRadialGradient(x + w / 2, y + h * 0.42, 0, x + w / 2, y + h * 0.5, w * 0.75);
      g.addColorStop(0, shade(col, 90)); g.addColorStop(0.5, shade(col, 10)); g.addColorStop(1, tone(col, -70));
      ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
      const halo = ctx.createRadialGradient(x + w / 2, y + h * 0.47, 0, x + w / 2, y + h * 0.47, w * 0.42);
      halo.addColorStop(0, 'rgba(255,255,255,0.45)'); halo.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = halo; ctx.fillRect(x, y, w, h);
    });
    const rd = rnd(hash((it.id || '') + (it.country || '')));
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 22; i++) {
      const px = x + rd() * w, py = y + rd() * h, sr = (3 + rd() * 6) * u, ph = rd() * 6;
      const d = Math.hypot(px - x - w / 2, py - y - h / 2) / (w * 0.5);
      ctx.globalAlpha = (0.12 + 0.2 * (0.5 + 0.5 * Math.sin((t || 0) * 2 + ph))) * clamp(d, 0.3, 1);
      sparkle(ctx, px, py, sr);
    }
    ctx.globalAlpha = 1;
    const fw = w * 0.52, fh = fw * 0.66, fx = x + (w - fw) / 2, fy = y + h * 0.47 - fh / 2;
    const paint = ctx => {
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 16 * u; ctx.shadowOffsetY = 6 * u;
      ctx.fillStyle = '#fff'; rr(ctx, fx - 3 * u, fy - 3 * u, fw + 6 * u, fh + 6 * u, 11 * u); ctx.fill(); ctx.restore();
      ctx.save(); rr(ctx, fx, fy, fw, fh, 8 * u); ctx.clip();
      if (!(m && cover(ctx, m.el, m.w, m.h, fx, fy, fw, fh))) window.FLAGS.draw(ctx, it.country || 'US', fx, fy, fw, fh);
      const gl = ctx.createLinearGradient(0, fy, 0, fy + fh); gl.addColorStop(0, 'rgba(255,255,255,0.28)'); gl.addColorStop(0.5, 'rgba(255,255,255,0)'); ctx.fillStyle = gl; ctx.fillRect(fx, fy, fw, fh);
      ctx.restore();
    };
    if (m && m.el.tagName === 'VIDEO') paint(ctx);
    else sprite(ctx, ['pflag', fw, u, m ? mediaId(m) : it.country || 'US'].join('|'), fx - 3 * u, fy - 3 * u, fw + 6 * u, fh + 6 * u, Math.ceil(30 * u) + 2, paint);
    if (it.label) {
      ctx.font = font(12.5 * u, 700); const lw = ctx.measureText(it.label).width + 18 * u;
      ctx.fillStyle = 'rgba(255,255,255,0.22)'; rr(ctx, x + 10 * u, y + 10 * u, lw, 24 * u, 12 * u); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(it.label, x + 19 * u, y + 22.5 * u); ctx.textBaseline = 'alphabetic';
    }
    if (shine > 0 && shine < 1) {
      const sx = x - w * 0.6 + shine * w * 2.2;
      ctx.save(); ctx.translate(sx, y); ctx.rotate(0.35);
      const sg = ctx.createLinearGradient(-50 * u, 0, 50 * u, 0); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,0.55)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sg; ctx.fillRect(-50 * u, -h, 100 * u, h * 3); ctx.restore();
    }
    ctx.restore();
  }
  function giftBoxShape(ctx, s, col, lid) {
    const bw = s, bh = s * 0.74, rb = s * 0.07;
    // тень
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(0, 4, bw * 0.55, bw * 0.08, 0, 0, 7); ctx.fill();
    // корпус
    let g = ctx.createLinearGradient(-bw / 2, 0, bw / 2, 0); g.addColorStop(0, shade(col, 35)); g.addColorStop(0.55, col); g.addColorStop(1, tone(col, -55));
    ctx.fillStyle = g; rr(ctx, -bw / 2, -bh, bw, bh, rb); ctx.fill();
    g = ctx.createLinearGradient(0, -bh, 0, 0); g.addColorStop(0, 'rgba(0,0,0,0.22)'); g.addColorStop(0.25, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.18)');
    ctx.fillStyle = g; rr(ctx, -bw / 2, -bh, bw, bh, rb); ctx.fill();
    const gold = (a, b) => { const gg = ctx.createLinearGradient(a, 0, b, 0); gg.addColorStop(0, '#c98a00'); gg.addColorStop(0.45, '#ffe48f'); gg.addColorStop(1, '#d99a00'); return gg; };
    ctx.fillStyle = gold(-bw * 0.08, bw * 0.08); ctx.fillRect(-bw * 0.08, -bh, bw * 0.16, bh);
    // крышка
    const lw = bw * 1.1, lh = bh * 0.26;
    ctx.save(); ctx.translate(lid.x, -bh + lid.y); ctx.rotate(lid.r);
    g = ctx.createLinearGradient(-lw / 2, 0, lw / 2, 0); g.addColorStop(0, shade(col, 55)); g.addColorStop(0.55, shade(col, 15)); g.addColorStop(1, tone(col, -40));
    ctx.fillStyle = g; rr(ctx, -lw / 2, -lh, lw, lh, rb); ctx.fill();
    ctx.fillStyle = gold(-bw * 0.09, bw * 0.09); ctx.fillRect(-bw * 0.09, -lh, bw * 0.18, lh);
    // бант
    ctx.fillStyle = '#f6c033';
    for (const sgn of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(0, -lh);
      ctx.bezierCurveTo(sgn * bw * 0.12, -lh - bw * 0.32, sgn * bw * 0.46, -lh - bw * 0.22, sgn * bw * 0.06, -lh - 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(160,100,0,0.35)'; ctx.beginPath(); ctx.moveTo(0, -lh); ctx.bezierCurveTo(sgn * bw * 0.12, -lh - bw * 0.2, sgn * bw * 0.3, -lh - bw * 0.16, sgn * bw * 0.05, -lh - 2); ctx.fill();
      ctx.fillStyle = '#f6c033';
    }
    ctx.fillStyle = gold(-bw * 0.06, bw * 0.06); ctx.beginPath(); ctx.ellipse(0, -lh - 2, bw * 0.07, bw * 0.055, 0, 0, 7); ctx.fill();
    ctx.restore();
  }
  // Раскрытие подарка: затемнение, лучи, коробка трясётся, крышка улетает, карточка выворачивается и уходит в чат
  function giftReveal(ctx, S, e, t, u) {
    const it = e.it, dur = e.act, a = t - e.start, after = t - e.show;
    if (a < 0 || after > 0.55) return;
    const col = window.FLAGS.main(it.country || 'US');
    const cx = S.x + S.w / 2, cy = S.y + S.h * 0.47;
    const outK = after > 0 ? ease(after / 0.55) : 0;
    const dim = ease(a / 0.3) * (1 - outK);
    ctx.save();
    ctx.fillStyle = 'rgba(6,6,12,' + (0.72 * dim) + ')'; ctx.fillRect(S.x, S.y, S.w, S.h);
    // лучи
    const rayA = clamp((a - 0.15) / 0.5, 0, 1) * (1 - outK);
    if (rayA > 0) {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * 0.5);
      const R = S.h * 0.6;
      const rg = ctx.createRadialGradient(0, 0, 0, 0, 0, R); rg.addColorStop(0, 'rgba(255,236,170,' + 0.32 * rayA + ')'); rg.addColorStop(1, 'rgba(255,236,170,0)');
      ctx.fillStyle = rg;
      for (let i = 0; i < 14; i++) { const an = i * Math.PI * 2 / 14; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R, an, an + 0.13); ctx.closePath(); ctx.fill(); }
      ctx.restore();
      const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, 190 * u); glow.addColorStop(0, shade(col, 80).replace('rgb', 'rgba').replace(')', ',' + 0.55 * rayA + ')')); glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cx, cy, 190 * u, 0, 7); ctx.fill();
    }
    // искры вокруг
    const rd = rnd(hash(it.id) + 7);
    ctx.fillStyle = '#fff7d6';
    for (let i = 0; i < 16; i++) {
      const ang = rd() * 6.28, dist = (90 + rd() * 120) * u, ph = rd() * 6, sz = (3 + rd() * 5) * u;
      const tw = 0.5 + 0.5 * Math.sin(t * 6 + ph);
      ctx.globalAlpha = tw * rayA; sparkle(ctx, cx + Math.cos(ang) * dist, cy + Math.sin(ang) * dist * 0.9, sz);
    }
    ctx.globalAlpha = 1;
    const openAt = dur - 0.4;
    // коробка
    if (a < openAt + 0.35) {
      const s = 150 * u;
      const inK = back(a / 0.45);
      const shakeK = clamp((a - 0.45) / Math.max(0.1, openAt - 0.45), 0, 1);
      const rot = Math.sin(a * 38) * 0.1 * shakeK * shakeK;
      const squash = a > openAt - 0.12 && a < openAt ? 1 - 0.12 * Math.sin((a - openAt + 0.12) / 0.12 * Math.PI) : 1;
      const lk = clamp((a - openAt) / 0.35, 0, 1);
      const boxA = 1 - clamp((a - openAt - 0.1) / 0.25, 0, 1);
      ctx.save(); ctx.globalAlpha = boxA;
      ctx.translate(cx, cy + s * 0.55 - (1 - inK) * 0); ctx.scale(inK * (2 - squash), inK * squash); ctx.rotate(rot);
      giftBoxShape(ctx, s, col, { x: lk * 60 * u, y: -lk * 170 * u, r: lk * 0.9 });
      ctx.restore();
    }
    // вспышка и разлёт искр
    const bk = (a - openAt) / 0.6;
    if (bk > 0 && bk < 1) {
      const fl = ctx.createRadialGradient(cx, cy, 0, cx, cy, 220 * u * (0.4 + bk)); fl.addColorStop(0, 'rgba(255,255,255,' + (1 - bk) + ')'); fl.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = fl; ctx.beginPath(); ctx.arc(cx, cy, 260 * u, 0, 7); ctx.fill();
      const r2 = rnd(hash(it.id) + 99);
      for (let i = 0; i < 26; i++) {
        const ang = r2() * 6.28, sp = (140 + r2() * 220) * u, sz = (3 + r2() * 5) * u;
        ctx.globalAlpha = 1 - bk; ctx.fillStyle = ['#fff', '#ffe48f', shade(col, 80)][i % 3];
        sparkle(ctx, cx + Math.cos(ang) * sp * ease(bk), cy + Math.sin(ang) * sp * ease(bk), sz);
      }
      ctx.globalAlpha = 1;
    }
    // карточка
    const ck = (a - openAt - 0.05) / 0.5;
    if (ck > 0) {
      const w = S.w * 0.66, h = w * 0.7;
      const pop = back(ck);
      const flip = Math.abs(Math.cos((1 - clamp(ck * 1.3, 0, 1)) * Math.PI / 2));
      const sc = pop * (1 - 0.45 * outK);
      ctx.save();
      ctx.globalAlpha = 1 - outK;
      ctx.translate(cx, cy + outK * S.h * 0.25); ctx.scale(sc * flip, sc);
      ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 30 * u; ctx.shadowOffsetY = 10 * u;
      ctx.fillStyle = '#000'; rr(ctx, -w / 2, -h / 2, w, h, 20 * u); ctx.fill();
      ctx.shadowColor = 'transparent';
      prizeCard(ctx, it, -w / 2, -h / 2, w, h, u, ck * 0.9, () => null, 20 * u, t);
      ctx.font = font(24 * u, 800); ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
      ctx.fillText(prizeName(it), 0, h / 2 + 38 * u);
      if (it.caption) { ctx.font = font(15 * u, 500); ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fillText(it.caption.split('\n')[0], 0, h / 2 + 64 * u); }
      ctx.restore();
    }
    ctx.restore();
  }

  /* ---------- шапка, статус-бар, поле ввода ---------- */
  function statusBar(ctx, P, S, u, T) {
    const y = S.y + 26 * u;
    ctx.fillStyle = T.status; ctx.font = font(17 * u, 700); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(P.chat.clock || '00:26', S.x + 36 * u, y);
    let x = S.x + S.w - 28 * u;
    // батарея
    const bw = 27 * u, bh = 13 * u;
    ctx.fillStyle = T.status; ctx.globalAlpha = 0.4; ctx.fillRect(x + 1 * u, y - 2.5 * u, 2 * u, 5 * u); ctx.globalAlpha = 1;
    x -= bw;
    const lvl = clamp(+P.chat.battery || 80, 1, 100);
    ctx.strokeStyle = T.status; ctx.globalAlpha = 0.35; ctx.lineWidth = 1 * u; rr(ctx, x, y - bh / 2, bw, bh, 4 * u); ctx.stroke(); ctx.globalAlpha = 1;
    ctx.fillStyle = lvl <= 20 ? '#ff3b30' : T.status; rr(ctx, x + 2 * u, y - bh / 2 + 2 * u, (bw - 4 * u) * lvl / 100, bh - 4 * u, 2.5 * u); ctx.fill();
    ctx.font = font(10 * u, 800); ctx.textAlign = 'center'; ctx.fillStyle = T.status === '#000' ? '#fff' : '#000';
    if (lvl > 30) ctx.fillText(String(lvl), x + bw / 2, y + 0.5 * u);
    x -= 8 * u;
    ctx.fillStyle = T.status; ctx.font = font(15 * u, 700); ctx.textAlign = 'right'; ctx.fillText(P.chat.net || 'LTE', x, y);
    x -= ctx.measureText(P.chat.net || 'LTE').width + 8 * u;
    for (let i = 0; i < 4; i++) { ctx.globalAlpha = i < 2 ? 1 : 0.35; rr(ctx, x - (3 - i) * 5 * u - 3 * u, y + 5 * u - (4 + i * 2.5) * u, 3 * u, (4 + i * 2.5) * u, 1 * u); ctx.fill(); }
    ctx.globalAlpha = 1; ctx.textBaseline = 'alphabetic';
  }

  const uiK = P => P.chat.uiSize === 'l' ? 1 : 0.78;
  function header(ctx, P, S, u, T, env, top, actText) {
    const K = uiK(P), big = K === 1, h = 52 * u * K, y = top + 6 * u * K, m = (big ? 14 : 12) * u;
    // назад
    const un = +P.chat.unread > 0 ? String(P.chat.unread) : ''; ctx.font = font(12 * u, 700);
    const bw = un ? Math.max(20 * u, ctx.measureText(un).width + 11 * u) : 0, backW = un ? h * 0.72 + bw + 7 * u : h; // со счётчиком кнопка шире
    glass(ctx, S.x + m, y, backW, h, h / 2, T, u);
    icon(ctx, 'back', S.x + m + (un ? h * 0.42 : h / 2), y + h / 2, 28 * u * K, T.gInk);
    if (un) {
      const light = T.gInk === '#fff' || T.gInk === '#ffffff', bx = S.x + m + h * 0.72;
      ctx.font = font(12 * u, 700); ctx.fillStyle = light ? '#fff' : '#000'; rr(ctx, bx, y + h / 2 - 10 * u, bw, 20 * u, 10 * u); ctx.fill();
      ctx.fillStyle = light ? '#000' : '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(un, bx + bw / 2, y + h / 2 + 0.5 * u); ctx.textBaseline = 'alphabetic';
    }
    // аватар
    const hp = env.headPerson;
    glass(ctx, S.x + S.w - m - h, y, h, h, h / 2, T, u);
    avatar(ctx, hp, S.x + S.w - m - h / 2, y + h / 2, h / 2 - 2.5 * u, env.M);
    // заголовок
    const title = env.group ? (P.chat.groupName || 'Группа') : (P.chat.title || hp?.name || '');
    let status = actText ? (env.group && env.actor ? env.actor.name + ' ' + actText : actText) : (env.group ? (P.chat.groupStatus || (P.people.length + ' ' + plural(P.people.length, 'участник', 'участника', 'участников'))) : (P.chat.status || ''));
    const fT = (big ? 18 : 15) * u, fS = (big ? 14 : 11.5) * u;
    ctx.font = font(fT, 700);
    const emo = (P.chat.badge || '').trim(); ctx.font = font(fT, 700);
    const emoW = emo ? ctx.measureText(emo).width + fT * 0.3 : 0;
    const badge = (P.chat.verified ? fT * 1.2 : 0) + emoW;
    let tw = ctx.measureText(title).width + badge;
    ctx.font = font(fS, 500); const sw = Math.max(ctx.measureText(status).width, ...(env.statuses || []).map(s => ctx.measureText(s).width));
    const maxPill = S.w - 2 * (14 * u + backW + 10 * u);
    const pw = Math.min(maxPill, Math.max(tw, sw, P.chat.widePill ? S.w * 0.33 : 0) + 36 * u);
    const px = S.x + S.w / 2 - pw / 2;
    glass(ctx, px, y, pw, h, h / 2, T, u);
    ctx.save(); rr(ctx, px, y, pw, h, h / 2); ctx.clip();
    ctx.textAlign = 'center'; ctx.font = font(fT, 700); ctx.fillStyle = T.gInk;
    const tx = S.x + S.w / 2 - badge / 2;
    ctx.fillText(title, tx, y + h * 0.45);
    let bx0 = tx + ctx.measureText(title).width / 2;
    if (P.chat.verified) { ctx.fillStyle = T.accent; window.FLAGS.star(ctx, bx0 + fT * 0.72, y + h * 0.45 - fT * 0.35, fT * 0.55); bx0 += fT * 1.2; }
    if (emo) { ctx.textAlign = 'left'; ctx.fillText(emo, bx0 + fT * 0.25, y + h * 0.45); ctx.textAlign = 'center'; }
    if (!env.live) { ctx.font = font(fS, 500); ctx.fillStyle = actText ? T.accent : T.gSub; ctx.fillText(status.replace(/…$/, ''), S.x + S.w / 2 + (/…$/.test(status) ? 9 * u : 0), y + h * 0.8); }
    ctx.restore();
    return y + h;
  }

  // part: 'bg' — только подложки и иконки (кэшируются), 'text' — только набираемый текст; без part — всё
  // живые точки перед «печатает» — рисуются поверх кэша шапки
  function typingDots(ctx, P, S, u, T, status, y, h, t, al = 1) {
    const fS = (uiK(P) === 1 ? 14 : 11.5) * u; ctx.save(); ctx.font = font(fS, 500);
    const x = S.x + S.w / 2 + 9 * u - ctx.measureText(status.replace(/…$/, '')).width / 2 - 17 * u; ctx.fillStyle = T.accent;
    for (let i = 0; i < 3; i++) { const k = 0.5 + 0.5 * Math.sin(t * 7 - i * 1.1); ctx.globalAlpha = al * (0.45 + 0.55 * k); ctx.beginPath(); ctx.arc(x + i * 5.2 * u, y + h * 0.8 - fS * 0.28, (1.35 + 0.55 * k) * u, 0, 7); ctx.fill(); }
    ctx.restore();
  }

  /* Живой статус (chat.statusFx): новая подпись приходит чуть сверху, старая тает вниз. Цветом темы — только «в сети» и «печатает»,
     остальное цветом chat.statusMute. Смену задают поля сообщений: it.status и it.statusLag (секунды от появления сообщения). */
  function statusLive(ctx, P, S, u, T, pl, y, h, t) {
    const at = x => { let s = P.chat.status || '', a = ''; for (const e of pl.list) { if (e.it.status && e.show + (+e.it.statusLag || 0) <= x) s = e.it.status; if (e.act > 0 && e.start <= x && x < e.show) a = e.me ? '' : EN ? 'typing…' : e.actText; } return a ? [a, 1] : [s, 0]; };
    const cut = []; for (const e of pl.list) { if (e.it.status) cut.push([e.show + (+e.it.statusLag || 0), e.it.wipe ? WIPE : 0.05]); if (e.act > 0) cut.push([e.start, 0.04], [e.show, 0.1]); } // [момент, длительность смены]
    // отрезки времени с одной подписью; у каждого свой вход и выход, поэтому частые смены («в сети» на миг между «печатает») не дают скачка
    const seg = [{ v: at(-99), a: -99, z: 1e9, i: 1, o: 1 }]; for (const [c, d] of cut.sort((p, q) => p[0] - q[0])) { const v = at(c), l = seg[seg.length - 1]; if (v[0] === l.v[0]) continue; if (c - l.a < 1e-6) l.v = v; else { l.z = c; l.o = d; seg.push({ v, a: c, z: 1e9, i: d, o: 1 }); } }
    const fS = (uiK(P) === 1 ? 14 : 11.5) * u;
    for (const g of seg) {
      if (t < g.a || t - g.z >= g.o) continue; const kin = clamp((Math.min(t, g.z) - g.a) / g.i, 0, 1), out = clamp((t - g.z) / g.o, 0, 1), al = kin * (1 - out), [s, act] = g.v, y1 = y + (out - (1 - kin)) * 5 * u;
      if (al <= 0 || !s) continue; ctx.save(); ctx.globalAlpha = al; ctx.font = font(fS, 500); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = act ? T.accent : s === 'в сети' ? T.gSub : P.chat.statusMute || T.gSub;
      const dots = act && /…$/.test(s); ctx.fillText(dots ? s.slice(0, -1) : s, S.x + S.w / 2 + (dots ? 9 * u : 0), y1 + h * 0.8); ctx.restore(); if (dots) typingDots(ctx, P, S, u, T, s, y1, h, t, al);
    }
  }

  /* Отправка из поля (chat.sendFly): текст стоит в поле, справа синяя кнопка, затем пузырь летит из поля на своё место.
     Всё считается от e.show — момента отрыва. y, x — длительность подъёма и сдвига вбок, lead — на сколько раньше трогается текст,
     pre — сколько текст виден в поле (своё у сообщения: it.pre), back — возврат поля, end — когда пузырь становится обычным. */
  // it.paste — текст не набирают, а вставляют: сначала над полем всплывает кнопка, потом фраза появляется целиком
  const PASTE = 0.42;
  function pasteTip(ctx, P, S, u, T, list, t) {
    for (const e of list) { if (!e.it.paste) continue; const pre = flyPre(e), a = t - (e.show - pre), z = pre - PASTE; if (a < 0 || a > z + 0.12) continue; const F = flyField(P, S, u), k = ease(a / 0.16) * (1 - clamp((a - z) / 0.12, 0, 1)), fs = 14.5 * u, s = EN ? 'Paste' : 'Вставить', dark = a > z - 0.13;
      ctx.save(); ctx.font = font(fs, 500); const w = ctx.measureText(s).width + 30 * u, h = 35 * u, x = F.ix + 2 * u, y = F.y - h - 8 * u; ctx.globalAlpha = k; ctx.translate(x + 20 * u, y + h); ctx.scale(0.86 + 0.14 * k, 0.86 + 0.14 * k); ctx.translate(-x - 20 * u, -y - h); ctx.shadowColor = 'rgba(0,0,0,0.22)'; ctx.shadowBlur = 14 * u; ctx.shadowOffsetY = 3 * u; ctx.fillStyle = dark ? '#dcdce2' : '#fbfbfd'; rr(ctx, x, y, w, h, h / 2); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.fillStyle = '#16161a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, x + w / 2, y + h / 2 + 0.5 * u); ctx.restore(); }
  }
  let EN = false; // chat.lang = 'en': английские подписи поля ввода и статусов
  const FLY = { y: 0.33, x: 0.3, lead: 0.035, pre: 0.05, back: 0.24, end: 0.34, blue: '#1c8cf6' };
  const flyOn = (P, e) => !!P.chat.sendFly && !P.chat.hideUi && !!e.me && !e.sys && !!e.it && e.it.kind === 'text';
  const flyPre = e => e.actKind === 'input' && e.act > 0 ? e.act : +e.it.pre || FLY.pre;
  function flyState(P, list, t) { // что происходит в поле ввода: open — поле раскрыто под кнопку, text — набранное, hint — видна ли подсказка
    let q = null;
    for (const e of list) {
      const a = t - e.show, pre = e.it.paste ? PASTE : flyPre(e); if (a < -pre || a >= FLY.back) continue; q = q || { open: 0, text: null, hint: 1 };
      q.open = Math.max(q.open, a < 0 ? ease((a + pre) / 0.035) : 1 - ease(a / FLY.back));
      if (a < -FLY.lead && e.it.paste) { q.text = e.it.text || ''; q.fit = true; }
      else if (a < -FLY.lead && pre > 0.4) q.text = typedAt(P, e.it, (a + pre) / pre);
      else if (a < -FLY.lead) { const s = [...(e.it.text || '')]; q.text = s.slice(0, Math.max(1, Math.ceil(s.length * clamp((a + pre) / Math.max(0.001, pre - 0.07), 0, 1)))).join(''); }
      else q.hint = Math.min(q.hint, clamp((a + FLY.lead) / 0.05, 0, 1));
    }
    return q;
  }
  function flyField(P, S, u) { // те же размеры, что в inputBar
    const K = uiK(P), h = 50 * u * K, m = (K === 1 ? 14 : 12) * u, y = S.y + S.h - (P.chat.statusBar !== false ? 30 : 14) * u * K - h, ix = S.x + m + h + 8 * u;
    return { K, h, m, y, ix, r0: S.x + S.w - m - h - 10 * u, r1: S.x + S.w - m, tx: ix + 16 * u, fI: (K === 1 ? 18 : 15.5) * u };
  }
  function flyInput(ctx, P, S, u, T, q) {
    const { K, h, m, y, ix, r0, r1, tx, fI } = flyField(P, S, u), is = 30 * u * K, R = r0 + (r1 - r0) * q.open, cy = y + h / 2;
    glass(ctx, S.x + m, y, h, h, h / 2, T, u); icon(ctx, 'clip', S.x + m + h / 2, cy, is, T.gInk);
    glass(ctx, R + 10 * u, y, h, h, h / 2, T, u); icon(ctx, P.chat.rightIcon === 'mic' ? 'mic' : 'cam', R + 10 * u + h / 2, cy, is, T.gInk); // кнопка справа уезжает за край вместе с полем
    glass(ctx, ix, y, R - ix, h, h / 2, T, u);
    icon(ctx, 'stick', r0 - 22 * u * K, cy, is, T.inputInk);
    if (P.chat.giftIcon !== false && q.open < 1) { ctx.save(); ctx.globalAlpha = 1 - q.open; icon(ctx, 'gift', r0 - 54 * u * K, cy, is, T.inputInk); ctx.restore(); }
    if (q.open > 0.02) { const bh = h - 7 * u, bw = bh * 1.12; ctx.save(); ctx.globalAlpha = Math.min(1, q.open * 1.4); ctx.translate(R - 3.5 * u - bw / 2 * q.open, cy); ctx.scale(q.open, q.open); ctx.fillStyle = T.send || FLY.blue; rr(ctx, -bw / 2, -bh / 2, bw, bh, bh / 2); ctx.fill(); icon(ctx, 'send', 0, 0, is * 0.86, '#fff'); ctx.restore(); }
    ctx.save(); ctx.beginPath(); ctx.rect(ix + 8 * u, y, r0 - 38 * u * K - ix - 8 * u, h); ctx.clip(); ctx.font = font(fI, 400); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    if (q.text !== null) { let w = ctx.measureText(q.text).width; const room = r0 - 46 * u * K - tx; if (q.fit && w > room && w * 0.9 < room) { ctx.font = font(fI * room / w, 400); w = room; } const x = tx - Math.max(0, w - (r0 - 46 * u * K - tx)); ctx.fillStyle = T.gInk; ctx.fillText(q.text, x, cy); ctx.fillStyle = '#2f8cf2'; ctx.fillRect(x + w + 2 * u, cy - 9.5 * u, 1.7 * u, 19 * u); }
    else { ctx.globalAlpha = q.hint; ctx.fillStyle = T.inputInk; ctx.fillText(EN ? 'Message' : 'Сообщение', tx, cy); }
    ctx.restore(); ctx.textBaseline = 'alphabetic';
  }
  const flyC = [];
  function flyBubble(ctx, P, S, u, make, x, y, a, v) { // a — секунды от отрыва; v — скорость, с которой его толкают следующие сообщения; x, y — место, где пузырь остановится; make(холст) — сам блок: время и галочки рисуются на том холсте, для которого он построен
    const b = make(ctx), F = flyField(P, S, u), kx = a => 1 - Math.pow(1 - clamp((a + FLY.lead) / FLY.x, 0, 1), 5), x0 = F.tx, x1 = x + b.padX, y0 = F.y + F.h / 2 - b.h / 2;
    const tall = b.h > F.h * 1.2; // в несколько строк или с цитатой: в поле не помещается, поэтому проявляется вместе с пузырём
    const paint = (b, c, a, dy = 0) => { const k = kx(a), kq = F.fI / b.fs, al = clamp((a + 0.012) / 0.05, 0, 1); if (tall && al <= 0) return; b.draw(c, x, y0 + (y - y0) * ease(a / FLY.y) - dy * v, k >= 1 && a >= FLY.y ? undefined : { dx: (x0 - x1) * (1 - k), al, xa: tall ? al : 1, ta: clamp((a - 0.05) / 0.11, 0, 1), q: kq + (1 - kq) * k }); };
    const sh = 1 / 45, a0 = a - sh / 2, a1 = a + sh / 2, way = (kx(a1) - kx(a0)) * Math.abs(x1 - x0) + (ease(a1 / FLY.y) - ease(a0 / FLY.y)) * Math.abs(y - y0) + v * sh, n = way < 1.2 * u ? 1 : way < 5 * u ? 4 : way < 12 * u ? 8 : 16;
    if (n < 2) { paint(b, ctx, a); return; }
    // лёгкое размытие по ходу движения: среднее из n положений за 1/45 секунды вокруг этого момента
    const at = a => y0 + (y - y0) * ease(a / FLY.y), pad = 10 * u, W = Math.ceil(S.w), h = Math.ceil(b.h + 90 * u); // холсты одного размера на весь полёт, а трогаем только место, где сейчас пузырь
    const ox = Math.floor(S.x), oy = Math.floor(Math.min(at(a0) - (a0 - a) * v, at(a1) - (a1 - a) * v) - pad), sx = Math.max(0, Math.floor(x + Math.min((x0 - x1) * (1 - kx(a0)), (x0 - x1) * (1 - kx(a1))) - pad - ox)), sw = Math.min(W, Math.ceil(x + b.w + pad - ox)) - sx, sh1 = Math.min(h, Math.ceil(b.h + Math.abs(at(a1) - at(a0)) + v * sh + pad * 2));
    let b2 = null; // складываем попарно (0,5 + 0,5): так цвет пузыря не уходит от округления, как было бы при n слоях по 1/n
    const mix = (d, i, k) => {
      const cv = flyC[d] = fitCanvas(flyC[d], W, h), c = cv.getContext('2d');
      if (k === 1) { const o = sh * ((i + 0.5) / n - 0.5); b2 = b2 || make(c); c.translate(-ox, -oy); paint(b2, c, a + o, o); return cv; }
      for (const j of [i, i + k / 2]) { const q = mix(d + 1, j, k / 2); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.5; c.drawImage(q, sx, 0, sw, sh1, sx, 0, sw, sh1); }
      return cv;
    };
    ctx.drawImage(mix(0, 0, n), sx, 0, sw, sh1, ox + sx, oy, sw, sh1);
  }

  function inputBar(ctx, P, S, u, T, typed, part) {
    const K = uiK(P), big = K === 1, h = 50 * u * K, m = (big ? 14 : 12) * u, y = S.y + S.h - (P.chat.statusBar !== false ? 30 : 14) * u * K - h, is = 30 * u * K, fI = (big ? 18 : 15.5) * u;
    const rx0 = S.x + S.w - m - h, ix0 = S.x + m + h + 8 * u;
    if (part === 'text') { inputText(ctx, T, typed, ix0, rx0 - 10 * u - ix0, y, h, u, fI); return y; }
    glass(ctx, S.x + m, y, h, h, h / 2, T, u);
    icon(ctx, 'clip', S.x + m + h / 2, y + h / 2, is, T.gInk);
    const rx = S.x + S.w - m - h;
    if (typed !== null) {
      ctx.fillStyle = T.accent; ctx.beginPath(); ctx.arc(rx + h / 2, y + h / 2, h / 2, 0, 7); ctx.fill();
      icon(ctx, 'send', rx + h / 2, y + h / 2, is, '#fff');
    } else { glass(ctx, rx, y, h, h, h / 2, T, u); icon(ctx, P.chat.rightIcon === 'mic' ? 'mic' : 'cam', rx + h / 2, y + h / 2, is, T.gInk); }
    const ix = S.x + m + h + 8 * u, iw = rx - 10 * u - ix;
    glass(ctx, ix, y, iw, h, h / 2, T, u);
    if (part !== 'bg' || typed === null) inputText(ctx, T, typed, ix, iw, y, h, u, fI);
    icon(ctx, 'stick', ix + iw - 22 * u * K, y + h / 2, is, T.inputInk);
    if (typed === null && P.chat.giftIcon !== false) icon(ctx, 'gift', ix + iw - 54 * u * K, y + h / 2, is, T.inputInk);
    ctx.textBaseline = 'alphabetic';
    return y;
  }
  function inputText(ctx, T, typed, ix, iw, y, h, u, fI) {
    ctx.save(); ctx.beginPath(); ctx.rect(ix + 8 * u, y, iw - 46 * u, h); ctx.clip();
    ctx.font = font(fI, 400); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    if (typed !== null) {
      ctx.fillStyle = T.gInk;
      const w = ctx.measureText(typed).width, max = iw - 56 * u;
      const tx = ix + 16 * u - Math.max(0, w - max);
      ctx.fillText(typed, tx, y + h / 2);
      ctx.fillStyle = T.accent; ctx.fillRect(tx + w + 2 * u, y + h / 2 - fI * 0.6, 2 * u, fI * 1.2);
    } else { ctx.fillStyle = T.inputInk; ctx.fillText(EN ? 'Message' : 'Сообщение', ix + 16 * u, y + h / 2); }
    ctx.restore();
  }

  // четыре цвета по углам; phase медленно водит их по кругу (фон «едет» с каждым вашим сообщением)
  let softC = null;
  function softWall(ctx, S, cols, phase) {
    const n = 32, m = 42; softC = fitCanvas(softC, n, m); const g = softC.getContext('2d'), im = g.createImageData(n, m), rgb = cols.map(h => { const v = parseInt(h.slice(1), 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; });
    const pt = [Math.PI * 1.25, Math.PI * 1.75, Math.PI * 0.75, Math.PI * 0.25].map(a => [0.5 + Math.cos(a - phase) * 0.62, 0.5 + Math.sin(a - phase) * 0.62]);
    for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) { let q = 0, r = 0, gg = 0, b = 0; for (let i = 0; i < 4; i++) { const dx = x / (n - 1) - pt[i][0], dy = y / (m - 1) - pt[i][1], k = 1 / Math.pow(0.03 + dx * dx + dy * dy, 1.7); q += k; r += rgb[i][0] * k; gg += rgb[i][1] * k; b += rgb[i][2] * k; } const o = (y * n + x) * 4; im.data[o] = r / q; im.data[o + 1] = gg / q; im.data[o + 2] = b / q; im.data[o + 3] = 255; }
    g.putImageData(im, 0, 0); ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(softC, 0.5, 0.5, n - 1, m - 1, S.x, S.y, S.w, S.h); ctx.restore();
  }
  /* ---------- лёд: замёрзшее озеро ----------
     Цвета: светлая вода у края, середина, глубина, самая тёмная толща. Всё статичное рисуется один раз в слой 'wall';
     каждый кадр сверху идут только медленный отсвет и блики (iceLife). Единица длины — 1/390 ширины кадра 3:4. */
  let iceA = null, iceB = null, iceF = null; const ICE_SEED = 1888;
  const icePt = { a: [[1.03, 0.085], [0.81, 0.315], [0.135, 0.655], [-0.03, 0.775]], b: [[-0.03, 0.245], [0.135, 0.655], [0.285, 1.03]], c: [[0.6, -0.03], [0.81, 0.315], [0.9, 0.66], [1.03, 0.9]] };
  // ломаная через опорные точки: каждый пролёт делим пополам со сдвигом, поэтому линия длинная и чуть рваная
  function iceLine(R, pts, rough, lev) {
    for (let l = 0; l < lev; l++) { const o = [pts[0]]; for (let i = 1; i < pts.length; i++) { const p = pts[i - 1], q = pts[i], dx = q[0] - p[0], dy = q[1] - p[1], k = 0.36 + R() * 0.28, s = (R() - 0.5) * rough * (l ? 1 : 0.7); o.push([p[0] + dx * k - dy * s, p[1] + dy * k + dx * s], q); } pts = o; }
    return pts;
  }
  const iceMemo = new Map();
  function iceCracks(W, H) {
    const key = W.toFixed(1) + 'x' + H.toFixed(1); if (iceMemo.has(key)) return iceMemo.get(key); if (iceMemo.size > 7) iceMemo.clear();
    const R = rnd(ICE_SEED), out = [], node = [icePt.a[1], icePt.a[2]].map(p => [p[0] * W, p[1] * H]), grow = (p, a, len, d, w) => {
      const l = iceLine(R, [p, [p[0] + Math.cos(a) * len, p[1] + Math.sin(a) * len]], 0.2, 3); out.push({ p: l, w, d, tip: 1 });
      if (d > 0) for (let i = 0, sd = R() < 0.5 ? -1 : 1; i < d; i++, sd = -sd) { const k = 2 + i * 3 + (R() * 2 | 0); if (k < l.length - 1) grow(l[k], a + sd * (0.5 + R() * 0.4), len * (0.62 - k / l.length * 0.45) * (0.7 + R() * 0.4), d - 1, w * 0.6); }
    };
    for (const [k, w, nb] of [['a', 1.6, 6], ['b', 1.15, 4], ['c', 1.35, 5]]) {
      const l = iceLine(R, icePt[k].map(p => [p[0] * W, p[1] * H]), 0.24, 4); out.push({ p: l, w, d: 3, k });
      for (let i = 0; i < nb; i++) { const j = 3 + Math.floor((i + 0.15 + R() * 0.7) / nb * (l.length - 6)), q = l[j], b = l[j - 3]; if (node.some(v => Math.hypot(v[0] - q[0], v[1] - q[1]) < 26)) continue; grow(q, Math.atan2(q[1] - b[1], q[0] - b[0]) + (R() < 0.4 ? Math.PI : 0) + (i % 2 ? 1 : -1) * (0.45 + R() * 0.45), 44 + R() * 74, i % 3 ? 1 : 2, w * 0.55); }
    }
    // места бликов: оба узла, изломы длинных трещин и начала ветвей — [x, y, размер, ритм, фаза]
    out.gl = []; for (const v of node) out.gl.push([v[0], v[1], 46, 0.8 + R() * 0.3, R() * 6.28]);
    for (const l of out) if (l.k) for (let i = 4; i < l.p.length - 3; i += 7 + (R() * 5 | 0)) out.gl.push([l.p[i][0], l.p[i][1], 20 + R() * 14, 0.7 + R() * 0.5, R() * 6.28]); else if (l.d === 2) out.gl.push([l.p[l.p.length - 2][0], l.p[l.p.length - 2][1], 13 + R() * 9, 0.7 + R() * 0.6, R() * 6.28]);
    iceMemo.set(key, out); return out;
  }
  function iceWall(ctx, S, cols) {
    const q = Math.sqrt(S.w * S.h / 202800), W = S.w / q, H = S.h / q, R = rnd(77), rgb = cols.map(h => { const v = parseInt(h.slice(1), 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; });
    const sm = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
    // толща: плавный цвет, молочные облака, иней от краёв — считаем мелко и растягиваем, поэтому всё мягкое
    const g0 = new Float32Array(4096); for (let i = 0; i < 4096; i++) g0[i] = R();
    const ns = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, a = fx * fx * (3 - 2 * fx), b = fy * fy * (3 - 2 * fy), v = (i, j) => g0[((j & 63) << 6) | (i & 63)]; return (v(xi, yi) * (1 - a) + v(xi + 1, yi) * a) * (1 - b) + (v(xi, yi + 1) * (1 - a) + v(xi + 1, yi + 1) * a) * b; };
    const fb = (x, y) => ns(x, y) * 0.53 + ns(x * 2.1 + 7, y * 2.1 + 3) * 0.29 + ns(x * 4.3 + 1, y * 4.3 + 9) * 0.18;
    const n = Math.round(W / 2.2), m = Math.round(H / 2.2); iceA = fitCanvas(iceA, n, m); const a = iceA.getContext('2d'), im = a.createImageData(n, m);
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
      const x = i / (n - 1) * W, y = j / (m - 1) * H, fx = x / W, fy = y / H, wx = fb(x / 90 + 3, y / 90) - 0.5, wy = fb(x / 90 + 30, y / 90 + 11) - 0.5;
      let d = fy * 0.84 + (1 - fx) * 0.1 + wx * 0.26; const seg = clamp(d, 0, 0.9999) * 3, s = seg | 0, k = seg - s, e = k * k * (3 - 2 * k) * 0.5 + k * 0.5;
      const cl = fb((x * 0.8 - y * 0.6) / 150 + wx * 0.9, (y * 0.8 + x * 0.6) / 70 + wy * 0.9), milk = sm(0.5, 0.9, cl) * 0.2, dark = sm(0.48, 0.14, cl) * 0.36;
      const ed = Math.min(x, W - x, y * 0.9 + 6, (H - y) * 0.9 + 6) + (fb(x / 60 + 50, y / 60) - 0.5) * 60, fr = sm(44, -26, ed) * 0.5, o = (j * n + i) * 4;
      for (let c = 0; c < 3; c++) { let v = rgb[s][c] + (rgb[s + 1][c] - rgb[s][c]) * e; v += (rgb[3][c] - v) * dark; v += ([226, 246, 253][c] - v) * milk; v += ([236, 249, 254][c] - v) * fr; im.data[o + c] = v; } im.data[o + 3] = 255;
    }
    a.putImageData(im, 0, 0);
    const cr = iceCracks(W, H), path = (c, p, dx, dy) => { c.beginPath(); p.forEach((v, i) => i ? c.lineTo(v[0] + (dx || 0), v[1] + (dy || 0)) : c.moveTo(v[0] + (dx || 0), v[1] + (dy || 0))); };
    const lin = (c, x0, y0, x1, y1, st) => { const g = c.createLinearGradient(x0, y0, x1, y1); st.forEach(([k, v]) => g.addColorStop(k, v)); return g; }, wh = v => `rgba(240,251,255,${v})`, dp = v => `rgba(6,78,140,${v})`, aq = v => `rgba(188,236,252,${v})`;
    ctx.save(); ctx.beginPath(); ctx.rect(S.x, S.y, S.w, S.h); ctx.clip(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(iceA, 0.5, 0.5, n - 1, m - 1, S.x, S.y, S.w, S.h); ctx.translate(S.x, S.y); ctx.scale(q, q);
    // в глубине: размытые грани и дальние трещины — рисуем втрое мельче и растягиваем
    { const z = 1 / 3.2, w = Math.ceil(W * z) + 2, h = Math.ceil(H * z) + 2; iceB = fitCanvas(iceB, w, h); const c = iceB.getContext('2d'); c.setTransform(z, 0, 0, z, 1, 1); c.lineCap = 'round';
      for (let i = 0; i < 15; i++) { const x = R() * W, y = R() * H, t = R() * 6.283, l = 60 + R() * 120, e = 60 + R() * 110, dx = Math.cos(t), dy = Math.sin(t), f = i % 3 ? aq : dp, v = i % 3 ? 0.12 + R() * 0.14 : 0.1 + R() * 0.1; c.fillStyle = lin(c, x, y, x - dy * e, y + dx * e, [[0, f(v)], [1, f(0)]]); c.beginPath(); c.moveTo(x - dx * l / 2, y - dy * l / 2); c.lineTo(x + dx * l / 2, y + dy * l / 2); const h = (R() - 0.5) * 1.8, h2 = h + 0.12 + R() * 0.3; c.lineTo(x + dx * l * h2 - dy * e, y + dy * l * h2 + dx * e); c.lineTo(x + dx * l * h - dy * e, y + dy * l * h + dx * e); c.fill(); }
      for (const p of [[[-0.05, 0.12], [0.34, 0.33], [0.62, 0.72], [0.8, 1.05]], [[0.34, 0.33], [0.6, 0.2], [1.05, 0.02]], [[0.62, 0.72], [0.3, 0.8], [-0.05, 0.98]]]) { path(c, iceLine(R, p.map(v => [v[0] * W, v[1] * H]), 0.22, 3)); c.lineJoin = 'round'; for (const [w, al] of [[9, 0.05], [6.4, 0.06], [4.2, 0.09], [2.2, 0.12]]) { c.strokeStyle = wh(al); c.lineWidth = w; c.stroke(); } }
      ctx.drawImage(iceB, 1, 1, w - 2, h - 2, 0, 0, (w - 2) / z, (h - 2) / z); }
    // большие грани: по одну сторону длинной трещины лёд светлее, по другую глубже
    for (const [k, sd, len, al] of [['a', 1, 170, 0.2], ['a', -1, 120, -0.2], ['b', 1, 90, 0.2], ['c', -1, 110, 0.17], ['c', 1, 90, -0.16]]) {
      const p = cr.find(v => v.k === k).p, A = p[0], B = p[p.length - 1], L = Math.hypot(B[0] - A[0], B[1] - A[1]), nx = -(B[1] - A[1]) / L * sd, ny = (B[0] - A[0]) / L * sd, mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2;
      path(ctx, p); ctx.lineTo(B[0] + nx * 900, B[1] + ny * 900); ctx.lineTo(A[0] + nx * 900, A[1] + ny * 900); ctx.closePath(); const f = al > 0 ? aq : dp, z = Math.abs(al); ctx.fillStyle = lin(ctx, mx - nx * 30, my - ny * 30, mx + nx * len, my + ny * len, [[0, f(z)], [0.4, f(z * 0.42)], [1, f(0)]]); ctx.fill();
    }
    // плоскости скола уходят в глубину: у каждой грани свой отсвет
    const D = { a: [0.42, 0.9, 78], b: [0.95, 0.16, 46], c: [-0.9, 0.42, 58] };
    for (const l of cr) {
      const v = l.k ? D[l.k] : [Math.cos(l.p.length + l.p[0][0]), 0.5 + 0.5 * Math.abs(Math.sin(l.p[0][1])), 5 + l.d * 7]; let w1 = v[2] * (0.6 + R() * 0.5);
      for (let i = 1; i < l.p.length; i++) { const p = l.p[i - 1], r = l.p[i], w0 = w1, t = i / (l.p.length - 1); w1 = (w1 * 0.55 + v[2] * (0.35 + R() * 1.1) * 0.45) * (l.tip ? 1 - t * 0.5 : 1); const an = Math.atan2(r[1] - p[1], r[0] - p[0]), lt = 0.35 + 0.65 * Math.abs(Math.sin(an * 2.3 + 0.7)), al = (l.k ? 0.62 : 0.26) * lt, mx = (p[0] + r[0]) / 2, my = (p[1] + r[1]) / 2, z = (w0 + w1) / 2;
        ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(r[0], r[1]); ctx.lineTo(r[0] + v[0] * w1, r[1] + v[1] * w1); ctx.lineTo(p[0] + v[0] * w0, p[1] + v[1] * w0); ctx.closePath(); ctx.fillStyle = lin(ctx, mx, my, mx + v[0] * z, my + v[1] * z, [[0, aq(al)], [0.35, aq(al * 0.42)], [1, aq(0)]]); ctx.fill(); }
    }
    // волосяные царапины на поверхности: длинные, почти прямые
    ctx.lineCap = 'round'; for (let i = 0; i < 9; i++) { const x = R() * W, y = R() * H, t = (i % 3 ? -0.55 : 0.95) + (R() - 0.5) * 0.7, l = 70 + R() * 150, dx = Math.cos(t) * l, dy = Math.sin(t) * l, b = (R() - 0.5) * 0.12, al = 0.2 + R() * 0.2; ctx.strokeStyle = lin(ctx, x - dx, y - dy, x + dx, y + dy, [[0, wh(0)], [0.3, wh(al)], [0.6, wh(al * 0.7)], [1, wh(0)]]); ctx.lineWidth = 0.4 + R() * 0.35; ctx.beginPath(); ctx.moveTo(x - dx, y - dy); ctx.quadraticCurveTo(x - dy * b, y + dx * b, x + dx, y + dy); ctx.stroke(); }
    // сами трещины: тень в глубине, мягкое свечение, белая кромка переменной толщины; у длинных — сколы и волосяная параллель
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    for (const l of cr) l.r = l.p.map((p, i) => { const N = l.p.length, o = l.p[Math.max(0, i - 1)], z = l.p[Math.min(N - 1, i + 1)], L = Math.hypot(z[0] - o[0], z[1] - o[1]) || 1, w = l.w * 0.5 * (l.tip ? 0.65 + R() * 0.7 : 0.5 + R() * 0.95) * (l.tip ? 1 - i / (N - 1) * 0.94 : 1); return [-(z[1] - o[1]) / L * w, (z[0] - o[0]) / L * w]; });
    const strip = (l, k, dx, dy, st) => { const up = l.p.map((p, i) => [p[0] + l.r[i][0] * k + dx, p[1] + l.r[i][1] * k + dy]), dn = l.p.map((p, i) => [p[0] - l.r[i][0] * k + dx, p[1] - l.r[i][1] * k + dy]).reverse(); path(ctx, up.concat(dn)); ctx.closePath(); ctx.fillStyle = st; ctx.fill(); };
    for (const l of cr) { strip(l, 1.3, 0.9 * Math.min(1, l.w), 1.3 * Math.min(1, l.w), dp(0.42)); if (l.k) { strip(l, 7, 0, 0, wh(0.1)); strip(l, 3.4, 0, 0, wh(0.2)); } }
    for (const l of cr) {
      if (l.k) for (let i = 1; i < l.p.length - 1; i++) { const p = l.p[i], o = l.p[i - 1], s = R() < 0.5 ? 1 : -1, z = 0.9 + R() * 1.9, e = 0.5 + R() * 0.4, m = e * (0.3 + R() * 0.4), rl = Math.hypot(l.r[i][0], l.r[i][1]) || 1, at = (k, h) => [p[0] + (o[0] - p[0]) * k + l.r[i][0] / rl * h, p[1] + (o[1] - p[1]) * k + l.r[i][1] / rl * h]; if (R() < 0.4) { path(ctx, [p, at(m * 0.7, z * s), at(m * 1.2, z * 0.8 * s), at(e, 0)]); ctx.fillStyle = wh(0.35 + R() * 0.3); ctx.fill(); } }
      if (l.k) { const N = l.p.length, i0 = 2 + (R() * N * 0.2 | 0), i1 = Math.min(N - 2, i0 + (N * 0.55 | 0)), s = l.k === 'b' ? -1 : 1; ctx.strokeStyle = wh(0.6); ctx.lineWidth = 0.45; path(ctx, l.p.slice(i0, i1).map((p, i, A) => { const e = Math.sin(i / (A.length - 1) * Math.PI) * (3 + R() * 2.4) * s, r = l.r[i + i0], L = Math.hypot(r[0], r[1]) || 1; return [p[0] + r[0] / L * e, p[1] + r[1] / L * e]; })); ctx.stroke(); }
      strip(l, 1, 0, 0, `rgba(255,255,255,${l.d === 3 ? 0.96 : l.d === 2 ? 0.88 : l.d ? 0.78 : 0.62})`);
    }
    // пузырьки воздуха, застывшие столбиками
    for (const [fx, fy, k] of [[0.075, 0.43, 9], [0.93, 0.53, 10], [0.2, 0.86, 7], [0.72, 0.8, 6], [0.3, 0.27, 7], [0.945, 0.25, 6], [0.05, 0.9, 5], [0.56, 0.63, 5]]) { let x = fx * W, y = fy * H; for (let i = 0; i < k; i++) { const s = 0.7 + R() * R() * 3.2; y -= s + 2 + R() * 7; x += (R() - 0.5) * 5; iceBubble(ctx, x, y, s); if (R() < 0.35) iceBubble(ctx, x + (R() - 0.5) * 12, y + (R() - 0.5) * 6, 0.5 + R() * 0.8); } }
    // морозные перья в углах: кристаллы растут под 60°, к концу редеют
    const P9 = Array.from({ length: 12 }, () => new Path2D()), far = (x, y) => Math.hypot(Math.min(x, W - x), Math.min(y, H - y)), fern = (x, y, a, l, d, bend) => {
      const n = Math.max(3, Math.round(l / (d === 2 ? 2.7 : 2.1))), st = l / n;
      for (let i = 1; i <= n; i++) { const c = P9[d * 4 + clamp((far(x, y) - 34) / 19 | 0, 0, 3)]; c.moveTo(x, y); a += bend / n; x += Math.cos(a) * st; y += Math.sin(a) * st; c.lineTo(x, y); if (d && i < n) { const k = i / n, w = l * (d === 2 ? 0.36 : 0.3) * Math.pow(1 - k, 0.6) * (0.35 + R() * 0.95) * Math.min(1, 0.3 + k * 4); if (w > 1.3) for (const s of [-1, 1]) if (R() < 0.88) fern(x, y, a + s * 1.047, w * (0.7 + R() * 0.6), d - 1, 0); } }
    };
    for (const [fx, fy, a, l, b] of [[0, 0, 0.98, 104, 0.3], [0, 0, 0.5, 92, -0.25], [0, 0.03, 1.32, 78, 0.2], [0.08, 0, 0.12, 70, 0.25], [1, 1, -2.2, 112, 0.3], [1, 1, -2.72, 92, -0.25], [1, 0.95, -1.78, 86, -0.2], [0, 1, -0.9, 84, 0.3], [0, 0.97, -1.36, 70, -0.2], [0.03, 1, -0.4, 66, 0.2], [1, 0, 2.2, 76, 0.3], [1, 0.03, 1.75, 64, -0.2]]) fern(fx * W, fy * H, a, l, 2, b);
    P9.forEach((p, i) => { const d = i >> 2; ctx.strokeStyle = wh([0.34, 0.44, 0.56][d] * [1, 0.7, 0.42, 0.2][i & 3]); ctx.lineWidth = [0.34, 0.46, 0.66][d]; ctx.stroke(p); });
    ctx.restore();
  }
  function iceBubble(c, x, y, s) { c.fillStyle = 'rgba(5,54,98,0.2)'; c.beginPath(); c.ellipse(x + s * 0.18, y + s * 0.3, s * 1.05, s * 0.8, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(232,249,255,0.5)'; c.beginPath(); c.ellipse(x, y, s, s * 0.74, 0, 0, 7); c.fill(); c.lineWidth = Math.max(0.3, s * 0.13); c.strokeStyle = 'rgba(255,255,255,0.55)'; c.stroke(); c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); c.arc(x - s * 0.34, y - s * 0.3, s * 0.24, 0, 7); c.fill(); }
  // живой слой: косой отсвет проходит за 6 секунд, зажигая по пути кромки трещин и блики; в паузе лёд спокоен
  function iceLife(ctx, S, t) {
    const q = Math.sqrt(S.w * S.h / 202800), W = S.w / q, H = S.h / q, cr = iceCracks(W, H), K = 0.42, k = (((t + 1.1) % 8.4) + 8.4) % 8.4 / 6.2, x = -100 + k * (W + K * H + 200), on = k < 1;
    ctx.save(); ctx.translate(S.x, S.y); ctx.scale(q, q);
    if (on) {
      // широкая полоса и тонкая спутница — одним градиентом: заливка на кадр только одна
      const g0 = ctx.createLinearGradient(x - 78, 0, x + 86, 0), wv = (v, c, w) => { const d = (v - c) / w; return d > -1 && d < 1 ? Math.pow(Math.cos(d * Math.PI / 2), 2) : 0; };
      for (let i = 0; i <= 41; i++) { const v = -78 + i * 4; g0.addColorStop(i / 41, `rgba(178,235,253,${(0.34 * wv(v, 0, 78) + 0.19 * wv(v, 68, 16)).toFixed(3)})`); }
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip(); ctx.transform(1, 0, -K, 1, 0, 0); ctx.fillStyle = g0; ctx.fillRect(x - 78, 0, 164, H); ctx.restore();
      // кромки трещин под отсветом: градиент лежит поперёк полосы, красим только попавшие куски
      const n = 1 / (1 + K * K), g = ctx.createLinearGradient(x * n - 70 * n, (x * n - 70 * n) * K, x * n + 70 * n, (x * n + 70 * n) * K); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.strokeStyle = g; ctx.lineJoin = 'round'; ctx.lineWidth = 2; ctx.beginPath();
      for (const l of cr) if (l.k) for (let i = 1; i < l.p.length; i++) { const a = l.p[i - 1], b = l.p[i], d = (a[0] + b[0]) / 2 + (a[1] + b[1]) / 2 * K - x; if (d > -84 && d < 84) { ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); } }
      ctx.stroke();
    }
    // блики на изломах: свой медленный ритм и вспышка, когда проходит отсвет
    const sp = layer('spr', 'iceGlint', 128, 128, c => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 40); g.addColorStop(0, 'rgba(255,255,255,0.75)'); g.addColorStop(0.25, 'rgba(235,250,255,0.28)'); g.addColorStop(1, 'rgba(225,246,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); c.translate(64, 64); c.rotate(0.2); c.fillStyle = '#fff'; for (const [a, b] of [[60, 3.2], [3.2, 60], [22, 6], [6, 22]]) { c.beginPath(); c.moveTo(-a, 0); c.quadraticCurveTo(0, 0, 0, -b); c.quadraticCurveTo(0, 0, a, 0); c.quadraticCurveTo(0, 0, 0, b); c.quadraticCurveTo(0, 0, -a, 0); c.fill(); } c.beginPath(); c.arc(0, 0, 4, 0, 7); c.fill(); });
    for (let i = 0; i < cr.gl.length; i++) { const [gx, gy, s, w, ph] = cr.gl[i], d = (gx + gy * K - x) / 34, v = Math.max(0, Math.sin(t * w + ph)), a = Math.min(1, (on ? Math.exp(-d * d) * 0.9 : 0) + v * v * v * v * 0.7); if (a < 0.02) continue; const z = s * (0.6 + a * 0.4); ctx.globalAlpha = a; ctx.drawImage(sp, gx - z / 2, gy - z / 2, z, z); }
    ctx.restore();
  }
  /* ---------- чёрно-белая готика ----------
     Гравюра: лилия, меч, стрельчатое окно, рваная бумага. Всё считается кодом, картинок нет. Рисуется один раз в слой 'wall',
     каждый кадр сверху только блик на клинке, лепестки и пепел (noirLife). Единица длины та же, что у льда. */
  let noirA = null, noirB = null;
  const noirBar = P => !P.chat.hideUi && P.chat.statusBar !== false; // есть строка с часами — верх бумаги темнее, белые значки читаются
  const nG = (v, a) => { v = clamp(v, 0, 1); return `rgba(${Math.round(v * 255)},${Math.round(v * 252.5)},${Math.round(v * 248)},${a === undefined ? 1 : +a.toFixed(3)})`; };
  const nS = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  const nLin = (c, x0, y0, x1, y1, st) => { const g = c.createLinearGradient(x0, y0, x1, y1); for (const [k, v, a] of st) g.addColorStop(k, nG(v, a)); return g; };
  const nRad = (c, x, y, r0, r1, st) => { const g = c.createRadialGradient(x, y, r0, x, y, r1); for (const [k, v, a] of st) g.addColorStop(k, nG(v, a)); return g; };
  // гладкая кривая через точки, n отрезков на пролёт
  function nSpl(p, n) {
    const o = []; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)]; for (let j = 0; j < n; j++) { const t = j / n, t2 = t * t, t3 = t2 * t; o.push(b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3))); } }
    o.push(p[p.length - 1]); return o;
  }
  // штрих резца: линия, у которой в каждой точке своя полуширина w[i]
  const nQ = new Float64Array(2048);
  function nCut(g, p, w) {
    const n = p.length, f = typeof w === 'function', ar = !f && w.length; for (let i = 0; i < n; i++) { const a = p[i ? i - 1 : 0], b = p[i < n - 1 ? i + 1 : i], x = b[0] - a[0], y = b[1] - a[1], k = (f ? w(i / (n - 1)) : ar ? w[i] : w) / (Math.sqrt(x * x + y * y) || 1), X = p[i][0], Y = p[i][1]; if (i) g.lineTo(X - y * k, Y + x * k); else g.moveTo(X - y * k, Y + x * k); nQ[i * 2] = X + y * k; nQ[i * 2 + 1] = Y - x * k; }
    for (let i = n - 1; i >= 0; i--) g.lineTo(nQ[i * 2], nQ[i * 2 + 1]); g.closePath();
  }
  /* Поверхность в тоне: сетка n × m вершин с тоном в каждой → плавная заливка в мелкий холст → на место через вырезку по силуэту.
     Край чёткий (путь), внутри нет ни полос, ни ступенек. ord — порядок плиток от дальних к ближним. */
  const NB = 320; let nBuf = null, nImg = null;
  function nShade(c, X, Y, T, n, m, sil, ord, res) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let a = 0; a < n * m; a++) { x0 = Math.min(x0, X[a]); x1 = Math.max(x1, X[a]); y0 = Math.min(y0, Y[a]); y1 = Math.max(y1, Y[a]); }
    const z = Math.min(res, (NB - 9) / Math.max(x1 - x0, y1 - y0, 0.01)), ox = x0 * z - 4, oy = y0 * z - 4, w = Math.min(NB, Math.ceil((x1 - x0) * z) + 9), h = Math.min(NB, Math.ceil((y1 - y0) * z) + 9); if (!nBuf) nBuf = [new Float32Array(NB * NB), new Float32Array(NB * NB)];
    let B = nBuf[0], D = nBuf[1]; B.fill(-1, 0, w * h);
    const tri = (p, q, r) => {
      const ax = X[p] * z - ox, ay = Y[p] * z - oy, bx = X[q] * z - ox, by = Y[q] * z - oy, cx = X[r] * z - ox, cy = Y[r] * z - oy, d = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(d) < 1e-6) return;
      const u0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)), u1 = Math.min(w - 1, Math.floor(Math.max(ax, bx, cx) + 0.5)), v0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)), v1 = Math.min(h - 1, Math.floor(Math.max(ay, by, cy) + 0.5)), e = -0.02, tp = T[p], tq = T[q] - tp, tr = T[r] - tp;
      for (let y = v0; y <= v1; y++) for (let x = u0; x <= u1; x++) { const k = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / d, l = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / d; if (k >= e && l >= e && k + l <= 1 - e) B[y * w + x] = tp + tq * k + tr * l; }
    };
    const quad = a => { tri(a, a + 1, a + m + 1); tri(a, a + m + 1, a + m); }; if (ord) ord.forEach(quad); else for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) quad(i * m + j);
    for (let it = 0; it < 4; it++) { for (let y = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++, o++) { let v = B[o]; if (v < 0) { let k = 0, q = 0, e; if (x && (e = B[o - 1]) >= 0) { q += e; k++; } if (x < w - 1 && (e = B[o + 1]) >= 0) { q += e; k++; } if (y && (e = B[o - w]) >= 0) { q += e; k++; } if (y < h - 1 && (e = B[o + w]) >= 0) { q += e; k++; } if (k) v = q / k; } D[o] = v; } [B, D] = [D, B]; }
    if (!noirA) { noirA = document.createElement('canvas'); noirA.width = noirA.height = NB; nImg = noirA.getContext('2d').createImageData(NB, NB); } const d = nImg.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = B[y * w + x], o = (y * NB + x) * 4, t = v < 0 ? 0 : v > 1 ? 255 : v * 255; d[o] = t; d[o + 1] = t * 0.99; d[o + 2] = t * 0.973; d[o + 3] = v < 0 ? 0 : 255; }
    noirA.getContext('2d').putImageData(nImg, 0, 0, 0, 0, w, h); c.save(); if (sil) c.clip(sil); c.drawImage(noirA, 0.5, 0.5, w - 1, h - 1, (ox + 0.5) / z + 0.5 / z, (oy + 0.5) / z + 0.5 / z, (w - 1) / z, (h - 1) / z); c.restore();
  }
  // точёное тело вдоль кривой: r(s) — радиус, sh(nx, ny, nz, s, a) — тон по нормали, bump(s, a) — добавка к наклону (витки проволоки)
  function nTube(c, p, r, sh, m, bump) {
    const n = p.length, X = [], Y = [], T = [], sil = new Path2D(); let len = 0; for (let i = 1; i < n; i++) len += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    for (let i = 0; i < n; i++) { const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / L, ty = (b[1] - a[1]) / L, s = i / (n - 1), R = r(s), s0 = (r(Math.min(1, s + 0.01)) - r(Math.max(0, s - 0.01))) / 0.02 / len;
      for (let k = 0; k < m; k++) { const an = (k / (m - 1) * 2 - 1) * 1.5, sa = Math.sin(an), ca = Math.cos(an), sl = s0 + (bump ? bump(s, an) : 0), h = 1 / Math.hypot(1, sl); X.push(p[i][0] - ty * R * sa); Y.push(p[i][1] + tx * R * sa); T.push(sh((-ty * sa - tx * sl) * h, (tx * sa - ty * sl) * h, ca * h, s, an)); } }
    for (let i = 0; i < n; i++) i ? sil.lineTo(X[i * m], Y[i * m]) : sil.moveTo(X[0], Y[0]); for (let i = n - 1; i >= 0; i--) sil.lineTo(X[i * m + m - 1], Y[i * m + m - 1]); sil.closePath();
    nShade(c, X, Y, T, n, m, sil, null, 3.2); return sil;
  }
  // чеканка: рельеф в полярной сетке, rho(φ) — контур, hf(k, φ) — высота
  function nRelief(c, x, y, rho, hf, st, n, m, sx) {
    const X = [], Y = [], T = [], Z = [], sil = new Path2D(); sx = sx || 1;
    for (let i = 0; i <= n; i++) for (let j = 0; j < m; j++) { const f = i / n * Math.PI * 2, k = j / (m - 1), r = rho(f) * k; X.push(x + Math.cos(f) * r * sx); Y.push(y + Math.sin(f) * r); Z.push(hf(k, f)); }
    for (let i = 0; i <= n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, i0 = ((i - 1 + n) % n) * m + j, i1 = ((i + 1) % n) * m + j, j0 = i * m + Math.max(0, j - 1), j1 = i * m + Math.min(m - 1, j + 1), ax = X[i1] - X[i0], ay = Y[i1] - Y[i0], az = Z[i1] - Z[i0], bx = X[j1] - X[j0], by = Y[j1] - Y[j0], bz = Z[j1] - Z[j0]; let nx = by * az - bz * ay, ny = bz * ax - bx * az, nz = bx * ay - by * ax; const L = Math.hypot(nx, ny, nz); if (L < 1e-9) { nx = ny = 0; nz = 1; } else { const s = nz < 0 ? -1 : 1; nx *= s / L; ny *= s / L; nz *= s / L; } T.push(st(nx, ny, nz)); }
    for (let i = 0; i < n; i++) { const a = i * m + m - 1; i ? sil.lineTo(X[a], Y[a]) : sil.moveTo(X[a], Y[a]); } sil.closePath(); nShade(c, X, Y, T, n + 1, m, sil, null, 3.4); return sil;
  }
  // места главных предметов: считаются от углов, поэтому кадр любой формы собирается сам
  function noirGeo(S) {
    const q = Math.sqrt(S.w * S.h / 202800), W = S.w / q, H = S.h / q, k = clamp(Math.min(W, H) / 390, 0.86, 1.1);
    return { q, W, H, k, fl: [W * 0.075 + 40 * k, H * 0.05 + 54 * k], sw: [W - 60 * k, H - 42 - H * 0.1], sa: 2.13, sk: k * 1.12 };
  }
  /* --- лилия --- лепесток — изогнутая поверхность: середина выходит из горла и отгибается назад, края волнистые */
  function nPetalF(o, ax, cx, cy) {
    const n = 48, C = [[0, 0, 0]], TH = []; for (let i = 0; i <= n; i++) { const u = i / n, th = o.t0 + (o.t1 - o.t0) * Math.pow(u, o.tp || 1); TH.push(th); if (i < n) { const p = C[i]; C.push([p[0] + Math.sin(th) * o.L / n, p[1] + Math.cos(th) * o.L / n]); } }
    const [ex, ey, ez] = ax; // оси цветка на экране
    return (u, v) => {
      const f = clamp(u, 0, 1) * n, i = Math.min(n - 1, f | 0), k = f - i, r = C[i][0] + (C[i + 1][0] - C[i][0]) * k, h = C[i][1] + (C[i + 1][1] - C[i][1]) * k, th = TH[i] + (TH[i + 1] - TH[i]) * k, a = o.az + (o.bend || 0) * u * u, ca = Math.cos(a), sa = Math.sin(a), av = Math.abs(v);
      const w = o.w * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(0.075 + 0.925 * u, o.wp || 0.86))), 0.92) * (1 + 0.035 * Math.sin(u * 23 + o.ph) * av), kp = (o.cup || 0) * (1 - u * 0.4) + (o.roll || 0) * u, z = kp * v;
      let lat = Math.abs(kp) < 1e-3 ? w * v : w * Math.sin(z) / kp, off = Math.abs(kp) < 1e-3 ? 0 : w * (1 - Math.cos(z)) / kp;
      off += w * 0.16 * (1 - Math.exp(-av * 5)) * (1 - u * 0.5) + o.ruf * w * Math.pow(av, 2.4) * Math.sin(o.fr * u * 6.283 + o.ph + (v > 0 ? 2.1 : 0)) * nS(0.1, 0.35, u) * nS(1.02, 0.8, u);
      const tw = (o.tw || 0) * u * u, l2 = lat * Math.cos(tw) - off * Math.sin(tw), o2 = lat * Math.sin(tw) + off * Math.cos(tw), R = r - Math.cos(th) * o2, Hh = h + Math.sin(th) * o2, x = ca * R - sa * l2, y = sa * R + ca * l2;
      const X = ex[0] * x + ey[0] * y + ez[0] * Hh, Y = ex[1] * x + ey[1] * y + ez[1] * Hh, Z = ex[2] * x + ey[2] * y + ez[2] * Hh, p = 620 / (620 - Z); return [cx + X * p, cy + Y * p, Z];
    };
  }
  function nPetal(c, f, o, R, sc) {
    const nu = o.nu || 30, nv = o.nv || 12, m = nv + 1, N = (nu + 1) * m, X = new Float32Array(N), Y = new Float32Array(N), Z = new Float32Array(N), T = new Float32Array(N), F = new Float32Array(N), lx = 0.5, ly = -0.52, lz = 0.69;
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const p = f(i / nu, j / nv * 2 - 1), a = i * m + j; X[a] = p[0]; Y[a] = p[1]; Z[a] = p[2]; }
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const a = i * m + j, i0 = Math.max(0, i - 1) * m + j, i1 = Math.min(nu, i + 1) * m + j, j0 = i * m + Math.max(0, j - 1), j1 = i * m + Math.min(nv, j + 1), ax = X[i1] - X[i0], ay = Y[i1] - Y[i0], az = Z[i1] - Z[i0], bx = X[j1] - X[j0], by = Y[j1] - Y[j0], bz = Z[j1] - Z[j0];
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const L = Math.hypot(nx, ny, nz) || 1, u = i / nu, v = Math.abs(j / nv * 2 - 1); nx /= L; ny /= L; nz /= L; F[a] = nz; const s = nz < 0 ? -1 : 1, d = (nx * lx + ny * ly + nz * lz) * s;
      T[a] = o.dark ? 0.035 + 0.62 * Math.pow(Math.max(0, d * 0.8 + 0.12), 1.7) : (0.045 + 0.9 * Math.pow(Math.max(0, d * 0.86 + 0.12), 1.45) * (s < 0 ? 0.72 : 1)) * (0.16 + 0.84 * nS(0, o.ao || 0.42, u)) * (1 - 0.35 * Math.exp(-v * 9) * (1 - u * 0.6)) + 0.05 * v * v;
    }
    // силуэт — все плитки одним путём, обход в одну сторону; порядок — от дальних к ближним
    const sil = new Path2D(), ord = []; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * m + j, q = [a, a + 1, a + m + 1, a + m]; ord.push(a); let A = 0, gx = 0, gy = 0; for (let k = 0; k < 4; k++) { const p = q[k], r = q[k + 1 & 3]; A += X[p] * Y[r] - X[r] * Y[p]; gx += X[p] / 4; gy += Y[p] / 4; } if (A < 0) q.reverse(); q.forEach((p, k) => { const dx = X[p] - gx, dy = Y[p] - gy, L = Math.hypot(dx, dy) || 1, x = X[p] + dx / L * 0.12, y = Y[p] + dy / L * 0.12; k ? sil.lineTo(x, y) : sil.moveTo(x, y); }); sil.closePath(); }
    let sl = sil; if (F.every(v => v > 0.02)) { sl = new Path2D(); for (let i = 0; i <= nu; i++) i ? sl.lineTo(X[i * m], Y[i * m]) : sl.moveTo(X[0], Y[0]); for (let i = nu; i >= 0; i--) sl.lineTo(X[i * m + nv], Y[i * m + nv]); sl.closePath(); } const rim = new Path2D(); for (const j of [0, nv]) for (let i = 0; i <= nu; i++) i ? rim.lineTo(X[i * m + j], Y[i * m + j]) : rim.moveTo(X[j], Y[j]);
    ord.sort((a, b) => Z[a] + Z[a + m + 1] - Z[b] - Z[b + m + 1]);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let a = 0; a < N; a++) { x0 = Math.min(x0, X[a]); x1 = Math.max(x1, X[a]); y0 = Math.min(y0, Y[a]); y1 = Math.max(y1, Y[a]); }
    x0 -= 14; y0 -= 14;
    // мягкая тень на то, что ниже
    if (!o.dark) nSoft(c, x0, y0, x1 - x0 + 14, y1 - y0 + 22, 0.17, 0.3, [[-3, 0], [-8, 4], [1, 6], [-6, 9]], b => b.fill(sl));
    c.strokeStyle = nG(0.02, 0.9); c.lineWidth = 1.5; c.lineJoin = 'round'; c.stroke(rim);
    c.save(); c.clip(sl); nShade(c, X, Y, T, nu + 1, m, null, ord, 1.3);
    // штрихи вдоль лепестка: белый толще на свету, чёрный — в тени, шаг берём по экрану
    const at = (A, u, v) => { const x = clamp(u, 0, 1) * nu, y = (clamp(v, -1, 1) + 1) / 2 * nv, i = Math.min(nu - 1, x | 0), j = Math.min(nv - 1, y | 0), a = x - i, b = y - j, p = i * m + j; return (A[p] * (1 - b) + A[p + 1] * b) * (1 - a) + (A[p + m] * (1 - b) + A[p + m + 1] * b) * a; };
    const NL = o.nl || 46, Wp = new Path2D(), Bp = new Path2D(), dv = 2 / NL, ends = [[0.02, 1], [0.3, 0.86], [0.13, 0.95], [0.42, 0.78]];
    for (let j = 0; j < NL; j++) for (const bl of [0, 1]) {
      const v0 = -1 + (j + (bl ? 0.96 : 0.46) + (R() - 0.5) * 0.22) * dv, [s, e] = ends[(j + bl * 2) & 3], u0 = s + R() * 0.06, u1 = e - R() * 0.07, n = 26; let P = [], Q = []; const flush = () => { if (P.length > 2) nCut(bl ? Bp : Wp, P, Q); P = []; Q = []; };
      for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n, v = v0 + Math.sin(u * 9 + j) * 0.004, fz = at(F, u, v); if (fz * (o.back ? -1 : 1) < 0.04) { flush(); continue; } const x = at(X, u, v), y = at(Y, u, v), sp = Math.hypot(at(X, u, v + dv / 2) - at(X, u, v - dv / 2), at(Y, u, v + dv / 2) - at(Y, u, v - dv / 2)), t = at(T, u, v), k = i / n, tp = Math.min(1, k * 7, (1 - k) * 6), h = sp * (bl ? 0.3 * clamp((0.72 - t) / 0.6, 0, 1) : 0.3 * clamp((t - 0.1) / 0.7, 0, 1)) * tp; P.push([x, y]); Q.push(Math.min(0.55, h)); }
      flush();
    }
    c.fillStyle = nG(1, o.dark ? 0.34 : 0.5); c.fill(Wp); c.fillStyle = nG(0, 0.62); c.fill(Bp);
    // средняя жилка: борозда и свет по её краю
    { const M = [[], [], []], w = [[], [], []]; for (let i = 0; i <= 40; i++) { const u = 0.03 + i / 40 * 0.93; if (at(F, u, 0) * (o.back ? -1 : 1) < 0.03) continue; const t = at(T, u, 0.1), tp = Math.pow(1 - i / 40, 0.7) * sc; [[-0.012, 0.75], [0.05, 0.5], [-0.075, 0.42]].forEach(([v, a], k) => { M[k].push([at(X, u, v), at(Y, u, v)]); w[k].push(a * tp * (k ? 0.4 + t : 1)); }); } if (M[0].length > 3) [[0, 0, 0.7], [1, 1, 0.55], [2, 1, 0.3]].forEach(([k, v, a]) => { const g = new Path2D(); nCut(g, M[k], w[k]); c.fillStyle = nG(v, a * (o.dark && v ? 0.5 : 1)); c.fill(g); }); }
    if (o.dots) { const d = new Path2D(), h = new Path2D(), el = (g, x, y, a, b, r) => { g.moveTo(x + Math.cos(r) * a, y + Math.sin(r) * a); g.ellipse(x, y, a, b, r, 0, 6.2832); }; for (let i = 0; i < o.dots; i++) { const u = 0.1 + Math.pow(R(), 1.25) * 0.5, v = (R() - 0.5) * 1.5 * (1 - u * 0.75), x = at(X, u, v), y = at(Y, u, v), s = (0.55 + R() * 0.95) * sc * (1.15 - u * 0.8), f = at(F, u, v); if (f < 0.12) continue; const an = Math.atan2(at(Y, u + 0.02, v) - at(Y, u - 0.02, v), at(X, u + 0.02, v) - at(X, u - 0.02, v)); el(d, x, y, s * 1.35, s * clamp(f * 0.9 + 0.1, 0.35, 0.9), an); if (at(T, u, v) > 0.25) el(h, x + 0.35, y - 0.4, s * 0.5, s * 0.22, an); } c.fillStyle = nG(0.02, 0.86); c.fill(d); c.fillStyle = nG(1, 0.32); c.fill(h); }
    // светлая кромка
    const E = new Path2D(); for (const s of [-1, 1]) { const P = [], Q = []; for (let i = 0; i <= 50; i++) { const u = 0.08 + i / 50 * 0.92, v = s * 0.975; P.push([at(X, u, v), at(Y, u, v)]); Q.push((0.12 + 0.5 * at(T, u, v)) * (0.55 + 0.45 * Math.sin(u * 17 + s + o.ph)) * sc * Math.min(1, i / 8, (51 - i) / 5)); } nCut(E, P, Q); }
    c.fillStyle = nG(1, o.dark ? 0.45 : 0.85); c.fill(E); c.restore();
    return sl;
  }
  function noirLily(c, x, y, k, tilt, rot, R) {
    const l = Math.hypot(tilt[0], tilt[1], 1), ez = [tilt[0] / l, tilt[1] / l, 1 / l], a = [1, 0, -ez[0] / ez[2]], la = Math.hypot(...a), ex = a.map(v => v / la), ey = [ez[1] * ex[2] - ez[2] * ex[1], ez[2] * ex[0] - ez[0] * ex[2], ez[0] * ex[1] - ez[1] * ex[0]], ax = [ex, ey, ez];
    const P = []; for (let i = 0; i < 3; i++) P.push({ az: rot + i * 2.094 + [0.05, -0.08, 0.06][i], L: 158 * k, w: 23 * k, t0: 0.42, t1: [2.25, 2.0, 2.15][i], tp: 0.9, cup: 0.5, roll: -0.5, ruf: 0.12, fr: 1.6, ph: i * 2.2, wp: 0.8, bend: [0.16, -0.14, 0.12][i], nl: 34, tw: [0.2, -0.25, 0.15][i], dots: 26 });
    for (let i = 0; i < 3; i++) P.push({ az: rot + 1.047 + i * 2.094 + [0, 0.06, -0.05][i], L: 152 * k, w: 41 * k, t0: 0.36, t1: [2.0, 2.2, 1.9][i], tp: 0.85, cup: 0.42, roll: -0.75, ruf: 0.27, fr: 2.3, ph: 1 + i * 1.7, wp: 0.86, bend: [-0.12, 0.16, 0.1][i], nl: 54, tw: [-0.16, 0.2, 0.14][i], dots: 70 });
    const vis = q => Math.cos(q.az) * ez[0] + Math.sin(q.az) * ez[1];
    P.slice(0, 3).sort((a, b) => vis(a) - vis(b)).concat(P.slice(3).sort((a, b) => vis(a) - vis(b))).forEach(q => nPetal(c, nPetalF(q, ax, x, y), q, R, k));
    // горло
    c.fillStyle = nRad(c, x + ez[0] * 14 * k, y + ez[1] * 14 * k, 0, 26 * k, [[0, 0, 0.75], [0.5, 0, 0.4], [1, 0, 0]]); c.beginPath(); c.arc(x + ez[0] * 14 * k, y + ez[1] * 14 * k, 26 * k, 0, 7); c.fill();
    // тычинки и пестик
    const pr = (r, a, h) => { const x1 = Math.cos(a) * r, y1 = Math.sin(a) * r, X = ex[0] * x1 + ey[0] * y1 + ez[0] * h, Y = ex[1] * x1 + ey[1] * y1 + ez[1] * h, Z = ex[2] * x1 + ey[2] * y1 + ez[2] * h, p = 620 / (620 - Z); return [x + X * p, y + Y * p]; };
    const vel = (nx, ny, nz) => 0.05 + 0.3 * Math.pow(Math.max(0, nx * 0.5 - ny * 0.55 + nz * 0.4), 2.2) + 0.45 * Math.pow(Math.max(0, nx * 0.6 - ny * 0.75 + nz * 0.2), 9), silk = (nx, ny, nz, s) => (0.1 + 0.86 * Math.max(0, nx * 0.5 - ny * 0.5 + nz * 0.62)) * (0.3 + 0.7 * nS(0, 0.45, s));
    const st = []; for (let i = 0; i < 6; i++) { const a = rot + 0.5 + i * 1.047 + (R() - 0.5) * 0.3, sp = (26 + R() * 12) * k, h = (104 + R() * 12) * k; st.push({ a, p: Array.from({ length: 19 }, (_, j) => { const s = j / 18; return pr(3 * k + sp * Math.pow(s, 1.9), a + s * 0.12, h * s * (1 - 0.1 * s * s)); }) }); }
    st.sort((a, b) => a.p[18][1] - b.p[18][1]);
    const gA = q => { const e = q.p[q.p.length - 1], b = q.p[q.p.length - 4], an = Math.atan2(e[1] - b[1], e[0] - b[0]), d = q.a + 1.57 + q.tw, D = [Math.cos(d) * ex[0] + Math.sin(d) * ey[0] + ez[0] * 0.3, Math.cos(d) * ex[1] + Math.sin(d) * ey[1] + ez[1] * 0.3], l = 12.5 * k; q.D = D; q.A = Array.from({ length: 17 }, (_, j) => { const s = j / 8 - 1; return [e[0] + D[0] * l * s - Math.cos(an) * s * s * 3.4 * k, e[1] + D[1] * l * s - Math.sin(an) * s * s * 3.4 * k]; }); }; for (const q of st) { q.tw = (R() - 0.5) * 0.9; gA(q); }
    st.push({ pi: 1, p: Array.from({ length: 21 }, (_, j) => { const s = j / 20; return pr((5 * s + 17 * s * s) * k, rot + 0.5 + 1.1 * s, 126 * k * s); }) });
    nSoft(c, x - 40 * k, y - 40 * k, 150 * k, 150 * k, 0.6, 0.26, [[-5, 8], [-6, 9.4], [-4, 6.8]].map(v => [v[0] * k, v[1] * k]), b => { const g = new Path2D(); for (const q of st) { nCut(g, q.p.slice(5), s => (1.5 + s * 0.6) * k * Math.min(1, s * 4)); if (q.A) nCut(g, q.A, () => 3 * k); } b.fill(g); });
    for (const q of st) {
      c.strokeStyle = nG(0, 0.8); c.lineWidth = (q.pi ? 5 : 3.4) * k; c.lineCap = 'round'; c.beginPath(); q.p.slice(4).forEach((v, i) => i ? c.lineTo(v[0], v[1]) : c.moveTo(v[0], v[1])); c.stroke();
      nTube(c, q.p, s => (q.pi ? 1.7 + 0.5 * s : 1.25 - 0.45 * s) * k, silk, 7);
      const e = q.p[q.p.length - 1], b = q.p[q.p.length - 4], an = Math.atan2(e[1] - b[1], e[0] - b[0]);
      if (q.pi) { const rh = f => (5 + 0.95 * Math.cos(3 * f + 0.6)) * k, g = new Path2D(); g.arc(e[0], e[1], 6.3 * k, 0, 7); c.fillStyle = nRad(c, e[0], e[1], 4 * k, 6.6 * k, [[0, 0, 0.7], [1, 0, 0]]); c.fill(g); nRelief(c, e[0], e[1], rh, (z, f) => k * (2.6 * Math.sqrt(1.001 - z * z * 0.96) - 1.2 * nBell(Math.abs(Math.sin(1.5 * f + 0.3)), 1, 0.3) * z * (1.2 - z)), (nx, ny, nz) => 0.07 + 0.72 * Math.pow(Math.max(0, nx * 0.5 - ny * 0.52 + nz * 0.69), 1.6), 54, 12); continue; }
      const { A, D } = q, rad = s => (0.5 + 2.9 * Math.pow(Math.sin(Math.PI * (0.05 + s * 0.9)), 0.55)) * k;
      const g = new Path2D(); nCut(g, A, s => rad(s) + 0.9 * k); c.fillStyle = nG(0, 0.9); c.fill(g); nTube(c, A, rad, vel, 9);
      c.fillStyle = nG(0.9, 0.5); c.beginPath(); for (let i = 0; i < 34; i++) { const s = R(), p = A[Math.min(16, s * 16 | 0)], r = rad(s) * (R() * 1.5 - 0.75), al = Math.hypot(D[0], D[1]) || 1, x = p[0] - D[1] / al * r, y = p[1] + D[0] / al * r, z = (0.15 + R() * 0.2) * k; c.moveTo(x + z, y); c.arc(x, y, z, 0, 7); } c.fill();
    }
  }
  /* --- меч --- локальные оси: x — к острию, y — поперёк, ноль — середина крестовины */
  // полированная сталь: тон берём из отражения — светлое окно справа сверху, тёмный горизонт, слабый отсвет слева
  const nSteel = rot => { const cs = Math.cos(rot), sn = Math.sin(rot); return (a, b, nz) => { const nx = a * cs - b * sn, ny = a * sn + b * cs, rx = 2 * nz * nx, ry = 2 * nz * ny, e = rx * 0.55 - ry * 0.7 + (2 * nz * nz - 1) * 0.16; return 0.035 + 0.93 * nS(0.4, 0.74, e) + 0.24 * nS(-0.25, 0.15, e) * nS(0.46, 0.2, e) + 0.45 * nS(0.55, 0.95, -rx * 0.8 + ry * 0.45); }; };
  const nHw = x => 10.4 - x * 0.012, nBell = (s, c, w) => Math.exp(-(s - c) * (s - c) / (w * w));
  // резьба: тёмная линия и свет по нижнему краю
  const nGrave = (c, f, w, a) => { for (const [d, v, al] of [[0.42, 1, 0.55], [0, 0, 0.88]]) { c.save(); c.translate(d * -0.7, d * -0.9); const g = new Path2D(); f((p, q) => nCut(g, p, s => (typeof q === 'function' ? q(s) : q) * w)); c.fillStyle = nG(v, al * (a || 1)); c.fill(g); c.restore(); } };
  // завиток: спираль с листьями
  const nScroll = (cut, x, y, r, a, d) => { const p = []; for (let i = 0; i <= 22; i++) { const t = i / 22, q = r * (1 - t * 0.82), b = a + d * t * 8.2; p.push([x + Math.cos(b) * q, y + Math.sin(b) * q]); } cut(p, s => 0.22 + 0.5 * Math.sin(Math.PI * Math.min(1, s * 1.1)) * (1 - s * 0.5)); const e = p[22]; cut([[e[0] - 0.5, e[1]], [e[0], e[1]], [e[0] + 0.5, e[1]]], 0.75); for (const [k, l] of [[4, 0.62], [9, 0.45]]) { const b = a + d * k / 22 * 8.2, q = p[k]; cut([q, [q[0] + Math.cos(b + d * 0.5) * r * l * 0.6, q[1] + Math.sin(b + d * 0.5) * r * l * 0.6], [q[0] + Math.cos(b + d * 0.9) * r * l, q[1] + Math.sin(b + d * 0.9) * r * l]], s => 0.85 * Math.sin(Math.PI * Math.min(1, s * 0.9 + 0.1))); } };
  function noirSword(c, G, R) {
    const st = nSteel(G.sa), L = 330; c.save(); c.translate(G.sw[0], G.sw[1]); c.rotate(G.sa); c.scale(G.sk, G.sk);
    const band = (a, b, f, x0) => { x0 = x0 || 0; c.beginPath(); c.moveTo(x0, a(x0)); c.lineTo(L, a(L)); c.lineTo(L, b(L)); c.lineTo(x0, b(x0)); c.closePath(); c.fillStyle = f; c.fill(); }, refl = (base, amp, ph) => { const g = []; for (let i = 0; i <= 30; i++) { const x = i / 30; g.push([x, base + amp * (Math.sin(x * 23 + ph) * 0.55 + Math.sin(x * 9.3 + ph * 2) * 0.45)]); } return nLin(c, 0, 0, L, 0, g); };
    c.fillStyle = nG(0.015); c.beginPath(); c.moveTo(0, -nHw(0) - 0.8); c.lineTo(L, -nHw(L) - 0.8); c.lineTo(L, nHw(L) + 0.8); c.lineTo(0, nHw(0) + 0.8); c.fill();
    // грани клинка: заточка, плоскость, дол, плоскость, заточка
    band(x => -nHw(x), x => -nHw(x) + 2.5, refl(0.3, 0.14, 1)); band(x => -nHw(x) + 2.5, () => 0, refl(0.2, 0.09, 2.2)); band(() => 0, x => nHw(x) - 2.5, refl(0.55, 0.2, 0.3)); band(x => nHw(x) - 2.5, x => nHw(x), refl(0.9, 0.1, 4));
    { c.save(); c.beginPath(); c.rect(0, -nHw(0) + 2.5, L, nHw(0) * 2 - 5); c.clip(); for (const [x, w, v, a] of [[30, 16, 1, 0.3], [52, 7, 0, 0.3], [66, 20, 1, 0.34], [98, 12, 0, 0.34], [118, 26, 1, 0.36], [150, 14, 0, 0.3], [178, 22, 1, 0.3], [214, 18, 0, 0.3]]) { c.save(); c.transform(1, 0, 0.55, 1, x, 0); c.fillStyle = nLin(c, 0, 0, w, 0, [[0, v, 0], [0.16, v, a], [0.55, v, a * 0.6], [1, v, 0]]); c.fillRect(0, -11, w, 22); c.restore(); } c.restore(); }
    const g = new Path2D(), g2 = new Path2D(); for (let i = 0; i < 46; i++) { const y = (R() * 2 - 1) * 7.6, x = R() * 250, l = 20 + R() * 70; nCut(R() < 0.5 ? g : g2, [[x, y], [x + l / 2, y], [x + l, y]], s => 0.13 * Math.sin(Math.PI * s)); } c.fillStyle = nG(1, 0.35); c.fill(g); c.fillStyle = nG(0, 0.5); c.fill(g2);
    // дол начинается за гравировкой стрельчатым концом
    { const f0 = 90, p = new Path2D(); p.moveTo(f0 - 9, 0); p.quadraticCurveTo(f0 - 3, -3, f0 + 5, -3.1); p.lineTo(L, -2.7); p.lineTo(L, 2.7); p.lineTo(f0 + 5, 3.1); p.quadraticCurveTo(f0 - 3, 3, f0 - 9, 0); c.fillStyle = nLin(c, 0, -3.1, 0, 3.1, [[0, 0.9], [0.14, 0.62], [0.45, 0.2], [0.8, 0.035], [1, 0.02]]); c.fill(p); c.strokeStyle = nG(1, 0.55); c.lineWidth = 0.3; c.stroke(p); }
    c.strokeStyle = nG(1, 0.8); c.lineWidth = 0.32; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, s * (nHw(0) - 2.5)); c.lineTo(L, s * (nHw(L) - 2.5)); c.stroke(); } c.strokeStyle = nG(1, 0.95); c.lineWidth = 0.4; c.beginPath(); c.moveTo(0, nHw(0)); c.lineTo(L, nHw(L)); c.stroke();
    // гравировка у крестовины: рамка с острым верхом и бегущий завиток
    nGrave(c, cut => {
      for (const s of [-1, 1]) cut([[26, s * 7], [44, s * 7], [62, s * 6.8], [70, s * 5], [75, s * 2.2], [79, 0]], 0.28);
      for (const s of [-1, 1]) { const v = []; for (let i = 0; i <= 60; i++) { const x = 22 + i * 0.86; v.push([x, s * Math.sin((x - 22) / 12.9 * Math.PI) * 4.6 * (1 - i / 60 * 0.18)]); } let g = []; v.forEach((p, i) => { const n = Math.round((p[0] - 22) / 12.9), gap = Math.abs(p[0] - 22 - n * 12.9) < 1.15 && (n % 2 ? s > 0 : s < 0); if (gap) { if (g.length > 3) cut(g, 0.46); g = []; } else g.push(p); }); if (g.length > 3) cut(g, 0.46); }
      for (let i = 0; i < 4; i++) { const x = 28.45 + i * 12.9; for (let j = 0; j < 4; j++) { const a = j * 1.5708 + 0.785, q = r => [x + Math.cos(a) * r * 1.25, Math.sin(a) * r]; cut([q(0.5), q(1.5), q(2.7)], s => 0.62 * Math.sin(Math.PI * (0.15 + s * 0.8))); } }
    }, 0.85);
    // тень гарды на клинке
    c.fillStyle = nLin(c, 5, 0, 24, 0, [[0, 0, 0.8], [1, 0, 0]]); c.fillRect(0, -nHw(0), 26, nHw(0) * 2);
    // рукоять: витая проволока
    const tp = []; for (let i = 0; i <= 150; i++) tp.push([-7 - i / 150 * 50, 0]); const gr = s => 4.3 + 1.5 * Math.sin(Math.PI * Math.pow(s, 0.85)) + 0.2 * nBell(s, 0.5, 0.05);
    const tw = (s, a) => s * 23 * 6.283 + a * 1.5, gs = nTube(c, tp, gr, (x, y, z, s, a) => { const h = Math.sin(tw(s, a)); return clamp(st(x, y, z) * 0.8 + 0.03, 0, 0.9) * (0.12 + 0.88 * nS(-0.95, 0.1, h)); }, 13, (s, a) => 0.95 * Math.cos(tw(s, a)));
    c.fillStyle = nLin(c, 0, -6, 0, 6, [[0, 0, 0.72], [0.35, 0, 0.12], [0.7, 0, 0], [1, 0, 0.5]]); c.fill(gs);
    const col = (x0, x1, f, m) => nTube(c, Array.from({ length: 34 }, (_, i) => [x0 + (x1 - x0) * i / 33, 0]), f, st, m || 15);
    col(-13.5, -5, s => 5.2 + 1.5 * nBell(s, 0.2, 0.14) + 2.4 * nBell(s, 0.78, 0.2)); col(-33.5, -30, s => 5.7 + 1.1 * Math.sin(Math.PI * s)); col(-62, -53, s => 5 + 1.8 * nBell(s, 0.75, 0.15) + 1.6 * nBell(s, 0.2, 0.2));
    // навершие: диск с розой, как круглое окно
    const px = -73; { const pf = k => 1.5 * nS(1, 0.93, k) + 2.6 * nBell(k, 0.84, 0.1) + 0.9 * nBell(k, 0.62, 0.05) + 2.4 * nBell(k, 0, 0.17); c.fillStyle = nG(0.02); c.beginPath(); c.arc(px, 0, 14.4, 0, 7); c.fill(); nRelief(c, px, 0, () => 13.8, (k, f) => pf(k) + 1.5 * nBell(k, 0.4, 0.16) * Math.pow(Math.abs(Math.cos(f * 4)), 0.7), st, 72, 30);
      nGrave(c, cut => { for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + 0.3927, q = r => [px + Math.cos(a) * r, Math.sin(a) * r]; cut([q(2.8), q(5), q(8)], s => 0.35 - s * 0.1); } for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; cut([[px + Math.cos(a) * 9.9, Math.sin(a) * 9.9], [px + Math.cos(a) * 10.5, Math.sin(a) * 10.5]], 0.3); } }, 0.9); col(-91, -86, s => 2.2 + 1.5 * Math.sin(Math.PI * s), 11); }
    // крестовина: точёные плечи, кольца, трилистники на концах
    for (const s of [-1, 1]) {
      const p = nSpl([[0, 6 * s], [-1.6, 20 * s], [0.4, 36 * s], [8, 50 * s]], 26), f = u => 3.9 - 1.5 * u + 1.7 * nBell(u, 0.14, 0.035) + 1.5 * nBell(u, 0.47, 0.055) + 0.8 * nBell(u, 0.38, 0.018) + 0.8 * nBell(u, 0.56, 0.018) + 1.7 * nBell(u, 0.93, 0.035); c.strokeStyle = nG(0.01, 0.9); const o = new Path2D(); nCut(o, p, u => f(u) + 0.8); c.fillStyle = nG(0.01, 0.95); c.fill(o);
      const e = p[p.length - 1], b = p[p.length - 6], an = Math.atan2(e[1] - b[1], e[0] - b[0]), lobe = (da, l, w, cv) => { const q = []; for (let i = 0; i <= 26; i++) { const t = i / 26, a = an + da + cv * t * t; q.push(i ? [q[i - 1][0] + Math.cos(a) * l / 26, q[i - 1][1] + Math.sin(a) * l / 26] : [e[0] + Math.cos(an) * 1.5, e[1] + Math.sin(an) * 1.5]); } const r = t => 0.25 + w * Math.pow(Math.sin(Math.PI * Math.pow(0.1 + t * 0.9, 0.72)), 1.2), g = new Path2D(); nCut(g, q, t => r(t) + 0.8); c.fillStyle = nG(0.01, 0.95); c.fill(g); nTube(c, q, r, st, 13); nGrave(c, cut => cut(q.slice(5, 23), t => 0.4 * Math.sin(Math.PI * t)), 1); };
      lobe(-1.05, 15, 2.9, -2.5); lobe(1.05, 15, 2.9, 2.5); lobe(0, 17, 3.9, 0.1 * s); nTube(c, p, f, st, 15);
      nGrave(c, cut => { for (let i = 0; i < 5; i++) { const q = p[Math.round((0.2 + i * 0.035) * 78)]; cut([[q[0] - 2.4, q[1] + s * 1.4], [q[0], q[1]], [q[0] + 2.4, q[1] + s * 1.4]], 0.3); const v = p[Math.round((0.66 + i * 0.04) * 78)]; cut([[v[0] - 2.2, v[1] - s * 1.2], [v[0], v[1]], [v[0] + 2.2, v[1] - s * 1.2]], 0.3); } }, 0.9);
    }
    // язычок на клинок и средник с камнем
    { const p = new Path2D(); p.moveTo(2, -8.4); p.bezierCurveTo(12, -8.6, 13, -5, 18, -3.4); p.quadraticCurveTo(21, -2, 27, 0); p.quadraticCurveTo(21, 2, 18, 3.4); p.bezierCurveTo(13, 5, 12, 8.6, 2, 8.4); p.closePath(); c.fillStyle = nG(0, 0.6); c.save(); c.translate(0.6, -1); c.fill(p); c.restore(); c.fillStyle = nLin(c, 0, -8, 0, 8, [[0, 0.1], [0.3, 0.3], [0.5, 0.2], [0.52, 0.72], [0.8, 0.95], [1, 0.5]]); c.fill(p); c.strokeStyle = nG(0, 0.85); c.lineWidth = 0.5; c.stroke(p); nGrave(c, cut => { cut([[6, 0], [15, 0], [25, 0]], s => 0.4 * (1 - s)); for (const s of [-1, 1]) nScroll(cut, 10, s * 4, 2.4, s * 2.6, s); }, 0.8); }
    c.fillStyle = nG(0.01); c.beginPath(); c.ellipse(0, 0, 9.6, 12.2, 0, 0, 7); c.fill();
    nRelief(c, 0, 0, f => 11.4 * (1 + 0.045 * Math.cos(f * 4)), (k, f) => 2.6 * nBell(k, 0.86, 0.12) + 1.3 * nBell(k, 0.72, 0.09) * (0.55 + 0.45 * Math.cos(f * 22)) + 0.9 * nBell(k, 0.56, 0.05), st, 110, 24, 0.79);
    c.save(); c.scale(0.79, 1); c.fillStyle = nG(0.01); c.beginPath(); c.arc(0, 0, 6.4, 0, 7); c.fill(); const lx = Math.cos(G.sa), ly = -Math.sin(G.sa), dx = 0.5 * lx - -0.6 * ly, dy = 0.5 * ly + -0.6 * lx; c.fillStyle = nRad(c, -dx * 3.4, -dy * 3.4, 0, 9, [[0, 0.6], [0.35, 0.2], [0.8, 0.02], [1, 0.02]]); c.beginPath(); c.arc(0, 0, 5.7, 0, 7); c.fill(); c.fillStyle = nG(1, 0.95); c.beginPath(); c.ellipse(dx * 2.9, dy * 2.9, 1.5, 0.8, Math.atan2(dy, dx) + 1.57, 0, 7); c.fill(); c.restore();
    c.restore();
  }
  /* --- ветки с шипами --- */
  function nBriar(c, p, r0, r1, R, o) {
    const n = p.length, br = o.br, rr2 = s => (r0 + (r1 - r0) * s) * (1 + 0.07 * Math.sin(s * 47) + 0.05 * Math.sin(s * 113)), bark = (nx, ny, nz, s) => 0.025 + br * Math.pow(Math.max(0, nx * 0.45 - ny * 0.62 + nz * 0.5), 1.7) * (0.8 + 0.2 * Math.sin(s * 83)); let sd = R() < 0.5 ? 1 : -1, len = 0, nx = 5 + R() * 8;
    const thorn = (i, l) => {
      const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / L, ty = (b[1] - a[1]) / L, nx = -ty * sd, ny = tx * sd, r = rr2(i / n) * 0.6, q = (u, v) => [p[i][0] + tx * u + nx * v, p[i][1] + ty * u + ny * v], A = q(-l * 0.46, r), B = q(l * 0.4, r), C = q(-l * 0.34, r + l), m1 = q(-l * 0.22, r + l * 0.34), m2 = q(l * 0.06, r + l * 0.3), M = q(-l * 0.04, r), up = nx * 0.45 - ny * 0.62 + (tx * 0.45 - ty * 0.62) * 0.7 > 0, face = (P, m, v) => { c.beginPath(); c.moveTo(P[0], P[1]); c.quadraticCurveTo(m[0], m[1], C[0], C[1]); c.quadraticCurveTo((m1[0] + m2[0]) / 2, (m1[1] + m2[1]) / 2, M[0], M[1]); c.closePath(); c.fillStyle = nG(v); c.fill(); };
      c.beginPath(); c.moveTo(A[0], A[1]); c.quadraticCurveTo(m1[0], m1[1], C[0], C[1]); c.quadraticCurveTo(m2[0], m2[1], B[0], B[1]); c.closePath(); c.strokeStyle = c.fillStyle = nG(0.03); c.lineWidth = 0.6; c.stroke(); c.fill(); face(A, m1, 0.03 + br * (up ? 0.12 : 0.72)); face(B, m2, 0.03 + br * (up ? 0.72 : 0.12)); sd = R() < 0.75 ? -sd : sd;
    };
    for (let i = 1; i < n - 2; i++) { len += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (len > nx) { thorn(i, o.th * (0.5 + R() * 0.75) * (1 - 0.4 * i / n)); nx = len + o.gap * (0.4 + R() * 1.3); } }
    const g = new Path2D(); nCut(g, p, s => rr2(s) + 0.45); c.fillStyle = nG(0.015, 0.9); c.fill(g); nTube(c, p, rr2, bark, 7);
  }
  // лист розы: мелкий зубчик, половины разного тона, жилки до края
  function nLeafR(c, x, y, a, l, w, R, br) {
    c.save(); c.translate(x, y); c.rotate(a); const N = 11, H = u => w * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(u, 0.74))), 0.9), cv = u => l * 0.07 * Math.sin(u * 3), lit = Math.cos(a) * 0.7 + Math.sin(a) * 0.7;
    for (const s of [-1, 1]) {
      const p = new Path2D(); p.moveTo(0, 0); for (let i = 1; i <= N; i++) { const u0 = (i - 1) / N, u = i / N, h = H(u - 0.35 / N); p.quadraticCurveTo(l * (u0 + 0.35 / N), cv(u0) + s * (H(u0) + w * 0.1), l * (u + 0.012), cv(u) + s * (i < N ? h + w * 0.05 : 0)); if (i < N) p.lineTo(l * (u - 0.012), cv(u) + s * (H(u) - w * 0.02)); } for (let i = N; i >= 0; i--) p.lineTo(l * i / N, cv(i / N)); p.closePath();
      const t = br * (0.62 + 0.5 * s * lit); c.fillStyle = nLin(c, 0, 0, 0, s * w, [[0, t * 0.3], [0.45, t], [1, t * 0.5]]); c.fill(p); c.strokeStyle = nG(0.015, 0.9); c.lineWidth = 0.45; c.stroke(p);
      const g = new Path2D(); for (let i = 1; i < N - 1; i++) { const u = i / N, e = u + 0.8 / N; nCut(g, [[l * u, cv(u)], [l * (u + 0.35 / N), cv(u) + s * H(u) * 0.5], [l * e, cv(e) + s * H(e) * 0.93]], q => 0.24 * (1 - q * 0.75)); } c.fillStyle = nG(1, 0.16 + 0.75 * t); c.fill(g);
    }
    const g = new Path2D(); nCut(g, [[-l * 0.1, 0], [0, 0], [l * 0.3, cv(0.3)], [l * 0.6, cv(0.6)], [l, cv(1)]], s => 0.5 * (1 - s * 0.85)); c.fillStyle = nG(0.62, 0.9); c.fill(g); c.restore();
  }
  /* --- фон: дым, окно, бумага --- */
  const nNoise = R => { const g = new Float32Array(4096); for (let i = 0; i < 4096; i++) g[i] = R(); const ns = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, a = fx * fx * (3 - 2 * fx), b = fy * fy * (3 - 2 * fy), v = (i, j) => g[((j & 63) << 6) | (i & 63)]; return (v(xi, yi) * (1 - a) + v(xi + 1, yi) * a) * (1 - b) + (v(xi, yi + 1) * (1 - a) + v(xi + 1, yi + 1) * a) * b; }; return (x, y) => ns(x, y) * 0.53 + ns(x * 2.1 + 7, y * 2.1 + 3) * 0.29 + ns(x * 4.3 + 1, y * 4.3 + 9) * 0.18; };
  function nField(c, W, H, cell, f) { const n = Math.ceil(W / cell), m = Math.ceil(H / cell); noirB = fitCanvas(noirB, n, m); const g = noirB.getContext('2d'), im = g.createImageData(n, m); for (let j = 0, o = 0; j < m; j++) for (let i = 0; i < n; i++, o += 4) { const [v, a] = f(i / (n - 1) * W, j / (m - 1) * H); im.data[o] = v * 255; im.data[o + 1] = v * 252.5; im.data[o + 2] = v * 248; im.data[o + 3] = a * 255; } g.putImageData(im, 0, 0); c.drawImage(noirB, 0.5, 0.5, n - 1, m - 1, 0, 0, W, H); }
  // мягкая тень: рисуем мелко со сдвигами и растягиваем
  function nSoft(c, x0, y0, w, h, z, a, off, f) { const n = Math.ceil(w * z) + 2, m = Math.ceil(h * z) + 2; noirB = fitCanvas(noirB, n, m); const b = noirB.getContext('2d'); b.fillStyle = b.strokeStyle = `rgba(0,0,0,${a})`; for (const [dx, dy] of off) { b.setTransform(z, 0, 0, z, (dx - x0) * z + 1, (dy - y0) * z + 1); f(b); } c.imageSmoothingQuality = 'high'; c.drawImage(noirB, 1, 1, n - 2, m - 2, x0, y0, (n - 2) / z, (m - 2) / z); c.imageSmoothingQuality = 'low'; }
  // лопасти готического узора: дуги окружностей C сходятся остриями внутрь
  function nFoil(p, C, a0, a1) {
    const n = C.length, ring = a0 === undefined, mx = C.reduce((s, v) => s + v[0], 0) / n, my = C.reduce((s, v) => s + v[1], 0) / n, X = (A, B) => { const dx = B[0] - A[0], dy = B[1] - A[1], d = Math.hypot(dx, dy), k = (d * d + A[2] * A[2] - B[2] * B[2]) / (2 * d), h = Math.sqrt(Math.max(0, A[2] * A[2] - k * k)), px = A[0] + dx * k / d, py = A[1] + dy * k / d, u = [px - dy * h / d, py + dx * h / d], v = [px + dy * h / d, py - dx * h / d]; return Math.hypot(u[0] - mx, u[1] - my) < Math.hypot(v[0] - mx, v[1] - my) ? u : v; };
    C.forEach((A, i) => { const s = i || ring ? X(C[(i - 1 + n) % n], A) : null, e = i < n - 1 || ring ? X(A, C[(i + 1) % n]) : null, b = s ? Math.atan2(s[1] - A[1], s[0] - A[0]) : a0; const f = e ? Math.atan2(e[1] - A[1], e[0] - A[0]) : a1, PP = Math.PI * 2; p.arc(A[0], A[1], A[2], b, b + ((f - b) % PP + PP) % PP); }); if (ring) p.closePath();
  }
  // стрельчатое окно в руинах: камень — один путь несколькими слоями (тень, свет по ребру, тело, желобок) и штрихи резца поперёк
  function noirWindow(c, G, R, nz) {
    const { H, k } = G, cx = 27 * k, hw = 62 * k, y0 = H * 0.5 + 44, base = H + 20, w2 = hw / 2, sy = y0 + 30 * k, r4 = 20 * k, oy = y0 - 33 * k;
    const arch = (p, x, w, sy, b) => { p.moveTo(x - w, b); p.lineTo(x - w, sy); p.arc(x + w, sy, w * 2, Math.PI, Math.PI * 4 / 3); p.arc(x - w, sy, w * 2, Math.PI * 5 / 3, Math.PI * 2); p.lineTo(x + w, b); }, head = (p, x) => { const w = w2 * 0.97; p.moveTo(x - w, base); p.lineTo(x - w, sy + w * 0.35); nFoil(p, [[x - w * 0.56, sy, w * 0.43], [x, sy - w * 0.74, w * 0.53], [x + w * 0.56, sy, w * 0.43]], Math.PI, Math.PI * 2); p.lineTo(x + w, base); };
    const out = new Path2D(), bars = new Path2D(), cusp = new Path2D(), q4 = new Path2D(); arch(out, cx, hw, y0, base); for (const s of [-1, 1]) { arch(bars, cx + s * w2, w2, sy, base); head(cusp, cx + s * w2); } nFoil(q4, [0, 1, 2, 3].map(i => [cx + Math.cos(i * 1.5708 - 1.5708) * r4 * 0.5, oy + Math.sin(i * 1.5708 - 1.5708) * r4 * 0.5, r4 * 0.47]));
    c.save(); c.clip(out);
    // свет за окном: луна в тумане, стёкла в свинце, часть выбита
    c.fillStyle = nG(0.1); c.fillRect(cx - hw, y0 - hw * 2, hw * 2, base); c.fillStyle = nRad(c, cx + 14 * k, y0 + 6 * k, 0, 150 * k, [[0, 0.6], [0.16, 0.44], [0.45, 0.24], [1, 0.05]]); c.fillRect(cx - hw, y0 - hw * 2, hw * 2, base);
    const dx = 8.6 * k, dy = 12.5 * k, dia = (i, j) => { const x = cx + (i + (j & 1) * 0.5) * dx, y = y0 - hw * 1.8 + j * dy * 0.5; c.moveTo(x, y - dy / 2); c.lineTo(x + dx / 2, y); c.lineTo(x, y + dy / 2); c.lineTo(x - dx / 2, y); c.closePath(); };
    for (const [v, a, n] of [[0, 0.16, 90], [1, 0.07, 80], [0, 0.5, 34], [0.02, 0.92, 26]]) { c.fillStyle = nG(v, a); c.beginPath(); for (let i = 0; i < n; i++) dia(Math.round((R() - 0.5) * 15), R() * 78 | 0); c.fill(); }
    c.strokeStyle = nG(0.02, 0.62); c.lineWidth = 0.42; c.beginPath(); for (let j = 0; j < 90; j++) for (let i = -8; i < 8; i++) if ((i * 7 + j * 13) % 11) dia(i, j); c.stroke();
    // камень между дугами
    for (const s of [-1, 1]) { const g = new Path2D(); arch(g, cx + s * w2, w2, sy, base); head(g, cx + s * w2); c.fillStyle = nG(0.085); c.fill(g, 'evenodd'); c.save(); c.clip(g, 'evenodd'); c.strokeStyle = nG(0.55, 0.2); c.lineWidth = 0.35; c.beginPath(); for (let y = sy - w2 * 2; y < sy + w2; y += 1.7) { c.moveTo(cx + s * w2 - w2, y + 9); c.lineTo(cx + s * w2 + w2, y - 9); } c.stroke(); c.restore(); }
    { const g = new Path2D(); g.arc(cx, oy, r4, 0, 7); g.closePath(); g.addPath(q4); c.fillStyle = nG(0.085); c.fill(g, 'evenodd'); }
    c.restore();
    const stone = (p, w, v) => { c.lineJoin = 'round'; c.lineCap = 'butt'; for (const [dx, dy, lw, t, a, d] of [[-1.3, 1.5, w + 1.4, 0, 0.75], [0.6, -0.7, w, v * 2.6, 1], [0, 0, w, v, 1], [-0.3, 0.35, w * 0.8, 0, 0.42, [0.35, 1.25]], [-0.25, 0.3, w * 0.4, v * 0.25, 1], [0.3, -0.35, w * 0.16, v * 1.9, 1], [0, 0, w, 0, 0.2, [0.3, 2.9]]]) { c.save(); c.translate(dx * k, dy * k); c.strokeStyle = nG(t, a); c.lineWidth = lw * k; if (d) c.setLineDash(d); c.stroke(p); c.restore(); } };
    stone(cusp, 1.7, 0.2); stone(q4, 1.7, 0.2); { const o = new Path2D(); o.arc(cx, oy, r4, 0, 7); stone(o, 3.6, 0.22); } stone(bars, 4.4, 0.22); stone(out, 10, 0.24);
  }
  const nPoly = (p, g) => { g = g || new Path2D(); p.forEach((v, i) => i ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1])); return g; };
  // рваная бумага: лист с мягкой тенью у края, под ним шероховатая сердцевина и редкие волокна
  function noirPaper(c, G, R, nz) {
    const { W, H } = G, E = [[0.585, -0.03], [0.64, 0.06], [0.69, 0.15], [0.765, 0.235], [0.81, 0.34], [0.785, 0.45], [0.845, 0.55], [0.815, 0.655], [0.875, 0.745], [0.93, 0.82], [1.04, 0.885]].map(p => [p[0] * W, p[1] * H]), t = iceLine(R, E, 0.24, 6), N = t.length;
    const off = d => t.map((p, i) => { const a = t[Math.max(0, i - 5)], b = t[Math.min(N - 1, i + 5)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, q = d(i); return [p[0] + (b[1] - a[1]) / L * -q, p[1] - (b[0] - a[0]) / L * -q]; }), shut = p => { const g = nPoly(p); g.lineTo(W * 1.1, H * 0.9); g.lineTo(W * 1.1, -20); g.closePath(); return g; };
    const wd = i => 0.9 + 9 * Math.pow(nS(0.34, 0.8, nz(i * 0.028, 4)), 1.3) + 2.2 * nz(i * 0.21, 9), und = iceLine(R, off(i => wd(i)).filter((_, i) => i % 3 === 0), 0.5, 2), U = shut(und), P = shut(t);
    nSoft(c, W * 0.5, -10, W * 0.52, H, 0.2, 0.3, [[-3, 2], [-6, 5], [-9, 7]], b => b.fill(U));
    // сердцевина разрыва
    c.save(); c.clip(U); c.fillStyle = nG(0.7); c.fillRect(0, 0, W, H); const g1 = new Path2D(), g2 = new Path2D(); for (let i = 2; i < N - 2; i++) for (let j = 0; j < 2; j++) { const p = t[i], q = R() * 9, a = Math.atan2(t[i + 2][1] - t[i - 2][1], t[i + 2][0] - t[i - 2][0]) + 1.571 + (R() - 0.5) * 2.2, l = 0.5 + R() * 1.5, x = p[0] + Math.cos(a) * q, y = p[1] + Math.sin(a) * q; nCut(R() < 0.5 ? g1 : g2, [[x, y], [x + Math.cos(a + 0.4) * l, y + Math.sin(a + 0.4) * l], [x + Math.cos(a + 0.9) * l * 1.6, y + Math.sin(a + 0.9) * l * 1.6]], s => 0.2 * (1 - s)); } c.fillStyle = nG(0.96, 0.6); c.fill(g1); c.fillStyle = nG(0.38, 0.42); c.fill(g2); c.restore();
    const hair = new Path2D(); for (let i = 0; i < und.length - 1; i += 2) if (R() < 0.4) { const p = und[i], a = R() * 6.28, l = 0.7 + R() * R() * 3.4; nCut(hair, [p, [p[0] + Math.cos(a) * l * 0.6, p[1] + Math.sin(a) * l * 0.6], [p[0] + Math.cos(a + 0.7) * l, p[1] + Math.sin(a + 0.7) * l]], s => 0.13 * (1 - s * 0.6)); } c.fillStyle = nG(0.85, 0.55); c.fill(hair);
    // лист: у края тень, дальше лёгкие облака тона
    const ex = new Float32Array(Math.ceil(H) + 2).fill(W * 1.1); for (let i = 1; i < N; i++) { const a = t[i - 1], b = t[i], y0 = Math.max(0, Math.floor(Math.min(a[1], b[1]))), y1 = Math.min(H + 1, Math.ceil(Math.max(a[1], b[1]))); for (let y = y0; y <= y1; y++) ex[y] = Math.min(ex[y], a[0] + (b[0] - a[0]) * clamp((y - a[1]) / ((b[1] - a[1]) || 1), 0, 1)); }
    c.save(); c.clip(P); nField(c, W, H, 3.6, (x, y) => { let e = 1e9; if (x < ex[clamp(Math.round(y), 0, Math.floor(H))] - 24) return [0.7, 1]; for (const d of [-14, -7, 0, 7, 14]) { const j = clamp(Math.round(y + d), 0, Math.floor(H)), q = Math.hypot(x - ex[j], d); if (x > ex[j] - 2 && q < e) e = q; } return [0.972 - 0.1 * nS(0.42, 0.85, nz(x / 78 + 9, y / 60 + 2)) - 0.05 * nz(x / 17, y / 17) - 0.3 * Math.exp(-e / 5) - 0.1 * Math.exp(-e / 26), 1]; }); c.restore();
    c.strokeStyle = nG(1, 0.95); c.lineWidth = 0.55; c.lineJoin = 'round'; c.stroke(nPoly(t));
    return P;
  }
  // сухая кисть: щетинки вдоль кривой; краска ложится пятнами по шуму и редеет к концу и к краям
  function nBrush(c, p, w, v, a, R, nz) { const g = new Path2D(), n = Math.round(w / 0.62), N = p.length, z0 = R() * 40; for (let j = 0; j < n; j++) { const f = j / (n - 1), ed = Math.abs(f - 0.5) * 2, o = (f - 0.5) * w + (R() - 0.5) * 0.7, dn = R() * 0.16, wd = 0.14 + R() * R() * 0.75; let P = [], Q = []; const flush = () => { if (P.length > 2) { Q[0] = 0.04; Q[Q.length - 1] = 0.04; nCut(g, P, Q); } P = []; Q = []; }; for (let i = 0; i < N; i++) { const s = i / (N - 1), h = nz(f * 9 + z0, s * 5 + z0) + dn - 0.34 - 0.5 * Math.pow(s, 2.2) - 0.42 * ed * ed * ed - 0.5 * nS(0.1, 0, s) * R(); if (h < 0) { flush(); continue; } const A = p[Math.max(0, i - 1)], B = p[Math.min(N - 1, i + 1)], L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1; P.push([p[i][0] - (B[1] - A[1]) / L * o, p[i][1] + (B[0] - A[0]) / L * o]); Q.push(wd * Math.min(1, 0.25 + h * 4)); } flush(); } c.fillStyle = nG(v, a); c.fill(g); }
  // брызги туши: много мелких, единицы крупных, дальние вытянуты по полёту
  function nSplat(c, x, y, a, sp, d, n, v, R) { const g = new Path2D(); for (let i = 0; i < n; i++) { const b = a + (R() - 0.5) * sp, l = d * (0.15 + Math.pow(R(), 0.8)), r = 0.2 + Math.pow(R(), 6) * 1.7, px = x + Math.cos(b) * l, py = y + Math.sin(b) * l; g.moveTo(px + r, py); g.ellipse(px, py, r * (1 + R() * 0.3 * l / d), r * 0.94, b, 0, 7); } c.fillStyle = nG(v, 0.92); c.fill(g); }
  // лист лилии: длинная лодочка, лежит в плоскости кадра и чуть скручена
  const nLeafF = (x, y, az, L, w, bd) => (u, v) => { const a = az + bd * u * u, q = L * u * (1 - 0.06 * u), h = w * Math.pow(Math.sin(Math.PI * Math.pow(0.1 + 0.9 * u, 0.7)), 0.8), t = 0.5 * Math.sin(u * 4 + az), l = h * v * Math.cos(t); return [x + Math.cos(a) * q - Math.sin(a) * l, y + Math.sin(a) * q + Math.cos(a) * l, h * v * Math.sin(t) + h * 0.55 * Math.abs(v) + 30 * Math.sin(u * 3)]; };
  // опавший лепесток: чаша с волнистым краем; wd — ширина в долях длины, tl — наклон к зрителю
  function nFallen(c, x, y, L, a, wd, tl, R) { const ca = Math.cos(a), sa = Math.sin(a), ct = Math.cos(tl), st = Math.sin(tl); nPetal(c, (u, v) => { const h = L * wd * Math.pow(Math.sin(Math.PI * Math.pow(0.05 + 0.95 * u, 1.05)), 0.8), k = 1.05 - 0.55 * u, X = (u - 0.5) * L * 0.96, Y = h * Math.sin(k * v) / k + L * 0.1 * Math.sin(u * 3), Z = h * (1 - Math.cos(k * v)) / k + L * 0.1 * Math.cos(u * 4.4 + 0.6) + h * 0.13 * Math.pow(Math.abs(v), 3) * Math.sin(u * 12 + v * 1.4), Y2 = Y * ct - Z * st; return [x + ca * X - sa * Y2, y + sa * X + ca * Y2, Z * ct + Y * st]; }, { nl: Math.round(L * wd * 1.7), ph: a, ao: 0.22, nu: 24, nv: 10 }, R, L / 150); }
  function noirWall(ctx, S, bar) {
    const G = noirGeo(S), { q, W, H, k } = G, R = rnd(4021), nz = nNoise(R);
    ctx.save(); ctx.beginPath(); ctx.rect(S.x, S.y, S.w, S.h); ctx.clip(); ctx.imageSmoothingEnabled = true; ctx.fillStyle = nG(0.045); ctx.fillRect(S.x, S.y, S.w, S.h); ctx.translate(S.x, S.y); ctx.scale(q, q);
    const smoke = (x, y, s) => { const u = x * 0.8 + y * 0.6, v = y * 0.8 - x * 0.6, a = nz(u / 120 + 2, v / 90 + 5), b = nz(u / 100 + 20, v / 130 + 1); return nz(u / 130 + a * 2.4 + s, v / 100 + b * 2.4); };
    const air = (x, y) => { const d = Math.hypot((x - W * 0.5) / W, (y - H * 0.47) / H), m = smoke(x, y, 0), r = 1 - Math.abs(2 * nz(x / 88 + m * 2.2, y / 120 - m * 1.6) - 1); return 0.03 + (0.012 + 0.26 * nS(0.17, 0.6, d)) * (0.85 * nS(0.38, 0.72, m) + 0.35 * r * r * r * r * nS(0.3, 0.6, m)); };
    nField(ctx, W, H, 5, (x, y) => [air(x, y), 1]);
    noirWindow(ctx, G, R, nz);
    nField(ctx, Math.min(W, 150 * k), H, 5, (x, y) => [air(x, y), clamp(nS(66 * k, 116 * k, x + (nz(x / 60, y / 90 + 4) - 0.5) * 44) + nS(0.45, 0.8, smoke(x, y, 3)) * 0.55 + nS(H - 90, H + 6, y) * 0.75, 0, 1)]);
    for (const [p, w, v, a] of [[[[0.6, -0.04], [0.65, 0.12], [0.735, 0.26], [0.77, 0.42], [0.765, 0.56]], 46, 0.5, 0.5], [[[0.7, 0.2], [0.775, 0.36], [0.78, 0.54], [0.8, 0.72], [0.87, 0.86]], 40, 0.62, 0.55], [[[0.82, 0.62], [0.835, 0.74], [0.9, 0.84], [1.04, 0.92]], 34, 0.7, 0.6]]) nBrush(ctx, nSpl(p.map(v => [v[0] * W, v[1] * H]), 15), w * k, v, a, R, nz);
    noirPaper(ctx, G, R, nz);
    // шипы на белом
    const X = (x, y) => [W - x * k, y * H], twig = (x, y, a, l, br) => { const e = [x + Math.cos(a) * l * 0.45, y + Math.sin(a) * l * 0.45], g = new Path2D(); nCut(g, [[x, y], e, [x + Math.cos(a) * l * 0.7, y + Math.sin(a) * l * 0.7]], 0.6 * k); ctx.fillStyle = nG(0.03); ctx.fill(g); const m = f => [x + Math.cos(a) * l * f, y + Math.sin(a) * l * f]; nLeafR(ctx, ...m(0.42), a - 1.0, l * 0.66, l * 0.21, R, br); nLeafR(ctx, ...m(0.42), a + 0.9, l * 0.64, l * 0.2, R, br); nLeafR(ctx, ...m(0.68), a + 0.05, l * 0.92, l * 0.27, R, br * 1.15); };
    const st = nSpl([X(16, -0.03), X(33, 0.05), X(31, 0.125), X(16, 0.2), X(19, 0.29), X(8, 0.37), X(14, 0.455), X(4, 0.52), X(-12, 0.56)], 14), sd = nSpl([st[36], X(52, 0.17), X(70, 0.15), X(90, 0.165)], 14), o = { th: 10.5 * k, gap: 15 * k, br: 0.3 };
    twig(st[22][0], st[22][1], 0.2, 40 * k, 0.34); twig(st[50][0], st[50][1], 2.45, 46 * k, 0.34); twig(st[86][0], st[86][1], 2.7, 40 * k, 0.34); nBriar(ctx, sd, 1.6 * k, 0.7 * k, R, { th: 7.5 * k, gap: 12 * k, br: 0.3 }); twig(sd[42][0], sd[42][1], 2.95, 32 * k, 0.32); nBriar(ctx, st, 3.1 * k, 1.5 * k, R, o);
    nSplat(ctx, W * 0.86, H * 0.72, -2.2, 1.6, 90 * k, 46, 0.03, R); nSplat(ctx, W * 0.72, H * 0.17, 2.6, 1.8, 60 * k, 30, 0.9, R);
    // низ: ветка шиповника тянется от окна к мечу и обвивает клинок; под ней опавшие лепестки
    const Y = (x, y) => [x * W, H - y * k]; nFallen(ctx, W * 0.29, H - 27 * k, 84 * k, -0.3, 0.25, 0.42, R); nFallen(ctx, W * 0.52, H - 15 * k, 60 * k, 2.85, 0.23, -0.3, R);
    const lo = nSpl([Y(-0.03, 86), Y(0.06, 60), Y(0.16, 56), Y(0.25, 70), Y(0.33, 66), Y(0.42, 44), Y(0.53, 45), Y(0.62, 54), Y(0.72, 40), Y(0.82, 30), Y(0.91, 38), Y(1.03, 20)], 14), ol = { th: 10 * k, gap: 15 * k, br: 0.85 };
    twig(lo[20][0], lo[20][1], -1.2, 44 * k, 0.5); twig(lo[58][0], lo[58][1], 1.0, 36 * k, 0.46); twig(lo[86][0], lo[86][1], -0.9, 34 * k, 0.5); twig(lo[136][0], lo[136][1], 0.75, 32 * k, 0.46); nBriar(ctx, lo, 2.6 * k, 1.3 * k, R, ol);
    { const [x, y] = G.sw, s = G.sk; nSoft(ctx, x - 105, y - 115, 210, 215, 0.42, 0.105, [[-5, 5], [-8, 8], [-11, 11], [-6, 10], [-10, 6], [-3, 8], [-8, 3], [-13, 9]], b => { const cs = Math.cos(G.sa) * s, sn = Math.sin(G.sa) * s, m = (u, v) => [x + cs * u - sn * v, y + sn * u + cs * v]; b.lineCap = 'round'; b.lineWidth = 12 * s; b.beginPath(); b.moveTo(...m(0, 0)); b.lineTo(...m(-60, 0)); b.stroke(); b.lineWidth = 8 * s; b.beginPath(); b.moveTo(...m(16, -60)); b.quadraticCurveTo(...m(-14, 0), ...m(16, 60)); b.stroke(); b.beginPath(); b.arc(...m(-73, 0), 14 * s, 0, 7); b.fill(); b.lineWidth = 20 * s; b.lineCap = 'butt'; b.beginPath(); b.moveTo(...m(0, 0)); b.lineTo(...m(200, 0)); b.stroke(); }); }
    noirSword(ctx, G, R);
    for (const [az, L, w, bd] of [[0.75, 172, 11, 0.25], [1.75, 178, 12, -0.2], [-0.12, 150, 10, 0.2]]) nPetal(ctx, nLeafF(G.fl[0], G.fl[1], az, L * k, w * k, bd), { dark: 1, ao: 0.3, nl: 16, ph: az, nu: 24, nv: 8 }, R, k);
    noirLily(ctx, G.fl[0], G.fl[1], k, [0.42, 0.34], 0.35, R);
    // под строкой с часами — копоть сверху: белые цифры и значки читаются и над лилией, и над бумагой
    if (bar) { const h = 50 * S.w / 390 / q; nField(ctx, W, h * 2.1, 3, (x, y) => [0.03, 0.93 * nS(h * 2, h * 1.02, y + (nz(x / 34, y / 26 + 7) - 0.5) * h * 0.7)]); }
    ctx.restore();
  }
  // живой слой: мягкий блик раз в девять секунд проходит по клинку, падают редкие лепестки, плывёт пепел. Зависит только от t.
  // У самого верха лепестки и пепел прозрачные: там часы и значки
  function noirLife(ctx, S, t) {
    const G = noirGeo(S), { q, W, H, k } = G, R = rnd(611), e = S.w / 390 / q, md = (v, m) => ((v % m) + m) % m; ctx.save(); ctx.beginPath(); ctx.rect(S.x, S.y, S.w, S.h); ctx.clip(); ctx.translate(S.x, S.y); ctx.scale(q, q);
    const p = md(t + 2.2, 9) / 3.6;
    if (p < 1) { // сталь светлеет сама (overlay), поверх — узкая мягкая полоса; чернёная гравировка остаётся тёмной
      const x = 4 + 158 * p, a = Math.pow(Math.sin(Math.PI * p), 0.7), bar = (w, v, op) => { const g = ctx.createLinearGradient(x - w, 0, x + w, 0); for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, `rgba(255,253,248,${(v * a * Math.pow(Math.sin(Math.PI * i / 8), 2)).toFixed(3)})`); ctx.globalCompositeOperation = op; ctx.fillStyle = g; ctx.fillRect(x - w, -11, w * 2, 22); };
      ctx.save(); ctx.translate(G.sw[0], G.sw[1]); ctx.rotate(G.sa); ctx.scale(G.sk, G.sk); ctx.beginPath(); ctx.moveTo(27, 0); ctx.lineTo(18, -nHw(18)); ctx.lineTo(260, -nHw(260)); ctx.lineTo(260, nHw(260)); ctx.lineTo(18, nHw(18)); ctx.closePath(); ctx.clip(); ctx.transform(1, 0, 0.5, 1, 0, 0); bar(34, 0.95, 'overlay'); bar(15, 0.34, 'source-over'); ctx.restore();
    }
    ctx.fillStyle = nG(0.6); for (let i = 0; i < 26; i++) { const d = 0.35 + R() * 0.65, x = md(R() * W + t * 2.2 * d + Math.sin(t * 0.5 + i * 2) * 5 * d, W + 10) - 5, y = md(R() * H - t * 7 * d, H + 10) - 5; ctx.globalAlpha = (0.16 + 0.34 * d) * nS(36 * e, 84 * e, y); ctx.beginPath(); ctx.arc(x, y, 0.35 + 0.65 * d, 0, 7); ctx.fill(); }
    for (let i = 0; i < 4; i++) { const sp = layer('spr', 'noirPetal|' + i % 3, 160, 160, c => { c.scale(1.6, 1.6); nFallen(c, 50, 50, 80, 0.6 + i, [0.36, 0.3, 0.4][i % 3], [0.3, -0.35, 0.1][i % 3], rnd(31 + i)); }), v = 13 + R() * 7, ph = R() * 6.28, y = md(R() * (H + 60) + t * v, H + 60) - 30, x = [0.1, 0.92, 0.36, 0.7][i] * W + Math.sin(t * 0.55 + ph) * 16 + Math.sin(t * 0.23 + ph * 2) * 10, z = (24 + R() * 10) * k; ctx.save(); ctx.globalAlpha = 0.95 * nS(36 * e, 84 * e, y); ctx.translate(x, y); ctx.rotate(ph + Math.sin(t * 0.6 + ph) * 0.9 + t * 0.12); ctx.scale(1, 0.72 + 0.28 * Math.sin(t * 0.7 + ph * 3)); ctx.drawImage(sp, -z / 2, -z / 2, z, z); ctx.restore(); }
    ctx.restore();
  }
  function wallpaper(ctx, S, T, P, M) {
    const w = T.wall;
    if (P.chat.chroma) { ctx.fillStyle = P.chat.chroma === 'blue' ? '#0047bb' : '#00b140'; ctx.fillRect(S.x, S.y, S.w, S.h); return; }
    const m = P.chat.wallImage && M(P.chat.wallImage);
    if (m && cover(ctx, m.el, m.w, m.h, S.x, S.y, S.w, S.h)) return;
    if (w[0] === 'g') { softWall(ctx, S, w.slice(1), P.chat.wallMove ? wallPhase : 0); if (P.chat.pattern) pattern(ctx, S, T, P); return; }
    if (w[0] === 'i') { iceWall(ctx, S, w.slice(1)); if (P.chat.pattern) pattern(ctx, S, T, P); return; }
    if (w[0] === 'n') { noirWall(ctx, S, noirBar(P)); if (P.chat.pattern) pattern(ctx, S, T, P); return; }
    let g;
    if (w[0] === 'r') { g = ctx.createRadialGradient(S.x + S.w * 0.55, S.y + S.h * 0.32, 0, S.x + S.w * 0.5, S.y + S.h * 0.45, S.h * 0.75); g.addColorStop(0, w[1]); g.addColorStop(0.45, w[2]); g.addColorStop(1, w[3]); }
    else { g = ctx.createLinearGradient(S.x, S.y, S.x + S.w * 0.3, S.y + S.h); g.addColorStop(0, w[1]); g.addColorStop(1, w[2]); }
    ctx.fillStyle = g; ctx.fillRect(S.x, S.y, S.w, S.h);
    if (w[0] === 'm') {
      const R = Math.max(S.w, S.h);
      for (const [c, fx, fy, r, a] of [[w[3], 0.12, 0.08, 0.62, 0.75], [w[4], 0.95, 0.88, 0.7, 0.65]]) {
        const x = S.x + S.w * fx, y = S.y + S.h * fy, b = ctx.createRadialGradient(x, y, 0, x, y, R * r);
        b.addColorStop(0, hexA(c, a)); b.addColorStop(1, hexA(c, 0)); ctx.fillStyle = b; ctx.fillRect(S.x, S.y, S.w, S.h);
      }
    }
    if (P.chat.pattern) pattern(ctx, S, T, P);
  }
  // узор поверх фона: рисуем плитку один раз и кэшируем
  const patCache = new Map();
  const PATS = { doodle: 'Каракули', lace: 'Кружевные снежинки', space: 'Космос', rings: 'Полосатые сердца', dots: 'Точки', stars: 'Звёзды', snow: 'Снежинки', hearts: 'Сердечки', gifts: 'Подарки', sym: 'Свой символ' };
  function pattern(ctx, S, T, P) {
    const kind = P.chat.pattern === true ? 'dots' : P.chat.pattern, light = T.ink === '#fff';
    if (kind === 'rings') { // большие сердца одно в другом во весь экран
      const s0 = Math.hypot(S.w, S.h) * 1.75, n = 17, tint = !light ? ['rgba(255,255,255,0.42)', 'rgba(214,132,0,0.34)', 'rgba(255,255,255,0.16)', 'rgba(255,255,255,0.55)', 'rgba(190,110,0,0.22)'] : ['rgba(255,255,255,0.30)', 'rgba(0,0,0,0.62)', 'rgba(255,255,255,0.15)', 'rgba(255,255,255,0.38)', 'rgba(0,0,0,0.30)']; ctx.save(); ctx.beginPath(); ctx.rect(S.x, S.y, S.w, S.h); ctx.clip(); ctx.translate(S.x + S.w / 2, S.y + S.h * 0.46); ctx.scale(0.86, 1);
      for (let i = 0; i < n; i++) { const p = new Path2D(), ring = s => { const q = new Path2D(); q.moveTo(0, -0.24 * s); q.bezierCurveTo(-0.1 * s, -0.5 * s, -0.56 * s, -0.5 * s, -0.54 * s, -0.08 * s); q.bezierCurveTo(-0.52 * s, 0.2 * s, -0.16 * s, 0.34 * s, 0, 0.52 * s); q.bezierCurveTo(0.16 * s, 0.34 * s, 0.52 * s, 0.2 * s, 0.54 * s, -0.08 * s); q.bezierCurveTo(0.56 * s, -0.5 * s, 0.1 * s, -0.5 * s, 0, -0.24 * s); q.closePath(); p.addPath(q); }; ring(s0 * (1 - i / n)); ring(s0 * Math.max(0.001, 1 - (i + 1) / n)); ctx.fillStyle = tint[i % 5]; ctx.fill(p, 'evenodd'); }
      ctx.restore(); return;
    }
    const sym = kind === 'sym' ? ([...(P.chat.patSym || '✦')].slice(0, 2).join('')) : '';
    const st = Math.round(S.w / (kind === 'dots' ? 9 : 6.5)), key = [kind, sym, kind === 'doodle' || kind === 'lace' ? Math.round(S.w) : st, light].join('|');
    let tile = patCache.get(key);
    if (!tile && kind === 'space') { // свои рисунки линией: ракеты, планеты, месяц, звёзды, кометы
      const n = Math.round(S.w / 1.7); tile = document.createElement('canvas'); tile.width = tile.height = n; const c = tile.getContext('2d'), k = n / 230; c.scale(k, k); c.strokeStyle = c.fillStyle = light ? '#fff' : '#000'; c.lineWidth = 1.7; c.lineCap = c.lineJoin = 'round';
      const at = (x, y, r, s, f) => { c.save(); c.translate(x, y); c.rotate(r); c.scale(s, s); c.beginPath(); f(); c.stroke(); c.restore(); };
      const rocket = () => { c.moveTo(0, -17); c.bezierCurveTo(9, -9, 8, 4, 6, 10); c.lineTo(-6, 10); c.bezierCurveTo(-8, 4, -9, -9, 0, -17); c.moveTo(3, -4); c.arc(0, -4, 3, 0, 7); c.moveTo(-7, 2); c.lineTo(-13, 11); c.lineTo(-6, 9); c.moveTo(7, 2); c.lineTo(13, 11); c.lineTo(6, 9); c.moveTo(-3, 13); c.lineTo(0, 20); c.lineTo(3, 13); };
      const planet = () => { c.arc(0, 0, 9, 0, 7); c.moveTo(-8.6, -3); c.bezierCurveTo(-22, 4, -18, 9, 0, 3); c.bezierCurveTo(18, -3, 21, -9, 8, -5); };
      const moon = () => { c.arc(0, 0, 12, 0.6, 5); c.bezierCurveTo(-6, -7, -5, 7, 9.9, 6.8); }, star = () => star5(c, 13), comet = () => { c.arc(0, 0, 5, 0, 7); c.moveTo(5, -4); c.lineTo(20, -15); c.moveTo(6, 0); c.lineTo(17, -7); c.moveTo(1, -7); c.lineTo(9, -15); };
      [[34, 34, 0.6, 1, rocket], [98, 26, -0.2, 0.95, planet], [160, 38, 0.3, 1, star], [206, 82, 0.2, 0.9, moon], [62, 92, 0.1, 0.85, comet], [124, 88, 0.9, 0.95, rocket], [26, 146, -0.3, 0.9, star], [84, 152, 0.4, 0.95, moon], [150, 146, 0.35, 1, planet], [202, 154, -0.7, 0.9, rocket], [48, 204, -0.4, 0.95, planet], [112, 206, 0.15, 0.8, star], [172, 204, 0, 0.9, comet]].forEach(q => at(...q));
      for (const [x, y] of [[66, 50], [130, 56], [190, 22], [178, 104], [94, 118], [32, 100], [118, 176], [178, 178], [14, 184], [78, 222], [144, 222], [212, 212], [220, 122], [12, 68]]) { c.beginPath(); c.arc(x, y, 1.3, 0, 7); c.fill(); }
      patCache.set(key, tile);
    }
    if (!tile && (kind === 'doodle' || kind === 'lace')) { // свои мелкие рисунки линией, густо и бледно
      const U = kind === 'lace' ? 300 : 280, n = Math.round(S.w * (kind === 'lace' ? 0.78 : 0.72)); tile = document.createElement('canvas'); tile.width = tile.height = n; const c = tile.getContext('2d'), r = rnd(kind === 'lace' ? 5 : 11); c.scale(n / U, n / U); c.strokeStyle = c.fillStyle = light ? '#fff' : '#1d3a10'; c.lineWidth = 1.5; c.lineCap = c.lineJoin = 'round';
      const M = (...a) => c.moveTo(...a), L = (...a) => c.lineTo(...a), B = (...a) => c.bezierCurveTo(...a), O = (x, y, q) => { M(x + q, y); c.arc(x, y, q, 0, 7); }, E = (x, y, a, b) => { M(x + a, y); c.ellipse(x, y, a, b, 0, 0, 7); };
      const wrapAt = (x, y, rad, f) => { for (const dx of [-U, 0, U]) for (const dy of [-U, 0, U]) { if (x + dx < -rad || x + dx > U + rad || y + dy < -rad || y + dy > U + rad) continue; c.save(); c.translate(x + dx, y + dy); c.beginPath(); f(); c.stroke(); c.restore(); } };
      if (kind === 'lace') {
        const flake = (q, v) => { for (let k = 0; k < 6; k++) { c.rotate(Math.PI / 3); M(0, q * 0.12); L(0, q); for (const [a, b] of v ? [[0.35, 0.28], [0.62, 0.2]] : [[0.5, 0.3], [0.78, 0.14]]) { M(0, q * a); L(q * b, q * (a + b * 0.75)); M(0, q * a); L(-q * b, q * (a + b * 0.75)); } if (v) O(0, q * 0.93, q * 0.08); else { M(q * 0.1, q * 0.24); L(0, q * 0.38); L(-q * 0.1, q * 0.24); } } O(0, 0, q * 0.13); }, dia = q => { M(0, -q); L(q, 0); L(0, q); L(-q, 0); c.closePath(); M(0, -q * 0.5); L(q * 0.5, 0); L(0, q * 0.5); L(-q * 0.5, 0); c.closePath(); };
        [[52, 50, 44, 1], [172, 36, 28, 0], [250, 96, 40, 0], [128, 126, 34, 1], [36, 168, 30, 0], [206, 196, 46, 1], [96, 232, 38, 0], [284, 264, 26, 1], [150, 284, 22, 0]].forEach(([x, y, q, v], i) => { const a = i * 0.4; wrapAt(x, y, q, () => { c.rotate(a); flake(q, v); }); });
        [[110, 20, 8], [214, 28, 6], [190, 98, 9], [80, 118, 7], [150, 180, 8], [18, 110, 6], [18, 220, 8], [152, 236, 7], [264, 164, 8], [244, 262, 9], [56, 280, 6]].forEach(([x, y, q]) => wrapAt(x, y, q, () => dia(q)));
      } else {
        const D = [
          () => { M(-9, -4); L(-7, -11); L(-2, -7); L(3, -7); L(8, -11); L(10, -4); B(12, 10, -11, 10, -9, -4); O(-3, -1, 0.9); O(4, -1, 0.9); M(-1, 3); L(0.5, 4); L(2, 3); }, // кот
          () => { M(-8, -5); L(-6, 9); L(6, 9); L(8, -5); c.closePath(); M(8, -2); B(15, -3, 14, 6, 7, 5); M(-3, -9); B(-5, -12, 0, -12, -2, -15); M(3, -9); B(1, -12, 6, -12, 4, -15); }, // чашка
          () => { M(-10, 9); L(10, 9); L(10, 0); B(8, -4, -8, -4, -10, 0); c.closePath(); M(-10, 3); B(-6, 7, -3, 0, 0, 4); B(3, 8, 6, 0, 10, 4); M(0, -3); L(0, -10); O(0, -12, 1.4); }, // торт
          () => { for (let k = 0; k < 5; k++) { const a = k * 1.257; O(Math.cos(a) * 6, Math.sin(a) * 6, 4); } O(0, 0, 2.6); }, // цветок
          () => { M(0, 11); B(-18, -1, -9, -14, 0, -5); B(9, -14, 18, -1, 0, 11); }, // сердце
          () => { M(-11, 0); B(-10, -14, 10, -14, 11, 0); c.closePath(); M(-4, 0); L(-3, 11); L(3, 11); L(4, 0); O(-4, -5, 1.6); O(4, -6, 1.8); }, // гриб
          () => { M(-12, 0); B(-6, -9, 4, -8, 7, 0); B(4, 8, -6, 9, -12, 0); M(7, 0); L(13, -6); L(13, 6); c.closePath(); O(-7, -1, 0.9); }, // рыбка
          () => { M(-9, 6); B(-16, 5, -14, -5, -7, -3); B(-6, -12, 6, -12, 7, -3); B(14, -4, 15, 6, 8, 6); c.closePath(); }, // облако
          () => { M(-12, 0); B(-10, -15, 10, -15, 12, 0); B(9, -4, 6, -4, 4, 0); B(2, -4, -2, -4, -4, 0); B(-6, -4, -9, -4, -12, 0); M(0, -11); L(0, 9); B(0, 13, 6, 13, 6, 9); }, // зонт
          () => { O(-6, -3, 5); M(-2, 0); L(9, 8); M(6, 6); L(8, 3); M(9, 8); L(11, 5); }, // ключ
          () => { c.rect(-9, -4, 18, 13); M(-11, -4); L(11, -4); M(0, -4); L(0, 9); M(0, -4); B(-9, -5, -7, -13, 0, -4); B(7, -13, 9, -5, 0, -4); }, // подарок
          () => { E(0, -4, 8, 10); M(-2, 6); L(2, 6); M(0, 6); B(-4, 10, 4, 12, 0, 16); }, // шарик
          () => { M(-6, -2); L(0, 13); L(6, -2); c.closePath(); M(-8, -2); B(-9, -14, 9, -14, 8, -2); c.closePath(); }, // мороженое
          () => { O(-5, 7, 3.4); O(7, 5, 3.4); M(-1.6, 7); L(-1.6, -9); L(10.4, -11); L(10.4, 5); }, // нота
          () => { M(-13, 8); L(9, 8); B(14, 8, 13, 0, 9, 0); O(-1, 1, 7); M(3, 1); c.arc(-1, 1, 3.4, 0, 5); M(10, 0); L(9, -6); M(12, 0); L(14, -5); }, // улитка
          () => { M(-11, 8); L(-11, -7); B(-7, -9, -3, -9, 0, -6); B(3, -9, 7, -9, 11, -7); L(11, 8); B(7, 6, 3, 6, 0, 9); B(-3, 6, -7, 6, -11, 8); M(0, -6); L(0, 9); }, // книга
          () => { M(0, -12); L(3, -4); L(11, -4); L(5, 1); L(7, 9); L(0, 4); L(-7, 9); L(-5, 1); L(-11, -4); L(-3, -4); c.closePath(); }, // звезда
          () => { M(-4, 12); B(-14, 4, -8, -8, 6, -12); B(12, 0, 8, 10, -4, 12); M(-6, 14); L(3, -5); }, // лист
        ], N = 8, g = U / N; let k = 0;
        for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const f = D[(k++ * 7 + j * 3) % D.length], x = (i + 0.5 + (j % 2 ? 0.25 : -0.25) + (r() - 0.5) * 0.2) * g, y = (j + 0.5 + (r() - 0.5) * 0.24) * g, a = (r() - 0.5) * 1.1, q = 0.92 + r() * 0.24; wrapAt(x, y, 20, () => { c.rotate(a); c.scale(q, q); f(); }); }
      }
      patCache.set(key, tile);
    }
    if (!tile) {
      tile = document.createElement('canvas'); tile.width = st * 2; tile.height = st * 2;
      const c = tile.getContext('2d'), col = light ? '#fff' : '#000';
      c.fillStyle = col; c.strokeStyle = col; c.lineCap = 'round'; c.textAlign = 'center'; c.textBaseline = 'middle';
      const pts = [[0.5, 0.5, 0], [1.5, 1.5, 1], [1.5, 0.5, 2], [0.5, 1.5, 3]];
      for (const [px, py, i] of pts) {
        const x = px * st, y = py * st, r = st * 0.22, rot = i * 0.7;
        c.save(); c.translate(x, y); c.rotate(rot);
        if (kind === 'dots') { if (i < 2) { c.beginPath(); c.arc(0, 0, st * 0.06, 0, 7); c.fill(); } }
        else if (kind === 'stars') { star5(c, i % 2 ? r * 0.55 : r * 0.8); }
        else if (kind === 'snow') { c.lineWidth = st * 0.03; for (let k = 0; k < 6; k++) { c.rotate(Math.PI / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, r); c.moveTo(0, r * 0.55); c.lineTo(r * 0.22, r * 0.75); c.moveTo(0, r * 0.55); c.lineTo(-r * 0.22, r * 0.75); c.stroke(); } }
        else if (kind === 'hearts') { const k2 = i % 2 ? 0.6 : 0.85; c.beginPath(); c.moveTo(0, r * 0.7 * k2); c.bezierCurveTo(-r * 1.2 * k2, -r * 0.1 * k2, -r * 0.5 * k2, -r * 0.95 * k2, 0, -r * 0.35 * k2); c.bezierCurveTo(r * 0.5 * k2, -r * 0.95 * k2, r * 1.2 * k2, -r * 0.1 * k2, 0, r * 0.7 * k2); c.fill(); }
        else if (kind === 'gifts') { const b = i % 2 ? r * 0.6 : r * 0.85; c.lineWidth = st * 0.03; c.strokeRect(-b, -b * 0.6, b * 2, b * 1.6); c.beginPath(); c.moveTo(0, -b * 0.6); c.lineTo(0, b); c.moveTo(-b * 1.1, -b * 0.6); c.lineTo(b * 1.1, -b * 0.6); c.stroke(); c.beginPath(); c.ellipse(-b * 0.35, -b * 0.85, b * 0.35, b * 0.2, 0.4, 0, 7); c.ellipse(b * 0.35, -b * 0.85, b * 0.35, b * 0.2, -0.4, 0, 7); c.stroke(); }
        else if (kind === 'sym') { c.rotate(-rot + (i % 2 ? -0.25 : 0.2)); c.font = `${Math.round(i % 2 ? r * 1.1 : r * 1.5)}px Inter, "Apple Color Emoji", "Segoe UI Emoji", sans-serif`; c.fillText(sym, 0, 0); }
        c.restore();
      }
      if (patCache.size > 12) patCache.clear();
      patCache.set(key, tile);
    }
    ctx.save(); ctx.globalAlpha = kind === 'sym' ? 0.16 : kind === 'space' ? 0.3 : kind === 'doodle' ? 0.095 : kind === 'lace' ? 0.11 : light ? 0.09 : 0.08;
    const pat = ctx.createPattern(tile, 'repeat'); ctx.translate(S.x, S.y); ctx.fillStyle = pat; ctx.fillRect(0, 0, S.w, S.h);
    ctx.restore();
  }

  // обои из кэша: ключ — всё, от чего зависит картинка; null — кэшировать нельзя (хромакей, видео-обои)
  let wallPhase = 0;
  function wallKey(S, T, P, M) {
    if (P.chat.chroma || (P.chat.wallMove && T.wall[0] === 'g')) return null;
    const m = P.chat.wallImage && M(P.chat.wallImage);
    if (m && m.el && m.el.tagName === 'VIDEO') return null;
    return [S.x, S.y, S.w, S.h, T.wall.join(), m ? P.chat.wallImage + ':' + m.w + 'x' + m.h : '', P.chat.pattern, P.chat.patSym, T.ink, T.wall[0] === 'n' && noirBar(P)].join('|');
  }
  function wallCached(ctx, S, T, P, M) {
    const key = wallKey(S, T, P, M);
    if (key === null) return wallpaper(ctx, S, T, P, M);
    const x0 = Math.floor(S.x), y0 = Math.floor(S.y), x1 = Math.ceil(S.x + S.w), y1 = Math.ceil(S.y + S.h);
    ctx.drawImage(layer('wall', key, x1 - x0, y1 - y0, c => { c.translate(-x0, -y0); wallpaper(c, S, T, P, M); }), x0, y0);
  }

  /* Удалённое сообщение рассыпается в пыль слева направо, соседние плавно смыкаются */
  const DUST = 0.85;
  function dust(ctx, b, x, y, k, u, seed, color) {
    const edge = clamp(k / 0.62, 0, 1), cut = x + b.w * edge;
    if (edge < 1) { ctx.save(); ctx.beginPath(); ctx.rect(cut, y - 6 * u, x + b.w - cut + 12 * u, b.h + 12 * u); ctx.clip(); b.draw(ctx, x, y); ctx.restore(); }
    const r = rnd(seed), n = Math.round(clamp(b.w * b.h / (u * u) / 26, 90, 420)), a0 = ctx.globalAlpha;
    ctx.fillStyle = /^#[0-9a-f]{6}$/i.test(color) ? tone(color, 0.62) : color;
    for (let i = 0; i < n; i++) {
      const px = r(), py = r(), s = (0.7 + r() * 1.3) * u, vx = (10 + r() * 46) * u, vy = (r() - 0.68) * 58 * u, life = (k - px * 0.62) / 0.38;
      if (life <= 0 || life >= 1) continue;
      ctx.globalAlpha = a0 * (1 - life) * 0.9;
      ctx.fillRect(x + px * b.w + vx * life, y + py * b.h + vy * life, s, s);
    }
    ctx.globalAlpha = a0;
  }
  /* Вместо поля ввода — кнопка «Разблокировать» */
  function blockBar(ctx, P, S, u, T, k, text) {
    const K = uiK(P), h = 50 * u * K, y = S.y + S.h - (P.chat.statusBar !== false ? 30 : 14) * u * K - h, f = font(15 * u, 600);
    ctx.save(); ctx.font = f; const w = ctx.measureText(text).width + 52 * u, x = S.x + S.w / 2 - w / 2;
    ctx.globalAlpha = clamp(k * 1.6, 0, 1); ctx.translate(0, (1 - k) * 14 * u);
    glass(ctx, x, y, w, h, h / 2, T, u);
    ctx.font = f; ctx.fillStyle = T.gInk; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, S.x + S.w / 2, y + h / 2 + 0.5 * u); ctx.restore();
  }
  function banner(ctx, P, S, u, T, e, t, M) {
    const it = e.it, a = t - e.show, len = Math.max(1, +it.len || 3.5);
    if (a < 0 || a > len + 0.5) return;
    const inK = back(a / 0.5), outK = a > len ? ease((a - len) / 0.4) : 0;
    // размер: маленький / средний (по умолчанию) / большой
    const k = it.size === 's' ? 0.86 : it.size === 'l' ? 1.18 : 1, q = u * k;
    const mx = it.size === 's' ? 30 * u : it.size === 'l' ? 8 * u : 12 * u;
    const x = S.x + mx, w = S.w - mx * 2;
    const title = it.title || e.p.name || '', body = it.text || '';
    const pad = 11 * q, is = 38 * q, fBody = font(14 * q, 400), lh = 18 * q;
    const fw = it.country && window.FLAGS ? 30 * q : 0, fh = 20.5 * q; // флажок страны справа
    const lines = wrap(ctx, body, w - pad * 2 - is - 10 * q - (fw ? fw + 10 * q : 0), fBody).slice(0, 2);
    const h = Math.max(is + pad * 2, pad * 2 + 18 * q + lines.length * lh);
    const y0 = S.y + (P.chat.statusBar !== false ? 50 * u : (P.chat.uiSize === 'l' ? 14 : 8) * u);
    const y = y0 - (1 - inK) * (h + 30 * u) - outK * (h + 40 * u);
    ctx.save();
    const dark = T.ink === '#fff', R = 18 * q;
    const ix = x + pad, iy = y + (h - is) / 2;
    const m = (it.media && M(it.media)) || (e.p.avatar && M(e.p.avatar)), img = m && m.el && m.el.tagName !== 'VIDEO' && m.w && m.h;
    // плашка с тенью и картинка-иконка — из спрайта (тень с большим размытием дорогая); текст рисуем как есть
    sprite(ctx, ['ban', w, h, q, u, T.banner, dark, img ? mediaId(m) : ''].join('|'), x, y, w, h, Math.ceil(36 * q) + 2, ctx => {
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.28)'; ctx.shadowBlur = 18 * q; ctx.shadowOffsetY = 6 * q;
      rr(ctx, x, y, w, h, R); ctx.fillStyle = T.banner || (dark ? '#1c1f27' : '#f6f6f8'); ctx.fill();
      ctx.shadowColor = 'transparent';
      if (!dark) { ctx.lineWidth = 1 * u; ctx.strokeStyle = 'rgba(0,0,0,0.06)'; ctx.stroke(); }
      if (img) { rr(ctx, ix, iy, is, is, 9 * q); ctx.clip(); cover(ctx, m.el, m.w, m.h, ix, iy, is, is); }
      ctx.restore();
    });
    // иконка
    if (!img) {
      ctx.save(); rr(ctx, ix, iy, is, is, 9 * q); ctx.clip();
      if (!(m && cover(ctx, m.el, m.w, m.h, ix, iy, is, is))) { ctx.fillStyle = e.p.color || T.accent; ctx.fillRect(ix, iy, is, is); ctx.fillStyle = '#fff'; ctx.font = font(17 * q, 700); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(([...(title.replace(/^@/, ''))][0] || '?').toUpperCase(), ix + is / 2, iy + is / 2); ctx.textBaseline = 'alphabetic'; }
      ctx.restore();
    }
    const tx = ix + is + 10 * q, ink = dark ? '#fff' : '#000', sub = dark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.45)';
    const ty = y + (h - (18 * q + lines.length * lh)) / 2;
    ctx.font = font(12 * q, 400); ctx.fillStyle = sub; ctx.textAlign = 'right'; ctx.fillText(it.when || 'сейчас', x + w - pad - 2 * q, ty + 13.5 * q);
    const whenW = ctx.measureText(it.when || 'сейчас').width;
    ctx.font = font(14 * q, 700); ctx.fillStyle = ink; ctx.textAlign = 'left';
    ctx.fillText(fit(ctx, title, x + w - pad - whenW - 10 * q - tx), tx, ty + 14 * q);
    drawLines(ctx, lines, tx, ty + 18 * q, lh, ink, ink, fBody);
    if (fw) { const fx = x + w - pad - fw, fy = Math.max(ty + 18.5 * q, iy + is - fh - 1 * q); ctx.drawImage(layer('spr', ['bfl', it.country, fw, fh].join('|'), Math.ceil(fw), Math.ceil(fh), c => { rr(c, 0, 0, fw, fh, 5 * q); c.clip(); window.FLAGS.draw(c, it.country, 0, 0, fw, fh); rr(c, 0, 0, fw, fh, 5 * q); c.strokeStyle = 'rgba(0,0,0,0.18)'; c.lineWidth = 1.6 * u; c.stroke(); }), fx, fy); }
    ctx.restore();
  }

  /* ---------- формат кадра ---------- */
  const FORMATS = { vertical: [9, 16, '9:16'], wide: [16, 9, 'ПК 16:9'], square: [1, 1, '1:1'], portrait: [4, 5, '4:5'], three: [3, 4, '3:4'] };
  // в невысоких кадрах всё чуть мельче — в чат помещается больше сообщений
  const ROOM = { square: 0.8, portrait: 0.9, three: 0.94 };
  const ZOOMS = [[1, 'Обычно'], [1.15, 'Ближе'], [1.3, 'Вблизи']];
  function layout(P, W, H) {
    const c = P.chat, f = FORMATS[c.format] ? c.format : 'vertical';
    const zoom = clamp(+c.zoom || 1, 1, 1.35);
    if (f === 'vertical' && c.frame === 'tiktok') {
      const bt = H * clamp(c.barTop ?? 16, 0, 35) / 100, bb = H * clamp(c.barBottom ?? 16, 0, 35) / 100;
      const r = c.frameRound ? W * 0.045 : 0, m = c.frameRound ? Math.round(W * 0.03) : 0;
      return { S: { x: m, y: bt, w: W - m * 2, h: H - bt - bb }, zoom, bands: true, r };
    }
    const phone = f === 'wide' || (f !== 'vertical' && c.device);
    if (!phone) return { S: { x: 0, y: 0, w: W, h: H }, zoom: zoom * (ROOM[f] || 1) };
    const pad = H * (f === 'wide' ? 0.045 : 0.04), sh = H - pad * 2, sw = Math.min(W - pad * 2, sh * 0.5625);
    const S = { x: Math.round((W - sw) / 2), y: Math.round(pad), w: Math.round(sw), h: Math.round(sh) };
    return { S, zoom, phone: true, frame: c.device !== false, r: sw * 0.085, side: f === 'wide' && W - sw > H * 0.6 };
  }
  // фон вокруг телефона и сам телефон (рамка)
  function device(ctx, P, T, M, L, W, H) {
    const S = L.S;
    wallpaper(ctx, { x: 0, y: 0, w: W, h: H }, T, P, M);
    ctx.fillStyle = 'rgba(0,0,0,0.58)'; ctx.fillRect(0, 0, W, H);
    const g = ctx.createRadialGradient(W / 2, H / 2, S.h * 0.2, W / 2, H / 2, Math.max(W, H) * 0.7);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.55)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (!L.frame) return;
    const b = S.w * 0.035;
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = S.w * 0.12; ctx.shadowOffsetY = S.w * 0.03;
    ctx.fillStyle = '#0b0b0d'; ctx.beginPath(); rr(ctx, S.x - b, S.y - b, S.w + b * 2, S.h + b * 2, L.r + b); ctx.fill(); ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = Math.max(1, S.w * 0.006);
    ctx.beginPath(); rr(ctx, S.x - b * 0.85, S.y - b * 0.85, S.w + b * 1.7, S.h + b * 1.7, L.r + b * 0.85); ctx.stroke();
  }

  // статусы «печатает…» всех участников (для ширины плашки в шапке) — один раз на план
  const statusMemo = new WeakMap();
  function statusList(pl, group) {
    let m = statusMemo.get(pl);
    if (!m || m.group !== group) { m = { group, list: [...new Set(pl.list.filter(e => e.actText && !e.me).map(e => (group ? e.p.name + ' ' : '') + e.actText))] }; statusMemo.set(pl, m); }
    return m.list;
  }

  /* ---------- размытие под шапкой ----------
     Сообщения уезжают вверх и тают в матовой дымке. ctx.filter в Safari нет, поэтому размываем
     уменьшением и обратным растягиванием, подмешиваем фон и плавно гасим к нижнему краю. */
  let vA = null, vB = null, blurC = null, blurD = null, blurE = null;
  const fitCanvas = (c, w, h) => { c = c || document.createElement('canvas'); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } else { const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h); } return c; };
  function veil(ctx, S, T, P, M, u, y1) {
    const x0 = Math.floor(S.x), y0 = Math.floor(S.y), w = Math.min(ctx.canvas.width - x0, Math.ceil(S.w)), h = Math.ceil(y1 - y0);
    if (w < 8 || h < 8) return;
    const k = Math.max(1, 2.4 * u), aw = Math.max(2, Math.round(w / k)), ah = Math.max(2, Math.round(h / k)), bw = Math.max(2, Math.round(aw / 3)), bh = Math.max(2, Math.round(ah / 3));
    vA = fitCanvas(vA, aw, ah); vB = fitCanvas(vB, bw, bh);
    const a = vA.getContext('2d'), b = vB.getContext('2d');
    for (const g of [a, b]) { g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; }
    a.drawImage(ctx.canvas, x0, y0, w, h, 0, 0, aw, ah);
    b.drawImage(vA, 0, 0, bw, bh);
    // ещё одно смягчение: копии со сдвигом на полпикселя
    a.clearRect(0, 0, aw, ah); a.drawImage(vB, 0, 0, aw, ah);
    a.globalAlpha = 0.5; const d = aw / bw * 0.6; a.drawImage(vB, d, d, aw, ah); a.globalAlpha = 0.33; a.drawImage(vB, -d, d * 0.5, aw, ah);
    // дымка цвета фона
    a.save(); a.globalAlpha = 0.5; a.scale(aw / w, ah / h); a.translate(-x0, -y0); a.beginPath(); a.rect(x0, y0, w, h); a.clip(); wallCached(a, S.wall || S, T, P, M); a.restore();
    a.globalAlpha = 1; a.globalCompositeOperation = 'destination-in';
    const g = a.createLinearGradient(0, 0, 0, ah); g.addColorStop(0, '#000'); g.addColorStop(0.6, 'rgba(0,0,0,0.96)'); g.addColorStop(0.8, 'rgba(0,0,0,0.6)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    a.fillStyle = g; a.fillRect(0, 0, aw, ah);
    ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(vA, x0, y0, w, h); ctx.restore();
  }

  /* Видео поверх чата. x, y — центр окошка, w — ширина; всё в долях экрана чата, поэтому место одинаковое в любом формате. */
  function overRect(P, S, m) {
    const o = P.over, w = clamp(+o.w || 0.42, 0.15, 1) * S.w, ar = o.shape === 'src' && m && m.w && m.h ? m.h / m.w : 1, h = w * ar;
    return { x: S.x + clamp(o.x ?? 0.74, 0, 1) * S.w - w / 2, y: S.y + clamp(o.y ?? 0.34, 0, 1) * S.h - h / 2, w, h };
  }
  function overlay(ctx, P, S, M, t, u) {
    const o = P.over, m = M(o.id); if (!m) return;
    if (o.fit === false && o.dur && t > o.dur) return; // видео кончилось раньше ролика
    const q = overRect(P, S, m), R = o.shape === 'circle' ? q.w / 2 : o.shape === 'rect' ? 0 : 14 * u;
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 16 * u; ctx.shadowOffsetY = 5 * u; ctx.fillStyle = '#111'; rr(ctx, q.x, q.y, q.w, q.h, R); ctx.fill(); ctx.restore();
    ctx.save(); rr(ctx, q.x, q.y, q.w, q.h, R); ctx.clip(); cover(ctx, m.el, m.w, m.h, q.x, q.y, q.w, q.h); ctx.restore();
  }

  /* ---------- главный рендер ---------- */
  function snowDark(ctx, S, t, u) { // мелкие тёмные снежинки и точки
    const fl = layer('spr', 'flakeD', 48, 48, c => { c.translate(24, 24); c.strokeStyle = '#3d464c'; c.lineWidth = 3; c.lineCap = 'round'; for (let k = 0; k < 6; k++) { c.rotate(Math.PI / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 20); c.moveTo(0, 11); c.lineTo(6, 16); c.moveTo(0, 11); c.lineTo(-6, 16); c.stroke(); } }), r = rnd(78); ctx.save(); ctx.fillStyle = '#3d464c';
    for (let i = 0; i < 220; i++) { const d = 0.3 + r() * 0.7, x = S.x + ((r() + t * 0.012 * d) % 1) * S.w + Math.sin(t * 0.6 + i) * 7 * u * d, y = S.y + ((r() + t * 0.045 * d) % 1) * (S.h + 20 * u) - 10 * u; if (i % 5 < 2) { const q = (4 + d * 7) * u; ctx.globalAlpha = 0.45 + d * 0.35; ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.5 + i); ctx.drawImage(fl, -q / 2, -q / 2, q, q); ctx.restore(); } else { ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.arc(x, y, (0.5 + d * 0.6) * u, 0, 7); ctx.fill(); } }
    ctx.restore();
  }
  function snowfall(ctx, S, t, u) { // падающий снег: положение зависит только от времени, поэтому запись и превью совпадают
    const dot = layer('spr', 'glow|1', 64, 64, c => glowDot(c, 32, 32, 32, '#ffffff', 1)), r = rnd(77); ctx.save();
    for (let i = 0; i < 80; i++) { const d = 0.25 + r() * 0.75, x = S.x + ((r() + t * 0.014 * d) % 1) * S.w + Math.sin(t * 0.8 + i) * 9 * u * d, y = S.y + ((r() + t * 0.07 * d) % 1) * (S.h + 20 * u) - 10 * u, q = (2.4 + d * d * 6.5) * u; ctx.globalAlpha = 0.25 + d * 0.5; ctx.drawImage(dot, x - q / 2, y - q / 2, q, q); }
    ctx.restore();
  }
  // пустой чат после очистки
  const WIPE = 0.22, WIPE_OUT = 0.11; // старые сообщения перетекают в пустой чат; карточка пустого чата тает с первым сообщением
  let EMPTYH = '', EMPTYN = ''; // свой заголовок плашки (it.emptyTitle) и подпись под ней (it.emptyNote)
  let EMPTYG = '', EMPTYT = ''; // подарок вместо котёнка (chat.emptyGift) и своя строка (chat.emptyText)
  function emptyFade(ctx, S, T, u, a, cy, k) { // целой картинкой: иначе сквозь полупрозрачную карточку видны слои рисунка
    if (k >= 1) { emptyChat(ctx, S, T, u, a, cy); return; } if (k <= 0) return;
    blurC = fitCanvas(blurC, ctx.canvas.width, ctx.canvas.height); emptyChat(blurC.getContext('2d'), S, T, u, a, cy); ctx.save(); ctx.globalAlpha = k; ctx.drawImage(blurC, 0, 0); ctx.restore();
  }
  function emptyChat(ctx, S, T, u, a, cy) {
    const w = 246 * u, h = 200 * u, x = S.x + S.w / 2; ctx.save(); ctx.translate(x, cy - 14 * u); ctx.fillStyle = T.pill; rr(ctx, -w / 2, -h / 2, w, h, 22 * u); ctx.fill();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.font = font(15 * u, 600); ctx.fillText(EMPTYH || 'Сообщений пока нет…', 0, -78 * u); ctx.font = font(13 * u, 500); ctx.fillStyle = 'rgba(255,255,255,0.92)'; if (EMPTYT) ctx.fillText(EMPTYT, 0, -53 * u); else { ctx.fillText('Напишите что-нибудь или', 0, -55 * u); ctx.fillText('нажмите на приветствие ниже.', 0, -38 * u); }
    ctx.save(); ctx.translate(0, (EMPTYT ? 27 : 34) * u); ctx.scale(u, u); if (EMPTYG && window.GIFTS && GIFTS.has(EMPTYG)) GIFTS.draw(ctx, EMPTYG, 0, 0, EMPTYT ? 132 : 118, a, { fast: true }); else kitten(ctx, a); ctx.restore();
    if (EMPTYN) { // подпись: «… установил(а) это сообщение для всех новых чатов» и кнопочка «как?»
      const fs = 12.6 * u, lh = 16.5 * u, L = boldLines(ctx, EMPTYN, 214 * u, fs, 500), hint = 'как?', y0 = h / 2 + 9 * u; ctx.font = font(10.5 * u, 600); const cw = ctx.measureText(hint).width + 11 * u, end = L.length - 1, W = Math.max(...L.map((l, i) => l.w + (i === end ? (cw + 6 * u) : 0))) + 24 * u, H = L.length * lh + 9 * u;
      ctx.fillStyle = T.pill; rr(ctx, -W / 2, y0, W, H, 13 * u); ctx.fill(); L.forEach((l, i) => { ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; boldDraw(ctx, [l], i === end ? -(cw + 6 * u) / 2 : 0, y0 + 4.5 * u + i * lh + fs * 0.95, lh); });
      const bx = (L[end].w - cw + 6 * u) / 2, by = y0 + 4.5 * u + end * lh; ctx.fillStyle = 'rgba(0,0,0,0.2)'; rr(ctx, bx, by + 0.5 * u, cw, 15 * u, 7.5 * u); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = font(10.5 * u, 600); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(hint, bx + cw / 2, by + 8.2 * u);
    }
    ctx.restore();
  }
  /* Подарок рассыпается: картинка делится на зёрна, каждое улетает в свой момент. k — от 0 до 1 */
  const CRUMB = 1.05; let crC = null;
  function crumble(ctx, pic, k) {
    const [it, m, x, y, size, t0] = pic, sz = Math.max(8, Math.ceil(size * Math.hypot(m.a, m.b))), pad = Math.ceil(sz * 0.12), n = sz + pad * 2; crC = fitCanvas(crC, n, n); const c = crC.getContext('2d'); GIFTS.draw(c, it.gift, n / 2, n / 2, sz, t0, { once: !!it.once, fast: true });
    const px = m.a * x + m.c * y + m.e - n / 2, py = m.b * x + m.d * y + m.f - n / 2, q = Math.max(2, Math.round(sz / 74)), r = rnd(hash(it.id || it.gift)); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); const A = ctx.globalAlpha;
    for (let gy = 0; gy < n; gy += q) for (let gx = 0; gx < n; gx += q) { const d = r(), an = r() * 6.283, v = r(), life = clamp((k - 0.1 - d * 0.42 - gx / n * 0.12) / 0.36, 0, 1); if (life >= 1) continue; const f = life * life; ctx.globalAlpha = A * (1 - life); ctx.drawImage(crC, gx, gy, q, q, px + gx + Math.cos(an) * v * sz * 0.2 * f, py + gy + (Math.sin(an) * v * 0.22 - 0.1 - d * 0.42) * sz * f, q, q); }
    ctx.restore();
  }
  // свой рисованный котёнок в рамке: моргает и смотрит в кадр
  function kitten(c, a) {
    c.save(); rr(c, -74, -51, 148, 102, 4); c.clip(); const g = c.createLinearGradient(0, -51, 0, 51); g.addColorStop(0, '#b9a596'); g.addColorStop(1, '#8c7768'); c.fillStyle = g; c.fillRect(-74, -51, 148, 102); c.fillStyle = '#e9e4e0'; c.fillRect(-74, 26, 148, 30);
    const s = 1 + Math.sin(a * 2.2) * 0.012; c.translate(0, 8); c.scale(s, s); c.fillStyle = '#d99a63'; c.beginPath(); c.ellipse(0, 46, 50, 30, 0, 0, 7); c.fill();
    for (const q of [-1, 1]) { c.fillStyle = '#d99a63'; c.beginPath(); c.moveTo(q * 40, -8); c.quadraticCurveTo(q * 46, -46, q * 38, -50); c.quadraticCurveTo(q * 22, -44, q * 12, -30); c.fill(); c.fillStyle = '#f0b9a4'; c.beginPath(); c.moveTo(q * 36, -20); c.quadraticCurveTo(q * 40, -40, q * 35, -42); c.quadraticCurveTo(q * 25, -38, q * 20, -30); c.fill(); }
    const f = c.createRadialGradient(0, -6, 6, 0, 2, 48); f.addColorStop(0, '#f6cf9f'); f.addColorStop(1, '#dc9c63'); c.fillStyle = f; c.beginPath(); c.ellipse(0, 2, 45, 36, 0, 0, 7); c.fill();
    c.strokeStyle = '#b9743f'; c.lineWidth = 3.4; c.lineCap = 'round'; for (const [x, l] of [[-9, 9], [0, 13], [9, 9]]) { c.beginPath(); c.moveTo(x, -31); c.lineTo(x * 0.8, -31 + l); c.stroke(); } for (const q of [-1, 1]) for (const y of [4, 12]) { c.beginPath(); c.moveTo(q * 42, y); c.lineTo(q * 34, y + 1); c.stroke(); }
    c.fillStyle = '#fff4e6'; c.beginPath(); c.ellipse(-8, 17, 13, 10, 0, 0, 7); c.ellipse(8, 17, 13, 10, 0, 0, 7); c.fill();
    const bl = a % 2.6 > 2.45 ? 0.12 : 1; for (const q of [-1, 1]) { c.fillStyle = '#231712'; c.beginPath(); c.ellipse(q * 19, 0, 9.5, 11 * bl, 0, 0, 7); c.fill(); if (bl === 1) { c.fillStyle = '#6a4630'; c.beginPath(); c.ellipse(q * 19, 5, 6.5, 4, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(q * 19 - 3, -5, 3.3, 0, 7); c.arc(q * 19 + 4, 3, 1.5, 0, 7); c.fill(); } }
    c.fillStyle = '#e88f86'; c.beginPath(); c.moveTo(-4, 10); c.lineTo(4, 10); c.lineTo(0, 14.5); c.closePath(); c.fill(); c.strokeStyle = '#8a5a45'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-6, 20); c.quadraticCurveTo(-2, 15, 0, 15); c.quadraticCurveTo(2, 15, 6, 20); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 0.9; for (const q of [-1, 1]) for (const y of [-2, 2, 6]) { c.beginPath(); c.moveTo(q * 20, 16); c.lineTo(q * 52, 14 + y * 1.8); c.stroke(); } c.restore();
  }
  // «Ввод номера»: закрывает чат целиком, а в конце вспышкой открывает его
  function login(ctx, S, P, pl, t, M) {
    for (let i = pl.list.length - 1; i >= 0; i--) { const e = pl.list[i]; if (e.it.kind !== 'login' || e.show > t) continue;
      const last = i === pl.list.length - 1, d = t - e.show - e.len, h = P.people.find(p => p.id === P.chat.head), tt = (P.chat.title || '').trim(), nick = h === e.p && tt ? tt : e.p.nick || e.p.name;
      if (d < 0 || last) LOGIN.draw(ctx, S, e.it, t - e.show, { nick, hold: last, ava: (c, x, y, r) => avatar(c, e.p, x, y, r, M), snow: (c, w, h2) => snowfall(c, { x: 0, y: 0, w, h: h2 }, t, w / 390) });
      if (!last) { const a = d < 0 ? clamp(1 + d / 0.25, 0, 1) : clamp(1 - d / 0.45, 0, 1); if (a > 0) { ctx.fillStyle = `rgba(228,247,255,${a})`; ctx.fillRect(S.x, S.y, S.w, S.h); } }
      return; }
  }
  function render(ctx, P, t, opt) {
    EN = P.chat.lang === 'en';
    const W = ctx.canvas.width, H = ctx.canvas.height;
    const M = opt.media, pl = opt.plan || plan(P), T = theme(P);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (P.chat.wallMove) { wallPhase = 0; for (const e of pl.list) if (e.me && !e.sys && t > e.show) wallPhase += ease((t - e.show) / 0.5) * Math.PI / 4; }
    const L = layout(P, W, H);
    let S = L.S; if (P.chat.outside === 'wall' && L.bands) S.wall = { x: 0, y: 0, w: W, h: H }; // обои продолжаются на полосы
    if (L.phone) {
      // фон вокруг телефона + рамка с тенью — статичны, рисуем один раз
      const wk = wallKey({ x: 0, y: 0, w: W, h: H }, T, P, M), paintDev = c => { c.fillStyle = P.chat.outside || '#000'; c.fillRect(0, 0, W, H); device(c, P, T, M, L, W, H); };
      if (wk === null) paintDev(ctx);
      else ctx.drawImage(layer('dev', [W, H, P.chat.outside, wk, L.frame, L.r, S.x, S.y, S.w, S.h].join('|'), W, H, paintDev), 0, 0);
    }
    const u = S.w / (390 / L.zoom);

    // экранные эффекты: тряска
    let sx = 0, sy = 0;
    for (const e of pl.list) {
      if (window.WIDGETS && WIDGETS.FX[e.it.fx]) { const q = WIDGETS.shake(e.it.fx, t - e.show); if (q) { sx += q[0] * u; sy += q[1] * u; } }
      if (e.it.fx === 'shake') { const a = t - e.show; if (a >= 0 && a < 0.5) { const k = 1 - a / 0.5; sx += Math.sin(a * 70) * 9 * u * k; sy += Math.cos(a * 55) * 5 * u * k; } }
    }
    // заливка вокруг экрана не видна, если непрозрачные обои закрывают весь кадр — не тратим на неё время
    const covered = !L.r && !sx && !sy && S.x === 0 && S.y === 0 && S.w === W && S.h === H && (P.chat.chroma || (!P.chat.wallImage && T.wall.slice(1).every(c => /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c))));
    const icy = !P.chat.chroma && !P.chat.wallImage && { i: iceLife, n: noirLife }[T.wall[0]]; // живой слой (лёд, чёрно-белый) поверх обоев из кэша
    if (S.wall) { wallCached(ctx, S.wall, T, P, M); if (icy) icy(ctx, S.wall, t); }
    else if (!L.phone && !covered) { ctx.fillStyle = P.chat.outside || '#000'; ctx.fillRect(0, 0, W, H); }
    ctx.save(); ctx.beginPath(); if (L.r) rr(ctx, S.x, S.y, S.w, S.h, L.r); else ctx.rect(S.x, S.y, S.w, S.h); ctx.clip();
    ctx.translate(sx, sy);
    if (sx || sy) { const z = 1 + 2.2 * Math.max(Math.abs(sx) / W, Math.abs(sy) / H); ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2); } // при тряске кадр чуть крупнее, чтобы по краям не было чёрного
    wallCached(ctx, S.wall || S, T, P, M);
    if (icy) icy(ctx, S.wall || S, t);

    const others = P.people.filter(p => !p.me);
    const group = P.chat.type === 'group';
    const byId = {}; pl.list.forEach(e => byId[e.it.id] = e);
    const headPerson = P.people.find(p => p.id === P.chat.head) || others[0] || P.people[0];

    // текущее действие
    let act = null;
    for (const e of pl.list) if (e.start <= t && t < e.show && e.act > 0) act = e;
    const typed = act && act.actKind === 'input' && !(act.it.paste && flyOn(P, act)) ? typedAt(P, act.it, (t - act.start) / act.act) : null;

    const topY = S.y + (P.chat.statusBar !== false ? 50 * u : (P.chat.uiSize === 'l' ? 14 : 10) * u);
    const hideUi = P.chat.hideUi;
    const UK = uiK(P), inputTop = hideUi ? S.y + S.h - 20 * u : S.y + S.h - (P.chat.statusBar !== false ? 30 : 14) * u * UK - 50 * u * UK;

    if (P.chat.snow === 'dark') snowDark(ctx, S, t, u); // тёмный снег идёт за карточками
    const capTop = P.chat.capTop && P.chat.caption && !L.bands && !L.side;
    if (P.chat.frost) { frostSnap(ctx, u, [W, H, S.x, S.y, S.w, S.h, u, T.wall.join(), P.chat.pattern, P.chat.patSym, P.chat.chroma, P.chat.wallImage, !!(P.chat.wallImage && M(P.chat.wallImage)), P.chat.outside].join('|')); }
    for (const e of pl.list) if ((e.it.kind === 'nft' || e.it.kind === 'flag') && e.it.confetti !== false && behind(e, P)) boom(ctx, S, t - e.reveal - (P.chat.frost ? 0.12 : 0), e, P, u);
    // сообщения
    const env = { u, T, P, M, t, S, group, byId };
    const goneAt = e => +e.it.del > 0 && !e.sys ? t - e.show - +e.it.del : -1; // сообщение удалено: сколько секунд назад
    let wipe = null, wipe0 = null; for (const e of pl.list) if (e.it.wipe && e.it.kind === 'date' && e.show <= t) { wipe0 = wipe; wipe = e; }
    const first = wipe && pl.list.find(e => e.show > wipe.show && e.show <= t && !e.sys), bare = wipe && !first, melt = bare ? clamp((t - wipe.show) / WIPE, 0, 1) : 1; // melt < 1: старые сообщения ещё тают
    const wi = wipe ? pl.list.indexOf(wipe) : 0, wi0 = wipe0 ? pl.list.indexOf(wipe0) : 0;
    const vis = pl.list.filter((e, i) => e.show <= t && (!wipe || (melt < 1 ? i >= wi0 && i < wi : !bare && i >= wi)) && e.it.kind !== 'notify' && e.it.kind !== 'block' && e.it.kind !== 'lyric' && e.it.kind !== 'login' && goneAt(e) < DUST);
    const blocked = pl.list.find(e => e.it.kind === 'block' && e.show <= t);
    const blocks = [], mk = (vis, i) => {
      const e = vis[i], prev = vis[i - 1], next = vis[i + 1];
      const same = (a, b) => a && b && !a.sys && !b.sys && a.p.id === b.p.id;
      const ee = Object.assign({}, e, { first: !same(prev, e), tail: !same(e, next) && !['circle', 'sticker'].includes(e.it.kind) });
      // сам блок (замеры текста) строим лениво — только для тех, что попадут на экран
      return { e: ee, b: null, gapTop: e.it.design === 'heart' && e.it.label === '-' ? 16 * u : prev && prev.it && prev.it.design === 'heart' ? 8 * u : same(prev, e) ? 3 * u : 9 * u };
    };
    for (let i = 0; i < vis.length; i++) blocks.push(mk(vis, i));
    const solo = P.chat.solo ? blocks.filter(r => r.e.it && (r.e.it.kind === 'nft' || r.e.it.kind === 'flag')).pop() : null; if (solo) blocks.splice(0, blocks.length, solo); // «одна карточка»: новая встаёт на место прошлой
    const blk = r => r.b || (r.b = block(ctx, r.e, env));
    if (act && (act.actKind === 'typing') && P.chat.dots === true) {
      const dp = act.p;
      blocks.push({ e: { me: false, p: dp, tail: true, first: true, dots: 1, show: act.start }, b: { w: 66 * u, h: 40 * u, draw(ctx, x, y) {
        bubble(ctx, x, y, 66 * u, 40 * u, 18 * u, false, true, u, dp.bubble || T.other);
        for (let i = 0; i < 3; i++) { const a = 0.35 + 0.65 * Math.max(0, Math.sin((t - act.start) * 7 - i * 0.9)); ctx.fillStyle = T.oTime; ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(x + 19 * u + i * 14 * u, y + 20 * u, 4 * u, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
      } }, gapTop: 9 * u });
    }
    const wt = wipe ? wipe.it : {}; EMPTYG = P.chat.emptyGift || ''; EMPTYT = wt.emptyText || P.chat.emptyText || ''; EMPTYH = wt.emptyTitle || ''; EMPTYN = wt.emptyNote || '';
    if (bare && wipe.it.dust && t - wipe.show < CRUMB && window.GIFTS) { // последний подарок старого чата остаётся на месте и рассыпается под плашкой
      const old = pl.list.slice(wi0, wi).filter(e => !['notify', 'block', 'lyric', 'login'].includes(e.it.kind) && goneAt(e) < 0); let y = inputTop - (+P.chat.padB || 10) * u;
      for (let i = old.length - 1; i >= 0 && y > S.y; i--) { const q = mk(old, i), b = block(ctx, q.e, env); y -= b.h; if (old[i].it.gift && old[i].it.kind === 'nft') { const c = document.createElement('canvas').getContext('2d'); c.setTransform(ctx.getTransform()); PICS = []; try { b.draw(c, b.center ? S.x + S.w / 2 - b.w / 2 : S.x + 14 * u, y); } finally { const p = PICS[0]; PICS = null; if (p) crumble(ctx, p, (t - wipe.show) / CRUMB); } break; } y -= q.gapTop; }
    }
    if (wipe) emptyFade(ctx, S, T, u, t - wipe.show, EMPTYN ? inputTop - 152 * u : (topY + inputTop) / 2 + 24 * u, bare ? melt : 1 - (t - first.show - 0.015) / WIPE_OUT);
    const flies = pl.list.filter(e => flyOn(P, e)), inT = e => flyOn(P, e) ? FLY.y : +e.it.slide || SL; // свои сообщения из поля встают быстрее карточек; it.slide — своя длительность у сообщения
    const avatarCol = group ? 40 * u : 0;
    const SL = P.chat.glide ? (+P.chat.slide >= 0.3 ? +P.chat.slide : 0.5) : +P.chat.slide || 0.42; let bottom = inputTop - (+P.chat.padB || 10) * u; // SL — за сколько секунд сообщение встаёт на место
    const last = blocks[blocks.length - 1]; if (solo) bottom = S.y + (S.h + blk(solo).h) / 2;
    if (last && !solo) {
      // сообщения подряд складываются: быстрая очередь едет плавно, без скачков
      if (P.chat.appear !== 'instant') for (let i = blocks.length - 1; i >= 0; i--) { const k = (P.chat.glide ? glide : ease)((t - blocks[i].e.show) / inT(blocks[i].e)); if (k >= 1) { if (flyOn(P, blocks[i].e) || t - blocks[i].e.show < 2) continue; break; } bottom += (1 - k) * (blk(blocks[i]).h + blocks[i].gapTop); }
    }
    let spd = 0, main = null; // насколько уехал чат за кадр
    if (P.chat.blur && !solo && P.chat.appear !== 'instant') for (let i = blocks.length - 1; i >= 0; i--) { const a = t - blocks[i].e.show; if (a >= Math.max(SL, 1) + 0.03) break; const d = inT(blocks[i].e), cv = P.chat.glide && P.chat.blur !== true ? glide : ease; if (first && blocks[i].e.it === first.it && flyOn(P, first)) continue; spd += (cv(a / d) - cv((a - 1 / 30) / d)) * (blk(blocks[i]).h + blocks[i].gapTop); }
    spd *= +P.chat.blur || 1; // blur числом — сила смаза, true — полный
    if (spd > (+P.chat.blur && P.chat.blur !== true ? 2 : 7) * u || melt < 1) { main = ctx; blurC = fitCanvas(blurC, W, H); ctx = blurC.getContext('2d'); blocks.forEach(r => { if (!r.e.dots) r.b = null; }); }
    ctx.save();
    const clipTop = hideUi ? S.y : topY + 6 * u * UK + 52 * u * UK + 6 * u;
    const haze = !hideUi && P.chat.topBlur !== false && !P.chat.chroma, clip0 = haze ? S.y : clipTop; let under = false, push = 0;
    if (!hideUi) { ctx.beginPath(); ctx.rect(S.x, clip0, S.w, P.chat.slide ? S.y + S.h - clip0 : inputTop - clip0 + 4 * u); ctx.clip(); }
    for (let i = blocks.length - 1; i >= 0; i--) {
      const e = blocks[i].e, b = blk(blocks[i]);
      const gone = e.it ? goneAt(e) : -1, keep = gone > 0 ? 1 - ease((gone - DUST * 0.45) / (DUST * 0.55)) : 1;
      const y = bottom - b.h * keep;
      if (y + b.h < S.y - 50 * u) break;
      if (y < clipTop + 30 * u) under = true;
      let x;
      if (b.center) x = S.x + S.w / 2 - b.w / 2;
      else if (e.me) x = S.x + S.w - 14 * u - b.w;
      else x = S.x + 14 * u + avatarCol;
      if (flyOn(P, e) && gone <= 0 && t - e.show < FLY.end) { // летит из поля: рисуется позже, поверх поля ввода
        const y1 = y - (1 - ease((t - e.show) / FLY.y)) * (b.h + blocks[i].gapTop); blocks[i].at = [x, y1, push]; push += (ease((t - e.show) / FLY.y) - ease((t - e.show - 1 / 60) / FLY.y)) * 60 * (b.h + blocks[i].gapTop);
        bottom = (first && e.it === first.it ? y1 : y) - blocks[i].gapTop; continue; // первое сообщение не толкает плашку с датой
      }
      const age = t - e.show, k = e.dots ? ease((t - e.show) / 0.2) : ease(age / 0.3);
      ctx.save();
      if (k < 1 && P.chat.appear === 'pop') {
        const ox = b.center ? x + b.w / 2 : e.me ? x + b.w : x, oy = y + b.h;
        const sc = 0.82 + 0.18 * back(Math.min(1, age / 0.3));
        ctx.globalAlpha = clamp(k * 1.4, 0, 1);
        ctx.translate(ox, oy); ctx.scale(sc, sc); ctx.translate(-ox, -oy);
      } else if (k < 1 && P.chat.appear === 'fade') ctx.globalAlpha = k;
      else if (age < inT(e) && !solo && !e.dots && !flyOn(P, e)) { const pr = clamp(age / inT(e), 0, 1); if (P.chat.glide) ctx.globalAlpha = glide(pr * (e.it && e.it.slide ? 3.2 : 1.7)); else { ctx.globalAlpha = Math.min(1, pr * 2.5); ctx.translate(0, 6 * u * (1 - pr)); } }
      if ((P.chat.dimPrev ?? capTop) && i < blocks.length - 1 && e.it && e.it.kind === 'nft' && blocks.slice(i + 1).some(q => q.e.it && q.e.it.kind === 'nft')) ctx.globalAlpha *= 1 - 0.8 * glide((t - blocks[i + 1].e.show) / SL); // под надписью сверху прошлая карточка бледнеет
      if (first && e.it === wipe.it) ctx.globalAlpha *= clamp((t - first.show - 0.04) / 0.07, 0, 1);
      if (!hideUi && !haze) { const vis = (y + b.h - clipTop) / b.h, fm = b.h > 140 * u ? clamp((y + b.h - clipTop - 40 * u) / (50 * u), 0, 1) : clamp((vis - 0.62) / 0.33, 0, 1); if (fm < 1) ctx.globalAlpha *= fm * fm; if (fm <= 0) { ctx.restore(); bottom = y - blocks[i].gapTop * keep; continue; } }
      if (opt.sel && e.it && e.it.id === opt.sel && opt.showSel) { ctx.save(); ctx.strokeStyle = 'rgba(255,90,54,0.95)'; ctx.lineWidth = 3 * u; ctx.setLineDash([8 * u, 6 * u]); rr(ctx, x - 5 * u, y - 5 * u, b.w + 10 * u, b.h + 10 * u, 20 * u); ctx.stroke(); ctx.restore(); }
      if (gone > 0) dust(ctx, b, x, y, gone / DUST, u, hash(e.it.id), e.me ? T.me : T.other); else b.draw(ctx, x, y);
      if (group && !e.me && e.tail && !b.center && e.p) avatar(ctx, e.p, S.x + 14 * u + 16 * u, y + b.h - 16 * u, 16 * u, M);
      ctx.restore();
      bottom = y - blocks[i].gapTop * keep;
    }
    ctx.restore();
    if (main && melt < 1) { ctx = main; main = null; ctx.save(); ctx.globalAlpha = 1 - melt; ctx.drawImage(blurC, 0, 0); ctx.restore(); }
    if (main) { // размытие вдоль движения: каждый проход складывает две копии со сдвигом, пять проходов дают 32 копии
      const w = W >> 1, h = H >> 1; let len = Math.min(spd, 70 * u) * 0.45, a = blurD = fitCanvas(blurD, w, h), b = blurE = fitCanvas(blurE, w, h); a.getContext('2d').drawImage(blurC, 0, 0, w, h);
      for (let i = 0; i < 5; i++) { len /= 2; const g = b.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h); g.globalAlpha = 0.5; g.globalCompositeOperation = 'lighter'; g.drawImage(a, 0, -len / 2); g.drawImage(a, 0, len / 2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; [a, b] = [b, a]; }
      ctx = main; ctx.save(); ctx.beginPath(); ctx.rect(S.x, S.y, S.w, P.chat.slide ? S.h : inputTop - S.y + 4 * u); ctx.clip(); ctx.drawImage(a, 0, 0, W, H); ctx.restore();
    }

    if (P.chat.snow && P.chat.snow !== 'dark') snowfall(ctx, S, t, u);
    if (haze && under) veil(ctx, S, T, P, M, u, clipTop + 30 * u);
    if (S.wall && under) { // старая карточка тает у верхней полосы, а не обрезается по линейке
      const fw = Math.ceil(S.w), fh = Math.ceil(46 * u), wk = wallKey(S.wall, T, P, M), paintF = c => { c.save(); c.translate(-S.x, -S.y); c.beginPath(); c.rect(S.x, S.y, fw, fh); c.clip(); wallCached(c, S.wall, T, P, M); if (icy) icy(c, S.wall, t); c.restore(); c.globalCompositeOperation = 'destination-in'; const g = c.createLinearGradient(0, 0, 0, fh); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, fw, fh); c.globalCompositeOperation = 'source-over'; };
      if (icy) { iceF = fitCanvas(iceF, fw, fh); paintF(iceF.getContext('2d')); ctx.drawImage(iceF, S.x, S.y); } // отсвет идёт и по этой полоске, поэтому без кэша
      else if (wk !== null) ctx.drawImage(layer('fadeTop', [wk, fw, fh, S.y].join('|'), fw, fh, paintF), S.x, S.y);
    }

    // шапка, ввод
    if (!hideUi) {
      // статус-бар + шапка и поле ввода — из кэша; перерисовываются, только когда меняется их содержимое
      const actText = act && act.actText && !act.me ? act.actText : '';
      const live = !!P.chat.statusFx && !group, statuses = live ? [...statusList(pl, group), ...new Set(pl.list.map(e => e.it.status).filter(Boolean))] : statusList(pl, group), av = headPerson && headPerson.avatar && M(headPerson.avatar);
      let hs = null; if (!live) for (const e of pl.list) if (e.it.status && e.show <= t) hs = e.it.status; const HP = hs ? Object.assign({}, P, { chat: Object.assign({}, P.chat, { status: hs }) }) : P;
      const base = [W, H, S.x, S.y, S.w, S.h, u, JSON.stringify(P.chat), hs, JSON.stringify(P.people)].join('|');
      const x0 = Math.floor(S.x), x1 = Math.ceil(S.x + S.w);
      const ty0 = Math.floor(S.y), ty1 = Math.ceil(Math.min(S.y + S.h, topY + 58 * u * UK + 40 * u));
      ctx.drawImage(layer('top', base + '|' + (live ? 'live' : actText) + '|' + (act && !live ? act.p.id : '') + '|' + (av ? 1 : 0) + '|' + statuses.join('\n'), x1 - x0, ty1 - ty0, c => {
        c.translate(-x0, -ty0);
        if (P.chat.statusBar !== false) statusBar(c, P, S, u, T);
        header(c, HP, S, u, T, { headPerson, group, actor: act && act.p, M, statuses, live }, topY, live ? '' : actText);
      }), x0, ty0);
      if (live) { const K = uiK(P); statusLive(ctx, P, S, u, T, pl, topY + 6 * u * K, 52 * u * K, t); }
      else if (/…$/.test(actText)) { const K = uiK(P); typingDots(ctx, P, S, u, T, group && act.p ? act.p.name + ' ' + actText : actText, topY + 6 * u * K, 52 * u * K, t); }
      const iy0 = Math.floor(inputTop - 30 * u), iy1 = Math.ceil(S.y + S.h);
      const fly = blocked ? null : flyState(P, flies, t);
      if (blocked) blockBar(ctx, P, S, u, T, ease((t - blocked.show) / 0.35), blocked.it.text || 'Разблокировать');
      else if (fly) flyInput(ctx, P, S, u, T, fly);
      else ctx.drawImage(layer('input', base + '|' + EN + (typed !== null), x1 - x0, iy1 - iy0, c => { c.translate(-x0, -iy0); inputBar(c, P, S, u, T, typed, 'bg'); }), x0, iy0);
      if (typed !== null && !blocked && !fly) inputBar(ctx, P, S, u, T, typed, 'text');
      if (!blocked) pasteTip(ctx, P, S, u, T, flies, t);
      if (P.chat.caret && (typed === null || fly) && !(fly && fly.text !== null) && !blocked && (t % 1.06 < 0.6 || flies.some(e => t >= e.show && t < e.show + 0.7))) { const h = 50 * u * UK, cy = S.y + S.h - (P.chat.statusBar !== false ? 30 : 14) * u * UK - h / 2; ctx.fillStyle = '#2f8cf2'; ctx.fillRect(S.x + 12 * u + h + 21.5 * u, cy - 9.5 * u, 1.7 * u, 19 * u); }
      if (!blocked) for (const e of flies) { // пузыри в полёте; до отрыва по полю едет только текст
        const a = t - e.show; if (a < -FLY.lead || a >= FLY.end || (wipe && e.show <= wipe.show)) continue;
        const r = blocks.find(r => r.at && r.e.it === e.it); if (!r && a >= 0) continue;
        const ee = r ? r.e : Object.assign({}, e, { first: false, tail: true }), make = c => block(c, ee, env), b = r ? null : make(ctx);
        flyBubble(ctx, P, S, u, make, r ? r.at[0] : S.x + S.w - 14 * u - b.w, r ? r.at[1] : inputTop - 10 * u - b.h, a, r ? r.at[2] : 0);
      }
      const mark = (P.chat.staged || '').trim();
      if (mark) {
        ctx.font = font(9.5 * u, 600); const mw = ctx.measureText(mark).width + 14 * u, mx = S.x + 12 * u, my = clipTop + 1 * u;
        ctx.fillStyle = T.pill; rr(ctx, mx, my, mw, 16 * u, 8 * u); ctx.fill();
        ctx.fillStyle = T.pillInk; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(mark, mx + 7 * u, my + 8.4 * u); ctx.textBaseline = 'alphabetic';
      }
    }

    // эффекты
    for (const e of pl.list) {
      const a = t - e.show, fx = e.it.fx;
      if (e.actKind === 'box') giftReveal(ctx, S, e, t, u);
      if ((e.it.kind === 'flag' || e.it.kind === 'nft') && e.it.confetti !== false && !behind(e, P)) {
        const draw = c => boom(c, S, t - e.reveal, e, P, u), wipeAt = pl.list.reduce((m, w) => w.it.wipe && w.it.kind === 'date' && w.show > e.show ? Math.min(m, w.show) : m, 1e9);
        const left = Math.min(+e.it.confLen > 0 ? e.reveal + +e.it.confLen : 1e9, wipeAt) - t; // к очистке чата конфетти уже нет; it.confLen — сколько секунд оно идёт
        if (left >= 0.1) draw(ctx); else if (left > 0 && t >= e.reveal) { blurC = fitCanvas(blurC, W, H); draw(blurC.getContext('2d')); ctx.save(); ctx.globalAlpha = left / 0.1; ctx.drawImage(blurC, 0, 0); ctx.restore(); }
      }
      if (fx === 'confetti' && a >= 0) jets(ctx, S, a, hash(e.it.id) + 5, u);
      if (fx === 'hearts' && a >= 0) hearts(ctx, S, a, hash(e.it.id), u);
      if (window.WIDGETS && WIDGETS.FX[fx]) WIDGETS.fx(ctx, S, a, hash(e.it.id), u, fx);
      if (fx === 'laugh' && a >= 0) laughs(ctx, S, a, hash(e.it.id), u);
      if (fx === 'gifts' && a >= 0) giftRain(ctx, S, a, hash(e.it.id), u);
      if (fx === 'flash' && a >= 0 && a < 0.45) { ctx.fillStyle = 'rgba(255,255,255,' + (0.9 * (1 - a / 0.45)) + ')'; ctx.fillRect(S.x, S.y, S.w, S.h); }
    }

    for (const e of pl.list) if (e.win) giftWin(ctx, S, e, env); else if (e.actKind === 'pass') passWin(ctx, S, e, env);

    if (P.over && P.over.id) overlay(ctx, P, S, M, t, u);

    // уведомления сверху
    for (const e of pl.list) if (e.it.kind === 'notify') banner(ctx, P, S, u, T, e, t, M);

    // футаж со строчкой: закрывает чат целиком; последний держится до конца ролика
    for (let i = pl.list.length - 1; i >= 0; i--) { const e = pl.list[i]; if (e.it.kind !== 'lyric' || e.show > t) continue; if (t < e.show + e.len || i === pl.list.length - 1) lyric(ctx, S, e, t, M, i); break; }

    login(ctx, S, P, pl, t, M);

    // текст поверх и затемнение в конце
    if (capTop) {
      const px = 23.5 * u, f = font(px, 800), LS = boldLines(ctx, P.chat.caption, S.w - 44 * u, px, 800); let q = LS; for (let m = S.w - 50 * u; q.length > 1 && m > S.w * 0.4; m -= 6 * u) { const z = boldLines(ctx, P.chat.caption, m, px, 800); if (z.length > LS.length) break; q = z; }
      const y0 = S.y + (P.chat.hideUi ? 34 : 86) * u; ctx.save(); ctx.font = f; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = px * 0.24; ctx.strokeStyle = 'rgba(8,14,22,0.92)';
      q.forEach((l, i) => { const s = l.l.map(k => k.k).join(' ').replace(/ ([.,!?:;)»]+)(?= |$)/g, '$1'), y = y0 + i * px * 1.2; ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 8 * u; ctx.strokeText(s, S.x + S.w / 2, y); ctx.restore(); ctx.fillStyle = '#fff'; ctx.fillText(s, S.x + S.w / 2, y); }); ctx.restore();
    } else if (P.chat.caption && !L.bands && !L.side) {
      ctx.font = font(24 * u, 800); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const cy = S.y + S.h * 0.22;
      ctx.lineWidth = 6 * u; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.lineJoin = 'round';
      ctx.strokeText(P.chat.caption, S.x + S.w / 2, cy); ctx.fillStyle = '#fff'; ctx.fillText(P.chat.caption, S.x + S.w / 2, cy); ctx.textBaseline = 'alphabetic';
    }
    ctx.restore();
    if (L.bands) {
      // подписи на полосах: как обычный текст в TikTok — белый, без обводки, с лёгкой тенью
      const cu = W / 390, band = (txt, cy, room) => {
        if (!txt) return;
        let fs = clamp(+P.chat.capSize || 21, 14, 30) * cu; const f = () => font(fs, 700);
        let lines = wrap(ctx, txt, W - 44 * cu, f());
        while (lines.length * fs * 1.22 > room * 0.86 && fs > 12 * cu) { fs *= 0.92; lines = wrap(ctx, txt, W - 44 * cu, f()); }
        // ровные строки: сужаем ширину, пока число строк не меняется (без «висящего» слова)
        if (lines.length > 1) { const n = lines.length; let mw = W - 44 * cu; while (mw > W * 0.35) { const t2 = wrap(ctx, txt, mw - 8 * cu, f()); if (t2.length > n) break; mw -= 8 * cu; lines = t2; } }
        lines = lines.slice(0, 3);
        ctx.save(); ctx.font = f(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const dark = S.wall && P.chat.theme === 'paper'; ctx.fillStyle = dark ? '#15171c' : '#fff';
        ctx.shadowColor = dark ? 'rgba(0,0,0,0)' : S.wall ? 'rgba(20,14,60,0.75)' : 'rgba(0,0,0,0.45)'; ctx.shadowBlur = (S.wall ? 9 : 3) * cu; ctx.shadowOffsetY = 1 * cu;
        lines.forEach((ln, i) => { for (let k = S.wall && !dark ? 2 : 1; k--;) ctx.fillText(ln.segs.map(g => g.s).join(''), W / 2, cy + (i - (lines.length - 1) / 2) * fs * 1.22); });
        ctx.restore();
      };
      band(P.chat.caption, S.y / 2, S.y);
      band(P.chat.caption2, S.y + S.h + (H - S.y - S.h) / 2, H - S.y - S.h);
    }
    if (P.chat.caption && L.side) {
      const cu = H / 693, mw = S.x - 80 * cu, lines = wrap(ctx, P.chat.caption, mw, font(30 * cu, 800)).slice(0, 4);
      ctx.font = font(30 * cu, 800); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff';
      lines.forEach((ln, i) => ctx.fillText(ln.segs.map(g => g.s).join(''), S.x / 2, H / 2 + (i - (lines.length - 1) / 2) * 38 * cu)); ctx.textBaseline = 'alphabetic';
    }
    if (P.chat.mark) markOn(ctx, P.chat.mark, S, t, u, clamp(+P.chat.markA || 0.3, 0.08, 0.8));
    const endT = pl.end ?? pl.total, oc = P.chat.outro && P.chat.outro.on;
    if (P.chat.fadeOut !== false || oc) { const a = t - (endT - 0.6); if (a > 0) { ctx.fillStyle = 'rgba(0,0,0,' + clamp(a / 0.6, 0, 1) + ')'; ctx.fillRect(0, 0, W, H); } }
    if (oc && t > endT) outro(ctx, P, W, H, t - endT, pl.total - endT, M);
    return { S, u, L };
  }

  // знак автора: ник плавно гуляет по кадру, обрезать его нельзя. Виден на любом фоне: белые буквы с тонкой тёмной обводкой
  function markOn(ctx, text, S, t, u, al) {
    ctx.save(); ctx.font = font(19 * u, 700); const w = ctx.measureText(text).width, x = S.x + S.w / 2 + Math.sin(t * 0.33 + 0.8) * Math.max(0, S.w / 2 - w / 2 - 16 * u), y = S.y + S.h * (0.47 + 0.27 * Math.sin(t * 0.21 + 2.2));
    ctx.globalAlpha = al; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = 3 * u; ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.strokeText(text, x, y); ctx.fillStyle = '#fff'; ctx.fillText(text, x, y); ctx.restore();
  }

  /* Концовка: аватар канала и строка поиска, в которой набирается ник */
  function outro(ctx, P, W, H, a, len, M) {
    const u = Math.min(W / 390, H / 693), o = P.chat.outro, T = theme(P);
    const nick = o.text || P.chat.title || '@covesms', acc = o.color || T.accent || '#4f9bff';
    const head = P.people.find(p => p.id === P.chat.head) || P.people.find(p => !p.me);
    const fin = clamp((len - a) / 0.5, 0, 1), ap = ease(a / 0.6);
    ctx.save(); ctx.globalAlpha = fin;
    // фон концовки — большой градиент на весь кадр, рисуем один раз
    ctx.drawImage(layer('outro', [W, H, acc].join('|'), W, H, ctx => {
      const bg = ctx.createRadialGradient(W / 2, H * 0.42, 10, W / 2, H * 0.45, H * 0.7);
      bg.addColorStop(0, shade(acc, -55)); bg.addColorStop(1, '#05070d');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    }), 0, 0);
    const r0 = rnd(77); ctx.fillStyle = '#fff';
    for (let i = 0; i < 40; i++) { const x = r0() * W, y = r0() * H, ph = r0() * 6; ctx.globalAlpha = fin * (0.15 + 0.25 * Math.max(0, Math.sin(a * 2 + ph))); sparkle(ctx, x, y, (2 + r0() * 4) * u); }
    ctx.globalAlpha = fin;
    const cy = H * 0.4;
    // аватар
    if (head) {
      ctx.save(); ctx.translate(W / 2, cy - 60 * u + (1 - ap) * 30 * u); ctx.globalAlpha = fin * ap;
      const ring = ctx.createLinearGradient(-50 * u, -50 * u, 50 * u, 50 * u); ring.addColorStop(0, acc); ring.addColorStop(1, shade(acc, 60));
      ctx.fillStyle = ring; ctx.beginPath(); ctx.arc(0, 0, 50 * u, 0, 7); ctx.fill();
      avatar(ctx, head, 0, 0, 45 * u, M);
      ctx.restore();
    }
    if (o.title !== '-') { ctx.globalAlpha = fin * clamp((a - 0.2) / 0.4, 0, 1); ctx.font = font(22 * u, 800); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(o.title || 'Найди в поиске', W / 2, cy + 22 * u); }
    // строка поиска
    const sw = 270 * u, sh = 50 * u, sx = W / 2 - sw / 2, sy = cy + 46 * u, sp = ease((a - 0.35) / 0.5);
    ctx.globalAlpha = fin * sp;
    ctx.save(); ctx.translate(W / 2, sy + sh / 2); ctx.scale(0.9 + 0.1 * sp, 0.9 + 0.1 * sp); ctx.translate(-W / 2, -(sy + sh / 2));
    const bd = ctx.createLinearGradient(sx, 0, sx + sw, 0); bd.addColorStop(0, acc); bd.addColorStop(1, shade(acc, 70));
    ctx.fillStyle = bd; rr(ctx, sx - 3 * u, sy - 3 * u, sw + 6 * u, sh + 6 * u, (sh + 6 * u) / 2); ctx.fill();
    ctx.fillStyle = '#fff'; rr(ctx, sx, sy, sw, sh, sh / 2); ctx.fill();
    icon(ctx, 'search', sx + 28 * u, sy + sh / 2, 20 * u, '#222');
    const shown = [...nick].slice(0, Math.floor(clamp((a - 0.8) * 14, 0, 99))).join('');
    ctx.font = font(18 * u, 600); ctx.fillStyle = '#111'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(shown, sx + 48 * u, sy + sh / 2 + 1);
    if (Math.floor(a * 2.2) % 2 === 0) { const cw = ctx.measureText(shown).width; ctx.fillStyle = acc; ctx.fillRect(sx + 50 * u + cw, sy + sh * 0.27, 2.2 * u, sh * 0.46); }
    ctx.textBaseline = 'alphabetic';
    ctx.restore();
    ctx.restore();
  }

  window.CHAT = { LOGIN, themeOf, overRect, numArt: (c, cc, s, t) => bowHeart(c, cc, s, 9, t || 0, true), MOVES: Object.fromEntries(Object.entries(NUMD).filter(x => x[1].moves).map(([k, d]) => [k, Object.entries(d.moves).map(([m, v]) => [m, v.name])])), SCENES, NUM_PATS, DESIGNS, nftThumb, BACKS, THEMES, FORMATS, ZOOMS, PATS, plan, render, preview, fmtDur, hash, theme };
})();
