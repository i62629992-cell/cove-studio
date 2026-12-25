/* Вход и пошаговая инструкция. Наружу: TOUR.welcome(api), TOUR.start(api). Стили — tour.css */
(function () {
  'use strict';
  const D = document, NS = 'http://www.w3.org/2000/svg';
  const q = s => D.querySelector(s);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = k => k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  const out = k => 1 - Math.pow(1 - k, 3);
  const calm = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const el = (tag, cls, text) => { const n = D.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const svg = (tag, attrs) => { const n = D.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };
  const btn = (cls, text, fn) => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; };
  const call = (api, name, ...a) => { try { return typeof api[name] === 'function' ? api[name](...a) : undefined; } catch (e) { console.warn('TOUR: ' + name, e); } };
  const focus = n => { try { n.focus({ preventScroll: true }); } catch (e) { } };
  let live = null; // открыт либо вход, либо инструкция: второй экземпляр закрывает первый

  /* ================================================================ вход */

  const FIRST = ['pink', 'night', 'mint', 'sunset', 'ice', 'black', 'mandarin', 'lavender', 'aurora'];
  const SCRIPTS = ['pink', 'love'], HOLD = 3600, WIPE = 720;

  function swatchBg(v) {
    const w = v.wall || [];
    return w[0] === 'r' ? `radial-gradient(circle at 55% 30%,${w[1]},${w[2]} 55%,${w[3]})` : `linear-gradient(160deg,${w[1]},${w[2] || w[1]})`;
  }

  function welcome(api) {
    api = api || {}; if (live) live();
    const still = calm(), had = D.activeElement;
    const all = (api.themes || []).filter(t => t && t[0]);
    const themes = FIRST.map(id => all.find(t => t[0] === id)).filter(Boolean);
    all.forEach(t => { if (!themes.includes(t)) themes.push(t); });
    const auto = themes.slice(0, 7);

    const root = el('div', 'wl-root'); root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'wl-h'); root.tabIndex = -1;
    const sky = el('canvas', 'wl-sky'); sky.setAttribute('aria-hidden', 'true');
    const stage = el('div', 'wl-stage'), phone = el('div', 'wl-phone'), cv = el('canvas', 'wl-cv');
    cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Пример ролика: в переписке дарят номер');
    // снег, который лежит на телефоне
    const cap = svg('svg', { class: 'wl-cap', viewBox: '0 0 240 24', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
    const grad = svg('linearGradient', { id: 'wl-g', x1: 0, y1: 0, x2: 0, y2: 1 }); grad.append(svg('stop', { offset: 0.45, 'stop-color': '#fff' }), svg('stop', { offset: 1, 'stop-color': '#c3d3e2' }));
    cap.append(grad, svg('path', { fill: 'url(#wl-g)', d: 'M11 18C14 10 27 8 41 7.500 55 2 77 1 95 5c15 3 27 3 42 0 19-4 41-5 57 0 15 1 31 4 35 13 1 4-5 4-10 2.500-10-3-18-3-28-2.500-9 .5-10 5-17 5s-7-4.500-15-5H96c-9 .5-10 6-18 6s-8-5.500-17-6c-14-.5-25-.5-35 2-6 1.500-16 2-15-2z' }));
    phone.append(cv, cap); stage.append(phone);

    const drift = el('div', 'wl-drift'); drift.setAttribute('aria-hidden', 'true');
    const edge = svg('svg', { class: 'wl-edge', viewBox: '0 0 400 40', preserveAspectRatio: 'none' });
    const crest = 'M0 17C34 7 62 11 96 20s58 12 98 8 62-20 104-22 74 9 102 13';
    edge.append(svg('path', { class: 'wl-hill', d: crest + 'v22H0z' }), svg('path', { class: 'wl-crest', d: crest, 'vector-effect': 'non-scaling-stroke' }));
    drift.append(edge);

    const pick = el('div', 'wl-pick'), row = el('div', 'wl-row');
    row.setAttribute('role', 'radiogroup'); row.setAttribute('aria-label', 'Тема чата'); pick.append(row);
    const known = (window.CHAT && window.CHAT.THEMES) || {};
    const sw = themes.map(([id, name]) => {
      const b = btn('wl-sw', null, () => choose(id, true)), i = el('i'), v = known[id];
      if (v) { i.style.background = swatchBg(v); i.style.setProperty('--wl-o', v.other); i.style.setProperty('--wl-m', v.me); }
      b.append(i, el('span', '', name)); b.setAttribute('role', 'radio'); b.dataset.id = id; row.append(b); return b;
    });

    const copy = el('div', 'wl-copy'), h = el('h1', '', 'Ролик с\u00a0номером за\u00a0минуту'); h.id = 'wl-h';
    const acts = el('div', 'wl-acts');
    const go = btn('wl-btn wl-main', 'Показать, как', () => { close(); start(api); });
    acts.append(go, btn('wl-btn', 'Сразу к сценариям', () => { close(); call(api, 'done'); call(api, 'projects'); }));
    copy.append(h, el('p', '', 'Переписка уже написана. Впишите свой ник, выберите тему чата и заберите видео.'), acts);
    root.append(sky, stage, drift, pick, copy);

    /* --- показ --- */
    const app = q('#app'); if (app) app.inert = true;
    D.body.append(root);

    let theme = themes.length ? themes[0][0] : 'pink', prev = null, wipeAt = 0, changed = performance.now(), hand = false;
    let script = 0, t = 6.4, total = 0, raf = 0, last = 0, bad = 0, slow = 0, odd = 0, dirty = true;
    const buf = D.createElement('canvas'), ctx = cv.getContext('2d'), sctx = sky.getContext('2d');
    let quiet = null, flakes = [], sw0 = 0, sh0 = 0, sd = 1;

    function mark(scroll) {
      sw.forEach(b => { const on = b.dataset.id === theme; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; if (on && scroll) { const x = b.offsetLeft - (row.clientWidth - b.offsetWidth) / 2; row.scrollTo({ left: x, behavior: still ? 'auto' : 'smooth' }); } });
    }
    function choose(id, byHand) {
      if (byHand) hand = true;
      changed = performance.now(); if (id === theme) return;
      prev = theme; theme = id; wipeAt = still ? 0 : changed; if (still) prev = null;
      dirty = true; mark(true); if (byHand) shake();
      if (still) paint(changed);
    }
    row.addEventListener('keydown', e => {
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return;
      e.preventDefault(); const i = (sw.findIndex(b => b.dataset.id === theme) + d + sw.length) % sw.length; choose(sw[i].dataset.id, true); focus(sw[i]);
    });
    // пока человек сам листает темы, ряд под пальцем не дёргаем
    row.addEventListener('pointerdown', () => { hand = true; });
    row.addEventListener('wheel', e => { hand = true; if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { row.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });

    function size() {
      const r = stage.getBoundingClientRect(), cs = getComputedStyle(stage), H = r.height - parseFloat(cs.paddingTop), W = r.width;
      if (H < 40 || W < 40) return;
      const w = Math.round(Math.min(H / (H > 560 ? 1.9 : 1.66), W * 0.78, 400)), hh = Math.round(Math.min(H, w * 2.04));
      phone.style.width = w + 'px'; phone.style.height = hh + 'px'; phone.style.setProperty('--wl-r', Math.round(w * 0.12) + 'px');
      const k = clamp(devicePixelRatio || 1, 1.5, 2), iw = cv.clientWidth, ih = cv.clientHeight;
      cv.width = buf.width = Math.round(Math.min(iw * k, 760)); cv.height = buf.height = Math.round(cv.width * ih / iw);
      sw0 = root.clientWidth; sh0 = root.clientHeight; sd = Math.min(devicePixelRatio || 1, 2);
      sky.width = sw0 * sd; sky.height = sh0 * sd;
      const R = root.getBoundingClientRect(), Q = copy.getBoundingClientRect(); quiet = { l: Q.left - R.left - 24, t: h.getBoundingClientRect().top - R.top - 20, r: Q.right - R.left, b: Q.bottom - R.top };
      const n = Math.round(clamp(sw0 * sh0 / 9000, 26, 90));
      while (flakes.length < n) { const z = Math.random(); flakes.push({ x: Math.random(), y: Math.random(), r: 0.7 + z * z * 1.9, v: 12 + z * 26, a: 0.25 + z * 0.5, p: Math.random() * 6.3 }); }
      flakes.length = n; dirty = true;
      if (still) paint(performance.now()); // без движения кадр рисуем сразу
      mark(true);
    }
    let puff = [];
    function shake() { // сменили тему — с телефона осыпается немного снега
      if (still) return; const a = phone.getBoundingClientRect(), b = root.getBoundingClientRect();
      for (let i = 0; i < 12; i++) { const side = i % 2; puff.push({ x: a.left - b.left + (side ? a.width - 3 - Math.random() * 8 : 3 + Math.random() * 8), y: a.top - b.top + Math.random() * 6, vx: (side ? 1 : -1) * (8 + Math.random() * 30), vy: -10 + Math.random() * 20, r: 0.8 + Math.random() * 1.6, l: 1 }); }
    }
    function snow(dt, now) {
      sctx.setTransform(sd, 0, 0, sd, 0, 0); sctx.clearRect(0, 0, sw0, sh0);
      const night = D.documentElement.classList.contains('dark'); sctx.fillStyle = night ? '#dfe9f3' : '#fff';
      for (const f of flakes) {
        f.y += f.v * dt / sh0; if (f.y > 1.02) { f.y = -0.02; f.x = Math.random(); }
        const x = f.x * sw0 + Math.sin(now / 1900 + f.p) * 7, y = f.y * sh0;
        const near = quiet ? clamp(Math.max(quiet.l - x, x - quiet.r, quiet.t - y, y - quiet.b) / 40, 0, 1) : 1; if (!near) continue; // за текстом снег не идёт
        sctx.globalAlpha = Math.min(1, f.a * (night ? 1 : 1.9)) * near; sctx.beginPath(); sctx.arc(x, y, f.r, 0, 6.3); sctx.fill();
      }
      puff = puff.filter(p => (p.l -= dt * 0.8) > 0);
      for (const p of puff) { p.vy += 190 * dt; p.x += p.vx * dt; p.y += p.vy * dt; sctx.globalAlpha = Math.min(1, p.l * 1.4); sctx.beginPath(); sctx.arc(p.x, p.y, p.r, 0, 6.3); sctx.fill(); }
      sctx.globalAlpha = 1;
    }
    function draw(c, th) {
      const n = api.render(c, SCRIPTS[script], th, t); if (n > 0) total = n;
    }
    function paint(now) {
      if (bad > 4 || !cv.width || typeof api.render !== 'function') return;
      try {
        const k = prev ? (now - wipeAt) / WIPE : 1;
        if (k < 1) {
          draw(cv, prev); draw(buf, theme);
          const W = cv.width, H = cv.height, sl = W * 0.34, x = (W + sl) * ease(clamp(k, 0, 1)) - sl;
          ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.save(); ctx.beginPath(); ctx.moveTo(-1, 0); ctx.lineTo(x + sl, 0); ctx.lineTo(x, H); ctx.lineTo(-1, H); ctx.closePath(); ctx.clip();
          ctx.drawImage(buf, 0, 0); ctx.restore();
        } else { prev = null; draw(cv, theme); }
        bad = 0; dirty = false;
      } catch (e) { if (++bad > 4) console.warn('TOUR: render', e); }
    }
    function frame(now) {
      raf = requestAnimationFrame(frame);
      const dt = last ? Math.min((now - last) / 1000, 0.1) : 0; last = now;
      snow(dt, now);
      t += dt; if (total && t >= total) { t = 0.3; total = 0; script = (script + 1) % SCRIPTS.length; }
      if (!hand && auto.length > 1 && now - changed > HOLD) { const i = auto.findIndex(x => x[0] === theme); choose(auto[(i + 1) % auto.length][0]); }
      // слабый телефон: рисуем чат через кадр
      odd ^= 1; if (slow > 12 && odd && !dirty) return;
      const a = performance.now(); paint(now); slow = slow * 0.9 + (performance.now() - a) * 0.1;
    }
    const run = () => { cancelAnimationFrame(raf); last = 0; if (!still && !D.hidden) { changed = Math.max(changed, performance.now() - HOLD / 2); raf = requestAnimationFrame(frame); } };
    const onKey = e => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); call(api, 'done'); return; }
      if (e.key === 'Tab') {
        const f = [...root.querySelectorAll('button')].filter(b => b.tabIndex >= 0), i = f.indexOf(D.activeElement);
        e.preventDefault(); focus(f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length]);
      }
    };
    const shield = e => e.stopPropagation(); // горячие клавиши студии под входом не работают
    root.addEventListener('keydown', shield); addEventListener('keydown', onKey, true); D.addEventListener('visibilitychange', run);
    const ro = new ResizeObserver(size); ro.observe(stage); ro.observe(root);
    function close() {
      if (live !== close) return; live = null;
      cancelAnimationFrame(raf); ro.disconnect(); removeEventListener('keydown', onKey, true); D.removeEventListener('visibilitychange', run);
      if (app) app.inert = false; root.remove(); [cv, buf, sky].forEach(c => { c.width = c.height = 0; });
      if (had && had !== D.body && had.isConnected) focus(had);
    }
    live = close;
    if (still) { t = 11.6; }
    size(); run(); focus(root); // фокус на окне, а не на кнопке: иначе на телефоне вокруг неё рамка
  }

  /* ================================================================ инструкция */

  const FIELD = ['#rbody [data-f="it.text"]', '#rbody textarea', '#rbody input[type=text]', '#rbody'];
  const shown = n => { if (!n) return false; const r = n.getBoundingClientRect(); return r.width > 4 && r.height > 4; };
  const typing = () => { const a = D.activeElement; return !!a && (a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && /^(text|search|number|)$/.test(a.type))); };

  function steps(api) {
    const mob = () => !!call(api, 'mob');
    const script = () => { call(api, 'pane', 'script'); const b = q('#ltabs [data-lt="script"]'); if (b && !b.classList.contains('on')) b.click(); };
    const noItems = () => !q('#list li[data-id]') && !!q('#cmp');
    return [
      { id: 'script', find: () => q('#projBtn'), enter: script, dlg: true, pad: 2,
        title: 'Возьмите готовый сценарий', text: 'Здесь главное меню: сценарии, подарки и NFT. Откройте и нажмите на любой.' },
      { id: 'profile', find: () => q('#left [data-act="profile"]') || q('[data-act="profile"]'), enter: script, dlg: true, optional: true, pad: 4,
        title: 'Поставьте свой ник и фото', text: () => /@covesms/i.test((q('[data-act="profile"]') || {}).textContent || '') ? 'Сейчас номер дарит @covesms. Нажмите и впишите здесь себя.' : 'Нажмите, чтобы сменить ник и фото того, кто дарит номер.' },
      { id: 'text', enter: script,
        find: s => s.sub ? FIELD.map(q).find(shown) : noItems() ? q('#cmp').closest('.crow') || q('#cmp') : q('#list'),
        also: s => s.sub && mob() ? ['#cv'] : [],
        title: s => s.sub ? 'Теперь впишите своё' : noItems() ? 'Напишите первое сообщение' : 'Поменяйте слова',
        text: s => s.sub ? 'Чат на экране обновится сразу.' : noItems() ? 'Впишите текст в поле и отправьте.' : 'Нажмите на любое сообщение в списке, и откроется его текст.',
        tap(s, e) { if (!s.sub && e.target.closest('#list li[data-id]') && !e.target.closest('[data-cyc]')) setTimeout(() => s.swap(true), 60); } },
      { id: 'theme', enter: () => call(api, 'openChatSettings'), find: () => q('#rbody .themes') || q('.themes'), also: () => ['#cv'],
        title: s => s.did ? 'Готово, тема сменилась' : 'Смените тему чата',
        text: s => s.did ? 'Понравится другая, нажмите на неё.' : 'Нажмите на любую, список листается.',
        tap(s, e) { if (e.target.closest('[data-theme]')) { s.did = true; s.write(); s.later(2000); } } },
      { id: 'play', enter: () => call(api, 'pane', 'video'), leave: () => call(api, 'stop'), find: () => q('#tPlay'), also: () => ['#cv'], round: true, pad: 5,
        title: s => s.did ? 'Ролик играет' : 'Посмотрите, что вышло',
        text: s => s.did ? 'Остановить можно этой же кнопкой.' : 'Нажмите, и ролик пойдёт со звуком.',
        tap(s) { s.did = true; s.write(); } },
      { id: 'save', find: () => { const a = q('#mExp'), b = q('#expBtn'); return mob() ? (shown(a) ? a : b) : (shown(b) ? b : a); }, pad: 2,
        title: 'Скачайте видео', text: 'Нажмите сюда, когда всё готово. Получится MP4 для TikTok, Reels и Shorts.',
        tap(s) { setTimeout(() => s.end(), 0); } }
    ];
  }

  function start(api) {
    api = api || {}; if (live) live();
    const still = calm(), had = D.activeElement;
    window.CATALOG?.close(); let list = steps(api); list[0].enter();
    list = list.filter(s => !s.optional || shown(s.find({})));
    call(api, 'stop');

    const root = el('div', 'tour-root'), shade = svg('svg', { class: 'tour-shade', 'aria-hidden': 'true' });
    const hole = svg('path', { class: 'tour-dim', 'fill-rule': 'evenodd' }), ring = svg('path', { class: 'tour-ring' }); shade.append(hole, ring);
    const tip = el('div', 'tour-tip'); tip.setAttribute('role', 'dialog'); tip.tabIndex = -1; tip.setAttribute('aria-labelledby', 'tour-h'); tip.setAttribute('aria-describedby', 'tour-p');
    const arrow = el('i', 'tour-arrow'), top = el('div', 'tour-top'), h = el('strong', 'tour-h'), num = el('span', 'tour-n'), p = el('p', 'tour-p'), foot = el('div', 'tour-foot');
    h.id = 'tour-h'; p.id = 'tour-p'; top.append(h, num);
    const bSkip = btn('tour-b tour-skip', 'Пропустить', () => end()), bBack = btn('tour-b tour-back', 'Назад', () => back()), bNext = btn('tour-b tour-next', 'Дальше', () => next());
    foot.append(bSkip, bBack, bNext); tip.append(arrow, top, p, foot);
    const probe = el('div', 'tour-probe'); root.append(shade, tip, probe); D.body.append(root);

    const S = { sub: false, did: false, write, swap, end, later(ms) { clearTimeout(timer); const at = i; timer = setTimeout(() => { timer = 0; if (i === at) next(); }, ms); } };
    let i = 0, dir = 1, timer = 0, raf = 0, inset = [0, 0, 0, 0];
    let from = null, cur = null, tw = 0, lost = 0, dlgSeen = 0, dlgGone = 0, key = '', painted = '', scrolled = 0, clips = null, clipOf = null, place = null, fresh = true;

    const val = v => typeof v === 'function' ? v(S) : v;
    function write() {
      const s = list[i];
      h.textContent = val(s.title); p.textContent = val(s.text); num.textContent = (i + 1) + ' из ' + list.length;
      bBack.hidden = i === 0; bNext.textContent = i === list.length - 1 ? 'Готово' : 'Дальше'; bSkip.hidden = i === list.length - 1; key = '';
    }
    function arrive() {
      clearTimeout(timer); timer = 0; lost = 0; dlgSeen = dlgGone = 0; clipOf = null; place = null; fresh = true;
      from = cur; tw = performance.now(); write();
      tip.classList.remove('tour-in'); reveal();
      if (!typing()) focus(tip);
    }
    function go(n, d) {
      if (n >= list.length) { end(); return; } if (n < 0) return;
      const was = list[i]; dir = d; if (was && was.leave) call({ f: was.leave }, 'f');
      if (typing()) D.activeElement.blur();
      i = n; S.sub = S.did = false; if (list[i].enter) list[i].enter();
      arrive();
    }
    const next = () => go(i + 1, 1);
    const back = () => { if (S.sub) { if (typing()) D.activeElement.blur(); S.sub = false; list[i].enter(); arrive(); } else go(i - 1, -1); };
    function swap(on) { if (live !== end || S.sub === on || !FIELD.map(q).some(shown)) return; S.sub = on; arrive(); }
    function drop() { // цели нет на экране: шаг убираем, счёт пересчитываем
      list.splice(i, 1); if (!list.length) { end(); return; }
      const n = dir > 0 ? i : i - 1; if (n >= list.length) { end(); return; }
      i = clamp(n, 0, list.length - 1); S.sub = S.did = false; if (list[i].enter) list[i].enter(); arrive();
    }

    /* --- геометрия --- */
    function scrollers(n) { const a = []; for (let x = n.parentElement; x && x !== D.body; x = x.parentElement) { const o = getComputedStyle(x); if (/(auto|scroll|hidden|clip)/.test(o.overflowY + o.overflowX)) a.push(x); } return a; }
    function screen() { const v = window.visualViewport; return v ? { l: v.offsetLeft, t: v.offsetTop, r: v.offsetLeft + v.width, b: v.offsetTop + v.height } : { l: 0, t: 0, r: innerWidth, b: innerHeight }; }
    const cut = (a, b) => ({ l: Math.max(a.l, b.l), t: Math.max(a.t, b.t), r: Math.min(a.r, b.r), b: Math.min(a.b, b.b) });
    const box = n => { const r = n.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
    function visible(n) { if (clipOf !== n) { clipOf = n; clips = scrollers(n); } return clips.reduce((r, c) => cut(r, box(c)), box(n)); }
    function reveal() {
      const n = list[i].find(S); if (!shown(n)) return;
      const c = scrollers(n).find(x => x.scrollHeight > x.clientHeight + 2 && /(auto|scroll)/.test(getComputedStyle(x).overflowY)); if (!c) return;
      const a = box(n), b = box(c), hh = a.b - a.t, H = b.b - b.t;
      if (hh > H - 20) { if (Math.abs(a.t - b.t - 10) > 2) c.scrollTop += a.t - b.t - 10; }
      else if (a.t < b.t + 8 || a.b > b.b - 8) c.scrollTop += a.t - b.t - Math.min(60, (H - hh) / 2);
    }
    const lap = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
    const area = a => Math.max(1, (a.r - a.l) * (a.b - a.t));
    /* Ищем место для подсказки: не на цели, внутри экрана, по возможности не на превью.
       Высокую цель (список тем) можно укоротить: видна часть, под ней подсказка. */
    function settle(T, V, extra, w, hh, rows) {
      const g = 13, cx = (T.l + T.r) / 2, cy = (T.t + T.b) / 2, x = clamp(cx - w / 2, V.l, V.r - w), y = clamp(cy - hh / 2, V.t, V.b - hh), full = T.b - T.t, c = [];
      const add = (side, X, Y, hit, bias) => {
        const b = { l: X, t: Y, r: X + w, b: Y + hh };
        if (X < V.l - 1 || b.r > V.r + 1 || Y < V.t - 1 || b.b > V.b + 1 || lap(b, hit) > 0) return;
        c.push({ side, x: X, y: Y, hit, cost: bias + extra.reduce((s, e) => s + lap(b, e) / area(e) * 100, 0) + (1 - (hit.b - hit.t) / full) * 30 });
      };
      add('b', x, T.b + g, T, 1); add('t', x, T.t - g - hh, T, 2); add('r', T.r + g, y, T, 0); add('l', T.l - g - w, y, T, 0);
      let cutB = V.b - hh - g; const cutT = V.t + hh + g;
      const line = rows.filter(v => v + 6 <= cutB && v - T.t >= 76).pop(); if (cutB < T.b && line && cutB - line < 40) cutB = line + 6;
      if (cutB < T.b && cutB - T.t >= 76) add('b', x, cutB + g, Object.assign({}, T, { b: cutB }), 1);
      if (cutT > T.t && T.b - cutT >= 76) add('t', x, cutT - g - hh, Object.assign({}, T, { t: cutT }), 14);
      c.sort((a, b) => a.cost - b.cost);
      return c[0] || { side: '', x, y: cy > (V.t + V.b) / 2 ? V.t : V.b - hh, hit: T };
    }
    const rr = (r, k) => { k = Math.max(0, Math.min(k, (r.r - r.l) / 2, (r.b - r.t) / 2)); return `M${r.l + k} ${r.t}H${r.r - k}A${k} ${k} 0 0 1 ${r.r} ${r.t + k}V${r.b - k}A${k} ${k} 0 0 1 ${r.r - k} ${r.b}H${r.l + k}A${k} ${k} 0 0 1 ${r.l} ${r.b - k}V${r.t + k}A${k} ${k} 0 0 1 ${r.l + k} ${r.t}Z`; };
    const mix = (a, b, k) => ({ l: a.l + (b.l - a.l) * k, t: a.t + (b.t - a.t) * k, r: a.r + (b.r - a.r) * k, b: a.b + (b.b - a.b) * k, k: a.k + (b.k - a.k) * k });
    const f1 = v => Math.round(v * 10) / 10;

    function loop(now) {
      raf = requestAnimationFrame(loop);
      // открыт лист студии (сценарии, профиль): не мешаем, ждём закрытия
      if (q('dialog[open]') || window.CATALOG?.page) { dlgSeen = 1; dlgGone = 0; clearTimeout(timer); timer = 0; if (!root.hidden) root.hidden = true; return; }
      if (dlgSeen) {
        if (!dlgGone) dlgGone = now; if (now - dlgGone < 260) return;
        const on = list[i].dlg; dlgSeen = dlgGone = 0; root.hidden = false; key = ''; if (on) { next(); return; } focus(tip);
      }
      const s = list[i], n = s.find(S);
      if (!shown(n)) { if (!lost) lost = now; if (now - lost > 700) { if (S.sub) { S.sub = false; s.enter(); arrive(); } else drop(); } return; }
      lost = 0;
      const V0 = screen(), mini = typing() && V0.b - V0.t < 520;
      let T = cut(visible(n), V0);
      if (T.b - T.t < Math.min(60, n.offsetHeight * 0.6) || T.r - T.l < 8) { if (now - scrolled > 450) { scrolled = now; reveal(); } if (T.b - T.t < 12) return; }
      const pad = s.pad == null ? 6 : s.pad;
      T = cut({ l: T.l - pad, t: T.t - pad, r: T.r + pad, b: T.b + pad }, { l: V0.l + 3, t: V0.t + 3, r: V0.r - 3, b: V0.b - 3 });
      const extra = (s.also ? s.also(S) : []).map(q).filter(x => shown(x) && x !== n).map(x => Object.assign(cut(box(x), V0), { k: parseFloat(getComputedStyle(x).borderTopLeftRadius) || 0 })).filter(r => r.b - r.t > 8);
      const k0 = [T, V0, ...extra].map(r => [r.l, r.t, r.r, r.b].map(f1).join()).join('|') + mini + i + S.sub + innerWidth + 'x' + innerHeight;
      if (k0 !== key) {
        key = k0; tip.classList.toggle('tour-mini', mini);
        const V = { l: V0.l + 10 + inset[3], t: V0.t + 10 + inset[0], r: V0.r - 10 - inset[1], b: V0.b - 10 - (mini ? 0 : inset[2]) };
        tip.style.width = Math.min(mini ? 420 : 336, V.r - V.l) + 'px';
        const w = tip.offsetWidth, hh = tip.offsetHeight; place = settle(T, V, extra, w, hh, [...n.children].map(x => x.getBoundingClientRect().bottom));
        const P = place, H = P.hit, x = Math.round(P.x), y = Math.round(P.y);
        P.also = extra; P.hit.k = s.round ? 99 : Math.min(16, 8 + pad);
        tip.style.left = x + 'px'; tip.style.top = y + 'px'; arrow.dataset.side = P.side;
        const ax = clamp((H.l + H.r) / 2 - x, 22, w - 22), ay = clamp((H.t + H.b) / 2 - y, 22, hh - 22);
        arrow.style.left = P.side === 't' || P.side === 'b' ? ax + 'px' : ''; arrow.style.top = P.side === 'l' || P.side === 'r' ? ay + 'px' : '';
        if (fresh) { fresh = false; void tip.offsetWidth; tip.classList.add('tour-in'); }
      }
      if (!place) return;
      const kt = still ? 1 : clamp((now - tw) / 340, 0, 1), e = out(kt), W = innerWidth, HH = innerHeight;
      cur = mix(from || { l: 0, t: 0, r: W, b: HH, k: 0 }, place.hit, e);
      const main = rr({ l: f1(cur.l), t: f1(cur.t), r: f1(cur.r), b: f1(cur.b) }, cur.k);
      const d = `M0 0H${W}V${HH}H0Z` + main + place.also.map(r => { const x = (r.l + r.r) / 2, y = (r.t + r.b) / 2; return rr(mix({ l: x, t: y, r: x, b: y, k: 0 }, r, e), r.k); }).join('');
      if (d !== painted) { painted = d; hole.setAttribute('d', d); ring.setAttribute('d', main); }
    }

    /* --- события --- */
    const onClick = e => { const s = list[i], n = s.find(S); if (n && n.contains(e.target) && s.tap) s.tap(S, e); };
    const onScroll = () => { scrolled = performance.now(); if (timer) S.later(2000); }; // листает темы — не торопим
    const measure = () => { const c = getComputedStyle(probe); inset = [c.paddingTop, c.paddingRight, c.paddingBottom, c.paddingLeft].map(v => parseFloat(v) || 0); key = ''; };
    const turned = () => { measure(); setTimeout(() => { if (live === end && !typing()) reveal(); }, 120); };
    const onKey = e => {
      if (q('dialog[open]')) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end(); return; }
      const a = D.activeElement, n = list[i].find(S), inside = n && n.contains(a);
      if (e.key === 'Tab') {
        const hot = 'button,input,textarea,select,[tabindex]', f = (n ? [...(n.matches(hot) ? [n] : []), ...n.querySelectorAll(hot)] : []).concat([bSkip, bBack, bNext]).filter(x => !x.disabled && x.tabIndex >= 0 && shown(x)), at = f.indexOf(a);
        e.preventDefault(); e.stopPropagation(); if (f.length) { const x = f[(at + (e.shiftKey ? -1 : 1) + f.length) % f.length]; if (tip.contains(x)) focus(x); else x.focus(); } return;
      }
      if (inside) return;
      e.stopPropagation(); // стрелки и Delete не должны трогать проект под инструкцией
      if (e.key === 'ArrowRight') next(); else if (e.key === 'ArrowLeft') back();
      else if ((a === tip || !tip.contains(a)) && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); next(); }
    };
    const stay = e => e.preventDefault();
    shade.addEventListener('wheel', stay, { passive: false }); shade.addEventListener('touchmove', stay, { passive: false });
    // нажатие мимо не снимает фокус с поля и не закрывает клавиатуру; подсказка коротко отзывается
    hole.addEventListener('pointerdown', () => { if (still) return; tip.classList.remove('tour-nudge'); void tip.offsetWidth; tip.classList.add('tour-nudge'); });
    D.addEventListener('click', onClick, true); D.addEventListener('scroll', onScroll, true); addEventListener('keydown', onKey, true); addEventListener('resize', turned);

    function end() {
      if (live !== end) return; live = null;
      clearTimeout(timer); cancelAnimationFrame(raf);
      D.removeEventListener('click', onClick, true); D.removeEventListener('scroll', onScroll, true); removeEventListener('keydown', onKey, true); removeEventListener('resize', turned);
      const s = list[i]; if (s && s.leave) call({ f: s.leave }, 'f');
      const own = root.contains(D.activeElement); root.remove();
      if (own) focus(had && had !== D.body && had.isConnected && shown(had) ? had : q('#helpBtn') || D.body);
      call(api, 'done');
    }
    live = end; measure(); arrive(); raf = requestAnimationFrame(loop);
  }

  window.TOUR = { welcome, start };
})();
