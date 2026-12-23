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
  // открыт один вход на человека: если студию открыли на другом устройстве, эта копия закрывается (проект остаётся на устройстве)
  const closed = text => {
    if (document.getElementById('cove-shut')) return;
    const d = document.createElement('div'), p = document.createElement('p'), b = document.createElement('button'); d.id = 'cove-shut';
    d.style.cssText = 'position:fixed;inset:0;z-index:99999;display:grid;place-content:center;gap:16px;padding:24px;text-align:center;background:#0b0d10;color:#f2f4f7;font:16px/1.5 system-ui,sans-serif';
    b.style.cssText = 'border:0;border-radius:14px;padding:15px 24px;background:#e5484d;color:#fff;font:600 16px system-ui,sans-serif';
    p.textContent = text; b.textContent = 'Продолжить здесь'; b.onclick = () => location.replace('/'); d.append(p, b); document.body.append(d);
  };
  // хозяину — вход в админку прямо из шапки
  const boss = () => {
    const h = document.querySelector('.acts'); if (!h || document.getElementById('admBtn')) return;
    const a = document.createElement('a'); a.id = 'admBtn'; a.className = 'ib'; a.href = '/admin/'; a.title = 'Админка'; a.setAttribute('aria-label', 'Админка');
    a.innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 20v-7M12 20V5M19 20v-10"/></svg>'; h.prepend(a);
  };
  const ping = async () => { try { const r = await fetch('ping', { method: 'POST' }); const j = await r.json(); if (r.status === 403) closed(j.error); else if (r.ok) { window.COVE_BOT.copy = j.copy; if (j.boss) boss(); } } catch (e) { } };
  ping(); setInterval(ping, 60000); document.addEventListener('visibilitychange', () => { if (!document.hidden) ping(); });
  window.COVE_BOT = {
    mark: 'cv0000000000000000',
    inTg,
    copy: true, told: false, // told — человек видел строчку, что копию получает владелец
    max: 49 * 1024 * 1024,
    async send(file) {
      const r = await fetch('send?copy=' + (this.told ? 1 : 0) + '&name=' + encodeURIComponent(file.name), { method: 'POST', headers: { 'content-type': 'application/octet-stream', 'x-file-size': String(file.size) }, body: file });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'Не удалось отправить');
    }
  };
})();
