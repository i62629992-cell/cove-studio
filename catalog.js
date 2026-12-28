/* © 2026 Cove (@covesms). Все права защищены: код и дизайн студии нельзя копировать без разрешения автора. All rights reserved, see LICENSE. */
/* Главное меню, витрина подарков и галерея сценариев.
   CATALOG.home() — меню, .gifts(el) — витрина внутри элемента, .songs() — сценарии, .mine() — мои ролики, .open(куда) — открыть нужное место по ссылке из бота. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id), H = $('home'), DD = $('dlgBody');
  const app = () => window.APP, G = () => window.GIFTS, C = () => window.CHAT, tap = () => window.COVE_BOT?.tap?.();
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const I = {
    home: '<path d="M4 11.3 12 4.5l8 6.8v7.200a2 2 0 0 1-2 2h-3.500V15h-5v5.500H6a2 2 0 0 1-2-2z"/>', gift: '<rect x="3.5" y="8" width="17" height="4.500" rx="1.500"/><path d="M5 12.500V18a2.500 2.500 0 0 0 2.500 2.500h9A2.500 2.500 0 0 0 19 18v-5.500M12 8v12.500M12 8S10.800 3.500 8 3.500a2.250 2.250 0 0 0 0 4.500zM12 8s1.200-4.500 4-4.500a2.250 2.250 0 0 1 0 4.500z"/>', brush: '<path d="M19.500 4.500c-4 1-8.500 5.500-10 8.500l1.500 1.500c3-1.500 7.500-6 8.500-10z"/><path d="M9 13.500c-2.500 0-3.500 1.500-3.500 3.500 0 1.200-.8 2-1.500 2.500 3.500.8 7-.5 7-4"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="3"/><path d="M8.2 10.5V7.8a3.8 3.8 0 0 1 7.6 0v2.7M12 14.6v2"/>',
    back: '<path d="m14.5 5-7 7 7 7"/>', next: '<path d="m9.5 5 7 7-7 7"/>', close: '<path d="m6 6 12 12M18 6 6 18"/>', help: '<path d="M9.2 9.3a2.9 2.9 0 1 1 4.3 2.6c-1 .6-1.5 1.2-1.5 2.4"/><path d="M12 17.6v.1"/><circle cx="12" cy="12" r="9"/>',
    film: '<rect x="3.5" y="5" width="17" height="14" rx="3"/><path d="M8 5v14M16 5v14M3.5 9.7H8M3.5 14.3H8M16 9.7h4.5M16 14.3h4.5"/>', plus: '<path d="M12 5v14M5 12h14"/>', face: '<circle cx="12" cy="8.5" r="4"/><path d="M4.5 20c.8-3.8 3.8-5.8 7.5-5.8s6.7 2 7.5 5.8"/>',
    snow: '<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5"/>', moon: '<path d="M20 14.3A8.3 8.3 0 1 1 9.7 4 6.6 6.6 0 0 0 20 14.3z"/>', find: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.3-4.3"/>',
    cam: '<path d="M4.5 8h3l1.6-2.5h5.8L16.5 8h3A1.5 1.5 0 0 1 21 9.5v8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5v-8A1.5 1.5 0 0 1 4.5 8z"/><circle cx="12" cy="13" r="3.4"/>', play: '<path d="M8 5.5v13l10.5-6.5z"/>', hand: '<path d="M9 11V5.5a1.75 1.75 0 0 1 3.5 0V10l4.6 1.1a2.5 2.5 0 0 1 1.9 2.5l-.7 4a4 4 0 0 1-3.9 3.4h-2.6a4 4 0 0 1-3.2-1.6L5 14.6a1.6 1.6 0 0 1 2.4-2.1L9 14"/><path d="M16 4.5h4.5M18.5 2.5l2 2-2 2"/>', dots: '<path d="M5.5 12h.1M12 12h.1M18.5 12h.1" stroke-width="3"/>', bars: '<path d="M5 20v-7M12 20V5M19 20v-10"/>', win: '<rect x="4" y="9.5" width="16" height="11" rx="3"/><path d="M8 5.5h8M10 2.5h4"/>', eye: '<circle cx="12" cy="12" r="9"/><path d="m8 12.2 2.8 2.8L16.2 9.5"/>', star: '<path d="M12 2.8l2.7 5.8 6.3.8-4.7 4.3 1.3 6.3L12 16.9 6.4 20l1.3-6.3L3 9.4l6.3-.8z" fill="#ffc23c" stroke="none"/>'
  };

  /* ---------- «коллекционный фон»: круглый градиент и бледные значки кругами ---------- */
  const P2 = typeof Path2D === 'undefined' ? null : { star: new Path2D('M12 1.5c.9 6.2 4.3 9.6 10.5 10.5-6.2.9-9.6 4.3-10.5 10.5C11.1 16.3 7.7 12.9 1.5 12 7.7 11.1 11.1 7.7 12 1.5z'), heart: new Path2D('M12 21C5 15.6 2.5 12.4 2.5 8.7c0-3 2.3-5.2 5.1-5.2 1.8 0 3.4.9 4.4 2.3 1-1.4 2.6-2.3 4.4-2.3 2.8 0 5.1 2.2 5.1 5.2 0 3.7-2.5 6.9-9.5 12.3z'), moon: new Path2D('M20.5 14.2A9 9 0 1 1 9.8 3.5a7.2 7.2 0 0 0 10.7 10.7z'), chat: new Path2D('M5 4h14a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3h-6.5L7 21.5V17H5a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3z'), play: new Path2D('M7 4.2c0-1 1-1.6 1.9-1.1l11 7.7c.8.6.8 1.8 0 2.4l-11 7.7c-.9.5-1.9-.1-1.9-1.1z') };
  function glyph(x, s, px, py, z, rot) {
    x.save(); x.translate(px, py); x.rotate(rot || 0);
    if (s[0] === '+') { x.font = `800 ${z * 0.72}px Inter, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, 0, 0); }
    else if (P2 && P2[s]) { x.scale(z / 24, z / 24); x.translate(-12, -12); x.fill(P2[s]); }
    x.restore();
  }
  function backdrop(cv, c, sym, o = {}) {
    const k = Math.min(2.5, window.devicePixelRatio || 1), w = o.w || cv.clientWidth, h = o.h || cv.clientHeight, x = cv.getContext('2d'); if (!w || !h) return;
    cv.width = Math.round(w * k); cv.height = Math.round(h * k); x.scale(k, k);
    const cx = w * (o.x ?? 0.5), cy = h * (o.y ?? 0.46), R = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy)), g = x.createRadialGradient(cx, cy, 0, cx, cy, R); g.addColorStop(0, c[0]); g.addColorStop(1, c[1]); x.fillStyle = g; x.fillRect(0, 0, w, h);
    const s0 = o.s || 20, gap = s0 * 2.1; x.fillStyle = c[2];
    for (let r = o.r || s0 * 3.1, i = 0; r < R + s0; r += gap, i++) { const n = Math.max(6, Math.round(2 * Math.PI * r / (gap * 1.15))), z = s0 * (1 - Math.min(0.4, i * 0.06)); x.globalAlpha = 0.5 * Math.pow(Math.max(0, 1 - r / (R + 70)), 0.8);
      for (let j = 0; j < n; j++) { const a = (j + (i % 2) / 2) / n * Math.PI * 2 - Math.PI / 2, px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r; if (px < -s0 || py < -s0 || px > w + s0 || py > h + s0) continue; glyph(x, sym[(i + j) % sym.length], px, py, z, 0); } }
  }
  /* ---------- картинки подарков: сразу неподвижная, живая — только у тех, что на экране ---------- */
  const SKY = ['#78a9dc', '#2c5e9b', '#173f70'];
  const one = id => G()?.get(id) || null, sub = g => g.kind === 'nft' ? g.model : `${g.stars} ${app().plural(g.stars, 'звезда', 'звезды', 'звёзд')}`;
  const pic = (id, live) => `<span class="c-gp" data-gp="${esc(id)}"${live ? ' data-live' : ''}><img src="${esc(G().url(id))}" alt="" loading="${live ? 'eager' : 'lazy'}" decoding="async"></span>`;
  let alive = [];
  function sleep(root) { alive = alive.filter(a => root && !root.contains(a.el) ? true : (a.h.destroy(), false)); }
  async function wake(root) {
    for (const el of root.querySelectorAll('[data-live]')) {
      el.removeAttribute('data-live'); const id = el.dataset.gp, g = one(id); if (!g || !G().live) continue; let ok = false; try { ok = await G().load(id); } catch (e) { }
      if (!ok || !el.isConnected) continue; const c = document.createElement('canvas'); el.append(c); const h = G().live(c, id, { bg: g.kind === 'nft' }); if (!h) { c.remove(); continue; } el.classList.add('on'); alive.push({ el, h });
    }
  }
  function paintBk(root) { root.querySelectorAll('canvas[data-bk]').forEach(cv => { const [c, s, o] = JSON.parse(cv.dataset.bk); backdrop(cv, c, s, o); }); }
  const bk = (c, s, o) => `<canvas class="c-bk" data-bk="${esc(JSON.stringify([c, s, o || {}]))}"></canvas>`;

  /* ---------- кадры роликов: рисуем по одному, чтобы ничего не дёргалось ---------- */
  const shots = new Map(); let jobs = [], busy = false;
  function run() { const j = jobs.shift(); if (!j) { busy = false; return; } if (j.el.isConnected) try { j.f(j.el); } catch (e) { console.warn(e); } setTimeout(() => requestAnimationFrame(run), 0); }
  const later = (el, f) => { jobs.push({ el, f }); if (!busy) { busy = true; requestAnimationFrame(run); } };
  const size = P => { const f = C().FORMATS[P.chat.format] || C().FORMATS.vertical; return f[1] / f[0]; };
  const drops = pl => pl.list.filter(e => e.it.kind === 'nft').map(e => e.reveal);
  // последний кадр: всё уже показано, конфетти улеглось; у роликов с затемнением — чуть раньше
  const peak = (P, pl, at) => { const e = drops(pl).pop(); return at || Math.max(e === undefined ? 0 : Math.min(pl.total - 0.05, e + 0.9), pl.total - (P.chat.fadeOut !== false || P.chat.outro?.on ? 0.75 + (P.chat.outro?.on ? P.chat.outro.len || 3 : 0) : 0.05)); };
  const calmAt = (P, pl, at) => { const e = peak(P, pl, at); if (at) return e; const T = pl.list.map(i => i.show).filter(t => t < e), gap = t => { let g = 9; for (const s of T) if (s <= t) g = Math.min(g, t - s); return Math.min(g, 0.5); }; let b = e, m = gap(e); for (let t = e; m < 0.5 && t > Math.max(0.6, e * 0.35); t -= 0.05) if (gap(t) > m + 0.01) { m = gap(t); b = t; } return b; };
  function still(P, w, at) { P = Object.assign({}, P, { chat: Object.assign({}, P.chat, { blur: false }) }); const pl = C().plan(P), c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * size(P)); C().render(c.getContext('2d'), P, calmAt(P, pl, at), { media: app().M, plan: pl }); c._len = pl.total; return c; }
  // готовых сценариев в студии бота нет: их место занимают ролики с одним подарком, их id начинается с g:
  const plain = () => !app().TEMPLATES.length;
  const T = id => { const x = app().TEMPLATES.find(q => q.id === id); if (x || !/^g:/.test(id || '')) return x; const k = id.slice(2), g = k[0] === '+' ? window.FLAGS.list.find(f => f.code === k.slice(1)) : one(k); return g ? { id, name: g.name, desc: k[0] === '+' ? 'номер +' + g.dial : g.kind === 'nft' ? 'NFT, модель ' + g.model : 'подарок за ' + sub(g), make: () => app().single(k) } : undefined; };
  const make = (x, end) => { const P = app().mine(x.make(end || 'nft')); app().fix(P); return P; };
  function fill(root) {
    root.querySelectorAll('[data-shot]').forEach(el => later(el, async () => {
      const [k, id] = el.dataset.shot.split(/:(.*)/s), w = +el.dataset.w || 300, key = k + id + w + (k === 'p' ? (app().projects.list().find(x => x.id === id) || {}).at : ''); el.removeAttribute('data-shot');
      let c = shots.get(key); if (!c) { const P = k === 't' ? make(T(id)) : app().projects.load(id); if (!P) return; app().fix(P); if (G()?.need) await Promise.race([G().need(P).catch(() => { }), new Promise(r => setTimeout(r, 2500))]); c = still(P, w, k === 't' && (T(id) || {}).shot); shots.set(key, c); if (shots.size > 80) shots.delete(shots.keys().next().value); }
      const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; o.getContext('2d').drawImage(c, 0, 0); el.prepend(o); el.classList.add('on'); const b = (el.closest('button') || el).querySelector('.c-len'); if (b) b.textContent = app().fmt(c._len).slice(1, 5); el.dispatchEvent(new CustomEvent('shot', { bubbles: true }));
    }));
  }
  function movie(cv, P) { // ролик играет прямо в окне
    const pl = C().plan(P), x = cv.getContext('2d'); let raf = 0, t0 = 0, last = 0; cv.width = 480; cv.height = Math.round(480 * size(P));
    const go = n => { raf = requestAnimationFrame(go); if (n - last < 30) return; last = n; t0 = t0 || n; const t = ((n - t0) / 1000) % (pl.total + 0.7); try { C().render(x, P, Math.min(t, pl.total - 0.01), { media: app().M, plan: pl }); } catch (e) { cancelAnimationFrame(raf); console.warn(e); } };
    raf = requestAnimationFrame(go); return { destroy: () => cancelAnimationFrame(raf) };
  }

  /* ---------- живые обложки: карточки на экране играют по очереди лучшие 2–3 секунды, не больше двух сразу ----------
     Прокрутка, открытое окно, скрытая страница — стоп. Слабое устройство и «меньше движения» — только картинки. */
  const LV = { len: 2.6, hold: 1.3, max: 2, seen: new Set(), on: [], kit: new Map(), n: new Map(), raf: 0, tm: 0, i: 0, last: 0, gap: 17, ms: 5, k: 0, off: (navigator.hardwareConcurrency || 4) < 3 || (navigator.deviceMemory || 4) < 3 || !!navigator.connection?.saveData };
  const lens = new IntersectionObserver(L => { L.forEach(e => e.intersectionRatio > 0.6 ? LV.seen.add(e.target) : LV.seen.delete(e.target)); rest(); }, { threshold: [0, 0.65] });
  const free = () => page && !LV.off && !calm.matches && !dl.open && !document.hidden;
  function rest() { clearTimeout(LV.tm); if (LV.raf) cancelAnimationFrame(LV.raf); LV.raf = 0; LV.tm = setTimeout(cast, 420); } // что-то движется: замираем и ждём тишины
  function hush() { clearTimeout(LV.tm); cancelAnimationFrame(LV.raf); LV.raf = 0; lens.disconnect(); LV.seen.clear(); LV.on = []; }
  function drop1(c) { LV.on = LV.on.filter(x => x !== c); if (!c.cv) return; c.cv.classList.remove('in'); setTimeout(() => c.cv.remove(), 280); }
  async function kit(id) { // сценарий, его расписание и отрезок, где подарков больше всего
    let q = LV.kit.get(id); if (q) return q; const x = T(id), P = make(x), ids = [...new Set(P.items.map(i => i.gift).filter(Boolean))];
    if (G()?.load) await Promise.race([Promise.all(ids.map(i => G().load(i))), new Promise(r => setTimeout(r, 2500))]);
    const pl = C().plan(P), R = drops(pl), s = peak(P, pl, x.shot); let to = s, m = -1;
    for (const c of x.shot ? [s] : [...R.map(r => Math.min(pl.total - 0.1, r + 0.9)), s]) { const k = R.filter(r => r > c - LV.len + 0.2 && r < c - 0.2).length; if (k >= m) { m = k; to = c; } }
    LV.kit.set(id, q = { P, pl, from: Math.max(0, to - LV.len) }); if (LV.kit.size > 12) LV.kit.delete(LV.kit.keys().next().value); return q;
  }
  function cast() { // кто играет следующим: кого показывали реже
    if (!free()) return; if (busy) { LV.tm = setTimeout(cast, 300); return; }
    LV.on.slice().forEach(c => { if (!LV.seen.has(c.el) || !c.el.isConnected) drop1(c); });
    const L = [...LV.seen].filter(el => el.isConnected && el.classList.contains('on') && !LV.on.some(c => c.el === el)).sort((a, b) => (LV.n.get(a.dataset.tpl) || 0) - (LV.n.get(b.dataset.tpl) || 0) || (a.compareDocumentPosition(b) & 4 ? -1 : 1));
    while (LV.on.length < LV.max && L.length) { const el = L.shift(), id = el.dataset.tpl, c = { el, t: 0, last: 0 }; LV.n.set(id, (LV.n.get(id) || 0) + 1); LV.on.push(c);
      kit(id).then(q => { if (!LV.on.includes(c) || !el.isConnected) return; const cv = c.cv = document.createElement('canvas'); cv.className = 'c-lv'; cv.width = 330; cv.height = Math.round(330 * size(q.P)); el.append(cv); c.q = q; c.x = cv.getContext('2d'); spin(); }).catch(e => { console.warn(e); drop1(c); }); }
    spin();
  }
  const spin = () => { if (!LV.raf && free() && LV.on.some(c => c.q)) { LV.last = 0; LV.raf = requestAnimationFrame(tick); } };
  function tick(n) { // за один кадр экрана рисуем одну обложку, вторую — в следующий
    LV.raf = 0; const R = LV.on.filter(c => c.q); if (!free() || !R.length) return; LV.raf = requestAnimationFrame(tick);
    if (LV.last) LV.gap += (Math.min(150, n - LV.last) - LV.gap) * 0.08; else R.forEach(c => { c.last = 0; }); LV.last = n; const c = R[LV.i++ % R.length]; if (c.last && n - c.last < 30) return;
    c.t += c.last ? Math.min(0.1, (n - c.last) / 1000) : 0; c.last = n; if (c.t > LV.len + LV.hold) { drop1(c); cast(); return; } if (c.end) return;
    const s = performance.now(); try { C().render(c.x, c.q.P, c.q.from + Math.min(c.t, LV.len), { media: app().M, plan: c.q.pl }); } catch (e) { console.warn(e); drop1(c); return; } c.end = c.t >= LV.len; c.cv.classList.add('in');
    LV.ms += (performance.now() - s - LV.ms) * 0.08; if (++LV.k < 24) return; // устройство не успевает: сначала одна обложка вместо двух, потом ни одной
    if (LV.ms > 22 || LV.gap > 60) { LV.off = true; LV.on.slice().forEach(drop1); } else if (LV.max > 1 && (LV.ms > 11 || LV.gap > 30)) { LV.max = 1; LV.on.slice(1).forEach(drop1); LV.k = 0; LV.gap = 17; }
  }
  document.addEventListener('visibilitychange', rest); H.addEventListener('scroll', rest, { passive: true, capture: true }); H.addEventListener('scroll', () => H.classList.toggle('sc', H.scrollTop > 12), { passive: true });

  /* ---------- главное меню ---------- */
  const NEW = 'g5868290979907241513';
  const FRESH = [/* own */'brick', 'wakeup', 'exams', 'daily', 'letterbear', 'rematch', 'hurry', 'asked', 'betbear', 'howbear', 'mammix', 'mamnum', 'mamwheel', 'mamscratch', 'footbear', 'footnum', 'sorrybear', 'sorrynum', 'spamhow', 'nybear', 'greenmix', 'greennum', 'tripmix', 'tripnum', 'feelmix', 'feelnum', 'icewords', 'bearwords', 'numfast', 'numspam', 'snew', 'numask', 'numwhy', 'numny', 'numoops', 'smayi', 'sgold', 'swhy', 'slang', 'sask', 'ssix', 'sbug', 'smore', 'sspam', 'soops', 'shop4b'/* /own */], GROUPS = [/* own */['bear', 'Новинки', FRESH], ['gift', 'Подарки и NFT', ['shop1', 'shop2', 'shop3', 'shop4', 'gpass', 'gbear', 'gstars', 'gnft', 'nftown', 'nft']], ['num', 'Номера', ['mamnum', 'mamscratch', 'footnum', 'sorrynum', 'numfast', 'numspam', 'numask', 'numwhy', 'numny', 'numoops', 'nftnum', 'solo', 'soloice', 'ice', 'bear', 'bearsun', 'cash', 'pass', 'toast', 'party', 'love', 'repeat', 'yours', 'snowtwo', 'num']], ['song', 'Под песню', ['dream', 'dreamice', 'xmas', 'winter', 'box', 'glass', 'want', 'please', 'sms', 'hearts', 'lines', 'code', 'codeice']], ['chat', 'Переписки', null]/* /own */];
  const tpls = k => { const T = app().TEMPLATES, all = GROUPS.flatMap(g => g[2] || []), g = GROUPS.find(q => q[0] === k); return !g ? GROUPS.flatMap(q => tpls(q[0])) : g[2] ? g[2].map(id => T.find(x => x.id === id)).filter(Boolean) : T.filter(x => !all.includes(x.id)); };
  const when = at => { const d = new Date(at), n = new Date(), day = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()), k = Math.round((day(n) - day(d)) / 864e5), t = d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }); return k === 0 ? 'сегодня, ' + t : k === 1 ? 'вчера, ' + t : d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }); };
  const shot = (k, w, cls, x) => `<span class="c-ph${cls ? ' ' + cls : ''}" data-shot="${esc(k)}" data-w="${w}">${x || ''}</span>`;
  const song = (x, tag) => `<button type="button" data-c="song:${x.id}">${shot('t:' + x.id, 330, 'c-fr', tag && FRESH.includes(x.id) ? '<i class="c-new">Новый</i>' : '').replace('data-shot', `data-tpl="${x.id}" data-shot`)}<b>${esc(x.name)}</b><small class="c-len"></small></button>`;
  const row = (c, i, name, val) => `<button type="button" class="hm-r" data-c="${c}">${svg(I[i])}<span>${name}</span>${val === undefined ? svg(I.next) : val}</button>`;
  const sw = on => `<i class="c-sw${on ? ' on' : ''}"></i>`;
  const count = (n, w) => n + ' ' + app().plural(n, ...w), GW = ['подарок', 'подарка', 'подарков'], SW = ['ролик', 'ролика', 'роликов'];
  const head = (t, c, n) => `<div class="hm-h"><h2>${t}</h2>${c ? `<button type="button" class="lnk" data-c="${c}">${n || 'Все'}</button>` : ''}</div>`;
  const rail = (cls, h) => `<div class="hm-rail"><div class="hm-sh ${cls}">${h}</div><button type="button" class="hm-ar l" data-c="roll:-1" aria-label="Назад" disabled>${svg(I.back)}</button><button type="button" class="hm-ar r" data-c="roll:1" aria-label="Вперёд">${svg(I.next)}</button></div>`;
  // подборки сценариев: чей кадр на обложке и какая его часть видна
  const FACE = { gift: ['shop1', 85], num: ['solo', 48], song: ['xmas', 88], chat: ['cove', 54] };
  // полка подарков: виды и наборы, на каждой карточке подарок оттуда
  function kinds() {
    const L = G()?.list || [], st = L.filter(g => g.kind === 'star'), nf = L.filter(g => g.kind === 'nft'), used = new Set(), bear = one(NEW); if (!L.length) return '';
    const face = Q => { const g = Q.find(g => !used.has(g.name) && g.name !== 'Toy Bear') || Q[0]; used.add(g.name); return g; }, card = (c, g, n, s, x) => `<button type="button" class="c-gi${g.kind === 'star' ? ' c-st' : ''}" data-c="${c}">${pic(g.id)}<b>${esc(n)}</b><small>${s}</small>${x || ''}</button>`;
    return (bear ? card('gift:' + NEW, bear, bear.name, sub(bear)) : '') + (st.length > 1 ? card('shop:star', st.find(g => g.id !== NEW), 'За звёзды', count(st.length, GW)) : '') + (nf.length ? card('shop:nft', face(nf.filter(g => g.name !== 'Cove Mammoth')), 'Все NFT', count(nf.length, GW)) : '')
      + `<button type="button" class="c-gi c-nu" data-c="shop:num"><canvas data-num="JP"></canvas><b>Номера</b><small>${count(window.FLAGS.list.length, ['страна', 'страны', 'стран'])}</small></button>` + sets().filter(q => q.id !== 'new').map(q => card('shop:nft:' + q.id, face(q.L), q.name, count(q.L.length, GW))).join('');
  }
  // афиша: карточка в середине играет, её цвет ложится на фон страницы, кнопка под ней делает такой же ролик
  const DECK = [/* own */'brick', 'wakeup', 'spamhow', 'exams', 'footnum', 'icewords', 'howbear', 'numfast', 'betbear', 'bearwords', 'xmas', 'greennum', 'mamwheel', 'soloice'/* /own */];
  const SHOWN = [NEW, 'creamybowl-76189', '+JP', 'nekohelmet-1135', 'covemammoth-1', 'moodpack-109903', 'jellybunny-36933', '+US', 'miragelamp-101521', 'heroichelmet-1149', 'timelessbook-11271', 'restlessjar-3343'];
  const shutG = id => /^g:[^+]/.test(id) && G()?.shut?.(id.slice(2)) ? one(id.slice(2)) : null; // NFT с афиши под замком
  const deck = () => { const L = (plain() ? (G()?.lite ? [...SHOWN.filter(k => !G().shut(k)), ...G().open().filter((g, i, A) => g.kind === 'nft' && !SHOWN.includes(g.id) && g.name !== 'Cove Mammoth' && A.findIndex(x => x.name === g.name) === i).map(g => g.id).slice(0, 5), ...SHOWN.filter(k => G().shut(k))] : SHOWN).map(k => 'g:' + k) : DECK).map(T).filter(Boolean); if (!L.length) return ''; return `<div class="hm-rail hm-deck"><div class="hm-dk">${L.map(x => `<button type="button" data-c="deck:${x.id}" aria-label="${esc(x.name)}${shutG(x.id) ? ', по подписке' : ''}"${shutG(x.id) ? ' class="c-lk"' : ''}>${shutG(x.id) ? LK({ lock: 1 }) : ''}${shot('t:' + x.id, 420, 'c-fr').replace('data-shot', `data-tpl="${x.id}" data-shot`)}<small class="c-len" hidden></small></button>`).join('')}</div><button type="button" class="hm-ar l" data-c="turn:-1" aria-label="Назад">${svg(I.back)}</button><button type="button" class="hm-ar r" data-c="turn:1" aria-label="Вперёд">${svg(I.next)}</button></div><div class="hm-cap"><b></b><small></small></div><div class="hm-act"><button type="button" class="hm-make" data-c="use">Сделать такой</button></div>`; };
  function deckRun() {
    const D = H.querySelector('.hm-dk'), L = D && [...D.children]; if (!L?.length) return; let on = null, raf = 0; const cap = H.querySelector('.hm-cap'), use = H.querySelector('.hm-make');
    const mid = () => { const m = D.scrollLeft + D.clientWidth / 2; return L.reduce((a, b) => Math.abs(b.offsetLeft + b.offsetWidth / 2 - m) < Math.abs(a.offsetLeft + a.offsetWidth / 2 - m) ? b : a); };
    const say = () => { const x = T(on.dataset.c.slice(5)), l = on.querySelector('.c-len').textContent; cap.firstChild.textContent = x.name; cap.lastChild.textContent = l ? l.replace(/^0:0?/, '') + ' сек' : ''; use.dataset.c = 'use:' + x.id; const z = !!shutG(x.id); use.textContent = z ? 'Нужна подписка' : 'Сделать такой'; use.classList.toggle('c-no', z); S.deck = x.id; const c = on.querySelector('canvas'); if (c) tint(c); };
    const set = () => { raf = 0; const b = mid(); if (b === on) return; on?.classList.remove('on'); on = b; b.classList.add('on'); if (!calm.matches) cap.animate?.([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'ease-out' }); say(); };
    D.addEventListener('scroll', () => { raf = raf || requestAnimationFrame(set); }, { passive: true }); D.addEventListener('shot', e => { if (on?.contains(e.target)) say(); });
    const s = L.find(b => b.dataset.c === 'deck:' + S.deck) || L[1] || L[0]; D.scrollLeft = s.offsetLeft + s.offsetWidth / 2 - D.clientWidth / 2; set();
  }
  function tint(c) { // средний цвет кадра, яркие точки важнее серых
    try { const q = document.createElement('canvas'), x = q.getContext('2d'); q.width = 12; q.height = 16; x.drawImage(c, 0, 0, 12, 16); const D = x.getImageData(0, 0, 12, 16).data, s = [0, 0, 0]; let w = 0; for (let i = 0; i < D.length; i += 4) { const k = Math.max(D[i], D[i + 1], D[i + 2]) - Math.min(D[i], D[i + 1], D[i + 2]) + 6; w += k; for (let n = 0; n < 3; n++) s[n] += D[i + n] * k; } const a = s.map(v => v / w), m = (a[0] + a[1] + a[2]) / 3; app().tone(H, a.map(v => Math.max(0, Math.min(255, m + (v - m) * 2.2)))); } catch (e) { }
  }
  const turn = d => { const D = H.querySelector('.hm-dk'), b = D?.querySelector(':scope>.on'), n = d > 0 ? b?.nextElementSibling : b?.previousElementSibling; if (n) D.scrollTo({ left: n.offsetLeft + n.offsetWidth / 2 - D.clientWidth / 2, behavior: calm.matches ? 'auto' : 'smooth' }); else if (b) window.MOVES?.no(b); };
  // новые подарки: по одному из каждой коллекции
  const FIRSTG = ['creamybowl-76189', 'nekohelmet-1135', 'toybear-2862', 'moodpack-109903', 'hoarsehorse-463', 'jellybunny-36933', 'heroichelmet-1149', 'restlessjar-3343', 'miragelamp-101521', 'libertyfigure-10170', 'artisanbrick-1654', 'ionicdryer-11802', 'timelessbook-11271', 'finepen-10349', 'inputkey-101221'];
  const fr = g => !g.fresh ? 0 : FIRSTG.includes(g.id) ? 100 - FIRSTG.indexOf(g.id) : 1; // новые впереди, самые яркие первыми
  function fresh() {
    const L = G()?.set?.('new') || []; if (L.length < 4) return ''; const S1 = [...FIRSTG.map(one).filter(Boolean), ...L].filter((g, i, A) => A.findIndex(x => x.name === g.name) === i).sort((a, b) => (a.lock || 0) - (b.lock || 0));
    return head('Новые подарки', 'shop:nft:new', 'Все ' + L.length) + rail('c-gsh c-big1', S1.map(g => `<button type="button" class="c-gi${g.lock ? ' c-lk' : ''}" data-c="gift:${g.id}">${pic(g.id)}${LK(g)}<b>${esc(g.name)}</b>${g.lock ? NO : ''}</button>`).join(''));
  }
  // студия открыта на минуты: сколько осталось, видно на главной
  const band = () => { const B = window.COVE_BOT, n = B?.lite ? Math.max(1, Math.ceil(B.left / 60)) : 0, h = Math.floor(n / 60); return n ? `<button type="button" class="hm-tr" data-c="full"><span>Осталось ${[h && h + ' ч', (n % 60 || !h) && n % 60 + ' мин'].filter(Boolean).join(' ')}</span><b>Открыть всё</b></button>` : ''; };
  // авторитм и инструменты живут в своих файлах: нет функции — нет и кнопки. Сами инструменты — лентой под роликом (tools.js)
  const fnOf = k => { const [o, f] = k.split('.'), x = window[o]; return x && typeof x[f] === 'function' ? x[f].bind(x) : null; };
  const bar = (title, x, root) => root ? `<div class="hm-bar root"><h1>${title}</h1>${x || ''}</div>` : `<div class="hm-bar"><button type="button" class="hm-ib" data-c="back" aria-label="Назад">${svg(I.back)}</button><h1>${title}</h1>${x || '<i class="hm-ib"></i>'}</div>`;
  // что защищено: видно с телефона, по нажатию на строчку с замком
  const SAFE = () => `<ul class="hm-sl">${[...(window.COVE_BOT ? ['Студия открывается только из бота. По ссылке без входа ничего не видно.', 'Скачанная копия на другом сайте не запустится, а владелец увидит её адрес и с какого входа её сняли.', 'Код и все подарки подряд студия не отдаёт, а о попытке сразу пишет владельцу. За неё могут закрыть вход.', `В вашей копии кода есть метка вашего входа: ${esc(COVE_BOT.mark || '')}. По ней видно, откуда утекла копия.`] : []), 'Текст и картинки не выделяются и не сохраняются долгим нажатием.', 'На скриншоте и записи экрана остаются надпись «Не копировать» и ваша метка. В ваши готовые видео они не попадают.', 'Код и дизайн принадлежат @covesms. Копировать, переделывать и отдавать их нейросетям без разрешения нельзя.'].map(x => `<li>${svg(I.lock)}<span>${x}</span></li>`).join('')}</ul><p class="hint">Свои ролики скачивайте и выкладывайте свободно.</p>`;
  // свой ник и фото: у ролика с чужими именами в шапке остаётесь вы
  const alienP = () => !!(app().P?.own || app().P?.shop), mineLS = () => alienP() && app().LS.get('cs.me') || null, myNick = () => mineLS()?.nick || (alienP() ? '@covesms' : app().nick()), myAva = () => alienP() ? mineLS()?.avatar || 'builtin:covesms' : app().hero().avatar;
  const TABS = [['home', 'home', 'Главная'], ['shop', 'gift', 'Подарки'], ['', 'plus', 'Создать'], ['mine', 'film', 'Мои'], ['me', 'face', 'Профиль']];
  const navbar = p => `<nav class="hm-nav" aria-label="Меню">${TABS.map(([k, i, t]) => k ? `<button type="button" data-c="nav:${k}" class="${k === p || (p === 'songs' && k === 'home') ? 'on' : ''}">${svg(I[i])}<span>${t}</span></button>` : `<button type="button" class="hm-new" data-c="make" aria-label="Создать ролик"><i>${svg(I.plus)}</i></button>`).join('')}</nav>`;
  const PAGES = {
    // ролик наверху красит страницу в свой цвет, ниже — чем сделать свой, снизу всегда меню
    home() {
      const A = app(), P = A.P, tile = (c, f, t, n, p) => f ? `<button type="button" class="hm-w ${p[0]}" data-c="${c}"><b>${t}</b><small>${n}</small>${p[1]}</button>` : '', bear = one(NEW), many = (G()?.list || []).length;
      return `<div class="hm hm-main"><div class="hm-hero"><div class="hm-top"><b class="hm-logo">Cove</b><i class="c-gap"></i><button type="button" class="hm-me" data-c="nav:me">${A.avatar(myAva(), myNick())}<span>${esc(myNick())}</span></button></div>${band()}
      <div class="hm-h"><h1>${plain() ? 'Выберите подарок' : 'Выберите ролик'}</h1><button type="button" class="lnk" data-c="${plain() ? 'nav:shop' : 'songs:all'}">Все ${plain() ? many : A.TEMPLATES.length}</button></div>${deck()}</div>
      ${P && P.items.length ? `<div class="hm-mini"><button type="button" class="hm-go1" data-c="edit">${shot('p:' + A.pid, 160)}<span class="c-tx"><small>Продолжить</small><b>${esc(P.name || 'Без названия')}</b></span></button><button type="button" class="hm-pl" data-c="edit:play" aria-label="Открыть и играть">${svg(I.play)}</button></div>` : ''}
      ${head('Сделать свой')}<div class="hm-ways">${tile('tool:TALK.dlg', fnOf('TALK.dlg'), 'Из текста', 'Вставьте переписку', ['w1', '<i class="hm-bb"><u></u><u></u><u></u></i>'])}${tile('nav:shop', bear, 'Подарок', many + ' на выбор', ['w2', bear ? `<img src="${esc(G().url(NEW))}" alt="">` : ''])}${tile('shop:num', 1, 'Номер', 'Флаг и код страны', ['w3', '<canvas data-num="JP" data-k=".7"></canvas>'])}${tile('tool:RHYTHM.spam', fnOf('RHYTHM.spam'), 'Спам', 'Одно и то же много раз', ['w4', '<i class="hm-bb"><u></u><u></u><u></u><u></u></i><i class="lk" role="img" aria-label="По подписке"></i>'])}</div>
      ${plain() ? '' : head('Готовые ролики', 'songs:all') + `<div class="c-sg c-gr">${GROUPS.filter(g => FACE[g[0]]).map(([k, t]) => { const L = tpls(k), x = L.find(q => q.id === FACE[k][0]) || L[0]; return x ? `<button type="button" data-c="songs:${k}" style="--y:${FACE[k][1]}%">${shot('t:' + x.id, 330, 'c-fr')}<b>${t}</b><small>${count(L.length, SW)}</small></button>` : ''; }).join('')}</div>`}
      ${fresh()}${kinds() ? head('Все подарки', 'nav:shop') + rail('c-gsh', kinds()) : ''}
      <button type="button" class="hm-safe" data-c="safe">${svg(I.lock)}Студия защищена, © @covesms</button></div>`;
    },
    // ник, вид студии и помощь — в одном месте
    me() {
      const A = app(), dark = document.documentElement.classList.contains('dark');
      return `<div class="hm">${bar('Профиль', '', 1)}<button type="button" class="hm-card" data-c="me">${A.avatar(myAva(), myNick())}<span><b>${esc(myNick())}</b><small>Изменить ник и фото</small></span>${svg(I.next)}</button>${band()}
      <div class="hm-list">${fnOf('TOOLS.style') ? row('tool:TOOLS.style', 'brush', 'Свой стиль новых роликов') : ''}${row('dark', 'moon', 'Тёмная тема', sw(dark))}${window.NY ? row('ny', 'snow', 'Новогодний вид', sw(window.NY.on)) : ''}${window.SHOT?.can ? row('shot', 'lock', 'Надпись на скриншотах', sw(window.SHOT.on)) : ''}</div>
      <div class="hm-list">${row('help', 'help', 'Как сделать ролик')}${window.MOVES ? row('moves', 'hand', 'Что можно и что нельзя') : ''}${row('safe', 'lock', 'Как защищена студия')}${window.COVE_BOT?.boss ? row('admin', 'bars', 'Админка') : ''}</div>
      <p class="hm-law">${window.COVE_BOT ? 'Владелец студии видит, что вы здесь делаете: какие разделы открываете, что добавляете. Тексты сообщений и фото туда не попадают.<br>' : ''}© 2026 Cove, @covesms. Код и дизайн студии нельзя копировать без разрешения. Ваши ролики принадлежат вам.</p></div>`;
    },
    songs(tab) {
      const k = tab || S.songs; S.songs = k;
      return `<div class="hm">${bar('Готовые ролики')}<div class="c-chips">${[['all', 'Все'], ...GROUPS].map(([id, n]) => `<button type="button" data-c="songs:${id}" class="${id === k ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div class="c-sg">${tpls(k === 'all' ? '' : k).map(x => song(x, 1)).join('')}</div></div>`;
    },
    mine() {
      const B = window.BEST, L0 = app().projects.list(), L = B ? B.filter(L0) : L0;
      return `<div class="hm">${bar('Мои ролики', '', 1)}${B ? B.chips() : ''}<div class="c-sg"><button type="button" class="c-nw" data-c="blank"><span class="c-ph c-fr">${svg(I.plus)}</span><b>Новый ролик</b></button>${L.map(x => `<div class="c-pj"><button type="button" data-c="proj:${esc(x.id)}">${shot('p:' + x.id, 330, 'c-fr')}<b>${esc(x.name || 'Без названия')}</b><small>${when(x.at)}<i class="c-len"></i></small></button><button type="button" class="c-more" data-c="pjm:${esc(x.id)}" aria-label="Что сделать с роликом">${svg(I.dots)}</button>${B ? B.star(x.id) : ''}</div>`).join('')}</div><p class="hm-note">Ролики хранятся на этом устройстве.</p></div>`;
    },
    shop: () => `<div class="hm">${bar('Подарки', '', 1)}<div class="c-shop"></div></div>`
  };
  let page = '', back = [], keep = {};
  const see = new IntersectionObserver(L => L.forEach(e => { if (e.isIntersecting) { see.unobserve(e.target); fill({ querySelectorAll: () => [e.target] }); } }), { rootMargin: '260px' });
  function go(p, arg, isBack) { if (p === 'songs' && plain()) { p = 'shop'; arg = 'all'; }
    if (page) keep[page] = H.scrollTop; sleep(H); hush(); jobs = jobs.filter(j => !H.contains(j.el));
    if (page !== p || (arg && !isBack)) window.COVE_BOT?.log?.('page', p + (arg && p === 'shop' ? ':' + arg : '')); if (!isBack && page && page !== p) back.push(page); page = p; app().stop(); H.hidden = false; H.dataset.page = p; document.documentElement.classList.add('menu'); H.innerHTML = PAGES[p](arg) + navbar(p); H.classList.toggle('sc', false);
    H.scrollTop = isBack ? keep[p] || 0 : 0; paintBk(H); H.querySelectorAll('[data-shot]').forEach(el => see.observe(el)); H.querySelectorAll('[data-tpl]').forEach(el => lens.observe(el)); H.querySelectorAll('canvas[data-num]').forEach(num); H.querySelectorAll('.hm-sh').forEach(shelf); if (p === 'home') { deckRun(); window.MOVES?.see('home'); }
    if (p === 'shop') shop(H.querySelector('.c-shop'), arg); if (p === 'songs') { const o = H.querySelector('.c-chips .on'), r = o?.parentNode; if (o && o.offsetLeft + o.offsetWidth > r.clientWidth) r.scrollLeft = o.offsetLeft - r.offsetLeft - 60; }
    if (p === 'me') faceUp(0); if (p === 'home') { faceUp(0); if (window.NY && window.NY.on) H.querySelector('.hm-top').append(window.NY.garland(H.clientWidth, document.documentElement.classList.contains('dark'))); }
    window.COVE_BOT?.back?.(p === 'home' ? null : up); // на главной «назад» закрывает студию сам Телеграм
  }
  function faceUp(n) { // фото в шапке могло ещё не загрузиться
    const v = (page === 'home' || page === 'me') && myAva(), a = v && H.querySelector('.hm-me .av, .hm-card .av'); if (!a || a.style.backgroundImage) return; if (app().M(v)) a.outerHTML = app().avatar(v, myNick()); else if (n < 25) setTimeout(faceUp, 200, n + 1);
  }
  function close() { if (!page) return; const A = app(); if (A) A.swap = null; sleep(H); hush(); jobs = jobs.filter(j => !H.contains(j.el)); page = ''; back = []; H.hidden = true; H.innerHTML = ''; document.documentElement.classList.remove('menu'); window.COVE_BOT?.back?.(() => CAT.home()); }
  const up = () => { if ($('dlg').open) return app().closeDlg(); const p = back.pop(); p ? go(p, undefined, true) : page === 'home' ? close() : go('home', undefined, true); };
  function shelf(el) { // стрелки полки для мыши
    const [l, r] = el.parentNode.querySelectorAll('.hm-ar'), ends = () => { l.disabled = el.scrollLeft < 8; r.disabled = el.scrollLeft > el.scrollWidth - el.clientWidth - 8; }; el.addEventListener('scroll', ends, { passive: true }); ends();
  }
  function num(cv) { const k = Math.min(3, window.devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight, x = cv.getContext('2d'); if (!w) return; const f = () => { cv.width = w * k; cv.height = h * k; x.setTransform(k, 0, 0, k, w * k / 2, h * k / 2); C().numArt(x, cv.dataset.num, Math.min(w, h) * (+cv.dataset.k || 0.86), 0); }; f(); window.FLAGS.onready(f); }

  /* ---------- витрина подарков ---------- */
  const POP = ['JP', 'US', 'FR', 'GB', 'DE', 'IT', 'FI', 'BR', 'CA', 'KR', 'TR', 'ES', 'AE', 'CN', 'CH', 'SE', 'NO', 'GR'], TAIL = ['RU', 'KZ', 'UA'];
  const lands = () => { const L = window.FLAGS.list, f = c => L.find(x => x.code === c); return [...POP.map(f).filter(Boolean), ...L.filter(x => !POP.includes(x.code) && !TAIL.includes(x.code) && x.dial), ...TAIL.map(f).filter(Boolean)]; };
  const DES = { mammoth: 'Мамонт', bow: 'Сердце', heart: 'Сердце малое', ice: 'Лёд', angelheart: 'Мишка и сердце', angel: 'Мишка-ангел', nft: 'Коллекция', globe: 'Снежный шар', holo: 'Голограмма', gift: 'Подарок', strip: 'Полоска', card: 'Карточка', full: 'Весь флаг' };
  const S = { tab: 'all', q: '', set: '', pick: null, des: 'bow', songs: 'all', me: false, end: 'nft' };
  const LK = g => g.lock ? `<i class="c-lc" role="img" aria-label="По подписке">${svg(I.lock)}</i>` : '', NO = '<small class="c-no">По подписке</small>';
  const cell = g => g.kind === 'star' ? `<button type="button" class="c-gi c-st" data-c="gift:${esc(g.id)}">${pic(g.id)}<b>${esc(g.name)}</b><small>${svg(I.star)}${g.stars}</small></button>` : `<button type="button" class="c-gi${g.lock ? ' c-lk' : ''}" data-c="gift:${esc(g.id)}">${pic(g.id)}${LK(g)}${g.fresh && !g.lock && S.set !== 'new' ? '<i class="c-new">Новый</i>' : ''}<b>${esc(g.name)}</b>${g.lock ? NO : `<small>${esc(g.model)}</small>`}</button>`;
  // наборы NFT: пустые не показываем. Кружок — цвет набора
  const DOT = { new: '#ff8b2e', ny: '#d8433f', black: '#1b1d20', onyx: '#4d5254', gold: '#dab345', pink: '#e27c9a', red: '#e5533f', violet: '#9a6be0', ice: '#58a6dc', green: '#5fae62' };
  const sets = () => (G()?.SETS || []).map(q => ({ id: q.id, name: q.name, L: G().set(q.id) })).filter(q => q.L.length).map(q => Object.assign(q, { c: DOT[q.id] || q.L[0].c?.[0] || '#7a8494' }));
  const setRow = n => { const Q = sets(), b = (id, t, k, c) => `<button type="button" data-c="set:${id}" class="${S.set === id ? 'on' : ''}" aria-pressed="${S.set === id}">${c ? `<i style="background:${esc(c)}"></i>` : ''}${esc(t)}<em>${k}</em></button>`; return Q.length ? `<div class="c-chips c-sets">${b('', 'Все', n)}${Q.map(q => b(q.id, q.name, q.L.length, q.c)).join('')}</div>` : ''; };
  const numIt = (c, d) => ({ id: 'x' + c, kind: 'nft', art: 'num:strip', country: c, back: 'auto', num: '-', design: d });
  function thumb(cv, code, des, w, h) { const k = Math.min(3, window.devicePixelRatio || 1); w = w || cv.clientWidth; h = h || cv.clientHeight; if (!w) return; cv.width = Math.round(w * k); cv.height = Math.round(h * k); const P = app().P; try { C().nftThumb(cv.getContext('2d'), cv.width, cv.height, P, numIt(code, des), app().hero(), des, app().M); } catch (e) { console.warn(e); } }
  const cards = new IntersectionObserver(L => L.forEach(e => { if (e.isIntersecting) { cards.unobserve(e.target); later(e.target, el => thumb(el, el.dataset.card, el.dataset.des)); } }), { rootMargin: '200px' });
  function shop(el, tab) { // tab — раздел или раздел:набор
    if (tab) { [S.tab, S.set = ''] = tab.split(':'); S.q = ''; } sleep(el);
    el.innerHTML = `<label class="c-sf">${svg(I.find)}<input type="text" class="c-in" value="${esc(S.q)}" placeholder="Название или ссылка на NFT" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search" aria-label="Найти подарок"><button type="button" class="hm-ib" data-c="wipe" aria-label="Очистить" ${S.q ? '' : 'hidden'}>${svg(I.close)}</button></label>
    <div class="c-chips">${[['all', 'Все'], ['star', 'За звёзды'], ['nft', 'NFT'], ['num', 'Номера']].map(([k, n]) => `<button type="button" data-c="tab:${k}" class="${S.tab === k ? 'on' : ''}">${n}</button>`).join('')}</div><div class="c-sb"></div><div class="c-go c-pick" hidden></div>`;
    list(el);
  }
  const LINK = /t\.me\/nft\/|nft\.fragment\.com|^[\p{L}\d' .-]{3,40}\s*#\s*\d{1,7}$|^[a-z]{3,40}-\d{1,7}$/iu;
  function list(el) {
    const b = el.querySelector('.c-sb'), q = S.q.trim().toLowerCase(), x0 = q ? S.set = '' : b.querySelector('.c-sets')?.scrollLeft || 0, L = G()?.list || [], hit = g => !q || (g.name + ' ' + (g.model || '') + ' ' + (g.emoji || '')).toLowerCase().includes(q), st = L.filter(g => g.kind === 'star' && hit(g)), nfA = L.filter(g => g.kind === 'nft' && hit(g)).sort((a, b) => (a.lock || 0) - (b.lock || 0) || fr(b) - fr(a)), nf = S.tab === 'nft' && S.set ? nfA.filter(g => G().inSet(g, S.set)) : nfA, nm = lands().filter(f => !q || (f.name + ' +' + f.dial).toLowerCase().includes(q)); sleep(b);
    const sec = (t, h, n, x) => h ? `${S.tab === 'all' ? `<h2>${t}${n ? `<button type="button" class="lnk" data-c="tab:${n}">Все</button>` : ''}</h2>` : ''}${x || ''}${h}` : '', all = S.tab === 'all' && !q;
    const link = LINK.test(S.q.trim()) ? `<button type="button" class="hm-r c-one" data-c="link">${svg(I.find)}<span>Найти этот NFT</span>${svg(I.next)}</button>` : '';
    const many = S.tab === 'num' ? nm.length : (S.tab === 'nft' ? 0 : st.length) + (S.tab === 'star' ? 0 : nf.length), top = !many ? '' : `<div class="c-cnt"><span>${S.tab === 'num' ? count(many, ['страна', 'страны', 'стран']) : count(many, GW)}</span><button type="button" class="lnk" data-c="many"></button></div>`;
    let h = link + (S.tab === 'nft' && !q ? setRow(nfA.length) : '') + top;
    if (S.tab === 'all' || S.tab === 'star') h += sec('За звёзды', st.length ? `<div class="c-gg">${st.map(cell).join('')}</div>` : '', '');
    if (S.tab === 'all' || S.tab === 'nft') h += sec('NFT', nf.length ? `<div class="c-gg">${(all ? nf.slice(0, 12) : nf).map(cell).join('')}</div>` : '', all && nf.length > 12 ? 'nft' : '', all ? setRow(nf.length) : '');
    if (S.tab === 'num') h += `<div class="c-des">${Object.keys(DES).filter(d => C().DESIGNS[d]).map(d => `<button type="button" data-c="des:${d}" class="${S.des === d ? 'on' : ''}"><canvas data-card="JP" data-des="${d}"></canvas><span>${DES[d]}</span></button>`).join('')}</div>`;
    if (S.tab === 'num' || S.tab === 'all') h += sec('Номера стран', nm.length ? `<div class="c-gg c-nums">${(all ? nm.slice(0, 9) : nm).map(f => `<button type="button" class="c-gi c-nu" data-c="num:${f.code}"><canvas data-card="${f.code}" data-des="${S.des}"></canvas><b>${esc(f.name)}</b><small>+${esc(f.dial)}</small></button>`).join('')}</div>` : '', all ? 'num' : '');
    b.innerHTML = h || `<p class="c-none">Ничего не нашлось. NFT можно добавить по ссылке вида t.me/nft/PlushPepe-22</p>`; b.querySelectorAll('canvas[data-card]').forEach(c => cards.observe(c)); const r = b.querySelector('.c-sets'); if (r) { r.scrollLeft = x0; const o = r.querySelector('.on'), d = o.offsetLeft - r.offsetLeft; if (d < r.scrollLeft || d + o.offsetWidth > r.scrollLeft + r.clientWidth) r.scrollLeft = d - 60; } marks(el);
  }

  /* выбор нескольких: отметки ставим на месте, список не перерисовываем */
  const keyOf = b => { const [a, id] = b.dataset.c.split(/:(.*)/s); return a === 'num' ? '+' + id : id; };
  function marks(el) {
    const on = !!S.pick && !app().swap, L = on ? [...S.pick] : [], bar = el.querySelector('.c-pick'), t = el.querySelector('.c-cnt'); el.classList.toggle('c-many', on);
    el.querySelectorAll('.c-gi').forEach(b => { let i = b.querySelector('.c-n'); const n = L.indexOf(keyOf(b)); if (on && !i) b.append(i = document.createElement('i')); if (i) { i.className = 'c-n' + (n >= 0 ? ' on' : ''); i.textContent = n >= 0 ? n + 1 : ''; if (!on) i.remove(); } on ? b.setAttribute('aria-pressed', n >= 0) : b.removeAttribute('aria-pressed'); });
    if (t) { t.lastChild.hidden = !!app().swap; t.lastChild.textContent = on ? 'Отмена' : 'Выбрать несколько'; t.firstChild.dataset.n ??= t.firstChild.textContent; t.firstChild.textContent = on ? 'Выбрано: ' + L.length : t.firstChild.dataset.n; }
    bar.hidden = !L.length; bar.innerHTML = !L.length ? '' : busyP() ? `<button type="button" class="btn pri c-wide" data-c="putAll">Добавить в ролик · ${L.length}</button><button type="button" class="btn c-wide" data-c="putAll:new">Новый ролик</button>` : `<button type="button" class="btn pri c-wide" data-c="putAll:new">Сделать ролик · ${L.length}</button>`;
  }
  function mark(b) { const id = keyOf(b), Q = S.pick; if (G()?.shut?.(id)) return app().toast('Этот NFT по подписке'); if (Q.has(id)) Q.delete(id); else if (gate('many', Q.size + 1)) return; else if (Q.size > 9) return app().toast('За раз можно добавить десять'); else Q.add(id); marks(b.closest('.c-shop')); }

  /* ---------- окна: подарок, номер, сценарий, ролик ---------- */
  const dl = $('dlg'); let film = null;
  const tidy = () => { sleep(DD); film?.destroy(); film = null; dl.classList.remove('cat'); };
  dl.addEventListener('close', () => { if (!dl.open) { tidy(); rest(); } }); // событие приходит позже, к этому времени может быть открыто новое окно
  function sheet(html) { if (dl.open) tidy(); app().dlg(html); dl.classList.add('cat'); DD.tabIndex = -1; DD.focus({ preventScroll: true }); DD.scrollTop = 0; paintBk(DD); wake(DD); }
  const X = `<button type="button" class="hm-ib c-x" data-d="close" aria-label="Закрыть">${svg(I.close)}</button>`;
  const swapIt = () => { const A = app(); return (A.swap && A.P?.items.find(i => i.id === A.swap)) || null; };
  const busyP = () => { const P = app().P; return !!(P && P.items.some(i => i.kind !== 'date')); };
  // кто дарит кому и куда положить: одинаково у подарка и у номера
  const giver = () => { const A = app(), me = A.me()?.name || 'Вы'; return `<div class="seg c-who" role="radiogroup" aria-label="Кто дарит">${[[0, A.nick()], [1, me]].map(([k, n]) => `<button type="button" role="radio" aria-checked="${!!k === S.me}" data-c="who:${k}" class="${!!k === S.me ? 'on' : ''}">${A.avatar(k ? A.me()?.avatar : A.hero().avatar, n)}<span>${esc(n)}</span></button>`).join('')}</div>`; };
  const doit = id => swapIt() ? `<button type="button" class="btn pri c-wide" data-c="put:${esc(id)}">Заменить подарок</button>` : busyP() ? `<button type="button" class="btn pri c-wide" data-c="put:${esc(id)}">Добавить в ролик</button><button type="button" class="btn c-wide" data-c="solo:${esc(id)}">Новый ролик</button>` : `<button type="button" class="btn pri c-wide" data-c="solo:${esc(id)}">Сделать ролик</button>`;
  const table = L => `<dl class="c-gt">${L.filter(r => r[1]).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
  // NFT под замком: что это и как открыть. inside — он уже стоит в ролике, который собираются скачать
  function lockSheet(g, inside) { window.COVE_BOT?.log?.('see', g.name + (g.num ? ' #' + g.num : '') + ', под замком');
    const n = G().open().filter(x => x.kind === 'nft').length;
    sheet(`<div class="c-gs"><div class="c-top c-lkt">${pic(g.id)}<i class="c-lc">${svg(I.lock)}</i>${X}</div><h2>${esc(g.name)}</h2><b class="c-tag">Нужна подписка на студию</b><p class="c-sub">${inside ? 'Этот NFT стоит в ролике, но он по подписке. Замените его или откройте всё.' : `На пробе открыто ${count(n, ['NFT', 'NFT', 'NFT'])}, все подарки за звёзды и номера.`}</p><div class="c-go"><button type="button" class="btn pri c-wide" data-c="full">Открыть всё</button><button type="button" class="btn c-wide" data-d="close">${inside ? 'Вернуться к ролику' : 'Выбрать другой'}</button></div></div>`);
    DD.querySelector('.c-gp').classList.add('c-full');
  }
  // бесплатные минуты: спам, пачка и 1080p закрыты, подарков в ролике до трёх. Вернёт true, если нельзя, и покажет почему
  const ROOM = 3, isG = i => i.kind === 'nft' || i.kind === 'flag', GATE = {
    spam: ['Спам по подписке', 'Много подарков и сообщений подряд открываются с подпиской.'], pack: ['Пачка из трёх по подписке', 'Три разных видео из одного ролика собираются с подпиской.'],
    hd: ['1080p по подписке', 'На пробе видео собирается в 720p.'], many: ['Больше трёх подарков по подписке', 'На пробе в одном ролике до трёх подарков и номеров.'], trim: ['Больше трёх подарков по подписке', 'На пробе в одном ролике до трёх подарков и номеров. Уберите лишние, и видео соберётся.'] };
  function gate(k, n) {
    if (!window.COVE_BOT?.lite || (n !== undefined && n <= ROOM)) return false; const [h, t] = GATE[k]; window.COVE_BOT.log?.('see', h);
    sheet(`<div class="c-gs c-need"><div class="c-hd"><i class="c-lc">${svg(I.lock)}</i><b>${h}</b>${X}</div><p class="c-sub">${t}</p><ul>${['Все NFT', 'Спам и «Много подарков»', 'Сколько угодно подарков в ролике', 'Видео в 1080p, обычное и плавное', 'Пачка из трёх видео'].map(x => `<li>${x}</li>`).join('')}</ul><div class="c-go"><button type="button" class="btn pri c-wide" data-c="full">Открыть всё</button>${k === 'hd' ? '<button type="button" class="btn c-wide" data-c="low">Собрать в 720p</button>' : '<button type="button" class="btn c-wide" data-d="close">Понятно</button>'}</div></div>`); return true;
  }
  function giftSheet(g) { if (g.lock) return lockSheet(g); window.COVE_BOT?.log?.('see', g.name + (g.num ? ' #' + g.num : ''));
    const nft = g.kind === 'nft', st = n => `${svg(I.star)}${n}`;
    sheet(`<div class="c-gs"><div class="c-top">${nft ? '' : bk(SKY, ['star'], { s: 22, y: 0.5 })}${pic(g.id, 1)}${X}</div><h2>${esc(g.name)}</h2>
    ${table(nft ? [['Модель', esc(g.model)], ['Фон', esc(g.backdrop)], ['Узор', esc(g.symbol)]] : [['Стоимость', st(g.stars)], ['Обмен', st(g.back)]])}
    <h3>Кто дарит</h3>${giver()}<div class="c-go">${doit(g.id)}</div></div>`);
    if (nft) DD.querySelector('.c-gp').classList.add('c-full');
  }
  function numSheet(code) {
    const f = window.FLAGS.list.find(x => x.code === code); if (!f) return;
    sheet(`<div class="c-gs"><div class="c-top c-num"><canvas class="c-big"></canvas>${X}</div><h2>${esc(f.name)}</h2><p class="c-sub">+${esc(f.dial)}</p>
    <h3>Вид карточки</h3><div class="c-des">${Object.keys(DES).filter(d => C().DESIGNS[d]).map(d => `<button type="button" data-c="look:${code}:${d}" class="${S.des === d ? 'on' : ''}"><canvas data-des="${d}"></canvas><span>${DES[d]}</span></button>`).join('')}</div>
    <h3>Кто дарит</h3>${giver()}<div class="c-go">${doit('+' + code)}</div></div>`);
    thumb(DD.querySelector('.c-big'), code, S.des); DD.querySelectorAll('.c-des canvas').forEach(c => later(c, el => thumb(el, code, el.dataset.des))); DD.querySelector('.c-des .on')?.scrollIntoView({ inline: 'center', block: 'nearest' });
  }
  function makeSheet() { // с чего начать
    const A = app(), b = (c, i, n, s) => `<button type="button" class="c-mk" data-c="${c}"><i>${I[i] ? svg(I[i]) : A.ico(i)}</i><span><b>${n}</b><small>${s}</small></span>${svg(I.next)}</button>`;
    sheet(`<div class="c-gs"><div class="c-hd"><b>С чего начнём</b>${X}</div><div class="c-mks">${plain() ? b('shop:all', 'gift', 'Подарок, NFT или номер', 'Выберите, и ролик уже почти собран') : b('songs:all', 'film', 'Готовый ролик', count(A.TEMPLATES.length, ['ролик', 'ролика', 'роликов']) + ', впишете свой ник') + b('nav:shop', 'gift', 'Подарок, NFT или номер', 'Выберите, и ролик почти собран')}${fnOf('RHYTHM.spam') ? b('tool:RHYTHM.spam', 'spam', 'Конструктор спама', 'Одно сообщение много раз подряд') : ''}${fnOf('TALK.dlg') ? b('tool:TALK.dlg', 'text', 'Из текста', 'Вставьте переписку, ролик соберётся сам') : ''}${b('blank', 'pen', 'С нуля', 'Пустой чат, всё напишете сами')}</div></div>`);
  }
  function songSheet(id) {
    const A = app(), x = T(id); if (!x) return; if (shutG(id)) return lockSheet(shutG(id)); window.COVE_BOT?.log?.(id[1] === ':' ? 'see' : 'song', id[1] === ':' ? x.name : id); const P = make(x, S.end), n = C().plan(P).total;
    sheet(`<div class="c-gs"><div class="c-top c-mv" style="--ar:${1 / size(P)}"><canvas></canvas>${X}</div><h2>${esc(x.name)}</h2><p class="c-sub">${esc(x.desc[0].toUpperCase() + x.desc.slice(1))}</p>
    ${x.two ? `<div class="seg c-who">${[['nft', 'Номер в чате'], ['mail', 'Номер письмом']].map(([k, t]) => `<button type="button" data-c="end:${id}:${k}" class="${S.end === k ? 'on' : ''}">${t}</button>`).join('')}</div>` : ''}<p class="hm-note">${Math.round(n)} ${A.plural(Math.round(n), 'секунда', 'секунды', 'секунд')}. Ник, фото, тему и подарки поменяете потом.</p><div class="c-go"><button type="button" class="btn pri c-wide" data-c="use:${id}">Сделать такой ролик</button></div></div>`);
    const cv = DD.querySelector('.c-mv canvas'), run = () => { if (cv.isConnected && dl.open) { film?.destroy(); film = movie(cv, P); } }; G()?.need ? G().need(P).then(run, run) : run();
  }
  function projSheet(id, sure) {
    const x = app().projects.list().find(q => q.id === id); if (!x) return;
    sheet(`<div class="c-gs c-pm"><div class="c-hd">${shot('p:' + id, 200)}<b>${esc(x.name || 'Без названия')}</b>${X}</div>${sure ? `<p>Ролик пропадёт навсегда. Удалить?</p><div class="c-go"><button type="button" class="btn del c-wide" data-c="kill:${esc(id)}">Удалить ролик</button><button type="button" class="btn c-wide" data-d="close">Оставить</button></div>` : `<label class="f" for="pmName">Название</label><input type="text" id="pmName" value="${esc(x.name || '')}" maxlength="90" autocomplete="off"><div class="c-go"><button type="button" class="btn pri c-wide" data-c="proj:${esc(id)}">Открыть</button><button type="button" class="btn c-wide" data-c="copy:${esc(id)}">Сделать копию</button>${window.BEST ? window.BEST.more(id) : ''}<button type="button" class="btn del c-wide" data-c="ask:${esc(id)}">Удалить</button></div>`}</div>`);
    fill(DD); const n = $('pmName'); if (n) n.onchange = () => { const v = n.value.trim(); if (!v || v === x.name) return; rename(id, v); const h = DD.querySelector('.c-hd b'); if (h) h.textContent = v; if (page === 'mine') go('mine', undefined, true); };
  }

  let faceTo = null;
  function face(done, o = {}) { // done(ид картинки | null | 'file')
    faceTo = done; const L = (G()?.open?.() || G()?.list || []), N = [...L.filter(g => g.kind === 'nft'), ...L.filter(g => g.kind === 'star')], own = o.own || [];
    sheet(`<div class="c-gs c-fc"><div class="c-hd"><b>${esc(o.title || 'Фото')}</b>${X}</div>${o.gifts ? '' : `<div class="c-fg"><button type="button" class="c-fb" data-c="face:file">${svg(I.cam)}<span>Своё фото</span></button><button type="button" class="c-fb" data-c="face:none">${svg(I.face)}<span>Без фото</span></button></div>`}
    <div class="c-ag">${own.map(id => `<button type="button" data-c="face:${esc(id)}" aria-label="Готовое фото" class="${o.cur === id ? 'on' : ''}">${app().avatar(id, '')}</button>`).join('')}${N.map(g => `<button type="button" data-c="face:gift:${esc(g.id)}" aria-label="${esc(g.name)}" class="${g.kind === 'star' ? 'c-st' : ''}${o.cur === 'gift:' + g.id ? ' on' : ''}"><img src="${esc(G().url(g.id))}" alt="" loading="lazy" decoding="async"></button>`).join('')}</div></div>`);
  }
  function rename(id, v) { const A = app(), L = A.LS; if (id === A.pid) A.change(() => { A.P.name = v; }); else { const d = L.get('cs.p.' + id); if (!d) return; d.name = v; L.set('cs.p.' + id, d); } L.set('cs.index', L.get('cs.index').map(x => x.id === id ? Object.assign(x, { name: v }) : x)); }

  /* ---------- подарок или номер уходит в ролик ---------- */
  const fields = id => id[0] === '+' ? { art: 'num:strip', country: id.slice(1), design: S.des, back: 'auto', num: '-', open: '', move: S.des === 'ice' ? 'live' : undefined } : Object.assign({ open: '' }, G().item(id));
  const drop = ['gift', 'g', 'plain', 'own', 'once', 'winDate', 'win', 'winLen', 'winAt', 'art', 'country', 'countryName', 'design', 'move', 'media', 'nftName', 'model', 'backdrop', 'symbol', 'stars', 'line', 'line2', 'title', 'back', 'num', 'price']; // прежний подарок уходит вместе со своими подписями
  function put(id) {
    const A = app(), f = fields(id), it = swapIt(); Object.keys(f).forEach(k => f[k] === undefined && delete f[k]); f.who = (S.me ? A.me() : A.hero()).id; if (!it && gate('many', A.P.items.filter(isG).length + 1)) return;
    A.closeDlg(); close(); let r = it;
    if (it) { A.swap = null; A.change(() => { drop.forEach(k => delete it[k]); Object.assign(it, f); }); } else r = A.add('nft', f, true);
    A.pane('video'); A.select(r.id, true); A.toast(it ? 'Подарок заменён' : 'Добавлено в ролик'); G()?.need?.(A.P)?.then(() => A.draw()).catch(() => { });
  }
  function solo(id) { // короткий ролик: чёрный чат и один подарок (или несколько подряд)
    const A = app(), p = A.blank(), L = [].concat(id), g = L[0][0] === '+' ? window.FLAGS.list.find(x => x.code === L[0].slice(1)) : one(L[0]); if (!g) return;
    Object.assign(p.chat, { theme: 'black', pattern: 'space', format: 'three', outside: '#000000', caption: '', caption2: '', msgTime: '', nftK: 0.8, status: 'в сети', unread: '', endPause: 2.4, startPause: 0.3, typeInput: false }); p.name = g.name; p.silent = true; p.music = null;
    A.closeDlg(); close(); A.projects.fresh(p); const it = L.map(x => { const f = fields(x); f.who = (S.me && !L[1] ? A.me() : A.hero()).id; return A.add('nft', f, true); })[0]; A.pane('video'); A.select(it.id); A.seek(0); A.toast('Ролик готов, посмотрите'); G()?.need?.(A.P)?.then(() => { A.draw(); A.play(); }).catch(() => { });
  }
  function putAll(fresh, b) {
    const A = app(), L = [...S.pick]; if (gate('many', L.length + (fresh ? 0 : A.P.items.filter(isG).length))) return; S.pick = null; marks(b.closest('.c-shop')); if (fresh) return solo(L);
    A.closeDlg(); close(); const r = A.addMany(L.map(id => { const f = fields(id); Object.keys(f).forEach(k => f[k] === undefined && delete f[k]); f.who = A.hero().id; return f; }));
    A.pane('video'); A.select(r[0].id, true); A.toast('Добавлено в ролик: ' + r.length); G()?.need?.(A.P)?.then(() => A.draw()).catch(() => { });
  }

  /* ---------- нажатия ---------- */
  const ACT = {
    back: up, edit: p => { close(); if (p) app().play(); }, make: makeSheet, turn, moves: () => window.MOVES.sheet(), deck: (id, b) => { if (b.classList.contains('on')) songSheet(id); else b.parentNode.scrollTo({ left: b.offsetLeft + b.offsetWidth / 2 - b.parentNode.clientWidth / 2, behavior: calm.matches ? 'auto' : 'smooth' }); }, roll: (d, b) => { const el = b.parentNode.firstElementChild; el.scrollBy({ left: d * el.clientWidth * 0.8, behavior: calm.matches ? 'auto' : 'smooth' }); }, tool: k => { const f = fnOf(k); if (!f) return; app().closeDlg(); if (k !== 'RHYTHM.spam' && k !== 'TALK.dlg' && k !== 'TOOLS.style') { close(); app().pane('video'); } f(); }, help: () => app().help(), safe: () => app().sheet(SAFE(), 'Студия защищена'), me: () => app().profile(), admin: () => { location.href = '/admin/'; }, mine: () => go('mine'), blank: () => { app().closeDlg(); app().projects.fresh(); close(); app().pane('script'); },
    songs: k => { app().closeDlg(); page === 'songs' && !plain() ? PAGE('songs', k) : go('songs', k); }, shop: k => go('shop', k),
    ny: () => { window.NY.set(!window.NY.on); go(page || 'home', undefined, true); }, shot: () => { window.SHOT.set(!window.SHOT.on); go(page || 'home', undefined, true); }, dark: () => { const d = !document.documentElement.classList.contains('dark'); app().LS.set('cs.look', d ? 'dark' : 'light'); app().theme(d); go(page || 'home', undefined, true); },
    nav: p => { app().closeDlg(); if (p === page) return H.scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' }); app().swap = null; keep[page] = H.scrollTop; back = []; if (p === 'shop' && S.q) S.q = ''; go(p, undefined, true); },
    song: songSheet, end: a => { const [id, k] = a.split(':'); S.end = k; songSheet(id); }, low: () => app().exportDlg(true), use: id => { if (shutG(id)) return lockSheet(shutG(id)); app().closeDlg(); close(); const x = /^g:/.test(id) && T(id); if (x) { app().projects.fresh(x.make()); app().toast('Ролик готов, впишите свой ник'); } else app().tpl(id, S.end); app().pane('video'); },
    proj: id => { app().closeDlg(); close(); if (id !== app().pid) app().projects.open(id); }, pjm: id => projSheet(id), ask: id => projSheet(id, true), copy: id => { app().closeDlg(); app().projects.copy(id); if (page === 'mine') go('mine', undefined, true); }, kill: id => { app().closeDlg(); app().projects.remove(id); app().toast('Ролик удалён'); if (page === 'mine') go('mine', undefined, true); },
    putAll, many: (_, b) => { S.pick = S.pick ? null : new Set(); marks(b.closest('.c-shop')); }, set: (k, el) => { const b = el.closest('.c-shop'), was = S.tab; S.tab = 'nft'; S.set = k; was === 'nft' ? list(b) : shop(b); if (was !== 'nft') { b.scrollTop = 0; if (H.contains(b)) H.scrollTop = 0; } },
    tab: (k, el) => { const b = el.closest('.c-shop, #gbody'); S.tab = k; S.set = ''; shop(b); b.scrollTop = 0; if (H.contains(b)) H.scrollTop = 0; }, wipe: (_, el) => { S.q = ''; shop(el.closest('.c-shop, #gbody')); }, des: (d, el) => { S.des = d; list(el.closest('.c-shop, #gbody')); },
    gift: (id, b) => { const g = one(id); if (S.pick && !app().swap && b.closest('.c-shop')) mark(b); else if (g) giftSheet(g); }, num: (c, b) => { S.pick && !app().swap && b.closest('.c-shop') ? mark(b) : numSheet(c); }, look: a => { const [c, d] = a.split(':'), y = DD.querySelector('.c-des').scrollLeft; S.des = d; DD.querySelectorAll('.c-des button').forEach(b => b.classList.toggle('on', b.dataset.c.endsWith(':' + d))); thumb(DD.querySelector('.c-big'), c, d); DD.querySelector('.c-des').scrollLeft = y; },
    who: k => { S.me = k === '1'; DD.querySelectorAll('.c-who button').forEach(b => { const on = b.dataset.c === 'who:' + k; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); }); },
    face: k => { const f = faceTo; faceTo = null; f?.(k === 'none' ? null : k); },
    put, solo, full: () => window.COVE_BOT?.card?.('buy'), link: async (_, el) => { if (el.disabled) return; el.disabled = true; el.querySelector('span').textContent = 'Ищу…'; try { const g = await G().byLink(S.q.trim()); giftSheet(g); } catch (e) { app().toast(e.message || 'Такой NFT не нашёлся'); } el.disabled = false; el.querySelector('span').textContent = 'Найти этот NFT'; }
  };
  const PAGE = (p, arg) => { const y = H.querySelector('.c-chips')?.scrollLeft || 0; go(p, arg, true); H.scrollTop = 0; const c = H.querySelector('.c-chips'); if (c) c.scrollLeft = y; };
  document.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b || !app()) return; const [a, arg] = b.dataset.c.split(/:(.*)/s); if (ACT[a]) { tap(); ACT[a](arg, b); } });
  let hp = 0, hx = 0, hy = 0, held = false; const hoff = () => clearTimeout(hp);
  document.addEventListener('pointerdown', e => { hoff(); held = false; const b = e.target.closest?.('.c-shop .c-gi'); if (!b || e.button || S.pick || !app() || app().swap) return; hx = e.clientX; hy = e.clientY; hp = setTimeout(() => { held = true; S.pick = new Set(); marks(b.closest('.c-shop')); mark(b); tap(); }, 420); });
  document.addEventListener('pointermove', e => { if (Math.hypot(e.clientX - hx, e.clientY - hy) > 9) hoff(); }); for (const n of ['pointerup', 'pointercancel']) document.addEventListener(n, hoff); document.addEventListener('scroll', hoff, { capture: true, passive: true });
  document.addEventListener('click', e => { if (held) { held = false; e.stopPropagation(); e.preventDefault(); } }, true);
  let ft = 0; document.addEventListener('input', e => { if (!e.target.classList?.contains('c-in')) return; const b = e.target.closest('.c-shop, #gbody'); S.q = e.target.value; e.target.closest('.c-sf').querySelector('button').hidden = !S.q; clearTimeout(ft); ft = setTimeout(() => list(b), 160); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && page && !dl.open) { e.preventDefault(); up(); } });
  let rw = 0, rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (page && H.clientWidth !== rw && !(document.activeElement && H.contains(document.activeElement) && document.activeElement.matches('input'))) { rw = H.clientWidth; go(page, page === 'songs' ? S.songs : undefined, true); } }, 180); });

  /* ---------- наружу ---------- */
  const CAT = window.CATALOG = {
    backdrop, get page() { return page; }, close, home: () => { back = []; go('home', undefined, true); rw = H.clientWidth; }, songs: k => { go('songs', k); }, mine: () => go('mine'), again: p => { if (page === p) go(p, undefined, true); },
    gifts(el) { if (el) { el.classList.add('c-shop'); shop(el); } else go('shop'); },
    face, sleep: el => sleep(el), sync: el => { if (el.querySelector('.c-pick')) marks(el); }, // sync — у витрины сменился режим замены
    start() { CAT.open(window.COVE_BOT?.go); G()?.ready?.then?.(() => { if (page === 'home' && !H.querySelector('.hm-w.w2 img')) go('home', undefined, true); }); }, // студия загрузилась // вкладка с витриной ушла с экрана
    trial() { if (page !== 'home' && page !== 'me') return; const old = H.querySelector('.hm-tr'), h = band(); if (old && h) { const t = document.createElement('i'); t.innerHTML = h; old.replaceChildren(...t.firstChild.childNodes); } else if (old) old.remove(); else if (h) H.querySelector('.hm-top, .hm-card')?.insertAdjacentHTML('afterend', h); }, // минуты идут: меняем только полоску
    fresh() { shots.clear(); LV.kit.clear(); if (page) go(page, page === 'songs' ? S.songs : undefined, true); const b = $('gbody'); if (b?.classList.contains('c-shop')) shop(b); }, // замки сняли или поставили
    gate, isG, ROOM, locked: id => { const g = one(id); if (g) lockSheet(g, true); },
    // с чем открыли студию из бота: text text:<номер> home gifts nft nums songs mine new tpl:<id> gift:<id> num:<код>
    open(w) { const [a, arg] = String(w || 'home').split(/:(.*)/s); CAT.home(); if (a === 'gifts') go('shop', 'all'); else if (a === 'nft') go('shop', 'nft'); else if (a === 'nums') go('shop', 'num'); else if (a === 'songs') go('songs'); else if (a === 'mine') go('mine'); else if (a === 'new') ACT.blank(); else if (a === 'text') arg ? window.TALK?.open(arg) : window.TALK?.dlg(); else if (a === 'tpl') { go('songs'); if (T(arg)) songSheet(arg); } else if (a === 'num') { go('shop', 'num'); numSheet(arg); } else if (a === 'gift') { const f = one(arg) ? Promise.resolve(one(arg)) : G()?.byLink?.(arg); f?.then(g => { go('shop', g.kind === 'nft' ? 'nft' : 'star'); giftSheet(g); }).catch(e => app().toast(e.message || 'Такой NFT не нашёлся')); } }
  };
})();
