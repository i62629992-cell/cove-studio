import { startPreview } from './preview.js';

const { call, on, filePath } = window.cove;
const $ = (s, r = document) => r.querySelector(s);

function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style') for (const [p, x] of Object.entries(v)) el.style.setProperty(p, x);
    else if (k in el && !k.startsWith('aria') && k !== 'list') el[k] = v;
    else el.setAttribute(k, v);
  }
  el.append(...kids.flat().filter((x) => x != null && x !== false));
  return el;
}
const ICONS = {
  home: 'M3 10.5 12 3l9 7.5M5.5 9v11h13V9', visuals: 'M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z', mods: 'M12 3 4 7.2v9.6L12 21l8-4.2V7.2zM4 7.2l8 4.3 8-4.3M12 11.5V21',
  clock: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M12 7.5V12l3 2', gpu: 'M3 6h16v11H3zM19 9h2v5h-2M3 17v3M7 17v2h6v-2M11 8.7a2.8 2.8 0 1 0 0 5.6a2.8 2.8 0 0 0 0-5.6',
  settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5', log: 'M5 4h14v16H5zM8.5 9h7M8.5 13h7M8.5 17h4', go: 'M4 2.5 8 6 4 9.5', x: 'M2 2l6 6M8 2 2 8', plus: 'M8 3v10M3 8h10'
};
function icon(name, box = 24) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', `0 0 ${box} ${box}`); s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(s.namespaceURI, 'path'); p.setAttribute('d', ICONS[name]); s.append(p);
  return s;
}

const S = await call('state');
let page = 'home';
let cat = S.schema.categories[0].id;
let progress = null;
let openMod = null;
const PAGES = [['home', 'Главная'], ['visuals', 'Визуалы'], ['mods', 'Моды'], ['settings', 'Настройки'], ['log', 'Журнал']];

function toast(text, kind = '', actions = []) {
  const el = h('div', { className: `toast ${kind}` }, text, actions.length > 0 && h('div', { className: 'acts' }, actions.map(([t, f]) => h('button', { className: 'btn', type: 'button', onclick: () => { el.remove(); f(); } }, t))));
  $('#toasts').append(el);
  while ($('#toasts').childElementCount > 3) $('#toasts').firstElementChild.remove();
  setTimeout(() => el.remove(), actions.length ? 15000 : 6000);
}
const guard = (fn) => async (...a) => { try { return await fn(...a); } catch (e) { toast(e.message, 'bad'); } };

function applyTheme() {
  const { accent, accent2 } = S.visuals.theme;
  const st = document.documentElement.style;
  st.setProperty('--accent', accent); st.setProperty('--accent2', accent2);
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(accent.slice(i, i + 2), 16));
  st.setProperty('--on', r * 0.3 + g * 0.59 + b * 0.11 > 105 ? '#04102b' : '#ffffff');
  $('#sky').style.backgroundImage = `url(img/sky-${S.visuals.modules.sky.style}.jpg)`;
}

// ---------- сохранение ----------
let saveT = null;
let edits = 0;
let saved = 0; // сколько правок уже дошло до файла
function visualsChanged() {
  applyTheme();
  preview?.redraw();
  edits++;
  clearTimeout(saveT);
  saveT = setTimeout(guard(async () => { const n = edits; await call('saveVisuals', S.visuals); saved = n; }), 250);
}
/** Настройки меняют и в игре, а время игры растёт само, поэтому перечитываем их, когда вы возвращаетесь в лаунчер. */
async function refresh() {
  if (edits !== saved) return;
  const f = await call('fresh').catch(() => null);
  if (!f || edits !== saved) return;
  const changed = JSON.stringify(f.visuals) !== JSON.stringify(S.visuals);
  S.playtime = f.playtime;
  if (changed) { S.visuals = f.visuals; applyTheme(); }
  if (page === 'home') $('.stats')?.replaceWith(stats());
  else if (page === 'visuals' && changed) go('visuals');
}
const saveSettings = guard(async (patch) => { S.settings = await call('saveSettings', patch); });

// ---------- элементы ----------
function sw(checked, label, fn, disabled) {
  const b = h('button', { className: 'sw', type: 'button', role: 'switch', 'aria-checked': String(checked), 'aria-label': label, disabled });
  b.addEventListener('click', async () => {
    const v = b.getAttribute('aria-checked') !== 'true';
    b.setAttribute('aria-checked', String(v));
    if ((await fn(v)) === false) b.setAttribute('aria-checked', String(!v));
  });
  return b;
}
function slider({ min, max, step, value, label, fmt = (v) => v, fn }) {
  const out = h('span', { className: 'val' }, String(fmt(value)));
  const i = h('input', { type: 'range', min, max, step, 'aria-label': label });
  i.value = value;
  const paint = () => i.style.setProperty('--p', `${((i.value - min) / (max - min)) * 100}%`);
  paint();
  i.addEventListener('input', () => { out.textContent = fmt(Number(i.value)); paint(); fn(Number(i.value)); });
  return h('div', { className: 'sl' }, i, out);
}
function select(options, value, label, fn) {
  const s = h('select', { 'aria-label': label, onchange: () => fn(s.value) }, options.map(([v, t]) => h('option', { value: v }, t)));
  s.value = value;
  return s;
}
function colors(value, label, fn) {
  const box = h('div', { className: 'cols', role: 'group', 'aria-label': label });
  const paint = () => {
    const custom = value.startsWith('#');
    const input = h('input', { type: 'color', 'aria-label': `${label}: свой цвет` });
    input.value = custom ? value.toLowerCase() : '#ffffff';
    input.addEventListener('input', () => { value = input.value.toUpperCase(); pick.style.background = value; for (const d of box.children) d.setAttribute('aria-pressed', String(d === pick)); fn(value); });
    const pick = h('span', { className: `dot${custom ? '' : ' any'}`, title: 'Свой цвет', 'aria-pressed': String(custom), style: custom ? { background: value } : {} }, input);
    const t = (id, name, v) => h('button', { className: 'dot', type: 'button', title: name, 'aria-label': `${label}: ${name}`, 'aria-pressed': String(value === id), style: { background: `var(${v})` }, onclick: () => { value = id; fn(id); paint(); } });
    box.replaceChildren(t('theme', 'основной цвет темы', '--accent'), t('theme2', 'второй цвет темы', '--accent2'), pick);
  };
  paint();
  return box;
}

// ---------- главная ----------
const mb = (n) => (n / 1048576).toFixed(n < 104857600 ? 1 : 0).replace('.', ',');
function paintPlay() {
  const b = $('#play');
  if (!b) return;
  const cancel = $('#cancel');
  const under = $('#under');
  const p = progress;
  b.className = S.game ? 'run' : S.busy ? 'work' : '';
  b.disabled = false;
  $('i', b).style.width = S.busy && p?.total ? `${Math.min(100, (p.done / p.total) * 100)}%` : '0';
  $('span', b).textContent = S.game ? 'Закрыть игру' : S.busy ? p?.stage || 'Готовлю' : 'Играть';
  cancel.hidden = !S.busy;
  under.textContent = S.busy && p?.total
    ? (p.unit === 'bytes' ? `${mb(p.done)} из ${mb(p.total)} МБ` : `${p.done} из ${p.total}`)
    : S.game ? 'Игра запущена' : S.account ? 'Запуск сразу в игру' : 'Запуск через официальный лаунчер';
}
const play = guard(async (server) => {
  if (S.game) return call('stop');
  if (S.busy) return;
  const r = await call('play', server ?? null);
  if (r?.noOfficial) {
    toast('Моды установлены, но официального лаунчера Minecraft на компьютере нет. Установите его, запустите один раз и нажмите «Играть» снова.', 'warn', [['Скачать', () => call('openDownload')]]);
  } else if (r?.official) {
    toast(r.opened ? 'Профиль «Cove 1.21.11» готов. В официальном лаунчере нажмите «Играть». Если он уже был открыт, перезапустите его.' : 'Профиль «Cove 1.21.11» готов. Откройте официальный лаунчер и выберите его.');
    S.installed = (await call('state')).installed;
  }
});

function serversRow() {
  const row = h('div', { className: 'servers' });
  const paint = () => {
    const add = h('div', { className: 'chip' });
    const showAdd = () => add.replaceChildren(h('button', { type: 'button', onclick: edit }, S.settings.servers.length ? 'Добавить сервер' : 'Добавить сервер для быстрого входа'));
    const edit = () => {
      const i = h('input', { type: 'text', placeholder: 'play.server.ru', 'aria-label': 'Адрес сервера', spellcheck: false });
      const ok = guard(async () => {
        const v = i.value.trim();
        if (!v) return showAdd();
        const servers = [...new Set([...S.settings.servers, v])];
        S.settings = await call('saveSettings', { servers });
        paint();
      });
      i.addEventListener('keydown', (e) => { if (e.key === 'Enter') ok(); if (e.key === 'Escape') showAdd(); });
      add.replaceChildren(i, h('button', { type: 'button', onclick: ok }, 'Сохранить'));
      i.focus();
    };
    showAdd();
    row.replaceChildren(...S.settings.servers.map((s) => h('div', { className: 'chip' },
      h('button', { type: 'button', title: S.account ? 'Запустить и сразу зайти на сервер' : 'Быстрый вход работает после входа в аккаунт', onclick: () => (S.account ? play(s) : accountDialog()) }, s),
      h('button', { type: 'button', className: 'del', 'aria-label': `Убрать ${s}`, onclick: async () => { await saveSettings({ servers: S.settings.servers.filter((x) => x !== s) }); paint(); } }, icon('x', 10)))), add);
  };
  paint();
  return row;
}

const hours = (sec) => {
  const m = Math.floor(sec / 60);
  return m < 60 ? [`${m}`, 'мин'] : m < 6000 && m % 60 ? [`${Math.floor(m / 60)}`, 'ч', `${m % 60}`, 'мин'] : [`${Math.floor(m / 60)}`, 'ч'];
};
function stats() {
  const cell = (name, sec) => h('div', {}, h('small', {}, name), h('b', {}, hours(sec).map((x, i) => (i % 2 ? h('i', {}, x) : x))));
  const p = S.playtime;
  const gpu = S.gpus[0];
  return h('div', { className: 'stats card' },
    h('div', { className: 'time' }, icon('clock'), cell('Сегодня', p.today), cell('За неделю', p.week), cell('Всего в игре', p.total)),
    gpu && h('div', { className: 'gpu' }, icon('gpu'), h('div', {}, h('small', {}, S.settings.discreteGpu || S.gpus.length < 2 ? 'Игра пойдёт на видеокарте' : 'Видеокарту выбирает Windows'), h('b', {}, gpu.replace(/ Laptop GPU$/, '')))));
}

function home() {
  const back = (p) => (p.on.includes('sky') ? `url(img/sky-${p.values['sky.style'] || 'night'}-s.jpg)` : 'linear-gradient(180deg,#6f9ff5,#b9d4ff 62%,#5b8a4c 62%,#41693a)');
  return h('div', { className: 'home' },
    h('div', { className: 'hero' },
      h('div', {}, h('h1', {}, 'Визуалы для ПвП'), h('p', {}, `Minecraft ${S.version}, Fabric${S.loader ? ` ${S.loader}` : ''}. В игре меню открывает правый Shift.`)),
      h('div', { className: 'playbox' },
        h('button', { id: 'play', type: 'button', onclick: () => play() }, h('i'), h('span')),
        h('div', { className: 'under' }, h('span', { id: 'under' }), h('button', { id: 'cancel', type: 'button', onclick: () => call('cancel') }, 'Отмена')))),
    stats(),
    h('div', { className: 'presets' }, S.schema.presets.map((p) => h('button', {
      className: 'preset', type: 'button', style: { 'background-image': back(p) },
      onclick: guard(async () => { S.visuals = await call('preset', p.id); applyTheme(); toast(`Набор «${p.name}» включён.`); })
    }, h('b', {}, p.name), h('small', {}, p.desc)))),
    serversRow());
}

// ---------- визуалы ----------
let preview = null;
function moduleCard(m) {
  const cfg = S.visuals.modules[m.id];
  const card = h('div', { className: 'mod' });
  const control = (s) => {
    const set = (v) => { cfg[s.id] = v; visualsChanged(); };
    if (s.type === 'bool') return sw(cfg[s.id], s.name, set);
    if (m.id === 'sky' && s.id === 'style') return h('div', { className: 'skies', role: 'group', 'aria-label': s.name }, s.options.map(([id, name]) => {
      const b = h('button', { type: 'button', 'aria-pressed': String(cfg.style === id), style: { 'background-image': `url(img/sky-${id}-s.jpg)` }, onclick: () => { for (const x of b.parentNode.children) x.setAttribute('aria-pressed', String(x === b)); set(id); } }, name);
      return b;
    }));
    if (s.type === 'enum' && s.options.length <= 4 && s.options.reduce((n, o) => n + o[1].length, 0) < 34) return h('div', { className: 'seg mini', role: 'group', 'aria-label': s.name }, s.options.map(([id, name]) => {
      const b = h('button', { type: 'button', 'aria-pressed': String(cfg[s.id] === id), onclick: () => { for (const x of b.parentNode.children) x.setAttribute('aria-pressed', String(x === b)); set(id); } }, name);
      return b;
    }));
    if (s.type === 'enum') return select(s.options, cfg[s.id], s.name, set);
    if (s.type === 'color') return colors(cfg[s.id], s.name, set);
    return slider({ ...s, value: cfg[s.id], label: s.name, fmt: (v) => String(Math.round(v * 100) / 100).replace('.', ','), fn: set });
  };
  const paint = () => {
    const opened = openMod === m.id && m.settings.length > 0;
    card.className = `mod${cfg.on ? ' on' : ''}${opened ? ' open' : ''}`;
    const text = [h('b', {}, m.name, m.settings.length > 0 && icon('go', 12)), h('small', {}, m.desc)];
    card.replaceChildren(h('div', { className: 'mhead' },
      m.settings.length ? h('button', { className: 'mtext', type: 'button', 'aria-expanded': String(opened), onclick: () => { const prev = openMod; openMod = opened ? null : m.id; paint(); if (prev && prev !== m.id) cards.get(prev)?.(); $('.mtext', card).focus(); } }, text) : h('div', { className: 'mtext' }, text),
      sw(cfg.on, m.name, (v) => { cfg.on = v; card.classList.toggle('on', v); visualsChanged(); })),
    opened ? h('div', { className: 'mset' }, m.settings.map((s) => h('div', { className: 'row' }, h('span', { className: 'lb' }, s.name), control(s)))) : '');
  };
  cards.set(m.id, paint);
  paint();
  return card;
}
const cards = new Map();
function visuals() {
  const list = h('div', { className: 'list' });
  const seg = h('div', { className: 'seg', role: 'tablist' });
  const paint = () => {
    cards.clear();
    seg.replaceChildren(...S.schema.categories.map((c) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(c.id === cat), onclick: () => { cat = c.id; paint(); list.scrollTop = 0; } }, c.name)));
    list.replaceChildren(...S.schema.modules.filter((m) => m.cat === cat).map(moduleCard));
  };
  paint();
  const themes = h('div', { className: 'themes' });
  const paintThemes = () => themes.replaceChildren(...S.schema.themes.map((t) => h('button', {
    className: 'theme', type: 'button', 'aria-pressed': String(t.accent === S.visuals.theme.accent && t.accent2 === S.visuals.theme.accent2),
    onclick: () => { S.visuals.theme = { accent: t.accent, accent2: t.accent2 }; visualsChanged(); paintThemes(); }
  }, h('i', { style: { background: `linear-gradient(135deg,${t.accent2},${t.accent} 60%)` } }), t.name)));
  paintThemes();
  const canvas = h('canvas', { id: 'prev', role: 'img', 'aria-label': 'Превью включённых визуалов' });
  const el = h('div', { className: 'vis' }, h('div', { className: 'vleft' }, seg, list),
    h('div', { className: 'vright' }, canvas, h('div', { className: 'card box' }, h('h3', {}, 'Цвет темы'), themes),
      h('p', { className: 'small muted' }, 'В игре те же настройки открывает правый Shift. Там же можно передвинуть элементы экрана и назначить клавиши.')));
  queueMicrotask(() => requestAnimationFrame(() => { preview = startPreview(canvas, () => S.visuals); }));
  return el;
}

// ---------- моды ----------
function mods() {
  const mine = h('div', { className: 'stack' });
  const paintMine = (items) => mine.replaceChildren(
    ...items.map((m) => h('div', { className: 'mhead' }, h('div', { className: 'mtext' }, h('b', {}, m.name)),
      h('button', { className: 'btn', type: 'button', onclick: guard(async () => { paintMine(await call('removeMod', m.file)); toast('Мод в корзине.'); }) }, 'Удалить'),
      sw(m.on, m.name, guard(async () => paintMine(await call('toggleMod', m.file)))))),
    h('div', { className: 'drop' }, 'Перетащите сюда .jar для Fabric 1.21.11'));
  const refresh = guard(async () => paintMine(await call('userMods')));
  const added = (r) => { if (r) { paintMine(r.mods); toast(r.added.length ? `Добавлено: ${r.added.join(', ')}` : 'Нужны файлы .jar.', r.added.length ? '' : 'warn'); } };
  refresh();
  const fps = h('div', { className: 'stack' });
  const paintFps = () => fps.replaceChildren(...S.fpsMods.map((m) => h('div', { className: 'mhead' },
    h('div', { className: 'mtext' }, h('b', {}, m.name), h('small', {}, m.desc)),
    h('span', { className: 'tag' }, S.installed?.mods?.[m.slug]?.version || ''),
    sw(S.settings.mods[m.slug], m.name, (v) => saveSettings({ mods: { ...S.settings.mods, [m.slug]: v } }), m.required))));
  paintFps();
  const upd = h('button', { className: 'btn', type: 'button', onclick: guard(async () => {
    upd.disabled = true;
    try {
      const r = await call('updateMods');
      if (r.ok) { S.installed = r.installed; paintFps(); toast('Моды обновлены.'); }
    } finally { upd.disabled = false; }
  }) }, 'Обновить');
  const el = h('div', { className: 'two' },
    h('div', {}, h('div', { className: 'head' }, h('h2', {}, 'Моды для FPS'), upd), fps),
    h('div', {}, h('div', { className: 'head' }, h('h2', {}, 'Свои моды'), h('div', { className: 'acts' },
      h('button', { className: 'btn', type: 'button', onclick: guard(async () => added(await call('addMods'))) }, icon('plus', 16), 'Добавить'),
      h('button', { className: 'btn', type: 'button', onclick: guard(() => call('openFolder', 'mods')) }, 'Папка'))), mine));
  el.addEventListener('dragover', (e) => { e.preventDefault(); el.classList.add('over'); });
  el.addEventListener('dragleave', () => el.classList.remove('over'));
  el.addEventListener('drop', guard(async (e) => { e.preventDefault(); el.classList.remove('over'); added(await call('addMods', [...e.dataTransfer.files].map(filePath))); }));
  return el;
}

// ---------- настройки ----------
function settingsPage() {
  const st = S.settings;
  const row = (name, hint, ctl) => h('div', { className: 'row' }, h('div', { className: 'lb' }, h('b', {}, name), hint && h('span', { className: 'hint' }, hint)), ctl);
  const maxRam = Math.max(3072, Math.min(16384, Math.floor(S.totalRam * 0.75 / 512) * 512));
  const text = (key, ph, w = '270px') => h('input', { type: 'text', value: st[key], placeholder: ph, spellcheck: false, 'aria-label': ph, style: { width: w }, onchange: (e) => saveSettings({ [key]: e.target.value.trim() }) });
  const num = (key, label) => h('input', { type: 'number', value: st[key], min: 320, max: 7680, 'aria-label': label, style: { width: '88px' }, onchange: (e) => { const v = Math.round(Number(e.target.value)); if (v >= 320 && v <= 7680) saveSettings({ [key]: v }); else e.target.value = S.settings[key]; } });
  const flag = (key, label) => sw(st[key], label, (v) => saveSettings({ [key]: v }));
  const only = S.account ? '' : ' Работает после входа в аккаунт.';
  const java = text('javaPath', 'Автоматически', '186px');
  return h('div', { className: 'set' },
    h('section', { className: 'card' }, h('h2', {}, 'Производительность'),
      row('Память для игры', `Крайнее левое положение: лаунчер выберет сам, сейчас ${S.autoRam / 1024} ГБ. Больше 6 ГБ FPS не добавляет.`,
        slider({ min: 1536, max: maxRam, step: 512, value: st.ram || 1536, label: 'Память', fmt: (v) => (v === 1536 ? 'Авто' : `${String(v / 1024).replace('.', ',')} ГБ`), fn: (v) => { clearTimeout(ramT); ramT = setTimeout(() => saveSettings({ ram: v === 1536 ? 0 : v }), 200); } })),
      row('Настройки видео', 'Применятся один раз при следующем запуске. Управление и звук не изменятся.',
        select([['keep', 'Не менять'], ['fps', 'Максимум FPS'], ['balance', 'Баланс'], ['beauty', 'Красиво']], st.videoPreset, 'Настройки видео', (v) => saveSettings({ videoPreset: v }))),
      row('Сборщик мусора', 'ZGC убирает мелкие рывки, но ему нужно от 6 ГБ памяти и мощный процессор.',
        select([['g1', 'G1, для большинства'], ['zgc', 'ZGC'], ['none', 'Стандартный']], st.gc, 'Сборщик мусора', (v) => saveSettings({ gc: v }))),
      row('Повышенный приоритет', `Система чаще отдаёт процессор игре.${only}`, flag('priority', 'Повышенный приоритет')),
      S.platform === 'win32' && row('Мощная видеокарта', S.gpus.length > 1 ? `Игра пойдёт на ${S.gpus[0]}, а не на ${S.gpus[1]}. Записывается в настройки графики Windows.` : 'Для ноутбуков с двумя видеокартами. Включает её для игры в настройках графики Windows.', flag('discreteGpu', 'Мощная видеокарта'))),
    h('section', { className: 'card' }, h('h2', {}, 'Окно'),
      row('Во весь экран', null, flag('fullscreen', 'Во весь экран')),
      row('Размер окна', null, h('div', { className: 'cols' }, num('width', 'Ширина'), '×', num('height', 'Высота'))),
      row('Прятать лаунчер во время игры', only.trim() || null, flag('hideOnPlay', 'Прятать лаунчер'))),
    h('section', { className: 'card' }, h('h2', {}, 'Файлы'),
      row('Перенести из обычного .minecraft', 'Скопирует управление, серверы и ресурспаки. Обычная папка не изменится.',
        h('button', { className: 'btn', type: 'button', onclick: () => confirmBox('Перенести настройки?', 'Настройки, серверы и ресурспаки из .minecraft заменят те, что сейчас в Cove.', 'Перенести', guard(async () => toast(`Перенесено: ${(await call('importOfficial')).join(', ')}.`))) }, 'Перенести')),
      row('Проверить файлы игры', 'Если игра не запускается. Скачает заново всё, что повреждено.',
        h('button', { className: 'btn', type: 'button', onclick: guard(async () => { go('home'); const r = await call('repair'); if (r.ok) toast('Файлы в порядке.'); }) }, 'Проверить')),
      row('Папки', null, h('div', { className: 'acts' }, [['game', 'Игра'], ['packs', 'Ресурспаки'], ['shots', 'Скриншоты']].map(([k, t]) => h('button', { className: 'btn', type: 'button', onclick: guard(() => call('openFolder', k)) }, t))))),
    h('section', { className: 'card' }, h('h2', {}, 'Для опытных'),
      row('Путь к Java', 'Пусто: лаунчер ставит ту же Java, что и Mojang.', h('div', { className: 'cols' }, java, h('button', { className: 'btn', type: 'button', onclick: guard(async () => { const f = await call('pickJava'); if (f) { java.value = f; saveSettings({ javaPath: f }); } }) }, 'Выбрать'))),
      row('Аргументы Java', null, text('jvmArgs', '-Dключ=значение')),
      row('Client ID для входа', 'Своё приложение Microsoft Azure, одобренное Mojang.', text('clientId', '00000000-0000-…'))));
}
let ramT = null;

// ---------- журнал ----------
function logPage() {
  const box = h('div', { id: 'log', className: 'card', tabIndex: 0 });
  box.append(...S.logs.map(logLine));
  if (!S.logs.length) box.append(h('span', { className: 'muted', id: 'nolog' }, 'Здесь появится журнал игры после запуска.'));
  requestAnimationFrame(() => { box.scrollTop = box.scrollHeight; });
  return h('div', { style: { height: '100%' } }, h('div', { className: 'head' }, h('h2', {}, 'Журнал'), h('div', { className: 'acts' },
    h('button', { className: 'btn', type: 'button', onclick: guard(async () => { await call('copyLog'); toast('Журнал скопирован.'); }) }, 'Копировать'))), box);
}
const logLine = (l) => h('div', { className: l.level }, l.text);

// ---------- аккаунт ----------
const dlg = $('#dlg');
function confirmBox(title, text, yes, fn) {
  dlg.replaceChildren(h('h2', {}, title), h('p', {}, text), h('div', { className: 'acts' },
    h('button', { className: 'btn', type: 'button', onclick: () => dlg.close() }, 'Отмена'), h('button', { className: 'btn main', type: 'button', onclick: () => { dlg.close(); fn(); } }, yes)));
  dlg.showModal();
}
function accountDialog() {
  if (S.account) {
    dlg.replaceChildren(h('h2', {}, S.account.name), h('p', {}, 'Аккаунт Minecraft подключён. Игра запускается сразу, без официального лаунчера.'),
      h('div', { className: 'acts' }, h('button', { className: 'btn', type: 'button', onclick: guard(async () => { await call('logout'); S.account = null; dlg.close(); paintWho(); paintPlay(); }) }, 'Выйти'), h('button', { className: 'btn main', type: 'button', onclick: () => dlg.close() }, 'Готово')));
    return dlg.showModal();
  }
  const id = h('input', { type: 'text', value: S.settings.clientId, placeholder: 'Client ID', spellcheck: false, 'aria-label': 'Client ID' });
  const begin = guard(async () => {
    S.settings = await call('saveSettings', { clientId: id.value.trim() });
    const c = await call('loginStart');
    dlg.replaceChildren(h('h2', {}, 'Введите код'), h('p', {}, 'Откройте страницу Microsoft и вставьте код. Он уже скопирован.'), h('div', { className: 'code' }, c.userCode),
      h('p', { className: 'small' }, 'Жду подтверждения…'),
      h('div', { className: 'acts' }, h('button', { className: 'btn', type: 'button', onclick: () => { call('loginCancel'); dlg.close(); } }, 'Отмена'), h('button', { className: 'btn main', type: 'button', onclick: () => call('loginOpen', c.url) }, 'Открыть страницу')));
  });
  dlg.replaceChildren(h('h2', {}, 'Аккаунт'),
    h('p', {}, 'Входить не обязательно. Кнопка «Играть» всё установит, добавит профиль «Cove 1.21.11» в официальный лаунчер и откроет его. Аккаунт остаётся там.'),
    h('details', { open: !!S.settings.clientId }, h('summary', {}, 'Запускать без официального лаунчера'),
      h('p', { className: 'small' }, 'Нужен Client ID: своё приложение в Microsoft Azure, которое одобрил Mojang. Как получить, написано в README.'), id),
    h('div', { className: 'acts' }, h('button', { className: 'btn', type: 'button', onclick: () => dlg.close() }, 'Закрыть'), h('button', { className: 'btn main', type: 'button', onclick: () => (id.value.trim() ? begin() : (id.closest('details').open = true, id.focus())) }, 'Войти')));
  dlg.showModal();
}
function paintWho() {
  $('#who').replaceChildren(h('span', { className: 'ava' }, S.account ? S.account.name[0].toUpperCase() : 'C'), h('span', {}, h('b', {}, S.account?.name || 'Аккаунт'), h('small', {}, S.account ? 'Подключён' : 'Не подключён')));
}

// ---------- каркас ----------
const VIEWS = { home, visuals, mods, settings: settingsPage, log: logPage };
function go(p) {
  page = p;
  preview?.stop();
  preview = null;
  document.body.dataset.page = p;
  $('#crumb').textContent = p === 'home' ? '' : PAGES.find(([k]) => k === p)[1];
  $('#tabs').replaceChildren(...PAGES.map(([k, t]) => h('button', { className: 'tab', type: 'button', role: 'tab', 'aria-selected': String(k === p), onclick: () => go(k) }, icon(k), t)));
  $('#page').replaceChildren(VIEWS[p]());
  $('#page').scrollTop = 0;
  if (p === 'home') paintPlay();
  else if (p !== 'visuals') return;
  refresh();
}

$('#who').addEventListener('click', accountDialog);
for (const b of document.querySelectorAll('[data-win]')) b.addEventListener('click', () => call('window', b.dataset.win));
dlg.addEventListener('cancel', () => call('loginCancel'));
document.addEventListener('dragover', (e) => e.preventDefault());
document.addEventListener('drop', (e) => e.preventDefault());

on('progress', (p) => { progress = p; paintPlay(); });
on('busy', (b) => { S.busy = b; paintPlay(); });
on('game', (g) => { S.game = g; paintPlay(); if (!g) refresh(); });
addEventListener('focus', refresh);
on('settings', (s) => { S.settings = s; if (page === 'settings') go('settings'); });
on('toast', (t) => toast(t.text, t.kind));
on('account', (a) => { S.account = a; if (a) { dlg.close(); toast(`Вход выполнен: ${a.name}`); } paintWho(); paintPlay(); });
on('loginError', (m) => { dlg.close(); toast(m, 'bad'); });
on('crash', (c) => toast(`Игра закрылась с ошибкой (код ${c.code}).`, 'bad', [['Журнал', () => go('log')], ...(c.report ? [['Отчёт', guard(() => call('openReport'))]] : [])]));
on('log', (lines) => {
  S.logs.push(...lines);
  if (S.logs.length > 1500) S.logs.splice(0, S.logs.length - 1500);
  const box = $('#log');
  if (!box) return;
  $('#nolog')?.remove();
  const stick = box.scrollHeight - box.scrollTop - box.clientHeight < 60;
  box.append(...lines.map(logLine));
  while (box.childElementCount > 1500) box.firstElementChild.remove();
  if (stick) box.scrollTop = box.scrollHeight;
});

applyTheme();
paintWho();
go('home');
if (!S.hasMod) toast('В этой сборке нет мода с визуалами. Установятся только Fabric и моды для FPS.', 'warn');
