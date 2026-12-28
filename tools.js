/* © 2026 Cove (@covesms). Все права защищены: код и дизайн студии нельзя копировать без разрешения автора. All rights reserved, see LICENSE. */
/* tools.js — ещё вариант, пачка, проверка, обложка, свой стиль: window.TOOLS.
   Всё собрано из того, что уже умеет студия: проект меняется через APP.change, кадры рисует CHAT.render, подарки — GIFTS.draw, запись — exportVideo из app.js. */
(function () {
  const A = () => window.APP, G = () => window.GIFTS, C = () => window.CHAT, $ = id => document.getElementById(id), LS = () => A().LS;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])), copy = o => JSON.parse(JSON.stringify(o)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), later = ms => new Promise(r => setTimeout(r, ms));
  const I = {
    loop: '<path d="M17.5 4.5 20 7l-2.5 2.5"/><path d="M20 7H9a5 5 0 0 0-5 5M6.5 19.5 4 17l2.5-2.5"/><path d="M4 17h11a5 5 0 0 0 5-5"/>',
    dice: '<rect x="4" y="4" width="16" height="16" rx="4.5"/><path d="M8.7 8.7h.01M15.3 8.7h.01M12 12h.01M8.7 15.3h.01M15.3 15.3h.01" stroke-width="2.6"/>', pack: '<rect x="4" y="8.5" width="16" height="11.5" rx="3"/><path d="M6.5 5.8h11M8.8 3.2h6.4"/>',
    cover: '<rect x="4.5" y="3.5" width="15" height="17" rx="3.5"/><path d="M8 7.5h8M8 10.5h4.5"/><path d="m4.8 17 4-3.4 3 2.4 3.2-3 4.3 3.6"/>', check: '<path d="M12 3.2 19 6v5.4c0 4.3-2.9 7.6-7 9.4-4.1-1.8-7-5.1-7-9.4V6z"/><path d="m8.8 11.8 2.3 2.3 4.2-4.5"/>', more: '<path d="M5 7h14M5 12h14M5 17h8"/><path d="M18 15v5M15.5 17.5h5"/>', next: '<path d="m9.5 6 6 6-6 6"/>'
  };
  const ico = k => I[k] ? `<svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>` : A().ico(k);
  const btn = (d, n, cls) => `<button type="button" class="btn ${cls || ''}" data-d="tl:${d}">${n}</button>`;

  /* ---------- какие подарки в ролике и как их поменять ---------- */
  // подарки с логотипом мессенджера в ролики не ставим
  const LOGO = /^(heartlocket-244|restlessjar-7|signetring-7|snowglobe-12)$|^deskcalendar-/, clean = g => !!g && !LOGO.test(g.id) && !/telegram/i.test([g.name, g.model, g.symbol].join(' '));
  const nfts = () => (G()?.list || []).filter(g => g.kind === 'nft' && clean(g) && !g.lock), stars = () => (G()?.list || []).filter(g => g.kind === 'star');
  function put(it, g) { // подарок меняется вместе со своими моделью, фоном и узором; слова на карточке остаются
    const n = it.num; it.gift = g.id; it.g = Object.assign({}, g); ['model', 'backdrop', 'symbol', 'nftName'].forEach(k => delete it[k]);
    if (g.kind === 'star') it.stars = String(g.stars || ''); if (n && n !== '-') it.num = g.num ? '#' + g.num : '-';
  }
  function slots(p) {
    const L = [], add = (id, g, set, pick) => { if (g) L.push({ id, g, set, pick }); };
    (p.items || []).forEach(it => {
      if (it.kind === 'nft' && it.gift) add(it.gift, it.g || G().get(it.gift), g => put(it, g));
      if (it.kind === 'choice') String(it.picks || '').split(',').forEach((s, n) => { const m = /^gift:(.+)$/.exec(s.trim()); if (m) add(m[1], G().get(m[1]), g => { const a = it.picks.split(','); a[n] = 'gift:' + g.id; it.picks = a.join(','); }, true); });
    });
    if (p.chat.emptyGift) add(p.chat.emptyGift, G().get(p.chat.emptyGift), g => { p.chat.emptyGift = g.id; });
    return L;
  }
  // о подарке говорят в тексте («тогда печеньку») — на это место встанет похожий, иначе слова разойдутся с картинкой
  const WORDS = [[/печен/, /cookie/i], [/мишк|мишек|мишут|медвед|медвеж/, /^toy bear|^мишка/i], [/кольц|колеч/, /ring|signet|^кольцо/i], [/(^|[^а-я])час(ы|ики|ов)/, /watch/i], [/сердц|сердеч/, /heart|^сердце/i], [/(^|[^а-я])роз[ауыеой]/, /rose|^роза/i], [/торт/, /cake|^торт/i], [/свеч/, /candle/i], [/ш[ао]пк|шляп/, /\bhat$/i], [/пепе|лягуш/, /pepe|frog/i], [/тыкв/, /pumpkin/i], [/носок|носк|чулок|чулк/, /stocking/i], [/(^|[^а-я])меч/, /sword/i], [/кош|котик|котен/, /cat$/i], [/зме[йяюе]/, /snake/i], [/леден|конфет/, /candy|lol pop/i], [/букет|цвет(ок|ы|очк)/, /bouquet|flower|rose|^букет/i], [/ракет/, /^ракета/i], [/кубок|кубк/, /^кубок/i], [/шампан/, /^шампан/i], [/персик/, /peach/i], [/череп/, /skull/i]];
  const talk = p => [p.chat.title, p.chat.caption, p.chat.caption2, ...(p.items || []).flatMap(i => [i.text, i.line, i.caption, i.question])].filter(Boolean).join('\n').toLowerCase().replace(/ё/g, 'е');
  const wordOf = (T, g) => (WORDS.find(w => w[1].test(g.name) && w[0].test(T)) || [])[1];
  // общий стиль ролика: один и тот же подарок (все Toy Bear) или один набор (все чёрные)
  const DARK = { id: 'dark', name: 'На чёрном' }, within = (g, id) => id === 'dark' ? G().inSet(g, 'black') || G().inSet(g, 'onyx') : G().inSet(g, id); // «чёрный» и «оникс» вместе — тоже один стиль
  function styleOf(L) { const N = L.filter(s => s.g.kind === 'nft'); if (N.length < 2) return null; const name = N.every(s => s.g.name === N[0].g.name) ? N[0].g.name : '', sets = [...G().SETS, DARK].filter(s => N.every(x => within(x.g, s.id))); return name || sets.length ? { name, sets } : null; }
  const rand = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ h >>> 15, 2246822507) + 0x6d2b79f5 | 0; const x = Math.imul(h ^ h >>> 13, 3266489909); return ((x ^ x >>> 16) >>> 0) / 4294967296; }; };
  const SEEN = new Map(); let clock = 0; // что уже показывали: следующий вариант берёт то, чего давно не было
  const need = p => { const N = slots(p).filter(s => s.g.kind === 'nft'), T = talk(p), F = N.filter(s => !wordOf(T, s.g)); return new Set(F.map(s => s.id)).size; };
  const setsFor = p => { const n = need(p); return G().SETS.filter(s => nfts().filter(g => G().inSet(g, s.id)).length >= Math.max(3, n)); };

  /* новый вариант прямо в проекте p. o.set — набор вручную, o.bg === false — фон не трогаем, o.rnd — свой случай (для повторяемого результата), o.no — темы, которые не брать, o.skip — подарки, которые брать последними (id дважды — самым последним) */
  function vary(p, o = {}) {
    const rnd = o.rnd || Math.random, S = slots(p), T = talk(p), free = S.filter(s => s.g.kind === 'nft' && !wordOf(T, s.g)), style = p.mix ? null : styleOf(free), busy = new Set(), names = new Set(), out = { gifts: 0, set: '', theme: '' }, lru = !o.rnd, skip = o.skip || [];
    if (free.length > 1 && !style) p.mix = 1; // подарки были вперемешку: и дальше каждый раз свой набор
    if (lru) S.forEach(s => SEEN.set(s.id, ++clock));
    const mix = L => { L = L.slice(); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } const w = g => skip.filter(x => x === g.id).length * 1e9 + (lru ? SEEN.get(g.id) || 0 : 0); return L.sort((a, b) => w(a) - w(b)); };
    const give = (s, g) => { busy.add(g.id); names.add(g.name); if (lru) SEEN.set(g.id, ++clock); if (g.id !== s.id) { s.set(g); out.gifts++; } };
    // за звёзды: одинаковые остаются одинаковыми, цена та же
    const M = new Map(), bears = style?.name === 'Toy Bear', said = /звезд|звёзд|\bstars?\b/i.test(JSON.stringify(p.items.map(i => [i.label, i.note, i.text, i.line])));
    const ST = [...new Set(S.filter(s => s.g.kind === 'star').map(s => s.id))]; let best = null;
    for (let k = 0; k < 14 && best !== 0 && ST.length; k++) { // разных подарков за звёзды мало: из нескольких раскладок берём ту, где меньше прежних
      const Q = new Map(); let left = 0; ST.slice().sort(() => k ? rnd() - 0.5 : 0).forEach(id => {
        const g = G().get(id) || S.find(s => s.id === id).g, w = wordOf(T, g), ok = q => q.id !== id && ![...Q.values()].includes(q) && (!w || w.test(q.name)), same = mix(stars().filter(q => ok(q) && q.stars === g.stars)), any = said ? [] : mix(stars().filter(ok)), i = k ? Math.floor(rnd() * same.length) : 0;
        const to = bears && /^мишка/i.test(g.name) ? g : same[i] || any[0] || g; if (to.id === id) left++; Q.set(id, to);
      }); if (best === null || left < best) { best = left; M.clear(); Q.forEach((v, q) => M.set(q, v)); }
    }
    S.filter(s => s.g.kind === 'star').forEach(s => give(s, M.get(s.id)));
    // NFT: сначала те, о ком говорят словами, потом остальные из одного набора
    const all = nfts(), N = S.filter(s => s.g.kind === 'nft'), twin = new Map(), both = id => N.some(s => s.id === id && s.pick) && N.some(s => s.id === id && !s.pick); // выбрали из трёх и подарили — это один и тот же подарок
    const deal = (L, pool) => { let Q = mix(pool.filter(g => !busy.has(g.id))); L.forEach(s => {
      if (both(s.id) && twin.has(s.id)) return give(s, twin.get(s.id)); if (!Q.length) Q = mix(pool); if (!Q.length) return;
      let i = Q.findIndex(g => g.id !== s.id && !names.has(g.name)); if (i < 0) i = Q.findIndex(g => g.id !== s.id); if (i < 0) i = 0; const g = Q.splice(i, 1)[0]; twin.set(s.id, g); give(s, g); }); };
    const tied = N.filter(s => wordOf(T, s.g)), rest = N.filter(s => !tied.includes(s)), n = new Set(rest.map((s, i) => both(s.id) ? s.id : i)).size, inS = id => all.filter(g => within(g, id)), pick = L => L[Math.floor(rnd() * L.length)];
    const words = [...new Set(tied.map(s => wordOf(T, s.g)))]; words.forEach(w => { const L = tied.filter(s => wordOf(T, s.g) === w), P0 = all.filter(g => w.test(g.name)), own = P0.filter(g => g.name === L[0].g.name), P1 = own.length > L.length ? own : P0, P2 = o.set ? P1.filter(g => G().inSet(g, o.set)) : []; deal(L.reverse(), P2.length >= L.length ? P2 : P1); });
    if (rest.length) {
      let pool = null;
      if (o.set) { pool = inS(o.set); out.set = o.set; }
      else if (style) { const byName = style.name ? all.filter(g => g.name === style.name) : null, L = style.sets.map(s => [s, inS(s.id)]).sort((a, b) => (b[1].length >= n + 3) - (a[1].length >= n + 3) || (b[1].length >= n + 3 ? a[1].length - b[1].length : b[1].length - a[1].length)); const two = byName && L[0] ? byName.filter(g => L[0][1].includes(g)) : []; pool = two.length > n ? two : byName && byName.length >= n ? byName : L[0] ? L[0][1] : null; if (pool && pool !== byName && L[0]) out.set = L[0][0].id; else if (pool === byName) out.name = style.name; }
      if (!pool || pool.length < n) { const L = setsFor(p).filter(s => inS(s.id).length >= n), q = L.filter(s => s.id !== vary.last), s = o.set ? null : pick(q.length ? q : L); if (s) { pool = inS(s.id); out.set = s.id; } else if (!o.set) { pool = all; out.set = ''; } else pool = pool.concat(mix(all).filter(g => !pool.includes(g)).slice(0, n - pool.length)); }
      if (lru) vary.last = out.set; deal(rest.slice().reverse(), pool);
    }
    if (o.bg !== false && !p.chat.wallImage && !p.chat.chroma) { const th = pickTheme(p, rnd, o.no); if (th) { dress(p, th); out.theme = th; } }
    return out;
  }

  /* ---------- фон, на котором подарки видно ---------- */
  const LOUD = /^(noir|neon|glass|love|sun|cherry|iceberg|electric|fuchsia|magenta|custom)$/, WAS = []; // яркие и пёстрые сами не предлагаются, руками их поставить можно
  const rgb = h => { let x = String(h).replace('#', ''); if (x.length === 3) x = [...x].map(q => q + q).join(''); const n = parseInt(x, 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; }, mean = L => { const s = [0, 0, 0]; L.forEach(h => rgb(h).forEach((v, i) => s[i] += v / L.length)); return s; };
  const lin = v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4, lum = c => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]), contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const lab = c => { const [r, g, b] = c.map(lin), f = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116, x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505), y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; }, far = (a, b) => { const p = lab(a), q = lab(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
  const hexes = v => v.wall.slice(1).filter(c => /^#/.test(c));
  function pickTheme(p, rnd, no) {
    const T = C().THEMES, now = slots(p).map(s => s.g.c).filter(c => c && c.length > 1).map(c => mean([c[0], c[1]])), own = p.people.some(x => x.bubble), ink = own ? lum(rgb(C().theme(p).ink)) > 0.5 : null;
    const L = Object.entries(T).filter(([k, v]) => !LOUD.test(k) && k !== p.chat.theme && !(no || []).includes(k) && hexes(v).length && contrast(rgb(v.ink), rgb(v.other)) >= 5 && contrast(rgb(v.meInk || v.ink), rgb(v.me)) >= 3 && (ink === null || lum(rgb(v.ink)) > 0.5 === ink))
      .map(([k, v]) => { const w = mean(hexes(v)), d = now.map(c => Math.min(45, far(c, w))), worst = d.length ? Math.min(...d) : 45, avg = d.length ? d.reduce((a, b) => a + b, 0) / d.length : 45; return { k, s: avg + worst * 0.6 }; }).sort((a, b) => b.s - a.s);
    if (!L.length) return ''; const good = L.filter((x, i) => i < 14 && x.s > L[0].s - 22), fresh = good.filter(x => !WAS.includes(x.k)), Q = fresh.length ? fresh : good, th = Q[Math.floor(rnd() * Q.length)].k; WAS.push(th); if (WAS.length > 9) WAS.shift(); return th;
  }
  function dress(p, th) { A().setTheme(p.chat, th); p.chat.matchBg = false; delete p.chat.bgWas; delete p.chat.bgAuto; delete p.chat.statusMute; } // statusMute — цвет статуса, подобранный под прежнюю тему

  /* ---------- кадры ролика для превью ---------- */
  function moments(p, pl, n) {
    const E = pl.list.filter(e => e.it.kind === 'nft' || e.it.kind === 'choice' || e.it.kind === 'flag'), end = pl.end - (p.chat.fadeOut !== false ? 0.7 : 0.05), at = e => { const nx = E[E.indexOf(e) + 1]; return Math.min(end, Math.max(e.reveal + 0.3, Math.min(e.reveal + 1.2, nx ? nx.show - 0.03 : 1e9))); };
    if (!E.length) return Array.from({ length: n }, (_, i) => end * (i + 0.7) / n); if (n === 1) return [at(E[E.length - 1])];
    if (E.length < n) return [Math.max(0.1, end * 0.3), ...E.map(at), end].slice(0, n).sort((a, b) => a - b); return Array.from({ length: n }, (_, i) => at(E[Math.round(i * (E.length - 1) / (n - 1))]));
  }
  const ratio = p => { const f = C().FORMATS[p.chat.format] || C().FORMATS.vertical; return f[1] / f[0]; };
  async function shot(cvs, p) { // кадры проекта p в холсты: сразу как есть и ещё раз, когда подарки загрузятся
    const L = [...cvs].filter(Boolean); if (!L.length) return; if (p.chat.blur) p = Object.assign({}, p, { chat: Object.assign({}, p.chat, { blur: false }) }); const go = () => { const pl = C().plan(p), T = moments(p, pl, L.length), k = Math.min(3, devicePixelRatio || 1); L.forEach((c, i) => { const w = c.clientWidth; if (!c.isConnected || !w) return; c.width = Math.round(w * k); c.height = Math.round(w * k * ratio(p)); try { C().render(c.getContext('2d'), p, T[i], { media: A().M, plan: pl }); } catch (e) { console.warn(e); } }); };
    go(); try { await G().need(p); } catch (e) { } go();
  }
  const cvsOf = (p, n) => Array.from({ length: n }, () => `<canvas style="aspect-ratio:1/${ratio(p)}" aria-hidden="true"></canvas>`).join('');
  const setName = id => [...G().SETS, DARK].find(s => s.id === id)?.name || '', themeName = k => C().THEMES[k]?.n || 'Свои цвета';
  const busyOr = () => { if (A().P.items.length) return false; A().toast('Сначала добавьте сообщения'); return true; };

  /* ---------- 1. ещё вариант ---------- */
  const V = { set: '', bg: true, n: 0, last: null };
  function variant(set) {
    if (busyOr()) return; if (!$('tlVar')) { V.n = 0; V.set = ''; } if (typeof set === 'string') V.set = set; A().stop(); let r; A().change(() => { r = vary(A().P, { set: V.set, bg: V.bg }); }); V.n++; V.last = r;
    if (!r.gifts && !r.theme) { A().undo(); V.n--; A().toast('Для этого ролика другого варианта нет'); if (!$('tlVar')) return; } varDlg(); return r;
  }
  function varDlg() {
    const P = A().P, own = !P.mix && styleOf(slots(P)), sets = setsFor(P), has = slots(P).some(s => s.g.kind === 'nft'), y = $('dlgBody').scrollTop, open = !!$('tlVar'), x = open ? $('tlVar').querySelector('.hues')?.scrollLeft : 0, r = V.last || {}, S = [...new Set(slots(P).map(s => s.id))];
    const what = r.gifts ? r.set ? 'Набор «' + setName(r.set) + '»' : r.name ? 'Другие ' + r.name : 'Другие подарки' : 'Подарки прежние', f = P.chat.wallImage ? 'на фоне ваше фото' : 'фон «' + themeName(P.chat.theme) + '»';
    A().dlg(`<div id="tlVar"><h2>Ещё вариант</h2><p>Слова, порядок и время те же. ${esc(what)}, ${esc(f)}.</p><div class="tl-fr">${cvsOf(P, 3)}</div>
    ${S.length ? `<div class="tl-gs">${S.slice(0, 12).map(id => `<img src="${esc(G().url(id))}" alt="">`).join('')}</div>` : '<p class="hint">Подарков в ролике нет, поэтому меняется только фон.</p>'}
    ${has ? `<label class="f">Какие подарки брать</label><div class="hues">${[['', own ? 'Как в ролике' : 'Сам подберу'], ...sets.map(s => [s.id, s.name])].map(([k, n]) => `<button type="button" data-d="tl:vset:${k}" class="${V.set === k ? 'on' : ''}" aria-pressed="${V.set === k}">${esc(n)}</button>`).join('')}</div>` : ''}
    <label class="chk">Менять и фон<input type="checkbox" id="tlBg" ${V.bg ? 'checked' : ''}></label>
    <div class="tl-2">${btn('variant', ico('dice') + 'Ещё вариант', 'pri')}${btn('vback', A().ico('undo') + 'Вернуть')}</div></div>`);
    const b = $('tlVar').querySelector('[data-d="tl:vback"]'); b.disabled = !V.n; if (open) $('dlgBody').scrollTop = y; const h = $('tlVar').querySelector('.hues'); if (h) h.scrollLeft = x; $('tlBg').onchange = e => { V.bg = e.target.checked; };
    shot($('tlVar').querySelectorAll('canvas'), P).then(() => A().draw());
  }
  function varBack() { if (!V.n) return; A().undo(); V.n--; V.last = null; const P = A().P; varDlg(); $('tlVar').querySelector('p').textContent = V.n ? 'Вернули прошлый вариант.' : 'Вернули как было до вариантов.'; G().need(P).then(() => A().draw()); }

  /* ---------- 2. пачка из трёх ---------- */
  const packs = () => LS().get('cs.packs') || {}, DONE = new Map(); // DONE: собранные видео, пока студия открыта
  const base = () => { const L = packs(), id = A().pid; if (L[id]) return id; const b = Object.keys(L).find(k => L[k].ids.includes(id)); return b && load(b) ? b : id; }, load = id => id === A().pid ? A().P : A().projects.load(id), keyOf = p => JSON.stringify(Object.assign({}, p, { name: '' }));
  function keep(id, p, after) { LS().set('cs.p.' + id, p); const L = LS().get('cs.index') || [], x = L.find(q => q.id === id), v = { id, name: p.name, at: Date.now(), n: p.items.length }; if (x) Object.assign(x, v); else L.splice(L.findIndex(q => q.id === after) + 1, 0, v); LS().set('cs.index', L); }
  const bones = p => JSON.stringify([p.items.map(i => [i.kind, i.who, i.text, i.line, i.gap, i.act, i.hold]), p.people.map(x => [x.name, x.avatar]), p.chat.title, p.chat.caption]); // слова и время: изменились — пачке нужны новые варианты
  const heavy = p => { const L = giftsOf(p), S = slots(p).filter(s => s.g.kind === 'nft'); return S.length ? L.concat(S[S.length - 1].id) : L; }; // последний подарок ролика самый заметный: у соседей он не повторяется
  function brew(b, all) { // три варианта одного ролика: недостающие создаём, all — все заново
    const src = load(b), L = packs(), ids = (L[b]?.ids || []).slice(0, 3), no = [src.chat.theme], skip = heavy(src).slice(-1); let last = b;
    for (let i = 0; i < 3; i++) { const have = ids[i] && load(ids[i]); if (have && !all) { no.push(have.chat.theme); skip.push(...heavy(have)); last = ids[i]; continue; } if (have && ids[i] === A().pid) { A().change(() => vary(A().P, { no, skip })); no.push(A().P.chat.theme); skip.push(...heavy(A().P)); continue; } const p = copy(src); p.name = (src.name || 'Ролик').replace(/ · \d$/, '') + ' · ' + (i + 1); const r = vary(p, { no, skip }); no.push(r.theme || ''); skip.push(...heavy(p)); if (!have) ids[i] = A().uid('pr'); keep(ids[i], p, last); last = ids[i]; }
    L[b] = { ids, sk: ids.includes(A().pid) && !all || !all && L[b]?.ids?.length === 3 ? L[b].sk : bones(src) }; const live = new Set((LS().get('cs.index') || []).map(x => x.id)); Object.keys(L).forEach(k => { if (k !== b && !live.has(k)) delete L[k]; }); LS().set('cs.packs', L); return ids;
  }
  let K = null; // { b, ids } — открытая пачка
  function pack(all) {
    if (busyOr() || window.CATALOG?.gate?.('pack')) return; A().stop(); const b = base(); K = { b, ids: brew(b, all === true) }; const old = packs()[b]?.sk !== bones(load(b));
    const ready = K.ids.every(id => DONE.get(id)?.key === keyOf(load(id)));
    A().dlg(`<div id="tlPack"><h2>Пачка из трёх</h2><p>Тот же ролик с разными подарками и фоном. Все три уже лежат в «Моих роликах».</p>
    <div class="tl-pk">${K.ids.map((id, i) => { const p = load(id); return `<div data-i="${i}"><button type="button" class="tl-pv" data-d="tl:popen:${i}" aria-label="Открыть вариант ${i + 1}">${cvsOf(p, 1)}<i>${i + 1}</i></button><button type="button" class="btn" data-d="tl:pswap:${i}">Заменить</button><button type="button" class="btn" data-d="tl:popen:${i}">Открыть</button></div>`; }).join('')}</div>
    <div class="row">${ready ? btn('pdone', 'Показать готовые видео', 'pri') : btn('pgo', A().ico('film') + 'Собрать три видео', 'pri')}${btn('pnew', ico('dice') + 'Три новых варианта')}</div><p class="hint">${old ? 'Ролик с тех пор изменился: кнопка «Три новых варианта» возьмёт новый текст.' : 'Видео собираются по очереди, студию закрывать нельзя.'}</p></div>`);
    paintPack(); return K.ids;
  }
  async function paintPack(only) { const k = K; for (let i = 0; i < 3; i++) { if (only !== undefined && only !== i) continue; const c = $('tlPack')?.querySelector(`[data-i="${i}"] canvas`); if (!c || K !== k) return; await shot([c], load(k.ids[i])); } G().need(A().P).then(() => A().draw()); }
  function packSwap(i) {
    const id = K.ids[i], no = K.ids.map(x => load(x).chat.theme), skip = K.ids.filter(x => x !== id).flatMap(x => heavy(load(x))); if (id === A().pid) A().change(() => vary(A().P, { no, skip })); else { const p = load(id); vary(p, { no, skip }); keep(id, p); }
    DONE.delete(id); const g = $('tlPack').querySelector('[data-d="tl:pdone"]'); if (g) pack(); else paintPack(i);
  }
  async function packGo() {
    const ids = K.ids, n = ids.length; let stop = null;
    for (let i = 0; i < n && !stop; i++) {
      const id = ids[i], p = copy(load(id)), key = keyOf(load(id)); if (DONE.get(id)?.key === key) continue; let r; try { r = await A().rec(id, p, `${i + 1} из ${n}`); } catch (e) { r = { fail: String(e.message || e) }; }
      if (!r || r.cancelled || r.fail || !r.blob) { stop = r || {}; break; } const old = DONE.get(id); if (old) URL.revokeObjectURL(old.url);
      DONE.set(id, { key, url: URL.createObjectURL(r.blob), saved: false, file: new File([r.blob], (p.name || 'ролик ' + (i + 1)).replace(/[\\/:*?"<>|]/g, '').replace(/ · /g, ' ').trim() + '.' + r.ext, { type: r.blob.type || 'video/mp4' }) });
    }
    packDone(stop);
  }
  function packDone(stop) {
    const L = K.ids.map(id => ({ id, v: DONE.get(id), p: load(id) })), n = L.filter(x => x.v).length, tg = window.COVE_BOT?.inTg, phone = navigator.maxTouchPoints > 1;
    A().dlg(`<div id="tlDone"><h2>${n === 3 ? 'Три видео готовы' : n ? `Готово ${n} из 3` : 'Видео не собраны'}</h2><p>${stop?.fail ? 'Сборка остановилась' + (stop.hid ? ': студию свернули или экран погас.' : '.') + ' Готовые видео сохранены здесь, остальные можно собрать ещё раз.' : stop ? 'Вы остановили сборку.' + (n ? ' Готовые видео можно сохранить.' : '') : tg ? 'Отправьте каждое в чат: отдельная кнопка у каждого видео.' : phone ? 'Сохраните каждое по очереди: нажмите кнопку и выберите «Сохранить видео».' : 'Сохраните каждое видео.'}</p>
    ${L.map((x, i) => `<div class="tl-dn"><video ${x.v ? `src="${x.v.url}#t=0.1"` : ''} muted playsinline preload="metadata"></video><span><b>Вариант ${i + 1}</b><small>${esc(x.v ? (x.v.file.size / 1048576).toFixed(1).replace('.', ',') + ' МБ, фон «' + themeName(x.p.chat.theme) + '»' : 'Ещё не собран')}</small></span>${x.v ? `<button type="button" class="btn${x.v.saved ? '' : ' pri'}" data-d="tl:psave:${i}">${x.v.saved ? 'Сохранено' : tg ? 'Отправить' : 'Сохранить'}</button>` : ''}</div>`).join('')}
    <div class="row">${n < 3 ? btn('pgo', n ? 'Собрать остальные' : 'Собрать ещё раз', n ? '' : 'pri') : ''}${btn('pack', 'К вариантам')}</div></div>`);
  }
  async function packSave(i, b) { const v = DONE.get(K.ids[i]); if (!v) return; b.disabled = true; const was = b.textContent, ok = await A().saveFile(v.file, b); if (!ok) b.textContent = was; b.disabled = false; if (ok) { v.saved = true; b.textContent = 'Сохранено'; b.classList.remove('pri'); } }

  /* ---------- 3. проверка: совет, а не запрет ---------- */
  const PRE = '(?:а|о|на|по|ни|до|не|за|вы|от|об|при|про|пере|рас|раз|под)?', RU = [
    new RegExp('^' + PRE + 'ху(?:й|я|е|ю|и$|и[лтнщц]|ли$)'), /^(?:за|на|вы|до|от|о|об|по|про|пере|при|у|раз|разъ|разь|съ|сь|изъ|объ|обь|отъ|оть|подъ|подь|въ|взъ|недо|долбо|долба|мозго|ни)?еб(?!ит(?:д|$))(?:$|[аеиоуылнтсщ])/, /[а-я][оа]еб(?:$|[аеиуылнщ])/,
    /пизд|пизж/, /^(?:о|на|за|от|с|вы|рас|до)?пезд/, /^(?:вы|на|от|раз|у|по|за)?бляд|^бля(?:$|т)/, /^сук(?:а|и|е|у|ой|ою|ам|ами|ах)$/, /^суч(?:к[аиеу]$|кой$|ар|ий$)/, /^муд(?:а[кч]|ил|озвон|ень$)/, /^г[ао]ндон/, /^пид[оа]?р|^педик|^педрил|^педераст/, /^шлю[хш]/, /^залуп/, /^манд(?:а|ы|у|ой)$|^мандавош/, /^(?:по|на|за|вы|от|при|до|раз)?дроч/, /^(?:по|за|от|вы|пере)?трах(?:а[тлюейн]|ну)/
  ], EN = [/fuck|^fck|^fuk/, /^(?:bull|horse|dip)?shit/, /bitch/, /^(?:dumb|jack)?ass(?:hole)?(?:s|es)?$/, /^cunts?$/, /^dick(?:s|head|heads)?$/, /^puss(?:y|ies)$/, /^cock(?:s|sucker|suckers)?$/, /^whores?$/, /^sluts?$/, /^nigg(?:a|er)/, /^(?:bastard|faggot)s?$/, /^(?:suka|cyka|blya|bl?yat|blyat|blyad|ebat|nahui|nahuy|pohui|pohuy)$|^pizd|^pidor/];
  const MASK = /^(?:н[аи]|по|о)?ху?\*(?:[йяеюи]|$)|^п(?:и?\*з?д|из\*|\*е?ц)|^бл\*|^с\*к[аиеу]|^су\*[аиу]$|^(?:за|на|вы|у|по|до|про)?(?:е\*(?:ан|ат|ал|а|у|н|л|$)|\*б(?:ан|ат|ал|а|у|н|л))|^f\**[uc]?\*+[ck]|^sh\*t|^b\*tch/;
  const LIKE = { a: 'а', b: 'в', c: 'с', e: 'е', k: 'к', m: 'м', h: 'н', o: 'о', p: 'р', t: 'т', x: 'х', y: 'у', 3: 'з', 0: 'о', 6: 'б', 4: 'ч', '@': 'а' }, bare = w => w.replace(/(.)\1+/g, '$1');
  function rude(s) { // первое грубое слово в строке или ''
    s = String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[\u200b-\u200f\u2060\ufeff\u00ad]/g, ''); if (/操你|肏|去你[妈媽]|[他你][妈媽]的|傻[逼屄]/.test(s)) return s.match(/操你|肏|去你[妈媽]的?|[他你][妈媽]的|傻[逼屄]/)[0];
    s = s.replace(/(^|[^a-zа-я0-9])((?:[a-zа-я][ .\-_*]{1,2}){2,}[a-zа-я])(?![a-zа-я0-9])/g, (m, a, b) => a + b.replace(/[ .\-_*]/g, '')); // «с л о в о» и «с.л.о.в.о»
    for (const raw of s.split(/[\s,!?;:()«»"“”…/\\|]+/)) {
      if (!raw) continue; if (/[a-zа-я]/.test(raw) && /[*#@$%•]/.test(raw)) { const w = raw.replace(/[*#@$%•]+/g, '*').replace(/^[^a-zа-я*]+|[^a-zа-я*]+$/g, ''); if (/[a-zа-я]\*|\*[a-zа-я]/.test(w) && !/^\*[^*]+\*$/.test(w) && MASK.test(w)) return raw; }
      for (let w of raw.split(/[^a-zа-я0-9@]+/)) { if (w.length < 3 && w !== 'еб') continue; if (/[а-я]/.test(w)) w = [...w].map(c => LIKE[c] || c).join('').replace(/[^а-я]/g, ''); else { w = w.replace(/@/g, 'a').replace(/[^a-z]/g, ''); if (/^[acekmopxy]+$/.test(w) && w.length > 2) { const q = [...w].map(c => LIKE[c]).join(''); if (RU.some(r => r.test(q))) return raw; } if (EN.some(r => r.test(w) || r.test(bare(w)) && !/^as$/.test(bare(w)))) return raw; continue; }
        if (RU.some(r => r.test(w) || r.test(bare(w)))) return w; }
    }
    return '';
  }
  function phone(s) { for (const m of String(s || '').matchAll(/\+?\d[\d\s().\u2010-\u2015-]{5,20}\d/g)) { const q = m[0].trim(), d = q.replace(/\D/g, ''); if (q[0] === '+' && d.length >= 8 || d.length === 11 && /^[78]/.test(d) || d.length >= 10 && d.length <= 12 && (/\d{10}/.test(q) || /\(\d{3}\)/.test(q))) return q; } return ''; }
  const link = s => (String(s || '').match(/(?:https?:\/\/|www\.)\S+|(?:^|[^a-z0-9.@-])((?:t\.me|wa\.me|vk\.cc|bit\.ly)(?:\/\S*)?|[a-z0-9][a-z0-9-]*\.(?:ru|com|net|org|me|io|app|shop|site|xyz|online|store|info|link|gg|pro|club|su|by|kz|ua)(?![a-z0-9])(?:\/\S*)?)|[а-яё0-9-]+\.рф(?![а-яё])/i) || [''])[0].trim();
  const PROMO = [/(?:^|[^а-я])(?:дарю|подарю|раздам|отдам|дарим|подарим|разыграю)\s+(?:[а-я]+\s+){0,2}?(?:всем|каждому|подписчик)/, /(?:^|[^а-я])(?:всем|каждому)\s+(?:[а-я]+\s+){0,2}?(?:дарю|подарю|раздам|дарим|подарим|подарок|подарки|по\s+подарк)/, /раздаю(?!т)|раздаем(?![а-я])|раздач[аиуе]/, /бесплатн|халяв/, /подпи(?:шись|шитесь|сывай(?:ся|тесь)|ска)[^.!?\n]{0,30}(?:получ|забер|выигр|подар|приз)/, /розыгрыш(?![еа])|разыгрываю/, /\bfree\s+(?:gift|nft|star|stuff|money)|give\s?away(?!s?\w)|follow\s+(?:me\s+)?(?:and|to|&)\s+(?:get|win|receive)/];
  function promo(s) { const t = String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/не\s+(?=бесплатн)[а-я]+/g, ''); for (const r of PROMO) { const m = t.match(r); if (m) return m[0].replace(/^[^а-яa-z]+/, '').trim(); } return ''; }
  const said = p => [ // все слова, которые видно в ролике
    ...(p.items || []).flatMap(i => ['text', 'line', 'line2', 'caption', 'question', 'title', 'label', 'note', 'hook', 'ribbon'].map(k => [i[k], i.id]).concat((i.options || []).map(o => [o.t, i.id]))),
    [p.chat.caption, '', 'frame'], [p.chat.caption2, '', 'frame'], [p.chat.title, '', 'head'], [p.chat.groupName, '', 'head'], [p.chat.staged, '', 'phone'], ...(p.chat.outro?.on ? [[p.chat.outro.text, '', 'time'], [p.chat.outro.title, '', 'time']] : [])
  ].filter(x => typeof x[0] === 'string' && x[0].trim()).map(([s, id, look]) => ({ s: s.replace(/\*\*/g, ''), id, look }));
  function quick(p, pl) { // что не успеть прочитать: читают подряд, около 25 букв в секунду, а карточки выталкивают текст с экрана
    const out = [], done = new Set(); let r = 0; const own = i => i.kind === 'date' ? '' : i.kind === 'nft' || i.kind === 'flag' ? i.line : i.text, big = e => ({ nft: 0.62, flag: 0.5, photo: 0.5, video: 0.5, choice: 0.35, circle: 0.45, sticker: 0.3, poll: 0.3, date: 0.05 })[e.it.kind] ?? 0.05 + 0.035 * Math.ceil(String(e.it.text || '').length / 26);
    pl.list.forEach((e, i) => {
      const s = String(own(e.it) || '').trim(), n = (s.match(/[a-zа-яё0-9\u4e00-\u9fff]/gi) || []).length, k = s.toLowerCase(); if (n < 3 || done.has(k)) return; done.add(k); // повторы (спам) читать не нужно
      let sum = big(e), gone = pl.end; if (e.it.kind === 'lyric' || e.it.kind === 'notify') gone = Math.min(gone, e.show + (e.len || +e.it.len || 3.5)); else if (p.chat.solo) gone = pl.list.slice(i + 1).find(q => q.it.kind === 'nft')?.show ?? pl.end; else for (let j = i + 1; j < pl.list.length; j++) { const q = pl.list[j]; sum += big(q); if (sum > 1.12 || q.it.wipe) { gone = Math.min(gone, q.show); break; } }
      const typed = e.me && e.act > 0.4 && p.chat.typeInput !== false ? e.act * 0.7 : 0, from = Math.max(r, e.show - typed), want = 0.15 + n / 25, room = gone - from, see = Math.max(0, gone - e.show); if (room < want * 0.8) out.push({ id: e.it.id, s, room: see, want: 0.3 + n / 20, crowd: see >= want }); r = Math.min(gone, from + want);
    }); return out;
  }
  function pointSize(p) { const c = p.chat, f = C().FORMATS[c.format] ? c.format : 'vertical', z = clamp(+c.zoom || 1, 1, 1.35), full = f !== 'wide' && !(f !== 'vertical' && c.device), k = full ? { square: 0.8, portrait: 0.9, three: 0.94 }[f] || 1 : f === 'wide' ? 0.29 : Math.min(0.92, 0.92 * ratio(p) * 0.5625); return (+c.fontSize || 15) * z * k; } // сколько точек высотой текст, если смотреть ролик на телефоне
  const sec = v => v.toFixed(1).replace('.', ',').replace(',0', '') + ' с', cut = (s, n) => { s = s.replace(/\s+/g, ' ').trim(); return [...s].length > n ? [...s].slice(0, n).join('').trim() + '…' : s; };
  function check(p) {
    p = p || A().P; const out = [], pl = p === A().P ? A().PL : C().plan(p), once = new Set(), add = (kind, title, why, s, id, look) => { const k = kind + '|' + (s || '').toLowerCase(); if (once.has(k)) return; once.add(k); out.push({ kind, title, why, text: s ? cut(s, 90) : '', id: id || '', look: look || '' }); };
    const L = said(p); L.forEach(x => { const w = rude(x.s); if (w) add('rude', 'Грубое слово: «' + cut(w, 20) + '»', 'За мат ролик могут показывать меньшему числу людей или закрыть для младших. Лучше заменить слово на обычное.', x.s, x.id, x.look); });
    L.forEach(x => { const w = promo(x.s); if (w) add('promo', 'Похоже на раздачу: «' + cut(w, 32) + '»', 'Такие обещания часто принимают за обман, и на ролик могут пожаловаться. Если раздачи нет, лучше сказать иначе.', x.s, x.id, x.look); });
    L.forEach(x => { const w = phone(x.s); if (w) add('phone', 'Похоже на телефон: ' + w, 'Это может быть номер живого человека, и ему начнут звонить. Лучше убрать цифры.', x.s, x.id, x.look); });
    L.forEach(x => { const w = link(x.s); if (w) add('link', 'Ссылка в тексте: ' + cut(w, 36), 'В видео она не нажимается, а ролик могут принять за рекламу. Обычно хватает ника.', x.s, x.id, x.look); });
    const Q = quick(p, pl); Q.slice(0, 3).forEach(q => add('fast', 'Не успеть прочитать', (q.crowd ? 'Сообщения идут слишком плотно, глаз не поспевает за всеми. Добавьте паузу или сократите текст.' : `Текст виден ${sec(q.room)}, а на чтение нужно около ${sec(q.want)}. Добавьте паузу после него или сократите.`) + (Q.length > 3 && q === Q[2] ? ' Таких сообщений ещё ' + (Q.length - 3) + '.' : ''), q.s, q.id));
    const pt = pointSize(p); if (pt < 11.5 && L.some(x => x.id)) add('small', 'Мелкий текст', 'На телефоне придётся щуриться. Увеличьте текст сообщений или выберите формат во весь экран.', '', '', p.chat.format === 'wide' || p.chat.device ? 'frame' : 'size');
    if (pl.total < 5) add('short', 'Короткий ролик: ' + sec(pl.total), 'Зритель может не понять, что произошло. Добавьте сообщение или паузу в конце.', '', '', 'time'); if (pl.total > 60) add('long', 'Длинный ролик: ' + Math.round(pl.total) + ' с', 'До конца такие досматривают реже. Попробуйте убрать лишние сообщения или паузы.', '', '', 'time');
    return out;
  }
  const count = n => n + ' ' + A().plural(n, 'совет', 'совета', 'советов');
  function line(p) { let n = 0; try { n = check(p).length; } catch (e) { console.warn(e); return ''; } return n ? `<button type="button" class="tl-ck" data-d="tl:check">${ico('check')}<span>Перед публикацией: ${count(n)}</span>${ico('next')}</button>` : `<p class="tl-ck ok">${ico('check')}<span>Проверка: замечаний нет</span></p>`; }
  function checkDlg() {
    if (busyOr()) return; A().stop(); const L = checkDlg.L = check(A().P);
    A().dlg(`<div id="tlCheck"><h2>Проверка</h2>${L.length ? `<p>${count(L.length)[0].toUpperCase() + count(L.length).slice(1)}, решать вам: скачать ролик можно и так.</p>${L.map((x, i) => `<div class="tl-tip"><b>${esc(x.title)}</b>${x.text && !x.title.includes('«' + x.text + '»') ? `<q>${esc(x.text)}</q>` : ''}<p>${esc(x.why)}</p>${x.id || x.look ? btn('show:' + i, x.id ? 'Показать' : 'Открыть настройку') : ''}</div>`).join('')}` : '<p>Замечаний нет: грубых слов, номеров, ссылок и обещаний раздачи не видно, текст читается, длина удобная.</p>'}
    <div class="row">${btn('close', 'Понятно', L.length ? '' : 'pri')}</div></div>`);
  }
  function showTip(i) { const x = checkDlg.L[i]; if (!x) return; A().closeDlg(); if (x.id) A().show(x.id); else A().look(x.look); }

  /* ---------- 4. обложка ---------- */
  const SKYC = ['#78a9dc', '#2c5e9b', '#173f70'], FONT = '-apple-system, "SF Pro Display", Inter, "Segoe UI", Roboto, sans-serif', hex = c => '#' + c.map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join(''), tint = (h, k) => hex(rgb(h).map(v => k > 0 ? v + (255 - v) * k : v * (1 + k)));
  const colOf = g => g.c && g.c.length > 2 ? g.c : SKYC, LAY = { one: 'Один', fan: 'Веер', card: 'Карточка', grid: 'Сетка' };
  function box(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function setText(c, text, w, h, max, min, lines) { // самый крупный кегль, при котором надпись входит, и строки поровну
    const W = String(text).trim().split(/\s+/).filter(Boolean), f = s => `800 ${s}px ${FONT}`; if (!W.length) return { L: [], s: 0, lh: 0, h: 0, w: 0 };
    const wrap = lim => { const L = []; let l = ''; W.forEach(q => { const n = l ? l + ' ' + q : q; if (l && c.measureText(n).width > lim) { L.push(l); l = q; } else l = n; }); L.push(l); return L; };
    let s = max, L; for (; s > min; s -= 4) { c.font = f(s); L = wrap(w); if (L.length <= lines && L.length * s * 1.06 <= h && Math.max(...L.map(l => c.measureText(l).width)) <= w) break; }
    c.font = f(s); L = wrap(w); let lo = w * 0.4, hi = w; for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2, q = wrap(m); if (q.length <= L.length && Math.max(...q.map(l => c.measureText(l).width)) <= w) hi = m; else lo = m; } L = wrap(hi);
    const fit = l => { if (c.measureText(l).width <= w) return l; while (l.length > 1 && c.measureText(l + '…').width > w) l = l.slice(0, -1); return l + '…'; }; const room = Math.max(1, Math.floor(h / (s * 1.06))); if (L.length > Math.max(lines, room)) { L = L.slice(0, Math.min(lines, room)); L[L.length - 1] = fit(L[L.length - 1] + ' …'); } L = L.map(fit);
    return { L, s, lh: s * 1.06, h: L.length * s * 1.06, w: Math.max(...L.map(l => c.measureText(l).width)) };
  }
  function putText(c, T, x, y, color, center) { c.font = `800 ${T.s}px ${FONT}`; c.fillStyle = color; c.textAlign = center ? 'center' : 'left'; c.textBaseline = 'alphabetic'; T.L.forEach((l, i) => c.fillText(l, x, y + i * T.lh + T.s * 0.86)); }
  function bubble(c, T, x, y, col, ink, u) { // надпись в пузыре, как сообщение в чате: читается на любых обоях
    const px = 46 * u, py = 34 * u, w = T.w + px * 2, h = T.h + py * 2 - T.s * 0.06; c.save(); c.shadowColor = 'rgba(0,0,0,.16)'; c.shadowBlur = 26 * u; c.shadowOffsetY = 8 * u; c.fillStyle = col; box(c, x, y, w, h, Math.min(64 * u, h / 2)); c.fill(); c.restore();
    c.fillStyle = col; c.beginPath(); c.moveTo(x + 24 * u, y + h - 44 * u); c.bezierCurveTo(x + 22 * u, y + h - 14 * u, x + 8 * u, y + h - 3 * u, x - 16 * u, y + h); c.bezierCurveTo(x + 10 * u, y + h + 3 * u, x + 32 * u, y + h - 2 * u, x + 50 * u, y + h - 14 * u); c.closePath(); c.fill(); putText(c, T, x + px, y + py, ink); return h;
  }
  function tile(c, g, x, y, w, h, k, r, t) { // плитка: подарок на своём фоне
    const q = colOf(g), cx = x + w / 2, cy = y + h / 2, s = Math.min(w, h) * k, R = Math.max(w, h); c.save(); r ? box(c, x, y, w, h, r) : (c.beginPath(), c.rect(x, y, w, h)); c.clip(); const gr = c.createRadialGradient(cx, cy, 0, cx, cy, R * 0.72); gr.addColorStop(0, q[0]); gr.addColorStop(1, q[1]); c.fillStyle = gr; c.fillRect(x, y, w, h);
    if (g.kind === 'nft') G().ground(c, g.id, cx, cy, Math.max(R * 1.02, s / 0.63)); G().draw(c, g.id, cx, cy, s, poseOf(g.id, t)); c.restore();
  }
  const POSE = new Map(); // кадры, где подарок целый: печенье съедают, шкатулка бывает закрыта дымом
  function poseOf(id, k) {
    let L = POSE.get(id); const d = G().dur(id) || 1; if (!L) { const c = document.createElement('canvas'), N = 12, a = []; c.width = c.height = 48; const x = c.getContext('2d', { willReadFrequently: true });
      for (let i = 0; i < N; i++) { x.clearRect(0, 0, 48, 48); G().draw(x, id, 24, 24, 48, d * i / N); const D = x.getImageData(0, 0, 48, 48).data; let n = 0, haze = 0; for (let j = 3; j < D.length; j += 4) D[j] > 215 ? n++ : D[j] > 20 && haze++; a.push(n - haze * 0.5); }
      const top = Math.max(...a); const q = a.map((v, i) => [v, i / N]), ok = q.filter(z => z[0] >= top - Math.abs(top) * 0.1); L = (ok.length > 2 ? ok : q.sort((m, n) => n[0] - m[0]).slice(0, 3)).map(z => z[1]); if (G().has(id)) POSE.set(id, L); }
    return d * L[Math.round((k || 0) * 2.4) % L.length];
  }
  function wall(c, p, W, H) { const q = Object.assign(copy(p), { items: [], over: null, music: null }); Object.assign(q.chat, { format: H / W > 1.5 ? 'vertical' : 'three', frame: 'full', device: false, hideUi: true, caption: '', caption2: '', fadeOut: false, instant: true, outro: null, chroma: '', zoom: 1, snow: false, staged: '' }); C().render(c, q, 0.5, { media: A().M, plan: C().plan(q) }); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; }
  /* o: { p, lay, ids, text, nick, bg: 'gift' | 'theme', t } */
  function paint(cv, o) {
    const c = cv.getContext('2d'), W = cv.width, H = cv.height, tall = H / W > 1.5, u = W / 1080, X = 76 * u, top = (tall ? 262 : 84) * u, bot = H - (tall ? 262 : 58) * u, L = o.ids.map(id => G().get(id)).filter(Boolean), g = L[0]; if (!g) return; // у 9:16 всё важное стоит в средних 3:4: в сетке профиля видно только их
    const themed = o.bg === 'theme', T = C().theme(o.p), q = colOf(g), dark = tint(q[1], -0.18), lay = o.lay, NH = 40 * u; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.imageSmoothingQuality = 'high'; c.clearRect(0, 0, W, H);
    // место под надпись: подарку остаётся больше половины кадра
    const area = bot - top, th = area * (lay === 'grid' ? 0.2 : lay === 'card' ? 0.23 : 0.25), wide = W - X * 2, inB = themed || lay === 'card', Tx = setText(c, o.text, inB ? wide - 92 * u : wide, inB ? th - 40 * u : th, (lay === 'grid' ? 124 : inB ? 112 : 158) * u, 46 * u, 3), hasT = Tx.L.length > 0, headH = hasT ? Tx.h + (inB ? 68 * u : 0) : 0;
    const flat = lay === 'one' ? q[1] : lay === 'grid' ? dark : tint(q[1], lum(rgb(q[1])) < 0.03 ? 0.05 : -0.1), ink = lum(rgb(flat)) > 0.42 ? '#121317' : '#ffffff'; let nickInk = ink, nickY = bot - NH * 0.1, nickC = true;
    if (themed) { wall(c, o.p, W, H); const w = mean(hexes(T).length ? hexes(T) : ['#222']); nickInk = contrast(w, [255, 255, 255]) > 2.6 ? '#ffffff' : '#14161a'; } else { c.fillStyle = flat; c.fillRect(0, 0, W, H); }
    const head = () => { if (!hasT) return; if (inB) bubble(c, Tx, X, top, themed ? T.other : '#ffffff', themed ? T.ink : '#14161a', u); else putText(c, Tx, W / 2, top, ink, true); };
    const y0 = top + headH + (hasT ? 34 * u : 0), y1 = bot - NH - 26 * u, h = y1 - y0;
    if (lay === 'one') {
      const s = Math.min(W * 0.98, h), cx = W / 2, cy = y0 + h / 2, R = Math.max(s / 0.6, Math.max(cy, H - cy) * 2.02, W * 1.02);
      if (!themed) { const gr = c.createRadialGradient(cx, cy, 0, cx, cy, R * 0.5); gr.addColorStop(0, q[0]); gr.addColorStop(1, q[1]); c.fillStyle = gr; c.fillRect(0, 0, W, H); if (g.kind === 'nft') G().ground(c, g.id, cx, cy, R); // под надписью и ником фон ровный, узор туда не заходит
        const v = c.createLinearGradient(0, 0, 0, y0 + h * 0.2); v.addColorStop(0, flat); v.addColorStop(clamp((y0 - 20 * u) / (y0 + h * 0.2), 0, 0.95), flat); v.addColorStop(1, flat + '00'); if (hasT) { c.fillStyle = v; c.fillRect(0, 0, W, y0 + h * 0.2); } const b = c.createLinearGradient(0, H, 0, y1 - h * 0.12); b.addColorStop(0, flat); b.addColorStop(clamp((H - y1) / (H - y1 + h * 0.12), 0, 0.9), flat); b.addColorStop(1, flat + '00'); c.fillStyle = b; c.fillRect(0, y1 - h * 0.12, W, H); }
      G().draw(c, g.id, cx, cy, s, poseOf(g.id, o.t));
    } else if (lay === 'fan') {
      const F = L.slice(0, 3), n = F.length, cx = W / 2, K = Math.min(W, h * 1.18), b = 11 * u; // [сдвиг, верх 0 или низ 1, наклон, ширина]: главный впереди и внизу, у задних видно предмет
      const spots = n === 1 ? [[0, 0.5, 0, 0.78]] : n === 2 ? [[0.19, 0, 7, 0.5], [-0.17, 1, -5, 0.56]] : [[-0.235, 0, -8, 0.42], [0.235, 0, 8, 0.42], [0, 1, 0, 0.53]], who = n === 3 ? [F[1], F[2], F[0]] : n === 2 ? [F[1], F[0]] : F, top0 = y0 + 14 * u;
      who.forEach((g, i) => { const [dx, v, a, z] = spots[i], w = K * z, hh = Math.min(w * 1.08, h * 0.96), q = a * Math.PI / 180, half = (hh / 2 + b) * Math.cos(q) + (w / 2 + b) * Math.abs(Math.sin(q)); c.save(); c.translate(cx + dx * W, top0 + half + (y1 - top0 - half * 2) * v); c.rotate(q); c.save(); c.shadowColor = 'rgba(0,0,0,.34)'; c.shadowBlur = 54 * u; c.shadowOffsetY = 18 * u; c.fillStyle = '#ffffff'; box(c, -w / 2 - b, -hh / 2 - b, w + b * 2, hh + b * 2, 62 * u); c.fill(); c.restore(); tile(c, g, -w / 2, -hh / 2, w, hh, 0.93, 52 * u, o.t); c.restore(); });
    } else if (lay === 'card') {
      const p = copy(o.p), who = A().hero(), r = p.people.find(x => x.id === who.id) || p.people.find(x => !x.me) || p.people[0], src = p.items.find(i => i.gift === g.id), it = Object.assign({ gap: 0 }, G().item(g.id), src || {}, { id: 'cover', kind: 'nft', line: '', label: '-', who: r.id });
      Object.assign(p.chat, { nftK: 1, artK: 1.3, txtK: 1, noAttrs: true, noBtn: true, noFrame: false }); if (!themed && g.kind === 'star') A().setTheme(p.chat, 'sapphire');
      const tmp = document.createElement('canvas'); tmp.width = W; tmp.height = Math.round(Math.min(h, W * 0.94) / 0.88); const x = tmp.getContext('2d'); wall(x, p, 64, 64); x.clearRect(0, 0, W, tmp.height); C().nftThumb(x, W, tmp.height, p, it, r, undefined, A().M); // 0,88 — поля, которые оставляет миниатюра
      c.save(); c.shadowColor = 'rgba(0,0,0,.24)'; c.shadowBlur = 50 * u; c.shadowOffsetY = 18 * u; c.drawImage(tmp, 0, y0 + (h - tmp.height) / 2); c.restore();
    } else {
      const n = L.length >= 6 ? 6 : Math.min(4, L.length), D = []; let gy = tall ? top + headH + NH + 66 * u : top + headH + NH + 52 * u, gh; const cols = n === 6 ? 3 : n === 1 ? 1 : 2, rows = n > 3 ? 2 : n === 3 ? 2 : 1, cw = W / cols;
      gh = H - gy - (tall ? 262 * u : 0); const ch = gh / rows; if (n === 3) { D.push([0, 0, cw, gh], [cw, 0, cw, ch], [cw, ch, cw, ch]); } else for (let i = 0; i < n; i++) D.push([i % cols * cw, (i / cols | 0) * ch, cw, ch]);
      D.forEach(([x, y, w, hh], i) => tile(c, L[i], x, gy + y, w, hh, n === 6 ? 0.98 : 0.88, 0, o.t)); nickY = top + headH + 24 * u + NH;
    }
    head(); c.font = `600 ${34 * u}px ${FONT}`; c.fillStyle = nickInk; c.globalAlpha = 0.86; c.textBaseline = 'alphabetic'; const inl = lay === 'grid' && inB; c.textAlign = nickC && !inl ? 'center' : 'left'; c.fillText(o.nick, nickC && !inl ? W / 2 : X, nickY); c.globalAlpha = 1;
  }
  const firstWords = p => { const i = (p.items || []).find(i => ['text', 'choice', 'notify', 'lyric'].includes(i.kind) && String(i.text || '').trim()) || (p.items || []).find(i => String(i.line || '').trim()); return String(i ? i.text || i.line : p.chat.caption || '').replace(/\s+/g, ' ').trim(); };
  const giftsOf = p => [...new Set(slots(p).filter(s => !s.pick).map(s => s.id).concat(slots(p).map(s => s.id)))];
  let O = null, blob = null, bt = 0, pt = 0;
  async function cover(o = {}) {
    if (busyOr()) return; A().stop(); const p = A().P, all = giftsOf(p); if (!all.length) { A().toast('Сначала добавьте в ролик подарок'); return; }
    const same = O && O.pid === A().pid && O.all.join() === all.join(), nf = all.filter(id => G().get(id)?.kind === 'nft'), lead = nf[nf.length - 1] || all[0];
    if (!same) O = { pid: A().pid, all, lay: 'one', size: '3', bg: 'gift', t: 0, main: lead, text: '' , own: false }; Object.assign(O, o); if (!O.own) O.text = cut(firstWords(p), 60);
    if (O.lay !== 'one' && O.lay !== 'card' && all.length < 2) O.lay = 'one';
    A().dlg(`<div id="tlCover"><h2>Обложка</h2><div class="tl-cv"><canvas></canvas><button type="button" class="tl-po" data-d="tl:cpose" aria-label="Другая поза подарка">${ico('dice')}<span>Поза</span></button></div>
    <div class="seg tl-seg">${Object.entries(LAY).map(([k, n]) => `<button type="button" data-d="tl:clay:${k}" ${all.length < 2 && (k === 'fan' || k === 'grid') ? 'disabled' : ''}>${LICO[k]}<span>${n}</span></button>`).join('')}</div>
    <label class="f" for="tlText">Надпись</label><input type="text" id="tlText" value="${esc(O.text)}" maxlength="80" placeholder="Можно оставить пустой" autocomplete="off" enterkeyhint="done">
    ${all.length > 1 ? `<label class="f">Главный подарок</label><div class="tl-pick">${all.map(id => `<button type="button" data-d="tl:cmain:${esc(id)}" aria-label="${esc(G().get(id)?.name || 'Подарок')}"><img src="${esc(G().url(id))}" alt=""></button>`).join('')}</div>` : ''}
    <div class="tl-2 tl-op"><div class="seg">${[['gift', 'Цвет подарка'], ['theme', 'Фон чата']].map(([k, n]) => `<button type="button" data-d="tl:cbg:${k}">${n}</button>`).join('')}</div><div class="seg">${[['3', '3:4'], ['9', '9:16']].map(([k, n]) => `<button type="button" data-d="tl:csize:${k}">${n}</button>`).join('')}</div></div>
    <div class="row">${btn('csave', A().ico('save') + 'Сохранить картинку', 'pri')}</div><p class="hint" id="tlCh"></p></div>`);
    const i = $('tlText'); i.oninput = () => { O.text = i.value; O.own = true; clearTimeout(pt); pt = setTimeout(coverPaint, 90); }; i.onkeydown = e => { if (e.key === 'Enter') i.blur(); };
    const go = () => { coverPaint(); $('tlCover')?.querySelector('.tl-pick .on')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }; go(); await Promise.all([G().need(p), document.fonts?.load?.(`800 90px Inter`)].filter(Boolean)).catch(() => { }); if ($('tlCover')) go();
  }
  const lic = s => `<svg viewBox="0 0 24 24" aria-hidden="true">${s}</svg>`, LICO = { one: lic('<rect x="5" y="3.5" width="14" height="17" rx="3"/><circle cx="12" cy="13.5" r="4"/><path d="M8.5 6.8h7"/>'), fan: lic('<rect x="8" y="6" width="8" height="11" rx="2"/><path d="m8 8-3.7 1 2.3 8.5 1.8-.5M16 8l3.7 1-2.3 8.5-1.8-.5"/>'), card: lic('<rect x="6.5" y="8.5" width="11" height="12" rx="2.5"/><path d="M4 3.5h10v2.5H4zM9.5 17.5h5"/><circle cx="12" cy="12.8" r="2"/>'), grid: lic('<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>') };
  const coverOf = () => { const p = A().P; return { p, lay: O.lay, ids: [O.main, ...near(O.all, O.main)], text: O.text, nick: A().nick(), bg: O.lay === 'card' && O.bg === 'gift' ? 'gift' : O.bg, t: O.t }; };
  const near = (L, m) => { const N = L.filter(id => id !== m), nf = N.filter(id => G().get(id)?.kind === 'nft'); return nf.concat(N.filter(id => !nf.includes(id))); };
  function coverPaint() {
    const b = $('tlCover'); if (!b) return; const cv = b.querySelector('canvas'), H = O.size === '9' ? 1920 : 1440; if (cv.width !== 1080 || cv.height !== H) { cv.width = 1080; cv.height = H; cv.parentNode.style.setProperty('--ar', 1080 / H); } const was = G().exact; G().exact = true; try { paint(cv, coverOf()); } catch (e) { console.warn(e); } G().exact = was;
    const on = (k, v) => b.querySelectorAll(`[data-d^="tl:${k}:"]`).forEach(x => { const t = x.dataset.d === `tl:${k}:${v}`; x.classList.toggle('on', t); x.setAttribute('aria-pressed', t); }); on('clay', O.lay); on('cmain', O.main); on('cbg', O.bg); on('csize', O.size);
    $('tlCh').textContent = O.size === '9' ? '1080×1920. Главное стоит в середине: в сетке профиля края обрезаются.' : '1080×1440, так обложка видна в сетке профиля.'; const im = b.querySelector('.tl-cv img'); if (im) im.remove(); cv.hidden = false;
    blob = null; clearTimeout(bt); bt = setTimeout(() => cv.isConnected && cv.toBlob(x => { blob = x; }, 'image/png'), 350); // файл готовим заранее: окно «Поделиться» открывается только сразу после тапа
  }
  async function coverSave(b) {
    const cv = $('tlCover').querySelector('canvas'); b.disabled = true; try {
      const x = blob || await new Promise(r => cv.toBlob(r, 'image/png')), p = A().P, file = new File([x], ('Обложка ' + (p.name || 'ролик')).replace(/[\\/:*?"<>|]/g, '').trim() + '.png', { type: 'image/png' });
      if (window.COVE_BOT?.inTg && !(navigator.canShare && navigator.canShare({ files: [file] }))) { const im = new Image(); im.alt = 'Обложка'; im.src = cv.toDataURL('image/png'); cv.hidden = true; cv.after(im); $('tlCh').textContent = 'Нажмите на картинку и держите, затем выберите «Сохранить».'; $('dlgBody').scrollTop = 0; A().toast('Нажмите на картинку и держите, затем «Сохранить»'); }
      else await A().saveFile(file);
    } finally { b.disabled = false; }
  }

  /* ---------- 5. свой стиль ---------- */
  const style0 = () => LS().get('cs.style'); let Y = null;
  function own(p) { const s = style0(); if (!s || !s.on) return null; if (s.theme && C().THEMES[s.theme] && !p.chat.wallImage && !p.chat.chroma) dress(p, s.theme); if (s.set && nfts().length) vary(p, { set: s.set, bg: false, rnd: rand(p.name + s.set) }); return s.nick ? { nick: s.nick, avatar: s.avatar } : {}; } // вызывает mine(p) из app.js: ник и фото он ставит сам
  const styleRow = () => { const s = style0(); return `<div class="ml">${`<button type="button" data-d="tl:style">${A().ico('brush')}<span>Свой стиль</span><small>${s?.on ? 'Включён' : 'Выключен'}</small></button>`}</div>`; };
  function renick(nick, avatar) { const s = style0(); if (s) LS().set('cs.style', Object.assign(s, { nick, avatar })); }
  function style(keepY) {
    if (keepY !== true) { const s = style0() || {}, h = A().hero(); Y = { nick: $('pfNick')?.value.trim() || s.nick || A().nick(), avatar: s.avatar !== undefined ? s.avatar : h.avatar, theme: s.theme || '', set: s.set || '', on: style0() ? !!s.on : true }; }
    const T = C().THEMES, bg = v => v.wall[0] === 'r' ? `radial-gradient(circle at 55% 30%,${v.wall[1]},${v.wall[2]} 50%,${v.wall[3]})` : `linear-gradient(160deg,${v.wall[1]},${v.wall[2]})`, x = $('tlStyle')?.querySelector('.strip')?.scrollLeft, x2 = $('tlStyle')?.querySelector('.hues')?.scrollLeft, y = $('tlStyle') ? $('dlgBody').scrollTop : 0;
    A().dlg(`<div id="tlStyle"><h2>Свой стиль</h2><p>Задайте один раз, и новые ролики будут сразу ваши. Готовые ролики не изменятся.</p>
    <div class="pfMe"><button type="button" data-d="tl:sface" aria-label="Сменить фото">${A().avatar(Y.avatar, Y.nick)}</button><input type="text" id="tlNick" value="${esc(Y.nick)}" maxlength="40" aria-label="Ник" autocapitalize="off" autocomplete="off" spellcheck="false"></div>
    <label class="f">Тема чата</label><div class="themes strip"><button type="button" data-d="tl:sth:" class="${Y.theme ? '' : 'on'}" aria-pressed="${!Y.theme}"><i class="tl-any">${A().ico('film')}</i>Как в ролике</button>${Object.entries(T).filter(([, v]) => v.wall && /^#/.test(v.wall[1])).map(([k, v]) => `<button type="button" data-d="tl:sth:${k}" class="${Y.theme === k ? 'on' : ''}" aria-pressed="${Y.theme === k}"><i style="background:${bg(v)};--o:${v.other};--m:${v.me === '#fff' ? '#e8e8e8' : v.me}"></i>${v.n}</button>`).join('')}</div>
    <label class="f">Подарки NFT</label><div class="hues">${[['', 'Как в ролике'], ...G().SETS.filter(s => nfts().filter(g => G().inSet(g, s.id)).length >= 6).map(s => [s.id, s.name])].map(([k, n]) => `<button type="button" data-d="tl:sset:${k}" class="${Y.set === k ? 'on' : ''}" aria-pressed="${Y.set === k}">${esc(n)}</button>`).join('')}</div>
    <label class="chk">Ставить в каждый новый ролик<input type="checkbox" id="tlOn" ${Y.on ? 'checked' : ''}></label>
    <div class="row">${btn('ssave', 'Сохранить', 'pri')}${btn('close', 'Отмена')}</div></div>`);
    const st = $('tlStyle').querySelector('.strip'), on = st.querySelector('.on'), h = $('tlStyle').querySelector('.hues'), on2 = h.querySelector('.on'); st.scrollLeft = x ?? (on ? on.offsetLeft - st.offsetLeft - 90 : 0); h.scrollLeft = x2 ?? (on2 ? on2.offsetLeft - h.offsetLeft - 60 : 0); $('dlgBody').scrollTop = y;
  }
  const styRead = () => { if ($('tlNick')) { Y.nick = $('tlNick').value.trim() || Y.nick; Y.on = $('tlOn').checked; } };
  function face() { styRead(); const f = Y, file = () => { Y = f; style(true); A().pick('_tl', 'image/*'); }; if (!window.CATALOG?.face || !G()?.list.length) return file(); CATALOG.face(async id => { Y = f; if (id === 'file') return file(); if (/^gift:/.test(id || '')) await G().media(id.slice(5))?.p; Y.avatar = id; style(true); }, { cur: Y.avatar, own: ['builtin:covesms'], title: 'Фото' }); }
  function styleSave() { styRead(); LS().set('cs.style', Y); const on = Y.on; A().closeDlg(); if (on) A().toast('Новые ролики будут такими. Этот тоже?', 'Да', () => { A().change(() => A().mine(A().P)); G().need(A().P).then(() => A().draw()); }); else A().toast('Сохранено, стиль выключен'); }

  /* ---------- 6. поменять у всех: размер, дизайн номеров, фон, ник и кнопка сразу во всём ролике ---------- */
  const isNum = i => i.kind === 'nft' && /^num:/.test(i.art || ''), wallBg = v => v.wall[0] === 'r' ? `radial-gradient(circle at 55% 30%,${v.wall[1]},${v.wall[2]} 50%,${v.wall[3]})` : `linear-gradient(160deg,${v.wall[1]},${v.wall[2]})`;
  const chip = (d, on, n) => `<button type="button" data-d="tl:${d}" class="${on ? 'on' : ''}" aria-pressed="${!!on}">${esc(n)}</button>`, SIZE = [[0.7, 'Мельче'], [0.8, 'Обычные'], [0.9, 'Крупнее'], [1, 'Большие']];
  function all() {
    if (busyOr()) return; A().stop(); const P = A().P, c = P.chat, N = P.items.filter(isNum), T = C().THEMES, gifts = P.items.some(i => i.kind === 'nft'), y = $('tlAll') ? $('dlgBody').scrollTop : 0, X = [...($('tlAll')?.querySelectorAll('.hues,.strip') || [])].map(e => e.scrollLeft), des = N.length && N.every(i => (i.design || 'strip') === (N[0].design || 'strip')) ? N[0].design || 'strip' : '', size = SIZE.reduce((a, b) => Math.abs(b[0] - (+c.nftK || 0.8)) < Math.abs(a[0] - (+c.nftK || 0.8)) ? b : a)[0], hero = P.people.find(p => !p.me);
    A().dlg(`<div id="tlAll"><h2>Поменять у всех</h2><div class="tl-fr">${cvsOf(P, 3)}</div>
    ${N.length ? `<label class="f">Дизайн всех номеров</label><div class="hues">${Object.entries(C().DESIGNS).map(([k, n]) => chip('ades:' + k, des === k, n)).join('')}</div>` : ''}
    ${gifts ? `<label class="f">Размер подарков</label><div class="seg">${SIZE.map(([k, n]) => `<button type="button" data-d="tl:asize:${k}" class="${size === k ? 'on' : ''}">${n}</button>`).join('')}</div>` : ''}
    <label class="f">Фон чата</label><div class="themes strip">${Object.entries(T).filter(([, v]) => v.wall && /^#/.test(v.wall[1])).map(([k, v]) => `<button type="button" data-d="tl:ath:${k}" class="${!c.wallImage && c.theme === k ? 'on' : ''}"><i style="background:${wallBg(v)};--o:${v.other};--m:${v.me === '#fff' ? '#e8e8e8' : v.me}"></i>${v.n}</button>`).join('')}</div>
    ${hero ? `<label class="f" for="tlName">Ник собеседника</label><input type="text" id="tlName" value="${esc(c.title || hero.name)}" maxlength="40" autocapitalize="off" autocomplete="off" spellcheck="false">` : ''}
    ${gifts ? `<label class="chk">Кнопка «Посмотреть» на карточках<input type="checkbox" id="tlBtn" ${c.noBtn ? '' : 'checked'}></label><label class="chk">Конфетти у подарков<input type="checkbox" id="tlConf" ${c.confetti === 'off' ? '' : 'checked'}></label>` : ''}
    <div class="row">${btn('close', 'Готово', 'pri')}</div></div>`);
    const w = $('tlAll'); w.querySelectorAll('.hues,.strip').forEach((e, i) => { const on = e.querySelector('.on'); e.scrollLeft = X[i] ?? (on ? on.offsetLeft - e.offsetLeft - 90 : 0); }); $('dlgBody').scrollTop = y;
    if ($('tlName')) $('tlName').onchange = e => { const v = e.target.value.trim(); if (v && hero) { const was = c.title || hero.name, h = hero.name; set(() => { P.items.forEach(i => ['label', 'title', 'text'].forEach(k => { if (typeof i[k] === 'string' && was && i[k].includes(was)) i[k] = i[k].split(was).join(v); })); if (h === was || !c.title || h.replace(/^@/, '') === was.replace(/^@/, '')) hero.name = v; c.title = v; }); } };
    if ($('tlBtn')) $('tlBtn').onchange = e => set(() => { c.noBtn = !e.target.checked; }); if ($('tlConf')) $('tlConf').onchange = e => set(() => { c.confetti = e.target.checked ? c.confettiWas || 'round' : (c.confettiWas = c.confetti || '', 'off'); });
    shot(w.querySelectorAll('canvas'), P).then(() => A().draw());
  }
  const set = f => { A().change(f); all(); };

  /* ---------- 7. длина ролика: всё ускоряется или замедляется поровну ---------- */
  let LN = null; const secs = v => String(+v.toFixed(1)).replace('.', ',');
  function scaled(src, k) { // ролик, где паузы, набор и виджеты в k раз длиннее
    const p = copy(src), pl = C().plan(src); p.items.forEach((it, i) => { const e = pl.list[i], g = +it.gap || 0; if (g > 0) it.gap = +(g * k).toFixed(3); if (e.act > 0 || it.act > 0) it.act = +(e.act * k).toFixed(3); if (window.WIDGETS?.has(it.kind)) it.len = +(WIDGETS.len(it) * Math.max(k, 0.3)).toFixed(2); else if (it.kind === 'lyric') it.len = +((+it.len || 3) * k).toFixed(2); if (it.kind === 'nft' || it.kind === 'flag') { const box = (it.open ?? (it.kind === 'nft' ? 'box' : '')) && it.open !== 'big', h = it.hold !== undefined && it.hold !== '' ? +it.hold : box ? 2.4 : 1.2; it.hold = +(h * k).toFixed(3); } });
    p.chat.endPause = +Math.max(0.05, (+p.chat.endPause || 1.5) * k).toFixed(2); if (+p.chat.startPause > 0) p.chat.startPause = +(p.chat.startPause * k).toFixed(2); return p;
  }
  function fitLen(src, want) { let a = 0.05, b = 12; for (let i = 0; i < 26; i++) { const m = Math.sqrt(a * b); C().plan(scaled(src, m)).total < want ? a = m : b = m; } return scaled(src, Math.sqrt(a * b)); }
  function length() {
    if (busyOr()) return; A().stop(); const now = C().plan(A().P).total; LN = { src: copy(A().P), now, want: Math.round(now), n: 0 };
    A().dlg(`<div id="tlLen"><h2>Длина ролика</h2><p>Сейчас ${secs(now)} с. Паузы и набор станут короче или длиннее поровну, слова и порядок не изменятся.</p>
    <div class="tl-big"><b id="tlLv">${Math.round(now)}</b><span id="tlLu">${A().plural(Math.round(now), 'секунда', 'секунды', 'секунд')}</span></div><input type="range" id="tlLr" min="3" max="60" step="1" value="${clamp(Math.round(now), 3, 60)}" aria-label="Длина в секундах">
    <div class="hues">${[7, 10, 15, 20, 30, 45, 60].map(v => chip('lset:' + v, 0, v + ' с')).join('')}</div><p class="hint" id="tlLh">Для TikTok обычно хватает 7–20 секунд.</p><div class="row">${btn('lgo', 'Применить', 'pri')}${btn('close', 'Отмена')}</div></div>`);
    $('tlLr').oninput = e => { LN.want = +e.target.value; $('tlLv').textContent = LN.want; $('tlLu').textContent = A().plural(LN.want, 'секунда', 'секунды', 'секунд'); const k = LN.want / LN.now; $('tlLh').textContent = Math.abs(k - 1) < 0.05 ? 'Почти как сейчас.' : k < 1 ? 'Быстрее примерно в ' + secs(1 / k) + ' раза.' + (k < 0.45 ? ' Текст могут не успеть прочитать.' : '') : 'Медленнее примерно в ' + secs(k) + ' раза.'; };
  }
  const lset = v => { $('tlLr').value = v; $('tlLr').oninput({ target: $('tlLr') }); };
  function lgo() { const p = fitLen(LN.src, LN.want), P = A().P; A().change(() => { P.items = p.items; P.chat.endPause = p.chat.endPause; if (p.chat.startPause !== undefined) P.chat.startPause = p.chat.startPause; }); A().closeDlg(); A().seek(0); const r = C().plan(P).total; A().toast(Math.abs(r - LN.want) < 0.6 ? 'Теперь ролик ' + secs(r) + ' с' : 'Ближе не получилось: ' + secs(r) + ' с'); }

  /* ---------- 8. спам: много подарков или номеров подряд ---------- */
  const LANDS = ['JP', 'US', 'FR', 'KR', 'BR', 'GB', 'IT', 'CA', 'ES', 'DE', 'TH', 'SE', 'MX', 'TR', 'NO', 'PL', 'VN', 'NL', 'FI', 'PT'], SP = { what: 'bear', n: 12, dt: 0.25 };
  const nftOf = re => () => { const L = nfts().filter(g => re.test(g.name)); return i => ({ gift: L[i % L.length].id }); }, one = re => () => { const g = stars().find(x => re.test(x.name)) || stars()[0]; return () => ({ gift: g.id }); };
  const SPAM = { bear: ['Мишки', one(/ангел/i)], mam: ['Мамонты', nftOf(/^Cove Mammoth$/)], heart: ['Сердца', one(/^сердце/i)], rose: ['Розы', one(/^роза/i)], toy: ['NFT-мишки', nftOf(/^Toy Bear$/)], num: ['Номера', () => i => ({ num: LANDS[i % LANDS.length], d: 'gift' })], numice: ['Номера во льду', () => i => ({ num: LANDS[i % LANDS.length], d: 'ice' })], nummam: ['Номера с мамонтом', () => i => ({ num: LANDS[i % LANDS.length], d: 'mammoth' })] };
  function spam() {
    if (window.CATALOG?.gate?.('spam')) return; A().stop(); const has = k => { try { return !!SPAM[k][1]()(0); } catch (e) { return false; } }, x = $('tlSpam')?.querySelector('.hues')?.scrollLeft || 0;
    A().dlg(`<div id="tlSpam"><h2>Много подарков</h2><p>Карточки пойдут одна за другой и встанут в конец этого ролика.</p><label class="f">Что летит</label><div class="hues">${Object.keys(SPAM).filter(has).map(k => chip('swhat:' + k, SP.what === k, SPAM[k][0])).join('')}</div>
    <label class="f" for="tlSn">Сколько<output>${SP.n}</output></label><input type="range" id="tlSn" min="3" max="40" step="1" value="${SP.n}"><label class="f" for="tlSd">Как часто<output>${String(SP.dt).replace('.', ',')} с</output></label><input type="range" id="tlSd" min="0.1" max="1" step="0.05" value="${SP.dt}"><p class="hint" id="tlSh"></p><div class="row">${btn('sgo', 'Добавить', 'pri')}${btn('close', 'Отмена')}</div></div>`);
    $('tlSpam').querySelector('.hues').scrollLeft = x; const f = () => { SP.n = +$('tlSn').value; SP.dt = +$('tlSd').value; $('tlSn').previousElementSibling.lastChild.textContent = SP.n; $('tlSd').previousElementSibling.lastChild.textContent = String(SP.dt).replace('.', ',') + ' с'; $('tlSh').textContent = 'Займёт ' + secs(SP.n * SP.dt) + ' с.'; }; $('tlSn').oninput = $('tlSd').oninput = f; f();
  }
  function sgo() {
    const g = SPAM[SP.what][1](), who = A().hero().id, L = Array.from({ length: SP.n }, (_, i) => { const r = g(i), o = { who, open: '', gap: i ? +(SP.dt - 0.01).toFixed(3) : 0.4, hold: 0.01, label: '', confetti: SP.dt > 0.3 || i % 4 === 0 || i === SP.n - 1, hop: 0 }; if (i === SP.n - 1) o.hold = 1.2; delete o.hop; return r.num ? Object.assign(o, { art: 'num:strip', country: r.num, design: r.d, back: 'auto', num: '-', move: r.d === 'ice' ? 'live' : undefined, skin: r.d === 'mammoth' ? Object.keys(MAMMOTH.SKINS)[i % 10] : undefined }) : Object.assign({}, G().item(r.gift), o, { label: '' }); });
    L.forEach(o => Object.keys(o).forEach(k => o[k] === undefined && delete o[k])); const P = A().P, last = P.items[P.items.length - 1]; if (last) A().select(last.id, true); const r = A().addMany(L); A().closeDlg(); A().pane('video'); A().select(r[0].id, true); G().need(P).then(() => A().draw()); A().toast('Добавлено: ' + r.length, 'Смотреть', () => { const e = C().plan(P).list.find(x => x.it.id === r[0].id); A().seek(Math.max(0, (e?.show || 0) - 0.4)); A().play(); });
  }

  /* ---------- входы: строка в меню ролика и кнопка «Ещё» под роликом ---------- */
  const WAYS = [/* own */...(window.BEST ? [['loop', 'loop', 'По кругу', 'Повтор по кругу', 'Конец ролика плавно переходит в начало']] : []), /* /own */['variant', 'dice', 'Вариант', 'Ещё вариант', 'Другие подарки и фон, слова те же'], ['pack', 'pack', 'Пачка', 'Пачка из трёх', 'Три разных видео из одного ролика'], ['cover', 'cover', 'Обложка', 'Обложка', 'Картинка, где подарки крупно'], ['check', 'check', 'Проверка', 'Проверка', 'Слова, скорость и длина'], ['all', 'all', 'У всех', 'Поменять у всех', 'Дизайн номеров, размер, фон и ник сразу везде'], ['length', 'len', 'Длина', 'Длина ролика', 'Ускорить или растянуть под нужные секунды'], ['spam', 'spam', 'Много', 'Много подарков', 'Мишки, мамонты или номера подряд, до 40 штук'], ['style', 'brush', 'Стиль', 'Свой стиль', 'Ваш ник и фон сразу в новых роликах']];
  const lk = d => d === 'spam' || d === 'pack' ? '<i class="lk" role="img" aria-label="По подписке"></i>' : ''; // замок виден только на бесплатных минутах
  const tiles = () => `<div class="tl-way">${WAYS.map(([d, i, n]) => `<button type="button" data-d="tl:${d}">${ico(i)}<span>${n}</span>${lk(d)}</button>`).join('')}</div>`;
  const more = () => { if (busyOr()) return; A().stop(); A().dlg(`<h2>Что сделать с роликом</h2><div class="ml tl-ml">${WAYS.map(([d, i, , n, s]) => `<button type="button" data-d="tl:${d}">${ico(i)}<span>${n}<small>${s}</small></span>${lk(d)}</button>`).join('')}</div>`); };
  const mount = () => {
    document.querySelector('.transport')?.insertAdjacentHTML('afterend', `<div id="tWays" role="group" aria-label="Что сделать с роликом">${WAYS.map(([d, i, n, t]) => `<button type="button" data-d="tl:${d}" title="${t}">${ico(i)}<span>${n}</span>${lk(d)}</button>`).join('')}</div>`);
    document.querySelector('.transport .tsel')?.insertAdjacentHTML('beforebegin', `<button type="button" id="tAdd" data-act="plus"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg><span>Добавить</span></button><button type="button" id="tMore" data-d="tl:more" title="Вариант, пачка, обложка, проверка">${ico('more')}<span>Ещё</span></button>`);
  }; document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', mount) : setTimeout(mount); // значки берём у студии, она загружается последней
  const ACT = {
    more, variant: () => variant(), vset: k => variant(k), vback: varBack, pack: () => pack(), pnew: () => pack(true), pswap: i => packSwap(+i), pgo: packGo, pdone: () => packDone(), psave: (i, b) => packSave(+i, b), popen: i => { const id = K.ids[+i]; A().closeDlg(); if (id !== A().pid) A().projects.open(id); A().pane('video'); },
    check: checkDlg, show: i => showTip(+i), cover: () => cover(), clay: k => { O.lay = k; coverPaint(); }, cbg: k => { O.bg = k; coverPaint(); }, csize: k => { O.size = k; coverPaint(); }, cmain: k => { O.main = k; coverPaint(); }, cpose: () => { O.t++; coverPaint(); }, csave: (_, b) => coverSave(b),
    /* own */loop: () => window.BEST.loop(), /* /own */all: () => all(), ades: k => set(() => A().P.items.filter(isNum).forEach(i => { i.design = k; if (k === 'ice') i.move = i.move || 'live'; if (i.back === 'black' && k !== 'nft') i.back = 'auto'; })), asize: k => set(() => { A().P.chat.nftK = +k; }), ath: k => set(() => dress(A().P, k)), length, lset, lgo, spam: () => spam(), swhat: k => { SP.what = k; spam(); }, sgo,
    style: () => style(), sth: k => { styRead(); Y.theme = k; style(true); }, sset: k => { styRead(); Y.set = k; style(true); }, sface: face, ssave: styleSave, close: () => A().closeDlg()
  };
  document.addEventListener('click', e => { const b = e.target.closest?.('[data-d^="tl:"]'); if (!b || b.disabled || !A()?.P) return; const [, a, arg] = b.dataset.d.match(/^tl:(\w+):?(.*)$/s) || []; if (ACT[a]) { A().tap?.(); ACT[a](arg, b); } });

  window.TOOLS = { clean, all, length, spam, fitLen, variant, vary, pack, check, checkDlg, line, cover, paint, style, own, styleRow, renick, photo: id => { if (Y) { Y.avatar = id; style(true); } }, tiles, more, slots, styleOf, pickTheme, rude, promo, phone, link, giftsOf, get cov() { return O && coverOf(); } };
})();
