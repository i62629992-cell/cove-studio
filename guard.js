/* © 2026 Cove (@covesms). Все права защищены: код и дизайн студии нельзя копировать без разрешения автора. All rights reserved, see LICENSE. */
/* Обычная защита страницы от лёгкого копирования: текст не выделяется, меню по долгому нажатию и правой кнопке не открывается, картинки не перетаскиваются,
   Ctrl+S, Ctrl+U и Ctrl+P не срабатывают. Поля ввода, готовое видео и обложка работают как всегда: их надо сохранять и вставлять. */
(() => {
  const free = e => e.target && e.target.closest && e.target.closest('input,textarea,select,[contenteditable],video,.tl-cv img,a[download],[data-copy]');
  const no = e => { if (!free(e)) e.preventDefault(); };
  for (const n of ['contextmenu', 'dragstart', 'copy', 'cut']) document.addEventListener(n, no);
  addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.altKey && ['KeyS', 'KeyU', 'KeyP'].includes(e.code)) e.preventDefault(); }, true);
})();
