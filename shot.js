/* © 2026 Cove (@covesms). Все права защищены: код и дизайн студии нельзя копировать без разрешения автора. All rights reserved, see LICENSE. */
/* Надпись на скриншотах. О снимке экрана телефон странице не сообщает, поэтому бледная надпись лежит поверх студии всегда и остаётся на любом снимке и записи экрана.
   На компьютере сочетания для снимка видны заранее: на это время студия закрывается целиком.
   Готовое видео и обложка рисуются отдельно, надписи в них нет. Владелец может её выключить (cs.shot) */
(() => {
  const BOT = window.COVE_BOT, WHO = '© @covesms', id = BOT?.mark || '', can = () => !window.COVE_BOT || !!window.COVE_BOT.boss;
  let off = false; try { off = localStorage.getItem('cs.shot') === '0'; } catch (e) { }
  const on = () => !off || !can(), W = 300, H = 190, line = (x, y, s, t, w) => ['fill="#000" fill-opacity=".11" x="' + (x + .8) + '" y="' + (y + .8) + '"', 'fill="#fff" fill-opacity=".13" x="' + x + '" y="' + y + '"'].map(a => `<text ${a} font-size="${s}" font-weight="${w}">${t}</text>`).join('');
  const tile = () => 'url("data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="Arial,sans-serif" text-anchor="middle"><g transform="rotate(-22 ${W / 2} ${H / 2})">${line(W / 2, H / 2 - 4, 17, 'НЕ КОПИРОВАТЬ', 700)}${line(W / 2, H / 2 + 14, 12, WHO + (id ? ' · ' + id.slice(0, 10) : ''), 600)}</g></svg>`) + '")';
  const css = document.createElement('style'); css.textContent = `#shotMark,#shotWall{position:fixed;inset:0;width:auto;height:auto;max-width:none;max-height:none;margin:0;padding:0;border:0;overflow:hidden}
#shotMark{z-index:2147483000;pointer-events:none;background:${tile()} 50% 0/${W}px ${H}px}
#shotWall{z-index:2147483001;background:#0a100d;color:#f2f6f3;font:600 17px/1.4 "Golos Text",system-ui,sans-serif;text-align:center;display:none;place-content:center;justify-items:center;gap:10px}
#shotWall.on{display:grid}#shotWall svg{width:46px;height:46px;fill:none;stroke:#ff8b2e;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}#shotWall b{font:700 30px/1.15 Geologica,"Golos Text",sans-serif}#shotWall span{color:#a9b6ae}
@media print{#shotWall{display:grid}}`; document.head.append(css);
  const top = !!HTMLElement.prototype.showPopover, box = (n, h) => { const e = document.createElement('div'); e.id = n; e.setAttribute('aria-hidden', 'true'); if (top) e.popover = 'manual'; e.innerHTML = h || ''; document.body.append(e); return e; };
  const mark = box('shotMark'), wall = box('shotWall', `<svg viewBox="0 0 24 24"><path d="M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3"/></svg><b>Копировать нельзя</b><span>Студия Cove, ${WHO}${id ? '<br>' + id : ''}</span>`);
  // окна студии открываются поверх страницы: поднимаем надпись над ними заново
  const lift = e => { if (top) try { if (e.matches(':popover-open')) e.hidePopover(); e.showPopover(); } catch (x) { } };
  const paint = () => { const v = on(); mark.style.display = v ? 'block' : 'none'; if (v) lift(mark); else if (top) try { mark.hidePopover(); } catch (e) { } };
  let q = 0; const again = () => { if (!q) q = requestAnimationFrame(() => { q = 0; if (on()) lift(mark); if (wall.classList.contains('on')) lift(wall); }); };
  new MutationObserver(L => { if (L.some(m => m.target.tagName === 'DIALOG' && m.target.open)) again(); }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });
  document.addEventListener('fullscreenchange', again); paint();

  /* ---------- снимок на компьютере: Win+Shift+S, ⌘+Shift+3/4/5 начинаются с двух клавиш, их видно до снимка; PrintScreen виден уже после ---------- */
  let at = 0, told = 0, end = 0; const open = () => wall.classList.contains('on');
  const hide = () => { clearTimeout(end); if (!open()) return; wall.classList.remove('on'); if (top) try { wall.hidePopover(); } catch (e) { } };
  const show = () => { if (!on()) return; at = Date.now(); wall.classList.add('on'); lift(wall); clearTimeout(end); end = setTimeout(hide, 20000); if (at - told > 60000) { told = at; window.COVE_BOT?.log?.('copy', 'снимок экрана'); } };
  addEventListener('keydown', e => { if (e.repeat) return; if (e.metaKey && e.shiftKey && (e.key === 'Shift' || e.key === 'Meta')) show(); else if (!['Shift', 'Meta', 'Control', 'Alt'].includes(e.key)) hide(); }, true); // обычное сочетание вроде ⌘+Shift+Z студию не закрывает
  addEventListener('keyup', e => { if (e.key === 'PrintScreen' || e.code === 'PrintScreen') show(); }, true);
  for (const n of ['pointermove', 'pointerdown', 'wheel']) addEventListener(n, () => { if (open() && Date.now() - at > 1500) hide(); }, { capture: true, passive: true });
  window.SHOT = { get on() { return on(); }, get can() { return can(); }, set(v) { off = !v; try { localStorage.setItem('cs.shot', off ? '0' : '1'); } catch (e) { } paint(); }, paint };
})();
