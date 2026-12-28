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
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="3"/><path d="M8.2 10.5V7.8a3.8 3.8 0 0 1 7.6 0v2.7M12 14.6v2"/>',
    back: '<path d="m14.5 5-7 7 7 7"/>', next: '<path d="m9.5 5 7 7-7 7"/>', close: '<path d="m6 6 12 12M18 6 6 18"/>', help: '<path d="M9.2 9.3a2.9 2.9 0 1 1 4.3 2.6c-1 .6-1.5 1.2-1.5 2.4"/><path d="M12 17.6v.1"/><circle cx="12" cy="12" r="9"/>',
    film: '<rect x="3.5" y="5" width="17" height="14" rx="3"/><path d="M8 5v14M16 5v14M3.5 9.7H8M3.5 14.3H8M16 9.7h4.5M16 14.3h4.5"/>', plus: '<path d="M12 5v14M5 12h14"/>', face: '<circle cx="12" cy="8.5" r="4"/><path d="M4.5 20c.8-3.8 3.8-5.8 7.5-5.8s6.7 2 7.5 5.8"/>',
    snow: '<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5"/>', moon: '<path d="M20 14.3A8.3 8.3 0 1 1 9.7 4 6.6 6.6 0 0 0 20 14.3z"/>', find: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.3-4.3"/>',
    cam: '<path d="M4.5 8h3l1.6-2.5h5.8L16.5 8h3A1.5 1.5 0 0 1 21 9.5v8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5v-8A1.5 1.5 0 0 1 4.5 8z"/><circle cx="12" cy="13" r="3.4"/>', play: '<path d="M8 5.5v13l10.5-6.5z"/>', dots: '<path d="M5.5 12h.1M12 12h.1M18.5 12h.1" stroke-width="3"/>', bars: '<path d="M5 20v-7M12 20V5M19 20v-10"/>', win: '<rect x="4" y="9.5" width="16" height="11" rx="3"/><path d="M8 5.5h8M10 2.5h4"/>', star: '<path d="M12 2.8l2.7 5.8 6.3.8-4.7 4.3 1.3 6.3L12 16.9 6.4 20l1.3-6.3L3 9.4l6.3-.8z" fill="#ffc23c" stroke="none"/>'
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
  // фон меню: те же значки россыпью, едва видны
  let dood = '';
  function doodle() {
    if (dood) return dood; const c = document.createElement('canvas'), x = c.getContext('2d'), N = 260; c.width = c.height = N * 2; x.scale(2, 2); x.strokeStyle = '#8d97a6'; x.lineWidth = 1.4; x.lineJoin = 'round';
    let s = 11; const R = () => (s = s * 16807 % 2147483647) / 2147483647, L = ['star', 'heart', 'moon', 'chat', 'play'];
    for (let i = 0; i < 16; i++) { const px = (i % 4 + 0.5 + (R() - 0.5) * 0.5) * N / 4, py = ((i / 4 | 0) + 0.5 + (R() - 0.5) * 0.5) * N / 4, z = 17 + R() * 9; x.save(); x.translate(px, py); x.rotate((R() - 0.5) * 0.9); x.scale(z / 24, z / 24); x.translate(-12, -12); if (P2) x.stroke(P2[L[(i * 3 + (i / 4 | 0)) % 5]]); x.restore(); }
    try { dood = `url(${c.toDataURL('image/png')})`; } catch (e) { dood = 'none'; } return dood;
  }

  /* ---------- картинки подарков: сразу неподвижная, живая — только у тех, что на экране ---------- */
  const SKY = ['#78a9dc', '#2c5e9b', '#173f70'];
  const one = id => G()?.get(id) || null, sub = g => g.kind === 'nft' ? g.model : `${g.stars} ${app().plural(g.stars, 'звезда', 'звезды', 'звёзд')}`;
  const pic = (id, live) => `<span class="c-gp" data-gp="${esc(id)}"${live ? ' data-live' : ''}><img src="${esc(G().url(id))}" alt="" decoding="async"></span>`;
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
  function still(P, w) { // последний кадр: всё уже показано, конфетти улеглось; у роликов с затемнением — чуть раньше
    const pl = C().plan(P), L = pl.list.filter(e => e.it.kind === 'nft'), e = L[L.length - 1], t = Math.max(e ? Math.min(pl.total - 0.05, e.reveal + 0.9) : 0, pl.total - (P.chat.fadeOut !== false || P.chat.outro?.on ? 0.75 + (P.chat.outro?.on ? P.chat.outro.len || 3 : 0) : 0.05)), c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * size(P)); C().render(c.getContext('2d'), P, t, { media: app().M, plan: pl }); c._len = pl.total; return c;
  }
  const make = (x, end) => { const P = app().mine(x.make(end || 'nft')); app().fix(P); return P; };
  function fill(root) {
    root.querySelectorAll('[data-shot]').forEach(el => later(el, async () => {
      const [k, id] = el.dataset.shot.split(/:(.*)/s), w = +el.dataset.w || 300, key = k + id + w + (k === 'p' ? (app().projects.list().find(x => x.id === id) || {}).at : ''); el.removeAttribute('data-shot');
      let c = shots.get(key); if (!c) { const P = k === 't' ? make(app().TEMPLATES.find(x => x.id === id)) : app().projects.load(id); if (!P) return; app().fix(P); if (G()?.need) await Promise.race([G().need(P).catch(() => { }), new Promise(r => setTimeout(r, 2500))]); c = still(P, w); shots.set(key, c); if (shots.size > 80) shots.delete(shots.keys().next().value); }
      const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; o.getContext('2d').drawImage(c, 0, 0); el.prepend(o); el.classList.add('on'); const b = el.querySelector('i.c-len'); if (b) b.textContent = app().fmt(c._len).slice(1, 5);
    }));
  }
  function movie(cv, P) { // ролик играет прямо в окне
    const pl = C().plan(P), x = cv.getContext('2d'); let raf = 0, t0 = 0, last = 0; cv.width = 480; cv.height = Math.round(480 * size(P));
    const go = n => { raf = requestAnimationFrame(go); if (n - last < 30) return; last = n; t0 = t0 || n; const t = ((n - t0) / 1000) % (pl.total + 0.7); try { C().render(x, P, Math.min(t, pl.total - 0.01), { media: app().M, plan: pl }); } catch (e) { cancelAnimationFrame(raf); console.warn(e); } };
    raf = requestAnimationFrame(go); return { destroy: () => cancelAnimationFrame(raf) };
  }

  /* ---------- главное меню ---------- */
  const NEW = 'g5868290979907241513', FEAT = [NEW, 'plushpepe-22', 'astralshard-88', 'preciouspeach-88', 'swisswatch-88', 'eternalrose-22', 'lootbag-22', 'scaredcat-88', 'bondedring-22', 'snowglobe-7'];
  const NFT = 'plushpepe-22', WALL = ['gbear', 'nftnum', 'dream', 'soloice', 'gnft', 'xmas', 'bearsun', 'ice', 'spamwar'];
  const GROUPS = [['gift', 'Подарки и NFT', ['gbear', 'gstars', 'gnft', 'nftown', 'nft']], ['num', 'Номера', ['nftnum', 'solo', 'soloice', 'ice', 'bear', 'bearsun', 'cash', 'pass', 'toast', 'party', 'love', 'repeat', 'yours', 'snowtwo', 'num']], ['song', 'Под песню', ['dream', 'dreamice', 'xmas', 'winter', 'box', 'glass', 'want', 'please', 'sms', 'hearts', 'lines', 'code', 'codeice']], ['chat', 'Переписки', null]];
  const tpls = k => { const T = app().TEMPLATES, all = GROUPS.flatMap(g => g[2] || []), g = GROUPS.find(q => q[0] === k); return !g ? GROUPS.flatMap(q => tpls(q[0])) : g[2] ? g[2].map(id => T.find(x => x.id === id)).filter(Boolean) : T.filter(x => !all.includes(x.id)); };
  const when = at => { const d = new Date(at), n = new Date(), day = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()), k = Math.round((day(n) - day(d)) / 864e5), t = d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }); return k === 0 ? 'сегодня, ' + t : k === 1 ? 'вчера, ' + t : d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }); };
  const shot = (k, w, cls) => `<span class="c-ph${cls ? ' ' + cls : ''}" data-shot="${esc(k)}" data-w="${w}"></span>`;
  const row = (c, i, name, val) => `<button type="button" class="hm-r" data-c="${c}">${svg(I[i])}<span>${name}</span>${val === undefined ? svg(I.next) : val}</button>`;
  const sw = on => `<i class="c-sw${on ? ' on' : ''}"></i>`;
  const show = g => `<button type="button" class="c-sc${g.kind === 'star' ? ' c-st' : ''}" data-c="gift:${esc(g.id)}">${g.kind === 'star' ? bk(SKY, ['star'], { y: 0.44 }) : ''}${pic(g.id)}<span class="c-sn"><b>${esc(g.name)}</b><small>${g.kind === 'star' ? svg(I.star) : ''}${esc(sub(g))}</small></span>${g.id === NEW ? '<i class="c-new">Новый</i>' : ''}</button>`;
  const bar = (title, x) => `<div class="hm-bar"><button type="button" class="hm-ib" data-c="back" aria-label="Назад">${svg(I.back)}</button><h1>${title}</h1>${x || '<i class="hm-ib"></i>'}</div>`;
  // что защищено: видно с телефона, по нажатию на строчку с замком
  const SAFE = () => `<ul class="hm-sl">${[...(window.COVE_BOT ? ['Студия открывается только из бота. По ссылке без входа ничего не видно.', 'Скачанная копия на другом сайте не запустится, а владелец увидит её адрес и с какого входа её сняли.', 'Попытку скачать код или все подарки подряд студия не отдаёт и сразу пишет владельцу. За неё могут закрыть вход.', `В вашей копии кода есть метка вашего входа: ${esc(COVE_BOT.mark || '')}. По ней видно, откуда утекла копия.`] : []), 'Текст и картинки не выделяются и не сохраняются долгим нажатием.', 'На скриншоте и записи экрана остаются надпись «Не копировать» и ваша метка. В ваши готовые видео они не попадают.', 'Код и дизайн принадлежат @covesms. Копировать, переделывать и отдавать их нейросетям без разрешения нельзя.'].map(x => `<li>${svg(I.lock)}<span>${x}</span></li>`).join('')}</ul><p class="hint">Свои ролики скачивайте и выкладывайте свободно.</p>`;
  const PAGES = {
    home() {
      const A = app(), L = G()?.list || [], F = FEAT.map(one).filter(Boolean), nft = L.filter(g => g.kind === 'nft').length, n = A.projects.list().length, dark = document.documentElement.classList.contains('dark'), P = A.P, h = A.hero();
      return `<div class="hm"><div class="hm-top"><b class="hm-logo">Cove</b><i class="c-gap"></i><button type="button" class="hm-ib" data-c="help" aria-label="Как сделать ролик">${svg(I.help)}</button><button type="button" class="hm-me" data-c="me">${A.avatar(h.avatar, A.nick())}<span>${esc(A.nick())}</span></button></div>
      <button type="button" class="hm-safe" data-c="safe">${svg(I.lock)}Студия защищена, © @covesms</button>
      ${F.length ? `<div class="hm-shelf"><div class="hm-show">${F.map(show).join('')}</div><button type="button" class="hm-ar l" data-c="roll:-1" aria-label="Предыдущий подарок" disabled>${svg(I.back)}</button><button type="button" class="hm-ar r" data-c="roll:1" aria-label="Следующий подарок">${svg(I.next)}</button></div>` : ''}
      <div class="hm-cols"><div class="hm-a">
      ${P && P.items.length ? `<button type="button" class="hm-last" data-c="edit">${shot('p:' + A.pid, 160)}<span class="c-tx"><small>Продолжить</small><b>${esc(P.name || 'Без названия')}</b></span><i class="c-play">${svg(I.play)}</i></button>` : ''}
      <div class="hm-tiles"><button type="button" class="c-tl c-songs" data-c="songs"><span class="c-wall">${WALL.filter(id => A.TEMPLATES.some(x => x.id === id)).map(id => shot('t:' + id, 200)).join('')}</span><span class="c-tn"><b>Сценарии</b><small>${A.TEMPLATES.length} готовых</small></span></button>
      ${nft ? `<button type="button" class="c-tl" data-c="shop:nft">${bk((one(NFT) || {}).c || SKY, ['star', 'heart', 'moon'], { s: 19, y: 0.42 })}<canvas class="c-na" data-bare="${NFT}"></canvas><span class="c-tn"><b>NFT</b><small>${nft} ${A.plural(nft, 'подарок', 'подарка', 'подарков')}</small></span></button>` : ''}
      <button type="button" class="c-tl c-num" data-c="shop:num">${bk(['#58b98f', '#1c6a4e', '#0c4231'], ['+81', '+1', '+44', '+49', '+33', '+39', '+358'], { s: 26, y: 0.42 })}<canvas class="c-na" data-num="JP"></canvas><span class="c-tn"><b>Номера</b><small>${window.FLAGS.list.length} стран</small></span></button></div></div>
      <div class="hm-list">${row('mine', 'film', 'Мои ролики', `<em>${n}</em>${svg(I.next)}`)}${row('blank', 'plus', 'Ролик с нуля')}${row('me', 'face', 'Мой ник и фото')}${window.NY ? row('ny', 'snow', 'Новогодний вид', sw(window.NY.on)) : ''}${row('dark', 'moon', 'Тёмная тема', sw(dark))}${window.SHOT?.can ? row('shot', 'lock', 'Надпись на скриншотах', sw(window.SHOT.on)) : ''}${window.COVE_BOT?.boss ? row('admin', 'bars', 'Админка') : ''}</div></div>
      <p class="hm-law">${window.COVE_BOT ? 'Владелец студии видит, что вы здесь делаете: какие разделы и сценарии открываете, что добавляете. Тексты сообщений и фото туда не попадают.<br>' : ''}© 2026 Cove, @covesms. Код и дизайн студии нельзя копировать без разрешения.</p></div>`;
    },
    songs(tab) {
      const k = tab || S.songs; S.songs = k;
      return `<div class="hm">${bar('Сценарии')}<div class="c-chips">${[['all', 'Все'], ...GROUPS].map(([id, n]) => `<button type="button" data-c="songs:${id}" class="${id === k ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div class="c-sg">${tpls(k === 'all' ? '' : k).map(x => `<button type="button" data-c="song:${x.id}">${shot('t:' + x.id, 330, 'c-fr').replace('</span>', '<i class="c-len"></i></span>')}<b>${esc(x.name)}</b></button>`).join('')}</div></div>`;
    },
    mine() {
      const L = app().projects.list();
      return `<div class="hm">${bar('Мои ролики')}<div class="c-sg"><button type="button" class="c-nw" data-c="blank"><span class="c-ph c-fr">${svg(I.plus)}</span><b>Новый ролик</b></button>${L.map(x => `<div class="c-pj"><button type="button" data-c="proj:${esc(x.id)}">${shot('p:' + x.id, 330, 'c-fr').replace('</span>', '<i class="c-len"></i></span>')}<b>${esc(x.name || 'Без названия')}</b><small>${when(x.at)}</small></button><button type="button" class="c-more" data-c="pjm:${esc(x.id)}" aria-label="Что сделать с роликом">${svg(I.dots)}</button></div>`).join('')}</div><p class="hm-note">Ролики хранятся на этом устройстве.</p></div>`;
    },
    shop: () => `<div class="hm">${bar('Подарки')}<div class="c-shop"></div></div>`
  };
  let page = '', back = [], keep = {};
  const see = new IntersectionObserver(L => L.forEach(e => { if (e.isIntersecting) { see.unobserve(e.target); fill({ querySelectorAll: () => [e.target] }); } }), { rootMargin: '260px' });
  function go(p, arg, isBack) {
    if (page) keep[page] = H.scrollTop; sleep(H); jobs = jobs.filter(j => !H.contains(j.el));
    if (page !== p || (arg && !isBack)) window.COVE_BOT?.log?.('page', p + (arg && p === 'shop' ? ':' + arg : '')); if (!isBack && page && page !== p) back.push(page); page = p; app().stop(); H.hidden = false; H.dataset.page = p; document.documentElement.classList.add('menu'); H.style.setProperty('--dood', doodle()); H.innerHTML = PAGES[p](arg);
    H.scrollTop = isBack ? keep[p] || 0 : 0; paintBk(H); H.querySelectorAll('[data-shot]').forEach(el => see.observe(el)); H.querySelectorAll('canvas[data-num]').forEach(num); H.querySelectorAll('canvas[data-bare]').forEach(bare);
    if (p === 'shop') shop(H.querySelector('.c-shop'), arg);
    if (p === 'home') { if (window.NY && window.NY.on) H.querySelector('.hm-top').append(window.NY.garland(H.clientWidth, document.documentElement.classList.contains('dark'))); shelf(H.querySelector('.hm-show')); }
    window.COVE_BOT?.back?.(p === 'home' ? null : up); // на главной «назад» закрывает студию сам Телеграм
  }
  function close() { if (!page) return; const A = app(); if (A) A.swap = null; sleep(H); jobs = jobs.filter(j => !H.contains(j.el)); page = ''; back = []; H.hidden = true; H.innerHTML = ''; document.documentElement.classList.remove('menu'); window.COVE_BOT?.back?.(() => CAT.home()); }
  const up = () => { if ($('dlg').open) return app().closeDlg(); const p = back.pop(); p ? go(p, undefined, true) : page === 'home' ? close() : go('home', undefined, true); };
  // живой только подарок, который сейчас посередине полки
  function shelf(el) {
    if (!el) return; let tm = 0, cur = null; const pick = () => { const m = el.scrollLeft + 16; let b = null, d = 1e9; for (const c of el.children) { const q = Math.abs(c.offsetLeft - m); if (q < d) { d = q; b = c; } } if (b === cur || !el.isConnected) return; if (cur) { const g = cur.querySelector('.c-gp'); sleep(cur); g.classList.remove('on'); g.querySelector('canvas')?.remove(); } cur = b; b.querySelector('.c-gp').setAttribute('data-live', ''); wake(b); };
    const [l, r] = el.parentNode.querySelectorAll('.hm-ar'), ends = () => { l.disabled = el.scrollLeft < 8; r.disabled = el.scrollLeft > el.scrollWidth - el.clientWidth - 8; }; el.addEventListener('scroll', () => { clearTimeout(tm); tm = setTimeout(pick, 140); ends(); }, { passive: true }); pick(); ends();
  }
  async function bare(cv) { // подарок без своего фона
    const id = cv.dataset.bare, g = one(id); if (!g) return; let ok = false; try { ok = await G().load(id); } catch (e) { } if (!cv.isConnected || !cv.clientWidth) return;
    const k = Math.min(3, window.devicePixelRatio || 1), w = cv.width = cv.clientWidth * k, h = cv.height = cv.clientHeight * k; G().draw(cv.getContext('2d'), id, w * 0.56, h * 0.47, Math.min(w, h) * 0.9, Math.max(0, (G().dur(id) || 3) - 0.05));
  }
  function num(cv) { const k = Math.min(3, window.devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight, x = cv.getContext('2d'); if (!w) return; const f = () => { cv.width = w * k; cv.height = h * k; x.setTransform(k, 0, 0, k, w * k / 2, h * k / 2); C().numArt(x, cv.dataset.num, Math.min(w, h) * 0.8, 0); }; f(); window.FLAGS.onready(f); }

  /* ---------- витрина подарков ---------- */
  const POP = ['JP', 'US', 'FR', 'GB', 'DE', 'IT', 'FI', 'BR', 'CA', 'KR', 'TR', 'ES', 'AE', 'CN', 'CH', 'SE', 'NO', 'GR'], TAIL = ['RU', 'KZ', 'UA'];
  const lands = () => { const L = window.FLAGS.list, f = c => L.find(x => x.code === c); return [...POP.map(f).filter(Boolean), ...L.filter(x => !POP.includes(x.code) && !TAIL.includes(x.code) && x.dial), ...TAIL.map(f).filter(Boolean)]; };
  const DES = { bow: 'Сердце', heart: 'Сердце малое', ice: 'Лёд', angelheart: 'Мишка и сердце', angel: 'Мишка-ангел', nft: 'Коллекция', globe: 'Снежный шар', holo: 'Голограмма', gift: 'Подарок', strip: 'Полоска', card: 'Карточка', full: 'Весь флаг' };
  const S = { tab: 'all', q: '', des: 'bow', songs: 'all', me: false, end: 'nft' };
  const cell = g => g.kind === 'star' ? `<button type="button" class="c-gi c-st" data-c="gift:${esc(g.id)}">${pic(g.id)}<b>${esc(g.name)}</b><small>${svg(I.star)}${g.stars}</small></button>` : `<button type="button" class="c-gi" data-c="gift:${esc(g.id)}">${pic(g.id)}<b>${esc(g.name)}</b><small>${esc(g.model)}</small></button>`;
  const numIt = (c, d) => ({ id: 'x' + c, kind: 'nft', art: 'num:strip', country: c, back: 'auto', num: '-', design: d });
  function thumb(cv, code, des, w, h) { const k = Math.min(3, window.devicePixelRatio || 1); w = w || cv.clientWidth; h = h || cv.clientHeight; if (!w) return; cv.width = Math.round(w * k); cv.height = Math.round(h * k); const P = app().P; try { C().nftThumb(cv.getContext('2d'), cv.width, cv.height, P, numIt(code, des), app().hero(), des, app().M); } catch (e) { console.warn(e); } }
  const cards = new IntersectionObserver(L => L.forEach(e => { if (e.isIntersecting) { cards.unobserve(e.target); later(e.target, el => thumb(el, el.dataset.card, el.dataset.des)); } }), { rootMargin: '200px' });
  function shop(el, tab) {
    if (tab) { S.tab = tab; S.q = ''; } sleep(el);
    el.innerHTML = `<label class="c-sf">${svg(I.find)}<input type="text" class="c-in" value="${esc(S.q)}" placeholder="Название или ссылка на NFT" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search" aria-label="Найти подарок"><button type="button" class="hm-ib" data-c="wipe" aria-label="Очистить" ${S.q ? '' : 'hidden'}>${svg(I.close)}</button></label>
    <div class="c-chips">${[['all', 'Все'], ['star', 'За звёзды'], ['nft', 'NFT'], ['num', 'Номера']].map(([k, n]) => `<button type="button" data-c="tab:${k}" class="${S.tab === k ? 'on' : ''}">${n}</button>`).join('')}</div><div class="c-sb"></div>`;
    list(el);
  }
  const LINK = /t\.me\/nft\/|nft\.fragment\.com|^[\p{L}\d' .-]{3,40}\s*#\s*\d{1,7}$|^[a-z]{3,40}-\d{1,7}$/iu;
  function list(el) {
    const b = el.querySelector('.c-sb'), q = S.q.trim().toLowerCase(), L = G()?.list || [], hit = g => !q || (g.name + ' ' + (g.model || '') + ' ' + (g.emoji || '')).toLowerCase().includes(q), st = L.filter(g => g.kind === 'star' && hit(g)), nf = L.filter(g => g.kind === 'nft' && hit(g)), nm = lands().filter(f => !q || (f.name + ' +' + f.dial).toLowerCase().includes(q)); sleep(b);
    const sec = (t, h, n) => h ? `${S.tab === 'all' ? `<h2>${t}${n ? `<button type="button" class="lnk" data-c="tab:${n}">Все</button>` : ''}</h2>` : ''}${h}` : '', all = S.tab === 'all' && !q;
    const link = LINK.test(S.q.trim()) ? `<button type="button" class="hm-r c-one" data-c="link">${svg(I.find)}<span>Найти этот NFT</span>${svg(I.next)}</button>` : '';
    let h = link;
    if (S.tab === 'all' || S.tab === 'star') h += sec('За звёзды', st.length ? `<div class="c-gg">${st.map(cell).join('')}</div>` : '', '');
    if (S.tab === 'all' || S.tab === 'nft') h += sec('NFT', nf.length ? `<div class="c-gg">${(all ? nf.slice(0, 12) : nf).map(cell).join('')}</div>` : '', all && nf.length > 12 ? 'nft' : '');
    if (S.tab === 'num') h += `<div class="c-des">${Object.keys(DES).filter(d => C().DESIGNS[d]).map(d => `<button type="button" data-c="des:${d}" class="${S.des === d ? 'on' : ''}"><canvas data-card="JP" data-des="${d}"></canvas><span>${DES[d]}</span></button>`).join('')}</div>`;
    if (S.tab === 'num' || S.tab === 'all') h += sec('Номера стран', nm.length ? `<div class="c-gg c-nums">${(all ? nm.slice(0, 9) : nm).map(f => `<button type="button" class="c-gi c-nu" data-c="num:${f.code}"><canvas data-card="${f.code}" data-des="${S.des}"></canvas><b>${esc(f.name)}</b><small>+${esc(f.dial)}</small></button>`).join('')}</div>` : '', all ? 'num' : '');
    b.innerHTML = h || `<p class="c-none">Ничего не нашлось. NFT можно добавить по ссылке вида t.me/nft/PlushPepe-22</p>`; b.querySelectorAll('canvas[data-card]').forEach(c => cards.observe(c));
  }

  /* ---------- окна: подарок, номер, сценарий, ролик ---------- */
  const dl = $('dlg'); let film = null;
  const tidy = () => { sleep(DD); film?.destroy(); film = null; dl.classList.remove('cat'); };
  dl.addEventListener('close', () => { if (!dl.open) tidy(); }); // событие приходит позже, к этому времени может быть открыто новое окно
  function sheet(html) { if (dl.open) tidy(); app().dlg(html); dl.classList.add('cat'); DD.tabIndex = -1; DD.focus({ preventScroll: true }); DD.scrollTop = 0; paintBk(DD); wake(DD); }
  const X = `<button type="button" class="hm-ib c-x" data-d="close" aria-label="Закрыть">${svg(I.close)}</button>`;
  const swapIt = () => { const A = app(); return (A.swap && A.P?.items.find(i => i.id === A.swap)) || null; };
  const busyP = () => { const P = app().P; return !!(P && P.items.some(i => i.kind !== 'date')); };
  // кто дарит кому и куда положить: одинаково у подарка и у номера
  const giver = () => { const A = app(), me = A.me()?.name || 'Вы'; return `<div class="seg c-who" role="radiogroup" aria-label="Кто дарит">${[[0, A.nick()], [1, me]].map(([k, n]) => `<button type="button" role="radio" aria-checked="${!!k === S.me}" data-c="who:${k}" class="${!!k === S.me ? 'on' : ''}">${A.avatar(k ? A.me()?.avatar : A.hero().avatar, n)}<span>${esc(n)}</span></button>`).join('')}</div>`; };
  const doit = id => swapIt() ? `<button type="button" class="btn pri c-wide" data-c="put:${esc(id)}">Заменить подарок</button>` : busyP() ? `<button type="button" class="btn pri c-wide" data-c="put:${esc(id)}">Добавить в ролик</button><button type="button" class="btn c-wide" data-c="solo:${esc(id)}">Новый ролик</button>` : `<button type="button" class="btn pri c-wide" data-c="solo:${esc(id)}">Сделать ролик</button>`;
  const table = L => `<dl class="c-gt">${L.filter(r => r[1]).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
  function giftSheet(g) { window.COVE_BOT?.log?.('see', g.name + (g.num ? ' #' + g.num : ''));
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
  function songSheet(id) { window.COVE_BOT?.log?.('song', id);
    const A = app(), x = A.TEMPLATES.find(q => q.id === id); if (!x) return; const P = make(x, S.end), n = C().plan(P).total;
    sheet(`<div class="c-gs"><div class="c-top c-mv" style="--ar:${1 / size(P)}"><canvas></canvas>${X}</div><h2>${esc(x.name)}</h2><p class="c-sub">${esc(x.desc[0].toUpperCase() + x.desc.slice(1))}</p>
    ${x.two ? `<div class="seg c-who">${[['nft', 'Номер в чате'], ['mail', 'Номер письмом']].map(([k, t]) => `<button type="button" data-c="end:${id}:${k}" class="${S.end === k ? 'on' : ''}">${t}</button>`).join('')}</div>` : ''}<p class="hm-note">${Math.round(n)} ${A.plural(Math.round(n), 'секунда', 'секунды', 'секунд')}. Ник, фото, тему и подарки поменяете потом.</p><div class="c-go"><button type="button" class="btn pri c-wide" data-c="use:${id}">Сделать такой ролик</button></div></div>`);
    const cv = DD.querySelector('.c-mv canvas'), run = () => { if (cv.isConnected && dl.open) { film?.destroy(); film = movie(cv, P); } }; G()?.need ? G().need(P).then(run, run) : run();
  }
  function projSheet(id, sure) {
    const x = app().projects.list().find(q => q.id === id); if (!x) return;
    sheet(`<div class="c-gs c-pm"><div class="c-hd">${shot('p:' + id, 200)}<b>${esc(x.name || 'Без названия')}</b>${X}</div>${sure ? `<p>Ролик пропадёт навсегда. Удалить?</p><div class="c-go"><button type="button" class="btn del c-wide" data-c="kill:${esc(id)}">Удалить ролик</button><button type="button" class="btn c-wide" data-d="close">Оставить</button></div>` : `<label class="f" for="pmName">Название</label><input type="text" id="pmName" value="${esc(x.name || '')}" maxlength="90" autocomplete="off"><div class="c-go"><button type="button" class="btn pri c-wide" data-c="proj:${esc(id)}">Открыть</button><button type="button" class="btn c-wide" data-c="copy:${esc(id)}">Сделать копию</button><button type="button" class="btn del c-wide" data-c="ask:${esc(id)}">Удалить</button></div>`}</div>`);
    fill(DD); const n = $('pmName'); if (n) n.onchange = () => { const v = n.value.trim(); if (!v || v === x.name) return; rename(id, v); if (page === 'mine') go('mine', undefined, true); };
  }

  let faceTo = null;
  function face(done, o = {}) { // done(ид картинки | null | 'file')
    faceTo = done; const L = (G()?.list || []), N = [...L.filter(g => g.kind === 'nft'), ...L.filter(g => g.kind === 'star')], own = o.own || [];
    sheet(`<div class="c-gs c-fc"><div class="c-hd"><b>${esc(o.title || 'Фото')}</b>${X}</div><div class="c-fg"><button type="button" class="c-fb" data-c="face:file">${svg(I.cam)}<span>Своё фото</span></button><button type="button" class="c-fb" data-c="face:none">${svg(I.face)}<span>Без фото</span></button></div>
    <div class="c-ag">${own.map(id => `<button type="button" data-c="face:${esc(id)}" aria-label="Готовое фото" class="${o.cur === id ? 'on' : ''}">${app().avatar(id, '')}</button>`).join('')}${N.map(g => `<button type="button" data-c="face:gift:${esc(g.id)}" aria-label="${esc(g.name)}" class="${g.kind === 'star' ? 'c-st' : ''}${o.cur === 'gift:' + g.id ? ' on' : ''}"><img src="${esc(G().url(g.id))}" alt="" loading="lazy" decoding="async"></button>`).join('')}</div></div>`);
  }
  function rename(id, v) { const A = app(), L = A.LS; if (id === A.pid) A.change(() => { A.P.name = v; }); else { const d = L.get('cs.p.' + id); if (!d) return; d.name = v; L.set('cs.p.' + id, d); } L.set('cs.index', L.get('cs.index').map(x => x.id === id ? Object.assign(x, { name: v }) : x)); }

  /* ---------- подарок или номер уходит в ролик ---------- */
  const fields = id => id[0] === '+' ? { art: 'num:strip', country: id.slice(1), design: S.des, back: 'auto', num: '-', open: '', move: S.des === 'ice' ? 'live' : undefined } : Object.assign({ open: '' }, G().item(id));
  const drop = ['gift', 'g', 'plain', 'own', 'once', 'winDate', 'win', 'winLen', 'winAt', 'art', 'country', 'countryName', 'design', 'move', 'media', 'nftName', 'model', 'backdrop', 'symbol', 'stars', 'line', 'line2', 'title', 'back', 'num', 'price']; // прежний подарок уходит вместе со своими подписями
  function put(id) {
    const A = app(), f = fields(id), it = swapIt(); Object.keys(f).forEach(k => f[k] === undefined && delete f[k]); f.who = (S.me ? A.me() : A.hero()).id;
    A.closeDlg(); close(); let r = it;
    if (it) { A.swap = null; A.change(() => { drop.forEach(k => delete it[k]); Object.assign(it, f); }); } else r = A.add('nft', f, true);
    A.pane('video'); A.select(r.id, true); A.toast(it ? 'Подарок заменён' : 'Добавлено в ролик'); G()?.need?.(A.P)?.then(() => A.draw()).catch(() => { });
  }
  function solo(id) { // короткий ролик: чёрный чат и один подарок
    const A = app(), p = A.blank(), g = id[0] === '+' ? window.FLAGS.list.find(x => x.code === id.slice(1)) : one(id); if (!g) return;
    Object.assign(p.chat, { theme: 'black', pattern: 'space', format: 'three', outside: '#000000', caption: '', caption2: '', msgTime: '', nftK: 0.8, status: 'в сети', unread: '', endPause: 2.4, startPause: 0.3, typeInput: false }); p.name = g.name; p.silent = true; p.music = null;
    A.closeDlg(); close(); A.projects.fresh(p); const f = fields(id); f.who = (S.me ? A.me() : A.hero()).id; const it = A.add('nft', f, true); A.pane('video'); A.select(it.id); A.seek(0); A.toast('Ролик готов, посмотрите'); G()?.need?.(A.P)?.then(() => { A.draw(); A.play(); }).catch(() => { });
  }

  /* ---------- нажатия ---------- */
  const ACT = {
    back: up, edit: close, roll: d => { const el = H.querySelector('.hm-show'), w = el.children[1].offsetLeft - el.children[0].offsetLeft; el.scrollBy({ left: d * w * 2, behavior: calm.matches ? 'auto' : 'smooth' }); }, help: () => app().help(), safe: () => app().sheet(SAFE(), 'Студия защищена'), me: () => app().profile(), admin: () => { location.href = '/admin/'; }, mine: () => go('mine'), blank: () => { app().projects.fresh(); close(); app().pane('script'); },
    songs: k => page === 'songs' ? (PAGE('songs', k)) : go('songs', k), shop: k => go('shop', k),
    ny: el => { window.NY.set(!window.NY.on); go('home', undefined, true); }, shot: () => { window.SHOT.set(!window.SHOT.on); go('home', undefined, true); }, dark: () => { const d = !document.documentElement.classList.contains('dark'); app().LS.set('cs.ui', d ? 'dark' : 'light'); app().theme(d); go('home', undefined, true); },
    song: songSheet, end: a => { const [id, k] = a.split(':'); S.end = k; songSheet(id); }, use: id => { app().closeDlg(); close(); app().tpl(id, S.end); app().pane('video'); },
    proj: id => { app().closeDlg(); close(); if (id !== app().pid) app().projects.open(id); }, pjm: id => projSheet(id), ask: id => projSheet(id, true), copy: id => { app().closeDlg(); app().projects.copy(id); if (page === 'mine') go('mine', undefined, true); }, kill: id => { app().closeDlg(); app().projects.remove(id); app().toast('Ролик удалён'); if (page === 'mine') go('mine', undefined, true); },
    tab: (k, el) => { const b = el.closest('.c-shop, #gbody'); S.tab = k; shop(b); b.scrollTop = 0; if (H.contains(b)) H.scrollTop = 0; }, wipe: (_, el) => { S.q = ''; shop(el.closest('.c-shop, #gbody')); }, des: (d, el) => { S.des = d; list(el.closest('.c-shop, #gbody')); },
    gift: id => { const g = one(id); if (g) giftSheet(g); }, num: numSheet, look: a => { const [c, d] = a.split(':'), y = DD.querySelector('.c-des').scrollLeft; S.des = d; DD.querySelectorAll('.c-des button').forEach(b => b.classList.toggle('on', b.dataset.c.endsWith(':' + d))); thumb(DD.querySelector('.c-big'), c, d); DD.querySelector('.c-des').scrollLeft = y; },
    who: k => { S.me = k === '1'; DD.querySelectorAll('.c-who button').forEach(b => { const on = b.dataset.c === 'who:' + k; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); }); },
    face: k => { const f = faceTo; faceTo = null; f?.(k === 'none' ? null : k); },
    put, solo, link: async (_, el) => { if (el.disabled) return; el.disabled = true; el.querySelector('span').textContent = 'Ищу…'; try { const g = await G().byLink(S.q.trim()); giftSheet(g); } catch (e) { app().toast(e.message || 'Такой NFT не нашёлся'); } el.disabled = false; el.querySelector('span').textContent = 'Найти этот NFT'; }
  };
  const PAGE = (p, arg) => { const y = H.querySelector('.c-chips')?.scrollLeft || 0; go(p, arg, true); H.scrollTop = 0; const c = H.querySelector('.c-chips'); if (c) c.scrollLeft = y; };
  document.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b || !app()) return; const [a, arg] = b.dataset.c.split(/:(.*)/s); if (ACT[a]) { tap(); ACT[a](arg, b); } });
  let ft = 0; document.addEventListener('input', e => { if (!e.target.classList?.contains('c-in')) return; const b = e.target.closest('.c-shop, #gbody'); S.q = e.target.value; e.target.closest('.c-sf').querySelector('button').hidden = !S.q; clearTimeout(ft); ft = setTimeout(() => list(b), 160); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && page && !dl.open) { e.preventDefault(); up(); } });
  let rw = 0, rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (page && H.clientWidth !== rw && !(document.activeElement && H.contains(document.activeElement) && document.activeElement.matches('input'))) { rw = H.clientWidth; go(page, page === 'songs' ? S.songs : undefined, true); } }, 180); });

  /* ---------- наружу ---------- */
  const CAT = window.CATALOG = {
    backdrop, get page() { return page; }, close, home: () => { back = []; go('home', undefined, true); rw = H.clientWidth; }, songs: k => { go('songs', k); }, mine: () => go('mine'),
    gifts(el) { if (el) { el.classList.add('c-shop'); shop(el); } else go('shop'); },
    face, sleep: el => sleep(el),
    start() { CAT.open(window.COVE_BOT?.go); G()?.ready?.then?.(() => { if (page === 'home' && !H.querySelector('.hm-show')) go('home', undefined, true); }); }, // студия загрузилась // вкладка с витриной ушла с экрана
    // с чем открыли студию из бота: home gifts nft nums songs mine new tpl:<id> gift:<id> num:<код>
    open(w) { const [a, arg] = String(w || 'home').split(/:(.*)/s); CAT.home(); if (a === 'gifts') go('shop', 'all'); else if (a === 'nft') go('shop', 'nft'); else if (a === 'nums') go('shop', 'num'); else if (a === 'songs') go('songs'); else if (a === 'mine') go('mine'); else if (a === 'new') ACT.blank(); else if (a === 'tpl') { go('songs'); songSheet(arg); } else if (a === 'num') { go('shop', 'num'); numSheet(arg); } else if (a === 'gift') { const f = one(arg) ? Promise.resolve(one(arg)) : G()?.byLink?.(arg); f?.then(g => { go('shop', g.kind === 'nft' ? 'nft' : 'star'); giftSheet(g); }).catch(() => { }); } }
  };
})();
