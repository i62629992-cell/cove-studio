/* © 2026 Cove (@covesms). Все права защищены: код и дизайн студии нельзя копировать без разрешения автора. All rights reserved, see LICENSE. */
/* talk.js — «Ролик из текста»: переписка строчками «я: привет», «он: держи подарок» сразу становится роликом: window.TALK.
   parse(текст) — разбор без студии, make(разбор) — готовый проект, dlg() — окно, open(номер) — текст, присланный боту. */
(function () {
  'use strict';
  const A = () => window.APP, G = () => window.GIFTS, $ = id => document.getElementById(id), KEY = 'cs.talk', MAX = 80;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])), low = s => String(s || '').toLowerCase().replace(/ё/g, 'е').trim();
  const ME = /^(я|мне|me|i)$/i, YOU = /^(он|она|оно|они|ты|вы|друг|подруга|собеседник|he|she|you)$/i, KIND = { подарок: 'gift', подарки: 'gift', гифт: 'gift', gift: 'gift', нфт: 'nft', nft: 'nft', номер: 'num', номера: 'num', пауза: 'pause', дата: 'date' };
  const SPEC = new RegExp('^(' + Object.keys(KIND).join('|') + ')\\s*[:—–]\\s*(.*)$', 'i'), ICON = /^🎁\s*(.*)$/u, STAR = /^(?:\*|\[)\s*(?:дарит|подарил|подарила|дарю|подарок)\s+(.+?)\s*(?:\*|\])$/i;
  // так вставляется переписка, скопированная из мессенджера: имя, дата в скобках, текст ниже или рядом
  const HEAD = [/^>?\s*(.{1,40}?),?\s*\[[^\]]*\d[^\]]*\]\s*:?\s*(.*)$/u, /^\[[^\]]*\d[^\]]*\]\s*([^:]{1,40}):\s*(.*)$/u, /^>\s*([^:]{1,40}):()\s*$/u];
  const WHO = /^(@?[\p{L}\p{N}_][\p{L}\p{N}_ .]{0,23}?)\s*(?::(?!\/\/)|\s[—–-]\s)\s*(.*)$/u, who = s => { const m = WHO.exec(s); return m && !/^\d+$/.test(m[1]) && m[1].split(/\s+/).length < 4 && !SPEC.test(s) ? m : null; };

  /* ---------- разбор. Отдаёт { rows: [{ who: 'me' | имя | '', k: text|gift|nft|num|date, v }], names, me: есть ли «я» } ---------- */
  function parse(text) {
    const L = String(text || '').replace(/\r/g, '').split('\n').map(s => s.trim()), copied = L.filter(s => HEAD.some(r => r.test(s))).length > 0, n = {}, rows = [], names = []; let cur = '', glue = false, wait = 0;
    if (!copied) for (const s of L) { const m = who(s); if (m) n[low(m[1])] = (n[low(m[1])] || 0) + 1; } // «слушай: ты где» — это реплика, а не имя: редкие имена среди многих за людей не считаем
    const real = s => ME.test(s) || YOU.test(s) || s[0] === '@' || n[low(s)] > 1 || Object.keys(n).length < 4;
    const talks = s => { if (ME.test(s)) return 'me'; const k = low(s), x = names.find(q => low(q) === k); if (x) return x; names.push(s); return s; };
    const push = (k, v, w) => { if (rows.length < MAX) rows.push({ who: w ?? cur, k, v, ...(wait ? { wait } : {}) }); wait = 0; };
    const put = (s, line) => { // line — строка началась не с имени
      const m = SPEC.exec(s) || (ICON.test(s) && ['', 'подарок', ICON.exec(s)[1]]) || (STAR.test(s) && ['', 'подарок', STAR.exec(s)[1]]); if (!m) return void push('text', s.slice(0, 600)); const k = KIND[low(m[1])], v = m[2].trim();
      if (k === 'pause') { wait = Math.min(10, wait + (parseFloat(v.replace(',', '.')) || 1)); return; } push(k, v, line && k !== 'date' ? cur && cur !== 'me' ? cur : '' : undefined);
    };
    for (const s of L) {
      if (!s) { if (!copied) glue = false; continue; }
      const h = copied && HEAD.map(r => r.exec(s)).find(Boolean); if (h) { cur = talks(h[1].trim()); glue = false; if (h[2]) { put(h[2]); glue = true; } continue; }
      if (copied) { const z = rows[rows.length - 1]; if (glue && z && z.k === 'text' && !SPEC.test(s)) z.v = (z.v + '\n' + s).slice(0, 600); else put(s); glue = true; continue; }
      const m = who(s); if (m && real(m[1])) { cur = talks(m[1].trim()); if (m[2]) put(m[2]); continue; } put(s, true);
    }
    const said = names.filter(x => rows.some(r => r.who === x)); return { rows, names: said, me: rows.some(r => r.who === 'me') };
  }

  /* ---------- подарки и номера по словам ---------- */
  const STARS = [[/мишк|мишут|медвед|медвеж/, /мишка/i], [/серд/, /^сердце/i], [/роз[аыуо]/, /^роза/i], [/торт/, /^торт/i], [/букет|цвет/, /^букет/i], [/ракет/, /^ракета/i], [/куб(ок|ка)|троф/, /^кубок/i], [/кольц/, /^кольцо/i], [/кристалл|алмаз|бриллиант/, /^кристалл/i], [/шампан/, /^шампанское/i], [/короб/, /^коробка/i]];
  const NFTS = [[/мишк|медвед/, /^toy bear/i], [/мамонт/, /mammoth/i], [/пепе|лягуш/, /^plush pepe/i], [/кролик|зай|зая/, /^jelly bunny/i], [/шапк/, /^santa hat/i], [/печен/, /^ginger cookie/i], [/снеж.*шар/, /^snow globe/i], [/леден|трост/, /^candy cane/i], [/нос(ок|ки)/, /^xmas stocking/i], [/венок/, /^winter wreath/i], [/варежк/, /^snow mittens/i], [/колокол/, /^jingle bells/i], [/кот|кош/, /^scared cat/i], [/зме/, /^pet snake/i], [/час(ы|ики)/, /^swiss watch/i], [/дух/, /^perfume/i], [/ламп/, /^genie lamp/i], [/морожен/, /^ice cream/i], [/кекс/, /^whip cupcake/i], [/персик/, /^precious peach/i], [/обезьян/, /^jolly chimp/i], [/тыкв/, /^mad pumpkin/i], [/метл/, /^flying broom/i], [/череп/, /^electric skull/i], [/свеч/, /^eternal candle/i], [/кукл/, /^voodoo doll/i], [/книг/, /^timeless book/i], [/ручк/, /^fine pen/i], [/шлем/, /^heroic helmet/i], [/кирпич/, /^artisan brick/i], [/кон[ья]|лошад/, /^hoarse horse/i], [/вин[оа]/, /^spiced wine/i], [/меч/, /^light sword/i], [/сердц|сердеч/, /^cookie heart/i], [/кольц/, /^bonded ring/i], [/роз[аыу]/, /^eternal rose/i], [/цилиндр/, /^top hat/i], [/банк/, /^restless jar/i], [/зель/, /^magic potion/i], [/яйц/, /^easter egg/i], [/торт/, /^homemade cake/i], [/сакур/, /^sakura/i], [/ягод/, /^berry box/i], [/флакон/, /^love potion/i]];
  const LANDS = { америка: 'US', штаты: 'US', usa: 'US', англия: 'GB', британия: 'GB', uk: 'GB', эмираты: 'AE', дубай: 'AE', корея: 'KR', голландия: 'NL', тайланд: 'TH', белоруссия: 'BY', кыргызстан: 'KG', молдавия: 'MD', аравия: 'SA' };
  const list = () => (G()?.list || []).filter(g => window.TOOLS?.clean ? TOOLS.clean(g) : true);
  // отдаёт { id } или { bad: слово, lock }
  async function gift(q, k) {
    const s = low(q).replace(/^(нфт|nft)\s+/, () => { k = 'nft'; return ''; }).replace(/["«»“”.!]/g, '').replace(/\s+за\s+\d+.*$/, '').trim(), L = list(), nf = L.filter(g => g.kind === 'nft'), open = Q => Q.find(g => !g.lock), take = Q => { const g = open(Q); return g ? { id: g.id } : { bad: q, lock: !!Q.length }; };
    if (/t\.me\/nft\/|fragment\.com|[#№]\s*\d|^[a-z]{3,40}-\d{1,7}$/i.test(q)) { try { const g = await G().byLink(q); return g.lock ? { bad: q, lock: true } : { id: g.id }; } catch (e) { return { bad: q, why: e.message }; } }
    if (!s) return take(k === 'nft' ? nf : L.filter(g => g.kind === 'star')); const st = STARS.find(x => x[0].test(s)), nt = NFTS.find(x => x[0].test(s)), eng = s.length > 2 ? (k === 'nft' ? nf : L).filter(g => low(g.name).includes(s)) : [];
    if (k !== 'nft' && st) { const Q = L.filter(g => g.kind === 'star' && st[1].test(g.name)); if (Q.length) return take(Q); } if (eng.length) return take(eng);
    if (nt) { const Q = nf.filter(g => nt[1].test(g.name)); if (Q.length) return take(Q); } return { bad: q };
  }
  function land(q) { const s = low(q).replace(/^\+/, ''), L = window.FLAGS.list; if (!s) return 'JP'; const x = L.find(f => low(f.name) === s || low(f.code) === s) || L.find(f => f.dial && s === f.dial) || L.find(f => f.code === LANDS[s]) || (s.length > 3 && L.find(f => low(f.name).slice(0, Math.max(4, s.length - 1)) === s.slice(0, Math.max(4, s.length - 1)))); return x ? x.code : ''; }
  function parts(v) { // «мишка, сердце», «мишка х3»
    const out = []; for (const x of v.split(/\s*[,+]\s+|\s*,\s*|\s+и\s+/)) { const m = /^(.*?)\s*(?:[xх×*]\s*(\d{1,2})|(\d{1,2})\s*(?:шт|раз)\.?)$/iu.exec(x.trim()), n = m ? Math.max(1, +(m[2] || m[3])) : 1; for (let i = 0; i < n && out.length < 12; i++) out.push((m ? m[1] : x).trim()); } return out;
  }

  /* ---------- из разбора — проект. meIs — кто из собеседников вы, если «я» в тексте нет ---------- */
  async function make(R, meIs) {
    const app = A(), kit = app.kit, notes = [], names = R.names.slice(), mineN = R.me ? '' : meIs || (names.length > 1 ? names[1] : ''), other = names.filter(x => x !== mineN), T = app.C.THEMES, flat = !!T.lilac; await G()?.ready;
    const P0 = kit.timed('Ролик из текста', Object.assign({}, kit.FLYUI, { title: '@covesms', typeInput: false, theme: flat ? 'lilac' : 'toneBlue', pattern: flat ? '' : 'doodle', msgTime: '', glide: false, slide: 0.22, blur: true, frost: true, fontSize: 16.9, textW: 0.88, unread: '' }), 2, [kit.DAY]);
    const me = P0.people.find(x => x.me), hero = P0.people.find(x => !x.me), cols = ['#ff5a36', '#1fa463', '#8a5cf6', '#e0a100', '#e5407a', '#14a3b8'], ids = new Map([['me', me.id], [mineN || 'me', me.id], ['', hero.id]]);
    const named = other.filter(x => !YOU.test(x)); if (mineN) me.name = mineN; // «он» и «она» — это ваш обычный герой с сохранённым ником
    other.forEach((x, i) => { if (!i) { ids.set(x, hero.id); if (named.includes(x)) { hero.name = x; hero.avatar = /covesms/i.test(x) ? hero.avatar : null; P0.chat.title = x; P0.own = true; } return; } const p = { id: app.uid('p'), name: x, color: cols[i % cols.length], me: false, avatar: null, bubble: '' }; P0.people.push(p); ids.set(x, p.id); });
    if (other.length > 1) { P0.chat.type = 'group'; P0.chat.groupName = 'Чат'; }
    const own = app.LS.get('cs.me'); if (P0.own && own) { if (own.myAvatar && (/^(builtin|gift):/.test(own.myAvatar) || app.M(own.myAvatar))) me.avatar = own.myAvatar; if (own.myName && !mineN) me.name = own.myName; } // ник чужой, а вы — это вы
    let put = 0, over = false; const room = window.COVE_BOT?.lite ? window.CATALOG.ROOM : 1e3, full = () => { if (put < room) return !++put; if (!over) notes.push(`На пробе в ролике до ${room} подарков, остальные пропустили`); return over = true; };
    const rows = []; let t = -0.45, last = 0; // первое сообщение видно сразу, дальше — с паузой, чтобы успеть прочитать
    const step = (kind, x, len, act) => { rows.push([t, kind, '', Object.assign(act ? { act: Math.min(act, Math.max(0, last - 0.15)) } : {}, x)]); last = len; t = +(t + len).toFixed(3); };
    for (const r of R.rows) {
      const w = ids.get(r.who) || hero.id; if (r.wait) { t += r.wait; last += r.wait; }
      if (r.k === 'text') { const n = [...r.v].length; step('text', { who: w, text: r.v }, Math.min(3.2, Math.max(0.85, 0.6 + n * 0.042)), w === me.id ? 0 : Math.min(0.9, 0.3 + n * 0.02)); }
      else if (r.k === 'date') step('date', { text: r.v || 'Сегодня' }, 0.5);
      else if (r.k === 'num') for (const q of parts(r.v || '')) { if (full()) break; let c = land(q); if (!c) { notes.push(`Не нашли страну «${q}», поставили Японию`); c = 'JP'; } step('nft', { who: w, country: c, design: 'gift', back: 'auto', num: '-', label: '', ...(w === me.id ? {} : { pass: true }) }, 1.25); }
      else for (const q of parts(r.v || '')) {
        if (full()) break; let g = await gift(q, r.k); if (!g.id) { const d = list().find(x => x.kind === 'star' && !x.lock); if (!d) continue; notes.push(g.lock ? `«${q}» пока под замком, поставили другой подарок` : `Не нашли «${q}», поставили: ${d.name.toLowerCase()}`); g = { id: d.id }; }
        step('nft', Object.assign({}, G().item(g.id), { who: w, design: '', label: '' }, w === me.id ? {} : { pass: true }), 1.35);
      }
    }
    const p = kit.timed('Ролик из текста', {}, Math.max(2.5, t + 1.1), [kit.DAY, ...rows]); p.chat = P0.chat; p.people = P0.people; if (P0.own) p.own = true; p.items[0].who = hero.id; p.items.forEach(i => Object.keys(i).forEach(k => i[k] === undefined && delete i[k]));
    p.silent = true; p.music = null; const first = R.rows.find(r => r.k === 'text'); p.name = (first ? [...first.v.split('\n')[0]].slice(0, 32).join('') : '') || 'Ролик из текста'; return { p, notes };
  }
  const count = R => ({ text: R.rows.filter(r => r.k === 'text').length, gift: R.rows.filter(r => /^(gift|nft|num)$/.test(r.k)).reduce((n, r) => n + parts(r.v || '').length, 0) });
  async function build(text, meIs, from) {
    const R = parse(text), app = A(); if (!R.rows.length) return app.toast('Напишите хотя бы одно сообщение'); const { p, notes } = await make(R, meIs); app.closeDlg(); window.CATALOG?.close(); app.projects.fresh(p); app.pane('video'); window.COVE_BOT?.log?.('talk', count(R).text + ' + ' + count(R).gift);
    if (from) { const D = app.LS.get('cs.drafts') || {}; app.LS.set('cs.drafts', Object.fromEntries([...Object.entries(D), [from, app.pid]].slice(-10))); }
    app.toast(notes[0] ? notes[0] + (notes[1] ? `. И ещё ${notes.length - 1} ${app.plural(notes.length - 1, 'замена', 'замены', 'замен')}` : '') : 'Ролик собран, посмотрите'); G()?.need?.(app.P)?.then(() => { app.draw(); app.seek(0); app.play(); }).catch(() => { }); return true;
  }

  /* ---------- окно ---------- */
  const SAMPLE = 'я: привет, что делаешь?\nон: зашёл подарить тебе кое-что\nон: подарок: мишка\nя: ого, спасибо!'; let meIs = '';
  const chip = (v, n) => `<button type="button" class="hue" data-tk="add:${esc(v)}">${n}</button>`;
  function dlg(text) {
    const app = A(); if (app.busy) return; app.stop(); const v = typeof text === 'string' ? text : app.LS.get(KEY) || ''; meIs = '';
    app.dlg(`<div id="tkBox"><h2>Ролик из текста</h2><p>Напишите или вставьте переписку. В начале строки пишите, кто говорит.</p><textarea id="tkT" rows="8" maxlength="6000" aria-label="Переписка" placeholder="${esc(SAMPLE)}">${esc(v)}</textarea>
    <div class="hues tk-add" role="group" aria-label="Вставить">${chip('я: ', 'Я')}${chip('он: ', 'Собеседник')}${chip('подарок: мишка', 'Подарок')}${chip('номер: Япония', 'Номер')}${chip('пауза: 1', 'Пауза')}</div><div id="tkW"></div><p class="hint" id="tkH" aria-live="polite"></p>
    <div class="row"><button type="button" class="btn pri" data-tk="go">Собрать ролик</button><button type="button" class="btn" data-tk="${v ? 'wipe' : 'sample'}" id="tkS">${v ? 'Стереть' : 'Пример'}</button></div></div>`);
    $('tkT').oninput = look; look(); if (!app.mob()) $('tkT').focus();
  }
  function look() { // что получится, видно сразу под текстом
    const app = A(), v = $('tkT').value, R = parse(v), n = count(R), H = $('tkH'), ask = !R.me && R.names.length > 1, w = (k, a, b, c) => k + ' ' + app.plural(k, a, b, c); app.LS.set(KEY, v.slice(0, 6000));
    const s = $('tkS'); s.dataset.tk = v ? 'wipe' : 'sample'; s.textContent = v ? 'Стереть' : 'Пример'; if (!ask) meIs = ''; else if (!R.names.includes(meIs)) meIs = R.names[1];
    $('tkW').innerHTML = ask ? `<label class="f">Кто из них вы</label><div class="hues" role="group" aria-label="Кто из них вы">${R.names.slice(0, 6).map(x => `<button type="button" class="hue${x === meIs ? ' on' : ''}" aria-pressed="${x === meIs}" data-tk="me:${esc(x)}">${esc(x)}</button>`).join('')}</div>` : '';
    const t = R.rows.reduce((q, r) => q + (r.wait || 0) + (r.k === 'text' ? Math.min(3.2, Math.max(0.85, 0.6 + [...r.v].length * 0.042)) : r.k === 'date' ? 0.5 : 1.3 * parts(r.v || '').length), 1.6);
    H.textContent = R.rows.length ? [n.text && w(n.text, 'сообщение', 'сообщения', 'сообщений'), n.gift && w(n.gift, 'подарок', 'подарка', 'подарков')].filter(Boolean).join(' и ') + `, примерно ${Math.round(t)} ${app.plural(Math.round(t), 'секунда', 'секунды', 'секунд')}.${R.rows.length >= MAX ? ' Дальше не поместится: длинную переписку разделите на два ролика.' : ''}` : 'Подарок по названию: мишка, сердце, роза, торт, любой NFT. Ник, фото и тему поменяете потом.';
  }
  const ACT = {
    add: v => { const e = $('tkT'), a = e.selectionStart, s = e.value, pre = a && s[a - 1] !== '\n' ? (s.indexOf('\n', a) < 0 ? s.length : s.indexOf('\n', a)) : a, ins = (pre && s[pre - 1] !== '\n' ? '\n' : '') + v; e.value = s.slice(0, pre) + ins + s.slice(pre); e.focus(); e.selectionStart = e.selectionEnd = pre + ins.length; look(); },
    me: v => { meIs = v; look(); }, sample: () => { $('tkT').value = SAMPLE; look(); }, wipe: () => { $('tkT').value = ''; look(); $('tkT').focus(); }, go: async (_, b) => { if (b.disabled) return; b.disabled = true; try { await build($('tkT').value, meIs); } catch (e) { console.warn(e); A().toast('Не получилось собрать. Проверьте текст'); } if (b.isConnected) b.disabled = false; }
  };
  document.addEventListener('click', e => { const b = e.target.closest?.('[data-tk]'); if (!b || !A()?.P) return; const [a, v] = b.dataset.tk.split(/:(.*)/s); A().tap?.(); ACT[a]?.(v, b); });
  async function open(id) { // текст, который человек прислал боту. Второй раз по той же кнопке открываем уже собранный ролик
    const app = A(), was = (app.LS.get('cs.drafts') || {})[id]; if (was && app.LS.get('cs.p.' + was)) { window.CATALOG?.close(); if (was !== app.pid) app.projects.open(was); app.pane('video'); return; }
    let j; try { const r = await fetch('draft?id=' + encodeURIComponent(id)); j = await r.json(); } catch (e) { app.toast('Нет связи. Попробуйте ещё раз'); return; } if (!j.text) return app.toast(j.error || 'Этого текста уже нет');
    const R = parse(j.text); if (!R.rows.length || (!R.me && R.names.length > 1)) return dlg(j.text); await build(j.text, '', id); // непонятно, кто из двоих вы, — спросим
  }
  window.TALK = { parse, make, build, dlg, open, gift, land, parts };
})();
