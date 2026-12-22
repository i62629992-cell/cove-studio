// Связь студии с ботом: готовое видео уходит файлом в чат, потому что скачивание внутри Telegram часто не работает
(function () {
  // скрипт Telegram нужен только внутри Telegram: в обычном браузере telegram.org может быть недоступен и подвесит страницу
  let inTg = false; try { inTg = sessionStorage.getItem('cove.tg') === '1'; } catch (e) { }
  const app = () => window.Telegram && window.Telegram.WebApp;
  if (inTg) {
    const s = document.createElement('script'); s.src = 'https://telegram.org/js/telegram-web-app.js';
    s.onload = () => { const tg = app(); try { tg.ready(); tg.expand(); tg.disableVerticalSwipes && tg.disableVerticalSwipes(); } catch (e) { } };
    document.head.appendChild(s);
  }
  window.COVE_BOT = {
    inTg,
    max: 49 * 1024 * 1024,
    openBrowser() { const u = location.origin + location.pathname, tg = app(); if (tg && tg.openLink) tg.openLink(u); else window.open(u, '_blank'); },
    async send(file) {
      const r = await fetch('send?name=' + encodeURIComponent(file.name), { method: 'POST', headers: { 'content-type': 'application/octet-stream', 'x-file-size': String(file.size) }, body: file });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'Не удалось отправить');
    }
  };
})();
