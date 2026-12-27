/* © 2026 Cove (@covesms). Все права защищены: код и дизайн студии нельзя копировать без разрешения автора. All rights reserved, see LICENSE. */
/* Обычная защита страницы от лёгкого копирования: текст не выделяется, меню по долгому нажатию и правой кнопке не открывается, картинки не перетаскиваются,
   сочетания «сохранить страницу», «код страницы», «печать» и «инструменты разработчика» не срабатывают. Поля ввода, готовое видео и обложка работают как всегда.
   В студии из бота хозяин видит такие попытки в ленте. */
(() => {
  const free = e => e.target && e.target.closest && e.target.closest('input,textarea,select,[contenteditable],video,.tl-cv img,a[download],[data-copy]');
  const tell = v => window.COVE_BOT?.log?.('copy', v); let touch = false;
  addEventListener('pointerdown', e => { touch = e.pointerType !== 'mouse'; }, true);
  const no = (n, v) => document.addEventListener(n, e => { if (free(e)) return; e.preventDefault(); if (v && !touch) tell(v); }); // долгое нажатие пальцем — обычное дело, за попытку не считаем
  no('contextmenu', 'правая кнопка мыши'); no('dragstart'); no('copy', 'копирование со страницы'); no('cut');
  const KEY = { KeyS: 'сохранить страницу', KeyU: 'код страницы', KeyP: 'печать' };
  addEventListener('keydown', e => {
    const c = e.ctrlKey || e.metaKey, v = e.code === 'F12' || (c && (e.shiftKey || e.altKey) && ['KeyI', 'KeyJ', 'KeyC'].includes(e.code)) ? 'инструменты разработчика' : c && !e.altKey && !e.shiftKey ? KEY[e.code] : '';
    if (v) { e.preventDefault(); if (!e.repeat) tell(v); }
  }, true);
})();
