/* © 2026 Cove (@covesms). Все права защищены: код и дизайн студии нельзя копировать без разрешения автора. All rights reserved, see LICENSE. */
/* Обычная защита страницы от лёгкого копирования: текст не выделяется, меню по долгому нажатию и правой кнопке не открывается, картинки не перетаскиваются,
   Ctrl+S, Ctrl+U и Ctrl+P не срабатывают. Поля ввода, готовое видео и обложка работают как всегда: их надо сохранять и вставлять. */
(() => {
  const free = e => e.target && e.target.closest && e.target.closest('input,textarea,select,[contenteditable],video,.tl-cv img,a[download],[data-copy]');
  // на телефоне защиту раньше не было видно: теперь долгое нажатие и попытка скопировать показывают подсказку
  let said = 0, hold = 0; const say = () => { if (Date.now() - said < 8000 || !window.APP?.toast) return; said = Date.now(); APP.toast('Студия защищена, копировать нельзя'); };
  const off = () => clearTimeout(hold);
  document.addEventListener('touchstart', e => { off(); if (e.touches.length === 1 && !free(e) && !e.target.closest('#tl,.grab,.phd,dialog.drag')) hold = setTimeout(say, 650); }, { passive: true, capture: true });
  for (const n of ['touchmove', 'touchend', 'touchcancel', 'scroll']) document.addEventListener(n, off, { passive: true, capture: true });
  const no = e => { if (free(e)) return; e.preventDefault(); if (e.type !== 'dragstart') say(); };
  for (const n of ['contextmenu', 'dragstart', 'copy', 'cut']) document.addEventListener(n, no);
  addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.altKey && ['KeyS', 'KeyU', 'KeyP'].includes(e.code)) { e.preventDefault(); say(); } }, true);
})();
