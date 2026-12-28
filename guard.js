/* © 2026 Cove (@covesms). Все права защищены: код и дизайн студии нельзя копировать без разрешения автора. All rights reserved, see LICENSE. */
/* Обычная защита страницы от лёгкого копирования: текст не выделяется, меню по долгому нажатию и правой кнопке не открывается, картинки не перетаскиваются,
   сочетания «сохранить страницу», «код страницы», «печать» и «инструменты разработчика» не срабатывают. Поля ввода, готовое видео и обложка работают как всегда.
   В студии из бота хозяин видит такие попытки в ленте. */
(() => {
  const free = e => e.target && e.target.closest && e.target.closest('input,textarea,select,[contenteditable],video,.tl-cv img,a[download],[data-copy]');
  const tell = v => window.COVE_BOT?.log?.('copy', v); let touch = false;
  // там, где долгое нажатие само что-то делает, про защиту молчим
  const mine = e => e.target?.closest?.('#tl,.grab,.phd,dialog.drag,#list li,.c-shop .c-gi');
  // на телефоне защиту раньше не было видно: теперь долгое нажатие и попытка скопировать показывают подсказку
  let said = 0, hold = 0; const say = () => { if (Date.now() - said < 8000 || !window.APP?.toast) return; said = Date.now(); APP.toast('Студия защищена, копировать нельзя'); };
  const off = () => clearTimeout(hold);
  document.addEventListener('touchstart', e => { off(); if (e.touches.length === 1 && !free(e) && !mine(e)) hold = setTimeout(say, 650); }, { passive: true, capture: true });
  for (const n of ['touchmove', 'touchend', 'touchcancel', 'scroll']) document.addEventListener(n, off, { passive: true, capture: true });
  addEventListener('pointerdown', e => { touch = e.pointerType !== 'mouse'; }, true);
  const no = (n, v) => document.addEventListener(n, e => { if (free(e)) return; e.preventDefault(); if (v && !(touch && mine(e))) say(); if (v && !touch) tell(v); }); // долгое нажатие пальцем — обычное дело, за попытку не считаем
  no('contextmenu', 'правая кнопка мыши'); no('dragstart'); no('copy', 'копирование со страницы'); no('cut');
  const KEY = { KeyS: 'сохранить страницу', KeyU: 'код страницы', KeyP: 'печать' };
  addEventListener('keydown', e => {
    const c = e.ctrlKey || e.metaKey, v = e.code === 'F12' || (c && (e.shiftKey || e.altKey) && ['KeyI', 'KeyJ', 'KeyC'].includes(e.code)) ? 'инструменты разработчика' : c && !e.altKey && !e.shiftKey ? KEY[e.code] : '';
    if (v) { e.preventDefault(); say(); if (!e.repeat) tell(v); }
  }, true);
})();
