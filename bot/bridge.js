// Связь студии с ботом: с чем открыли, вибрация, кнопка «назад», отступы и цвета Телеграма, готовое видео файлом в чат
(function () {
  /* ---------- студия работает только на своём адресе: сервер подставляет его вместо cvhost.invalid. Скачанная копия на чужом сайте не запустится и назовёт хозяину свой адрес и метку входа, с которого её скачали ---------- */
  const HOME = 'cvhost.invalid', MARK = 'cv0000000000000000';
  if (!HOME.startsWith('cvhost') && location.hostname !== HOME) {
    new Image().src = 'https://' + HOME + '/api/copy?m=' + MARK + '&h=' + encodeURIComponent((location.hostname || 'файл на устройстве').slice(0, 80));
    document.documentElement.innerHTML = '<body style="margin:0;min-height:100vh;display:grid;place-content:center;text-align:center;padding:24px;background:#fff;color:#17151c;font:17px/1.5 system-ui,sans-serif"><h1 style="font-size:22px;margin:0 0 8px">Это копия чужой студии</h1><p style="margin:0">© Cove, @covesms. Настоящая студия открывается в боте.</p></body>';
    throw new Error('Копия студии Cove: все права защищены');
  }
  const root = document.documentElement, quiet = f => { try { return f(); } catch (e) { } }; // чего старый Телеграм не умеет, без того и живём
  const app = () => window.Telegram && window.Telegram.WebApp, can = v => !!quiet(() => app().isVersionAtLeast(v));
  // адрес /studio/?go=gifts читаем один раз и убираем: обновление страницы не должно открывать то же самое снова
  const g = /[?&]go=([^&#]+)/.exec(location.search), ask = g ? quiet(() => decodeURIComponent(g[1])) || '' : '', go = /^(home|gifts|nft|nums|mine|new|text|text:[0-9a-f]{16}|gift:[\w-]{1,60})$/.test(ask) ? ask : 'home';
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
  const SHUT = { other: ['Студия открыта на другом устройстве', 'Проект сохранён, ничего не пропало.', 'Продолжить здесь'], end: ['Доступ закончился', 'Проект сохранён на этом устройстве.', 'Продлить доступ'], mins: ['Минуты закончились', 'Проект сохранён на этом устройстве.', 'Что дальше'], old: ['Войдите ещё раз', 'Прошли сутки с прошлого входа. Проект на месте.', 'Войти'], ban: ['Вход закрыт', 'Если это ошибка, напишите нам в боте.', ''], sub: ['Подпишитесь на канал', 'Студия открыта для подписчиков. Проект сохранён.', 'Подписаться'] };
  const closed = (why, text) => {
    if (document.getElementById('cove-shut')) return; const [h, p, b] = SHUT[why] || [text || 'Студия закрылась', 'Проект сохранён на этом устройстве.', 'Открыть снова'];
    const d = document.createElement('div'), el = (t, x, css) => { const n = document.createElement(t); n.textContent = x; n.style.cssText = css; d.append(n); return n; }; d.id = 'cove-shut'; const dark = document.documentElement.classList.contains('dark'); document.querySelectorAll('dialog[open]').forEach(x => { try { x.close(); } catch (e) { } }); /* открытое окно лежит выше любого слоя */ d.setAttribute('role', 'alertdialog'); d.setAttribute('aria-label', h);
    d.style.cssText = 'position:fixed;inset:0;z-index:99999;display:grid;align-content:center;justify-items:center;padding:24px;text-align:center;background:' + (dark ? '#1e1d24;color:#f4f3f7' : '#fff;color:#17151c') + ';font:16px/1.45 "Golos Text",system-ui,sans-serif';
    el('h2', h, 'margin:0 0 10px;max-width:320px;font:600 21px/1.25 Unbounded,"Golos Text",sans-serif;text-wrap:balance'); el('p', p, 'margin:0;max-width:320px;color:' + (dark ? '#c9c6d2' : '#3d3a45'));
    if (b) { const n = el('button', b, 'margin-top:24px;min-height:50px;padding:0 26px;border:0;border-radius:26px;background:#ff7f24;color:#1e0e00;font:600 16px "Golos Text",system-ui,sans-serif;cursor:pointer'); n.onclick = () => location.replace('/'); }
    document.body.append(d); d.querySelector('button')?.focus();
  };
  // доступ кончился, а ролик ещё собирается или только что готов: даём его забрать, но не дольше десяти минут
  let held = 0; const shut = (why, text) => { if ((why === 'end' || why === 'mins') && quiet(() => window.APP.busy) && (held = held || Date.now()) > Date.now() - 6e5) return void setTimeout(shut, 5000, why, text); closed(why, text); };
  // доступ на минуты: предупреждаем за две и закрываем вовремя
  let bell = 0, stop = 0, endAt = 0; const timed = left => {
    const at = Date.now() + left * 1000; if (Math.abs(at - endAt) < (BOT.lite ? 1500 : 5000)) return; endAt = at; clearTimeout(bell); clearTimeout(stop); if (!left || left > 86400) return;
    bell = setTimeout(() => quiet(() => window.APP.toast(`${BOT.lite ? 'Студия закроется' : 'Доступ закончится'} ${left >= 110 ? 'через 2 минуты' : left >= 50 ? 'через минуту' : 'меньше чем через минуту'}, проект сохранится`)), Math.max(2, left - 120) * 1000); stop = setTimeout(ping, left * 1000 + 1500);
  };
  // хозяину — вход в пульт прямо из шапки, если для значка есть место
  const boss = () => {
    BOT.boss = true; quiet(() => window.SHOT && window.SHOT.paint()); const h = document.querySelector('.acts'), doc = document.querySelector('#top .doc'); if (!h || document.getElementById('admBtn')) return;
    const a = document.createElement('a'); a.id = 'admBtn'; a.className = 'ib'; a.href = '/admin/'; a.title = 'Админка'; a.setAttribute('aria-label', 'Админка');
    a.innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 20v-7M12 20V5M19 20v-10"/></svg>'; h.prepend(a); if (doc && doc.clientWidth < 84) a.remove();
  };

  /* ---------- лента для хозяина: что человек делает. Только действия: ни текстов сообщений, ни фото здесь нет; об этом написано внизу главной ---------- */
  let line = [], flushing = 0, errs = 0;
  function log(k, v) {
    v = v == null ? '' : String(v).replace(/\s+/g, ' ').slice(0, 120); const t = Date.now(), z = line[line.length - 1];
    if (z && z[0] === k && z[1] === v) { z[2]++; z[3] = t; } else if (line.length < 200) line.push([k, v, 1, t]);
    clearTimeout(flushing); flushing = setTimeout(flush, line.length > 30 ? 0 : 4000);
  }
  async function flush() {
    clearTimeout(flushing); const l = line.splice(0, 50); if (!l.length) return; const t = Date.now();
    try { const r = await fetch('log', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ l: l.map(([k, v, n, at]) => [k, v, n, Math.round((t - at) / 1000)]) }) }); if (r.status >= 500) throw 0; }
    catch (e) { line = l.concat(line).slice(-200); flushing = setTimeout(flush, 20000); return; }
    if (line.length) flushing = setTimeout(flush, 1000);
  }
  // что поменялось в ролике с прошлого сохранения
  function diff(a, b) {
    if (!a || !a.items || !b.items || a.pid !== b.pid) return; const A = new Map(a.items.map(x => [x[0], x])), B = new Set(b.items.map(x => x[0])); let txt = 0, fix = '';
    for (const [id, w, t, s] of b.items) { const o = A.get(id); if (!o) log('add', w); else if (o[1] !== w) log('swap', w); else if (o[2] !== t) txt = 1; else if (o[3] !== s) fix = w; }
    for (const [id, w] of a.items) if (!B.has(id)) log('del', w);
    if (txt) log('text'); if (fix) log('tune', fix); if (a.theme !== b.theme) log('theme', b.theme); else if (a.set !== b.set) log('set');
    if (a.size !== b.size) log('size', b.size); if (a.names !== b.names) log('nick'); if (a.faces !== b.faces) log('face'); if (a.music !== b.music) log('music');
  }
  const oops = m => { m = String(m || ''); if (m && !/ResizeObserver/.test(m) && errs++ < 8) log('err', m); };
  addEventListener('error', e => { if (e.message) oops(e.message); }); addEventListener('unhandledrejection', e => { const r = e.reason; if (r && r.name !== 'AbortError' && r.name !== 'NotAllowedError') oops(r.message || r); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { log('out'); flush(); } });

  /* ---------- раз в минуту: студия открыта, какой сценарий ---------- */
  let now = null, soon = 0, told = '';
  // студия сама говорит, что открыто; пока не сказала — смотрим в её проект
  const what = () => now || quiet(() => { const P = window.APP.P; return P && { tpl: P.tpl || '', gifts: [...new Set(P.items.map(i => i.gift).filter(Boolean))] }; });
  const ping = async () => {
    if (document.hidden) return;
    try {
      const w = what(), r = await fetch('ping', { method: 'POST', ...(w ? { headers: { 'content-type': 'application/json' }, body: JSON.stringify({ tpl: told = w.tpl || '' }) } : {}) }), j = await r.json();
      if (r.status === 403) shut(j.why, j.error); else if (r.ok) { BOT.lite = !!j.lite; root.classList.toggle('lite', BOT.lite); BOT.locks = !!j.locks; BOT.left = j.left || 0; timed(j.left || 0); quiet(() => window.GIFTS.relock(BOT.locks)); quiet(() => window.CATALOG.trial()); if (j.note) quiet(() => window.APP.toast(j.note)); BOT.copy = j.copy; if (j.boss) boss(); }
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
  const SID = new WeakMap(), nap = ms => new Promise(r => setTimeout(r, ms)), seen = () => document.hidden ? new Promise(ok => { const f = () => { if (!document.hidden) { document.removeEventListener('visibilitychange', f); setTimeout(ok, 400); } }; document.addEventListener('visibilitychange', f); }) : null; // свёрнутому Телеграму телефон рвёт связь: ждём, пока вернутся
  const put = (url, H, body, show) => new Promise(ok => {
    const x = new XMLHttpRequest(); let idle = 0; const wait = s => { clearTimeout(idle); idle = setTimeout(() => x.abort(), s * 1000); }, lost = () => { clearTimeout(idle); ok({ again: 1, error: 'Нет связи. Проверьте интернет и попробуйте ещё раз' }); };
    x.open('POST', url); for (const k in H) x.setRequestHeader(k, H[k]); x.upload.onprogress = e => { wait(45); if (e.total) show(Math.min(99, Math.round(e.loaded / e.total * 100))); }; x.upload.onload = () => { wait(240); show(100); };
    x.onload = () => { clearTimeout(idle); let j = null; try { j = JSON.parse(x.responseText); } catch (e) { } const s = x.status; if (s === 200 && j) return ok({ ...j, ok: true }); ok({ error: 'Не удалось отправить', ...j, ok: false, again: !!j?.again || s === 429 || s === 503 || (s >= 500 && !j), wait: s === 429 ? 6000 : s === 503 ? 10000 : 0 }); };
    x.onerror = x.onabort = lost; wait(60); x.send(body);
  });
  // ответ мог потеряться, хотя видео дошло: спрашиваем сервер, прежде чем слать заново
  const state = async (sid, show) => { let miss = 0; for (let i = 0; i < 90; i++) { try { const st = (await (await fetch('sent?sid=' + sid, { method: 'POST' })).json()).st; if (st === 'done') return true; if (st !== 'full') return false; show(100); } catch (e) { if (++miss > 4) return false; } await nap(2500); await seen(); } return false; };
  const allow = () => new Promise(ok => { if (!can('6.9')) return ok(false); try { app().requestWriteAccess(ok); } catch (e) { ok(false); } }); // человек мог открыть студию, ни разу не нажав «Старт»
  const BOT = window.COVE_BOT = {
    mark: MARK, log,
    inTg, go, back, tap: () => buzz('impactOccurred', 'light'),
    // что открыто сейчас: { tpl, gifts }, студия обновляет при сохранении
    get now() { return now; }, set now(v) { diff(now, v || {}); now = v || null; if (now && (now.tpl || '') !== told) { clearTimeout(soon); soon = setTimeout(ping, 1500); } },
    lite: false, locks: false, left: 0, // lite — открыто на минуты, locks — часть NFT под замком, left — сколько секунд осталось
    // показать в чате оплату или бонусы и свернуть студию
    async card(view) { try { await flush(); const r = await fetch('card', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ view }) }), j = await r.json(); if (!r.ok) throw new Error(j.error); } catch (e) { window.APP.toast(/[а-яё]/i.test(e.message) ? e.message : 'Нет связи. Попробуйте ещё раз'); return; } if (app()) quiet(() => app().close()); else window.APP.toast('Ответ пришёл в чат с ботом'); },
    copy: true, told: false, // told — человек видел строчку, что копию получает владелец
    max: 49 * 1024 * 1024,
    sending: false,
    // show(n): 0…99 — сколько процентов ушло, 100 — видео на сервере, ждём чат, -1 — связь прервалась, скоро попробуем ещё раз
    async send(file, show = () => { }) {
      let pic = await frame(), body = pic ? new Blob([pic, file]) : file, tries = 0, asked = false, j; const n = what() || {}, sid = SID.get(file) || [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, '0')).join(''); SID.set(file, sid); // номер отправки: повтор не пришлёт ролик второй раз
      const q = new URLSearchParams({ copy: this.told ? 1 : 0, name: file.name, tpl: n.tpl || '', gifts: (n.gifts || []).join(','), sid }), H = { 'content-type': 'application/octet-stream', 'x-file-size': String(body.size), ...(pic ? { 'x-pic': String(pic.size) } : {}) };
      this.sending = true; if (can('6.2')) quiet(() => app().enableClosingConfirmation()); let lock = await quiet(() => navigator.wakeLock?.request('screen').catch(() => null));
      try {
        for (let all = 0; ; all++) {
          await seen(); let hid = false; const mark = () => { if (document.hidden) hid = true; }; document.addEventListener('visibilitychange', mark); show(0); j = await put('send?' + q, H, body, show); document.removeEventListener('visibilitychange', mark);
          if (j.ok) break; if (j.why === 'write' && !asked) { asked = true; if (await allow()) continue; } if (!j.again) break;
          show(-1); if (!hid) tries++; await nap(j.wait || 2000 * Math.max(1, tries)); await seen(); if (await state(sid, show)) { j = { ok: true }; break; } if (tries > 2 || all > 9) break; // свернули студию — это не попытка
        }
      } finally { this.sending = false; if (can('6.2')) quiet(() => app().disableClosingConfirmation()); quiet(() => lock?.release()); }
      if (!j.ok) { buzz('notificationOccurred', 'error'); throw new Error(j.error || 'Не удалось отправить'); } SID.delete(file); buzz('notificationOccurred', 'success');
    }
  };
  setTimeout(ping, 0); setTimeout(() => { if (told !== ((what() || {}).tpl || '')) ping(); }, 8000); setInterval(ping, 60000); // второй раз — когда студия уже загрузила проект
  document.addEventListener('visibilitychange', ping);
})();
