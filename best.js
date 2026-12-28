/* © 2026 Cove (@covesms). Все права защищены: код и дизайн студии нельзя копировать без разрешения автора. All rights reserved, see LICENSE. */
/* best.js — только в студии хозяина, в бота не идёт (в index.html стоит между метками own).
   Повтор по кругу: в конце ролика кадр плавно переходит в самое начало. Лучшие ролики: звёздочка на «Мои» и готовый пост для канала */
(function () {
  'use strict';
  const C = window.CHAT; if (!C) return;
  const A = () => window.APP, LS = () => A().LS, $ = id => document.getElementById(id), esc = s => A().esc(s), clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------- 1. по кругу ----------
     Последние доли секунды рисуем два кадра: конец ролика и то, что было бы перед его началом (время меньше нуля).
     Поэтому после повтора движение продолжается, а не начинается рывком */
  const draw = C.render, SPEED = [[0.3, 'Быстро'], [0.6, 'Обычно'], [1, 'Медленно']];
  let two = null;
  const span = (P, total) => { const d = +P.chat.loop || 0; return d > 0 && P.items.length ? Math.min(d, total * 0.3) : 0; };
  // первое сообщение стоит уже на первом кадре: до нуля чат пустой, поэтому переходим сразу в кадр ноль
  const sharp = (P, pl) => !!P.chat.instant || pl.list.some(e => e.show > -0.05 && e.show < 0.02);
  C.render = function (ctx, P, t, opt) {
    const pl = opt.plan || C.plan(P), d = span(P, pl.total), k = d ? clamp((t - (pl.total - d)) / d, 0, 1) : 0; if (!k) return draw(ctx, P, t, opt);
    const W = ctx.canvas.width, H = ctx.canvas.height; two ||= document.createElement('canvas'); if (two.width !== W || two.height !== H) { two.width = W; two.height = H; }
    draw(two.getContext('2d'), P, sharp(P, pl) ? 0 : Math.min(0, t - pl.total), { media: opt.media, plan: pl }); const r = draw(ctx, P, t, Object.assign({}, opt, { plan: pl }));
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = k * k * (3 - 2 * k); ctx.drawImage(two, 0, 0); ctx.restore(); return r;
  };
  const ratio = P => { const f = C.FORMATS[P.chat.format] || C.FORMATS.vertical; return f[1] / f[0]; };
  let raf = 0; const quiet = () => { cancelAnimationFrame(raf); raf = 0; };
  function film() { // стык крупно: полторы секунды до конца и полторы после начала
    quiet(); const cv = $('bsCv'), P = A().P; if (!cv) return; const x = cv.getContext('2d'), pl = C.plan(P), L = Math.min(1.7, pl.total / 2); cv.width = 420; cv.height = Math.round(420 * ratio(P)); let t0 = 0, last = 0;
    const go = n => { if (!cv.isConnected || !$('dlg').open) return quiet(); raf = requestAnimationFrame(go); if (n - last < 30) return; last = n; t0 ||= n; const s = (n - t0) / 1000 % (L * 2), t = s < L ? pl.total - L + s : s - L; try { C.render(x, P, Math.min(t, pl.total - 0.001), { media: A().M, plan: pl }); } catch (e) { quiet(); console.warn(e); } };
    raf = requestAnimationFrame(go);
  }
  function setLoop(d) { // в конце должно хватить места: последняя карточка постоит, а уже потом начнётся переход
    A().change(() => { const c = A().P.chat; if (d) { c.loopEnd ??= +c.endPause || 1.5; c.loop = d; c.endPause = +Math.max(Math.min(c.loopEnd, d + 0.9), d + 0.4).toFixed(2); } else { if (c.loopEnd) c.endPause = c.loopEnd; delete c.loop; delete c.loopEnd; } }); loop();
  }
  function loop() {
    const a = A(); a.stop(); const P = a.P; if (!P.items.length) return a.toast('Сначала добавьте сообщения'); const on = +P.chat.loop || 0, y = $('bsLoop') ? $('dlgBody').scrollTop : 0;
    a.dlg(`<div id="bsLoop"><h2>Повтор по кругу</h2><p>Конец ролика плавно переходит в начало. В ленте видео повторяется само, и стыка почти не видно.</p>
    <canvas id="bsCv" class="${P.chat.format === 'wide' ? 'w' : ''}" style="aspect-ratio:1/${ratio(P)}" aria-label="Как выглядит стык"></canvas>
    <label class="chk">Включить повтор<input type="checkbox" id="bsOn" ${on ? 'checked' : ''}></label>
    ${on ? `<label class="f">Переход</label><div class="seg">${SPEED.map(([v, n]) => `<button type="button" data-d="bs:speed:${v}" class="${v === on ? 'on' : ''}" aria-pressed="${v === on}">${n}</button>`).join('')}</div>` : ''}
    <p class="hint">${on ? 'Длина ролика ' + String(+C.plan(P).total.toFixed(1)).replace('.', ',') + ' с. Музыку в TikTok берите такой же длины или длиннее.' : 'Сейчас видно обычный стык. Включите повтор и сравните.'}</p>
    <div class="row"><button type="button" class="btn pri" data-d="close">Готово</button></div></div>`);
    $('dlgBody').scrollTop = y; $('bsOn').onchange = e => setLoop(e.target.checked ? 0.6 : 0); film();
  }

  /* ---------- 2. лучшие ролики ---------- */
  const KEY = 'cs.best', all = () => { const b = LS().get(KEY); return b && typeof b === 'object' && !Array.isArray(b) ? b : {}; };
  const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/></svg>'; let only = false;
  const has = id => !!all()[id]?.on;
  function toggle(id) { const b = all(), was = b[id] || {}; b[id] = Object.assign(was, { on: was.on ? 0 : 1 }); LS().set(KEY, b); return !!b[id].on; }
  const live = () => A().projects.list().filter(x => has(x.id));
  const chips = () => { const n = live().length; if (!n) only = false; return `<div class="c-chips bs-ch"><button type="button" data-d="bs:only:" class="${only ? '' : 'on'}">Все</button><button type="button" data-d="bs:only:1" class="${only ? 'on' : ''}">Лучшие${n ? ' ' + n : ''}</button></div>`; };
  const star = id => `<button type="button" class="bs-st${has(id) ? ' on' : ''}" data-d="bs:star:${esc(id)}" aria-pressed="${has(id)}" aria-label="Лучший ролик">${STAR}</button>`;
  const more = id => `<button type="button" class="btn c-wide" data-d="bs:post:${esc(id)}">Пост в канал</button>`;
  const page = () => window.CATALOG.again('mine');

  /* ---------- 3. пост для канала: текст, ролик и сам канал ---------- */
  const gifts = P => [...new Set(P.items.filter(i => i.kind === 'nft').map(i => i.g?.name || (i.country ? 'номера' : '')).filter(Boolean))];
  const TEXTS = [(n, g) => `Новый ролик${g ? ': ' + g : ''}.\n\nКакой подарок добавить в следующий?`, (n, g) => `Свежий ролик.${g ? '\nВнутри: ' + g + '.' : ''}\n\nСтавьте реакцию, если досмотрели до конца.`, n => `Один из лучших роликов ${n}.\n\nНапишите в комментариях, что снять дальше.`];
  const textOf = (P, i) => { const G = gifts(P), g = G.slice(0, 3).join(', ') + (G.length > 3 ? ' и другие' : ''); return TEXTS[i % TEXTS.length](A().nick(), g); };
  const chan = v => { const m = /^(?:https?:\/\/)?(?:t\.me\/)?@?([a-z][\w]{3,31})\/?$/i.exec(String(v || '').trim()); return m ? m[1] : ''; };
  const keep = f => { const id = A().pid, b = all(); b[id] = Object.assign(b[id] || {}, f); LS().set(KEY, b); };
  function post() {
    const a = A(); a.stop(); const P = a.P; if (!P.items.length) return a.toast('Сначала добавьте сообщения'); const b = all()[a.pid] || {}, v = a.video, ch = LS().get('cs.chan') || '';
    a.dlg(`<div id="bsPost"><h2>Пост в канал</h2>${v ? `<video src="${v.url}" controls playsinline muted></video>` : ''}
    <label class="f" for="bsTx">Текст поста</label><textarea id="bsTx" rows="5" maxlength="900">${esc(b.text || textOf(P, b.n || 0))}</textarea>
    <div class="row bs-two"><button type="button" class="btn" data-d="bs:next">Другой текст</button><button type="button" class="btn" data-d="bs:copy">Скопировать</button></div>
    <label class="f" for="bsCh">Ваш канал</label><input type="text" id="bsCh" value="${esc(ch)}" placeholder="@kanal" maxlength="60" autocapitalize="off" autocomplete="off" spellcheck="false">
    <div class="row">${v ? '<button type="button" class="btn pri" data-d="bs:send">Отправить ролик</button>' : '<button type="button" class="btn pri" data-d="bs:build">Собрать ролик</button>'}<a class="btn" id="bsGo" target="_blank" rel="noopener">Открыть канал</a></div>
    <p class="hint" id="bsHint">${v ? 'Текст скопируется сам. Выберите свой канал и вставьте текст в подпись к видео.' : 'Сначала соберите видео. Потом нажмите «Пост в канал» под готовым роликом.'}</p></div>`);
    const go = () => { const c = chan($('bsCh').value), l = $('bsGo'); if (c) l.href = 'https://t.me/' + c; else l.removeAttribute('href'); l.hidden = !c; }; go();
    $('bsTx').oninput = e => keep({ text: e.target.value }); $('bsCh').oninput = go; $('bsCh').onchange = e => { const v = e.target.value.trim(), c = chan(v); LS().set('cs.chan', c ? '@' + c : ''); if (c) e.target.value = '@' + c; else if (v) a.toast('Впишите адрес канала, например @kanal'); go(); };
  }
  function copy(quietly) { // старый способ нужен там, где новый запрещён окном
    const el = $('bsTx'), t = el.value, ok = () => { if (!quietly) A().toast('Текст скопирован'); }, old = () => { const y = $('dlgBody').scrollTop; el.focus(); el.select(); let r = false; try { r = document.execCommand('copy'); } catch (e) { } el.setSelectionRange(0, 0); el.blur(); $('dlgBody').scrollTop = y; r ? ok() : A().toast('Не скопировалось. Выделите текст и скопируйте сами'); };
    try { navigator.clipboard.writeText(t).then(ok, old); } catch (e) { old(); }
  }
  const ACT = {
    loop, speed: v => setLoop(+v), post: async id => { if (id && id !== A().pid) { A().closeDlg(); window.CATALOG.close(); await A().projects.open(id); } else if (id) window.CATALOG.close(); post(); },
    star: (id, b) => { const on = toggle(id); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); A().toast(on ? 'Добавлен в лучшие' : 'Убран из лучших'); const c = document.querySelectorAll('.bs-ch button')[1], n = live().length; if (only) page(); else if (c) c.textContent = 'Лучшие' + (n ? ' ' + n : ''); },
    only: k => { if (k && !live().length) return A().toast('Отметьте ролик звёздочкой, и он появится здесь'); only = !!k; page(); },
    next: () => { const n = ((all()[A().pid] || {}).n || 0) + 1; keep({ n, text: '' }); $('bsTx').value = textOf(A().P, n); }, copy: () => copy(), build: () => A().exportDlg(true),
    send: () => { copy(true); A().saveFile(A().video.file); }
  };
  document.addEventListener('click', e => { const b = e.target.closest?.('[data-d^="bs:"]'); if (!b || b.disabled || !A()?.P) return; const [, a, arg] = b.dataset.d.match(/^bs:(\w+):?(.*)$/s) || []; if (ACT[a]) { A().tap?.(); ACT[a](arg, b); } });
  window.BEST = { loop, post, chips, star, more, filter: L => only ? L.filter(x => has(x.id)) : L, has };
})();
