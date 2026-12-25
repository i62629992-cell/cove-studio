// Связь студии с ботом: с чем открыли, вибрация, кнопка «назад», отступы и цвета Телеграма, готовое видео файлом в чат
(function () {
  const root = document.documentElement, quiet = f => { try { return f(); } catch (e) { } }; // чего старый Телеграм не умеет, без того и живём
  const app = () => window.Telegram && window.Telegram.WebApp, can = v => !!quiet(() => app().isVersionAtLeast(v));
  // адрес /studio/?go=gifts читаем один раз и убираем: обновление страницы не должно открывать то же самое снова
  const g = /[?&]go=([^&#]+)/.exec(location.search), ask = g ? quiet(() => decodeURIComponent(g[1])) || '' : '', go = /^(home|gifts|nft|songs|mine|(tpl|gift):[\w-]{1,60})$/.test(ask) ? ask : 'home';
  if (g) quiet(() => history.replaceState(history.state, '', location.pathname + location.hash));

  /* ---------- Телеграм: скрипт грузим только внутри него, в обычном браузере telegram.org может быть недоступен и подвесит страницу ---------- */
  const inTg = quiet(() => sessionStorage.getItem('cove.tg')) === '1';
  let backFn = null;
  const back = fn => { backFn = typeof fn === 'function' ? fn : null; if (can('6.1')) quiet(() => app().BackButton[backFn ? 'show' : 'hide']()); };
  const buzz = (kind, x) => can('6.1') && quiet(() => app().HapticFeedback[kind](x));
  const paint = () => { // шапка и низ Телеграма под цвет студии
    if (!can('6.1')) return; const css = getComputedStyle(root), v = n => css.getPropertyValue(n).trim(), pan = v('--pan'), bg = v('--bg');
    quiet(() => bg && app().setBackgroundColor(bg)); quiet(() => pan && can('6.9') && app().setHeaderColor(pan)); quiet(() => pan && can('7.10') && app().setBottomBarColor(pan));
  };
  const inset = () => quiet(() => { const a = app().safeAreaInset || {}, b = app().contentSafeAreaInset || {}; for (const [k, n] of [['top', '--tg-top'], ['bottom', '--tg-bot']]) root.style.setProperty(n, (+a[k] || 0) + (+b[k] || 0) + 'px'); });
  if (inTg) {
    const s = document.createElement('script'); s.src = 'https://telegram.org/js/telegram-web-app.js';
    s.onload = () => {
      const tg = app(); if (!tg) return; quiet(() => tg.ready()); quiet(() => tg.expand()); if (can('7.7')) quiet(() => tg.disableVerticalSwipes()); // свайп вниз листает студию, а не закрывает её
      if (can('6.1')) quiet(() => tg.BackButton.onClick(() => { if (backFn) backFn(); })); back(backFn);
      if (can('8.0')) { inset(); for (const e of ['safeAreaChanged', 'contentSafeAreaChanged']) quiet(() => tg.onEvent(e, inset)); }
      paint(); quiet(() => tg.onEvent('themeChanged', paint)); new MutationObserver(paint).observe(root, { attributes: true, attributeFilter: ['class'] });
    };
    document.head.appendChild(s);
  }

  /* ---------- вход на человека один: открыли на другом устройстве — эта копия закрывается, проект остаётся здесь ---------- */
  const SHUT = { other: ['Студия открыта на другом устройстве', 'Проект сохранён, ничего не пропало.', 'Продолжить здесь'], end: ['Доступ закончился', 'Проект сохранён на этом устройстве.', 'Продлить доступ'], old: ['Войдите ещё раз', 'Прошли сутки с прошлого входа. Проект на месте.', 'Войти'], ban: ['Вход закрыт', 'Если это ошибка, напишите нам в боте.', ''] };
  const closed = (why, text) => {
    if (document.getElementById('cove-shut')) return; const [h, p, b] = SHUT[why] || [text || 'Студия закрылась', 'Проект сохранён на этом устройстве.', 'Открыть снова'];
    const d = document.createElement('div'), el = (t, x, css) => { const n = document.createElement(t); n.textContent = x; n.style.cssText = css; d.append(n); return n; }; d.id = 'cove-shut'; d.setAttribute('role', 'alertdialog'); d.setAttribute('aria-label', h);
    d.style.cssText = 'position:fixed;inset:0;z-index:99999;display:grid;align-content:center;justify-items:center;padding:24px;text-align:center;background:#090b0f;color:#f4f6f9;font:16px/1.45 "Golos Text",system-ui,sans-serif';
    el('h2', h, 'margin:0 0 10px;max-width:320px;font:600 21px/1.25 Unbounded,"Golos Text",sans-serif;text-wrap:balance'); el('p', p, 'margin:0;max-width:320px;color:#c4cbd6');
    if (b) { const n = el('button', b, 'margin-top:24px;min-height:50px;padding:0 26px;border:0;border-radius:13px;background:radial-gradient(circle at 50% 0%,#f0666a,#d93a40 70%);color:#fff;font:600 16px "Golos Text",system-ui,sans-serif;cursor:pointer'); n.onclick = () => location.replace('/'); }
    document.body.append(d); d.querySelector('button')?.focus();
  };
  // хозяину — вход в пульт прямо из шапки, если для значка есть место
  const boss = () => {
    BOT.boss = true; const h = document.querySelector('.acts'), doc = document.querySelector('#top .doc'); if (!h || document.getElementById('admBtn')) return;
    const a = document.createElement('a'); a.id = 'admBtn'; a.className = 'ib'; a.href = '/admin/'; a.title = 'Админка'; a.setAttribute('aria-label', 'Админка');
    a.innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 20v-7M12 20V5M19 20v-10"/></svg>'; h.prepend(a); if (doc && doc.clientWidth < 84) a.remove();
  };

  /* ---------- раз в минуту: студия открыта, какой сценарий ---------- */
  let now = null, soon = 0, told = '';
  // студия сама говорит, что открыто; пока не сказала — смотрим в её проект
  const what = () => now || quiet(() => { const P = window.APP.P; return P && { tpl: P.tpl || '', gifts: [...new Set(P.items.map(i => i.gift).filter(Boolean))] }; });
  const ping = async () => {
    if (document.hidden) return;
    try {
      const w = what(), r = await fetch('ping', { method: 'POST', ...(w ? { headers: { 'content-type': 'application/json' }, body: JSON.stringify({ tpl: told = w.tpl || '' }) } : {}) }), j = await r.json();
      if (r.status === 403) closed(j.why, j.error); else if (r.ok) { BOT.copy = j.copy; if (j.boss) boss(); }
    } catch (e) { }
  };

  /* ---------- видео в чат ---------- */
  // кадр ролика для списка «Мои ролики» и пульта рисует сама студия: от видео-файла Telegram картинку даёт не всегда
  const frame = () => new Promise(ok => {
    setTimeout(ok, 2500, null);
    try {
      const A = window.APP, cv = document.getElementById('cv'), L = A.PL.list, k = 320 / Math.max(cv.width, cv.height), c = document.createElement('canvas'), x = L.filter(e => e.it.kind === 'nft' || e.it.kind === 'flag').pop();
      c.width = Math.round(cv.width * k); c.height = Math.round(cv.height * k); A.C.render(c.getContext('2d'), A.P, x ? Math.min(x.reveal + 1, A.PL.end - .1) : A.PL.end * .7, { media: A.M, plan: A.PL });
      c.toBlob(b => ok(b && b.size < 190e3 ? b : null), 'image/jpeg', .82);
    } catch (e) { ok(null); }
  });
  const allow = () => new Promise(ok => { if (!can('6.9')) return ok(false); try { app().requestWriteAccess(ok); } catch (e) { ok(false); } }); // человек мог открыть студию, ни разу не нажав «Старт»
  const BOT = window.COVE_BOT = {
    mark: 'cv0000000000000000',
    inTg, go, back, tap: () => buzz('impactOccurred', 'light'),
    // что открыто сейчас: { tpl, gifts }, студия обновляет при сохранении
    get now() { return now; }, set now(v) { now = v || null; if (now && (now.tpl || '') !== told) { clearTimeout(soon); soon = setTimeout(ping, 1500); } },
    copy: true, told: false, // told — человек видел строчку, что копию получает владелец
    max: 49 * 1024 * 1024,
    async send(file) {
      const n = what() || {}, pic = await frame(), body = pic ? new Blob([pic, file]) : file, q = new URLSearchParams({ copy: this.told ? 1 : 0, name: file.name, tpl: n.tpl || '', gifts: (n.gifts || []).join(',') });
      const post = async () => { let r; try { r = await fetch('send?' + q, { method: 'POST', headers: { 'content-type': 'application/octet-stream', 'x-file-size': String(body.size), ...(pic ? { 'x-pic': String(pic.size) } : {}) }, body }); } catch (e) { throw new Error('Нет связи. Проверьте интернет и попробуйте ещё раз'); } return { ok: r.ok, ...await r.json().catch(() => ({})) }; };
      let j = await post(); if (!j.ok && j.why === 'write' && await allow()) j = await post();
      if (!j.ok) { buzz('notificationOccurred', 'error'); throw new Error(j.error || 'Не удалось отправить'); } buzz('notificationOccurred', 'success');
    }
  };
  setTimeout(ping, 0); setTimeout(() => { if (told !== ((what() || {}).tpl || '')) ping(); }, 8000); setInterval(ping, 60000); // второй раз — когда студия уже загрузила проект
  document.addEventListener('visibilitychange', ping);
})();
