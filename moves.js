/* © 2026 Cove (@covesms). Все права защищены: код и дизайн студии нельзя копировать без разрешения автора. All rights reserved, see LICENSE. */
/* Движения: что можно и что нельзя.
   MOVES.no(элемент, почему) — короткая тряска и причина. MOVES.see(экран) — один раз показывает пальцем, что здесь умеет экран. MOVES.sheet() — список всех движений.
   MOVES.tone(текст) — знак у всплывающей подсказки: получилось или нельзя. */
(() => {
  'use strict';
  const D = document, $ = id => D.getElementById(id), app = () => window.APP, calm = matchMedia('(prefers-reduced-motion:reduce)'), mob = () => app()?.mob?.();
  const KEY = 'cs.moves', get = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v : []; } catch (e) { return []; } }, seen = new Set(get());
  const keep = k => { seen.add(k); try { localStorage.setItem(KEY, JSON.stringify([...seen])); } catch (e) { } };

  /* ---------- нельзя ---------- */
  let last = null, lastAt = 0;
  D.addEventListener('pointerdown', e => { last = e.target.closest?.('button,label,li,.c-gi,.c-ph,canvas,img,h1,h2,h3,p') || null; lastAt = Date.now(); }, true);
  function shake(el) {
    if (!el?.isConnected) return; el.classList.remove('mv-no'); void el.offsetWidth; el.classList.add('mv-no'); setTimeout(() => el.classList.remove('mv-no'), 460);
    try { navigator.vibrate?.([10, 45, 10]); } catch (e) { }
  }
  function no(el, why) { shake(el); if (why) app()?.toast(why); }
  const BAD = /^(Сначала |Не удалось|Не получилось|За раз |Такой NFT|Этот файл не|Это не файл|Файл больше|Для этого ролика другого|Браузер не|Студия защищена|Отменять |Возвращать |Напишите )/, GOOD = /^(Добавлено|Готово|Сохранено|Удалено|Видео сохранено|Видео отправлено|Копия|Подарок заменён|Подарков в ролике|Возвращено|Отменено|Сообщения переданы|Ролик удалён|Ролик готов|Музыка добавлена|Файл ролика сохранён|Ролик создан|Вернул)/;
  const tone = s => { if (BAD.test(s)) { if (Date.now() - lastAt < 1500) shake(last); return 'no'; } return GOOD.test(s) ? 'ok' : ''; };
  // серая кнопка тоже отвечает: трясётся и говорит, чего не хватает
  const WHY = { undo: 'Отменять пока нечего', redo: 'Возвращать нечего', tEdit: 'Сначала нажмите на сообщение', tDup: 'Сначала нажмите на сообщение', tDel: 'Сначала нажмите на сообщение' };
  D.addEventListener('click', e => {
    if (!e.isTrusted || !e.target.querySelectorAll || e.target.closest('button')) return; const x = e.clientX, y = e.clientY;
    for (const b of e.target.querySelectorAll('button:disabled')) { const r = b.getBoundingClientRect(); if (!r.width || x < r.left || x > r.right || y < r.top || y > r.bottom) continue; e.stopPropagation(); e.preventDefault(); last = b; lastAt = Date.now(); const w = b.dataset.no || WHY[b.id]; if (w) app()?.toast(w); else shake(b); return; }
  }, true);

  /* ---------- палец показывает прямо на экране ---------- */
  const row = () => [...D.querySelectorAll('#list li[data-id]')].find(li => { const r = li.getBoundingClientRect(), b = li.closest('.lscroll,.scroll')?.getBoundingClientRect(); return r.height > 30 && b && r.top >= b.top + 4 && r.bottom <= b.bottom; });
  const RUN = {
    home: () => mob() && [{ at: D.querySelector('.hm-dk>.on'), go: D.querySelector('.hm-dk'), dx: -84, t: 'Листайте в стороны' }],
    script: () => { const li = row(), rw = li?.querySelector('.rw'), g = li?.querySelector('.grip'); return li && [mob() && { at: rw, go: rw, dx: -108, x: 0.72, t: 'Влево: удалить' }, mob() && { at: rw, go: rw, dx: 108, x: 0.3, t: 'Вправо: сделать копию' }, { at: g, go: li, dy: -26, c: 'up', t: 'Держать и тянуть: поменять местами' }]; },
    video: () => { const cv = $('cv'), b = [...D.querySelectorAll('#lanes .blk')].find(x => { const r = x.getBoundingClientRect(), s = $('tscroll').getBoundingClientRect(); return r.width > 34 && r.left > s.left && r.right < s.right && r.bottom <= s.bottom; }); return [mob() && { at: cv, y: 0.7, n: 2, t: 'Два раза по сообщению: изменить' }, b && { at: b, go: b, dx: 34, t: 'Держать и тянуть: раньше или позже' }]; },
    gifts: () => { const g = D.querySelector('#gbody .c-gi'); return [mob() && g && { at: g, hold: 1, t: 'Держать подарок: выбрать несколько' }, mob() && D.querySelector('#left .grab')?.offsetWidth > 0 && { at: D.querySelector('#left .grab'), y: 0.7, go: $('left'), dy: -64, t: 'Вверх: список во весь экран' }]; }
  };
  let stopNow = null; const wait = ms => new Promise(r => setTimeout(r, ms));
  const quiet = () => !D.querySelector('.wl-root,.tour-root') && !D.hidden && !D.body.classList.contains('beating') && !D.documentElement.classList.contains('beating') && !$('app').dataset.kb;
  async function play(steps) {
    stopNow?.(); let off = false; const an = [], L = D.createElement('div'); L.className = 'mv-lay'; L.innerHTML = '<i class="mv-f"></i><b class="mv-t"></b>'; D.body.append(L); try { L.popover = 'manual'; L.showPopover(); } catch (e) { }
    const [f, t] = L.children, end = () => { if (off) return; off = true; an.forEach(a => a.cancel()); L.remove(); D.querySelectorAll('.mv-go').forEach(x => x.classList.remove('mv-go', 'up')); for (const n of ['pointerdown', 'keydown', 'wheel']) removeEventListener(n, end, true); if (stopNow === end) stopNow = null; };
    stopNow = end; for (const n of ['pointerdown', 'keydown', 'wheel']) addEventListener(n, end, { capture: true, passive: true });
    for (const s of steps) {
      if (off || !s.at?.isConnected) break; const r = s.at.getBoundingClientRect(), x = r.left + r.width * (s.x ?? 0.5), y = r.top + r.height * (s.y ?? 0.5), dx = s.dx || 0, dy = s.dy || 0, T = s.n ? 1900 : 2300;
      t.textContent = s.t; t.style.transform = ''; const w = t.offsetWidth, h = t.offsetHeight, up = y - 52 - h > 70, ty = up ? y - 52 - h + Math.min(0, dy) : y + 48 + Math.max(0, dy); t.style.transform = `translate(${Math.round(Math.max(10, Math.min(innerWidth - w - 10, x + dx / 2 - w / 2)))}px,${Math.round(ty)}px)`;
      if (calm.matches) { L.classList.add('on'); f.style.transform = `translate(${x}px,${y}px)`; await wait(2600); continue; }
      const p = (a, b, k) => `translate(${x + a}px,${y + b}px) scale(${k})`, o = { duration: T, fill: 'both' }, soft = L => L.map(k => ({ ...k, easing: 'ease-in-out' }));
      an.push(t.animate([{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.88 }, { opacity: 0 }], { duration: T, fill: 'both' }));
      if (s.n) an.push(f.animate(soft([{ opacity: 0, transform: p(0, 0, 1.5) }, { opacity: 1, transform: p(0, 0, 1.5), offset: 0.14 }, { opacity: 1, transform: p(0, 0, 0.85), offset: 0.26 }, { opacity: 1, transform: p(0, 0, 1.4), offset: 0.4 }, { opacity: 1, transform: p(0, 0, 0.85), offset: 0.52 }, { opacity: 1, transform: p(0, 0, 1.4), offset: 0.66 }, { opacity: 0, transform: p(0, 0, 1.5) }]), o));
      else {
        an.push(f.animate(soft([{ opacity: 0, transform: p(0, 0, 1.6) }, { opacity: 1, transform: p(0, 0, 0.9), offset: 0.16 }, { opacity: 1, transform: p(0, 0, 0.9), offset: 0.26 }, { opacity: 1, transform: p(dx, dy, 0.9), offset: 0.56 }, { opacity: 1, transform: p(dx, dy, 0.9), offset: 0.7 }, { opacity: 0, transform: p(dx, dy, 1.6), offset: 0.8 }, { opacity: 0, transform: p(dx, dy, 1.6) }]), o));
        if (s.hold) f.classList.add('hold');
        if (s.go) { const m = (a, b) => ({ transform: `translate(${a}px,${b}px)` }); s.go.classList.add('mv-go'); if (s.c) s.go.classList.add(s.c); if (dx > 0) s.go.closest('li')?.classList.add('cp'); an.push(s.go.animate(soft([m(0, 0), { ...m(0, 0), offset: 0.26 }, { ...m(dx, dy), offset: 0.56 }, { ...m(dx, dy), offset: 0.72 }, m(0, 0)]), { duration: T })); }
      }
      await wait(T + 140); f.classList.remove('hold'); D.querySelectorAll('.mv-go').forEach(x => { x.classList.remove('mv-go', 'up'); x.closest('li')?.classList.remove('cp'); });
    }
    end();
  }
  let tm = 0; const now = () => $('dlg').open ? 'sheet' : window.CATALOG?.page || $('app').dataset.pane;
  function see(k, again) { // again — человек сам попросил показать
    clearTimeout(tm); if (!RUN[k] || (!again && seen.has(k))) return; let n = 0;
    const go = () => { if (now() !== k) return; if (!quiet() || app()?.playing) { if (++n < 20) tm = setTimeout(go, 700); return; } const L = (RUN[k]() || []).filter(s => s && s.at); if (!L.length) { if (++n < 8) tm = setTimeout(go, 600); return; } keep(k); play(L); };
    tm = setTimeout(go, again ? 500 : 1100);
  }

  /* ---------- список движений ---------- */
  const CAN = [['l', 'Сообщение влево', 'Удалить. Кнопка «Вернуть» отменит', 'script'], ['r', 'Сообщение вправо', 'Сделать копию', 'script'], ['h', 'Держать сообщение и тянуть', 'Поменять местами', 'script'], ['t', 'Два раза по сообщению в кадре', 'Открыть его настройки', 'video'], ['b', 'Держать полоску под роликом', 'Показать раньше или позже', 'video'], ['p', 'Два пальца на дорожках', 'Ближе или дальше'], ['g', 'Держать подарок', 'Выбрать сразу несколько', 'gifts'], ['u', 'Панель вверх', 'Список во весь экран', 'gifts'], ['d', 'Окно вниз', 'Закрыть']];
  const CANT = [['lock', 'Копировать студию', 'Текст не выделяется, а на скриншоте видна надпись. В видео её нет'], ['film', 'Скачать пустой ролик', 'Сначала добавьте хотя бы одно сообщение'], ['ten', 'Больше десяти подарков за раз', 'Добавьте их в два захода'], ['off', 'Закрыть студию, пока видео собирается', 'Запись прервётся, экран тоже не выключайте'], ['bin', 'Вернуть удалённый ролик', 'Он удаляется навсегда, перед этим студия спросит']];
  const IC = { lock: '<rect x="5" y="10.5" width="14" height="10" rx="3"/><path d="M8.2 10.5V7.8a3.8 3.8 0 0 1 7.6 0v2.7"/>', film: '<rect x="4" y="4" width="16" height="16" rx="4.5"/><path d="M12 8.2v7.6M8.2 12h7.6" stroke-dasharray="2 2.6"/>', ten: '<rect x="3.5" y="9" width="17" height="4" rx="1.4"/><path d="M5 13v5.500a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V13M12 9v11.500M12 9S10.9 4.5 8.3 4.500a2.2 2.2 0 0 0 0 4.500zM12 9s1.1-4.5 3.7-4.500a2.2 2.2 0 0 1 0 4.500z"/>', off: '<rect x="6.5" y="2.5" width="11" height="19" rx="3"/><path d="M10.5 18.500h3"/>', bin: '<path d="M5 7h14M10 7V4.500h4V7M7 7l.8 12a1.5 1.5 0 0 0 1.5 1.500h5.400a1.5 1.5 0 0 0 1.5-1.500L17 7"/>' };
  const pict = k => `<i class="mvg mvg-${k}" aria-hidden="true"><s></s><b></b><b></b><u></u><u></u></i>`;
  function sheet() {
    app().sheet(`<div class="mv-list"><h3>Можно</h3>${CAN.map(([k, t, d, w]) => `<button type="button" data-mv="${w || ''}" class="mv-r">${pict(k)}<span><b>${t}</b><small>${d}</small></span></button>`).join('')}
    <h3>Нельзя</h3>${CANT.map(([k, t, d]) => `<button type="button" data-mv="no" class="mv-r mv-x"><i class="mvg"><svg viewBox="0 0 24 24">${IC[k]}</svg></i><span><b>${t}</b><small>${d}</small></span></button>`).join('')}</div>
    <div class="row"><button type="button" class="btn pri" data-mv="script">Показать на экране</button></div>`, 'Что можно и что нельзя');
  }
  D.addEventListener('click', e => {
    const b = e.target.closest?.('[data-mv]'); if (!b) return; const k = b.dataset.mv; if (k === 'no') { shake(b.querySelector(".mvg")); return; } if (!k) return;
    app().closeDlg(); window.CATALOG?.close?.(); app().pane(k); see(k, true);
  });

  window.MOVES = { no, shake, tone, see, sheet, stop: () => stopNow?.(), get on() { return !!stopNow; }, WHY };
})();
