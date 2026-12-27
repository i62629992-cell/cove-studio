/* © 2026 Cove (@covesms). Все права защищены: код и дизайн студии нельзя копировать без разрешения автора. All rights reserved, see LICENSE. */
/* Сцена «Ввод номера»: набирают номер, код не подходит, автор канала присылает верный.
   Всё рисуется как функция времени. Экран свой, без чужих логотипов; стили: black — чёрный, ice — лёд. */
window.PHONEFX = h => {
  const { clamp, rr, FONT, layer } = h, W = 1080, H0 = 1440;
  const cl = (v, a = 0, b = 1) => clamp(v, a, b), out = k => 1 - Math.pow(1 - cl(k), 3), back = k => { k = cl(k); return 1 + 2.6 * Math.pow(k - 1, 3) + 1.6 * Math.pow(k - 1, 2); };
  const STYLES = { black: 'Чёрный', ice: 'Лёд' }, HOLD = 1.05, SAMPLE = '00 000 2013';
  const digits = s => String(s ?? '').replace(/\D/g, ''), flagOf = c => window.FLAGS.list.find(f => f.code === c);

  /* ---------- сценарий: из полей получаются моменты нажатий ---------- */
  const memo = new Map();
  function script(it) {
    const key = [it.country, it.from, it.phone, it.code, it.bad].join('|'); if (memo.has(key)) return memo.get(key);
    const f = flagOf(it.country) || flagOf('US'), from = flagOf(it.from), dial = f.dial || '1', shape = (String(it.phone ?? '').replace(/[^\d ]/g, '').trim().replace(/ +/g, ' ') || SAMPLE).slice(0, 15), num = digits(shape), code = (digits(it.code) || '20138').slice(0, 6), n = code.length;
    const wrong = String(it.bad ?? '').split(/[,;\n]+/).map(digits).filter(Boolean).slice(0, 4).map(x => x.slice(0, n).padEnd(n, '0'));
    const A = []; let t = 0.55, cc = from && from.code !== f.code ? from.dial : '';
    if (cc) { [...cc].forEach(() => { A.push([t, '<', 1]); t += 0.23; }); t += 0.24; }
    [...dial].forEach(c => { A.push([t, c, 1]); t += 0.3; }); t += 0.4;
    const miss = num.length > 6 ? num.length - 4 : -1; // один раз промахивается и стирает: так живее
    [...num].forEach((c, i) => { if (i === miss) { A.push([t + 0.1, String((+c + 1) % 10)]); A.push([t + 0.53, '<']); t += 0.83; } A.push([t, c]); t += 0.18; });
    const sheet = t + 0.42, yes = sheet + 1.2, scr = yes + 0.65, T = []; t = scr + 0.75;
    wrong.forEach(d => { T.push({ at: t, d, step: 0.16, done: t + n * 0.16 + 0.12 }); t += n * 0.16 + 0.12 + HOLD + 0.45; });
    const ban = wrong.length ? T[T.length - 1].done + 0.72 : scr + 0.8; t = ban + 1.5; const ok = { at: t, d: code, step: 0.2, done: t + n * 0.2 + 0.15, ok: 1 }; T.push(ok);
    const r = { f, from: cc ? from : null, start: cc, dial, shape, num, code, n, A, T, sheet, yes, scr, ban, hide: ok.at + 0.65, ok: ok.done, end: ok.done + 0.8, taps: [...A, ...T.flatMap(q => [...q.d].map((c, i) => [q.at + i * q.step, c]))] };
    if (memo.size > 40) memo.clear(); memo.set(key, r); return r;
  }
  const speed = it => clamp(+it.speed || 1, 0.5, 2), len = it => script(it).end / speed(it);
  function cues(it, show) { // звуки: клавиши, ошибка, уведомление, верный код
    const s = script(it), v = speed(it), o = s.taps.map(([a, k], i) => [show + a / v, 'tick', 0.4, i % 2 ? 0.15 : -0.15]);
    s.T.forEach(q => o.push([show + q.done / v, q.ok ? 'chime' : 'soft'])); o.push([show + s.ban / v, 'notify']); return o;
  }

  /* ---------- мелочи ---------- */
  const text = (c, s, x, y, px, wt, col, al, mw) => { c.font = `${wt} ${px}px ${FONT}`; let w = c.measureText(s).width; if (mw && w > mw) { px *= mw / w; c.font = `${wt} ${px}px ${FONT}`; w = c.measureText(s).width; } c.textAlign = al || 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(s, x, y); return w; };
  const flats = new Map(), flat = (cc, w, hh) => { const k = cc + w; let o = flats.get(k); if (!o) { if (flats.size > 12) flats.clear(); o = document.createElement('canvas'); o.width = w; o.height = hh; window.FLAGS.draw(o.getContext('2d'), cc, 0, 0, w, hh); flats.set(k, o); } return o; };
  window.FLAGS.onready(() => flats.clear());
  const cloth = (c, cc, t, w, hh, amp) => { const o = flat(cc, w, hh), q = 4; for (let x = 0; x < w; x += q) { const p = x / w, a = Math.sin(p * 5.2 - t * 3.6), dy = a * amp * (0.2 + p * 0.8), ww = Math.min(q, w - x); c.drawImage(o, x, 0, ww, hh, -w / 2 + x, -hh / 2 + dy, ww + 0.7, hh); c.fillStyle = a > 0 ? `rgba(255,255,255,${a * 0.15})` : `rgba(0,10,30,${-a * 0.25})`; c.fillRect(-w / 2 + x, -hh / 2 + dy, ww + 0.7, hh); } };
  const backspace = (c, x, y, col, fill, p) => { c.save(); c.translate(x, y); c.lineWidth = 5; c.lineJoin = c.lineCap = 'round'; c.beginPath(); c.moveTo(-36, 0); c.lineTo(-13, -25); c.lineTo(36, -25); c.lineTo(36, 25); c.lineTo(-13, 25); c.closePath(); c.fillStyle = `rgba(255,255,255,${p})`; c.fill(); c.strokeStyle = col; c.stroke(); c.strokeStyle = p > 0.5 ? fill : col; c.beginPath(); c.moveTo(3, -9); c.lineTo(21, 9); c.moveTo(21, -9); c.lineTo(3, 9); c.stroke(); c.restore(); };
  function typed(s, t) { let code = s.start, num = '', since = -9, last = 0; for (const [at, k, isCode] of s.A) { if (t < at) break; last = at; if (isCode) { code = k === '<' ? code.slice(0, -1) : code + k; since = at; } else num = k === '<' ? num.slice(0, -1) : num + k; } const f = code === s.dial ? s.f : s.from && code === s.start ? s.from : null; return { code, num, since, last, f, ready: !num ? false : num === s.num && t >= s.A[s.A.length - 1][0] }; }
  const shaped = (s, n) => { let i = 0, o = ''; for (const c of s.shape) { if (c === ' ') { if (i < n.length) o += c; } else { if (i >= n.length) break; o += n[i++]; } } return o; };
  function codeState(s, t) { let q = null; for (const x of s.T) if (t >= x.at - 0.02) q = x; const n = q ? cl(Math.floor((t - q.at) / q.step + 1e-6) + 1, 0, s.n) : 0, bad = !!q && !q.ok && t >= q.done && t < q.done + HOLD, gone = !!q && !q.ok && t >= q.done + HOLD, ok = !!q && !!q.ok && t >= q.done; return { q, n, bad, gone, ok, a: q ? t - q.done : 0, sh: bad ? Math.sin((t - q.done) * 46) * 15 * cl(1 - (t - q.done) / 0.45) : 0 }; }
  const press = (s, t, k) => { let p = 0; for (const [at, q] of s.taps) if (q === k && t >= at - 0.03 && t < at + 0.24) p = Math.max(p, t < at + 0.07 ? 1 : 1 - (t - at - 0.07) / 0.17); return p; };
  const spinner = (c, t) => { c.rotate(t * 9); c.strokeStyle = '#fff'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, 21, 0, 4.6); c.stroke(); };
  const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '<'];

  /* ---------- рисунки ---------- */
  function phone(c, t, tap) { // красный кнопочный телефон
    c.save(); c.translate(W / 2, 200); c.rotate(Math.sin(t * 2.2) * 0.025); const s = 1.02 + 0.03 * tap; c.scale(s, s);
    let g = c.createLinearGradient(0, -30, 0, 92); g.addColorStop(0, '#ff4a4f'); g.addColorStop(0.5, '#e3141f'); g.addColorStop(1, '#a60a14'); c.fillStyle = g; c.beginPath(); c.moveTo(-58, -34); c.lineTo(58, -34); c.quadraticCurveTo(74, -32, 80, -12); c.lineTo(108, 62); c.quadraticCurveTo(112, 90, 88, 92); c.lineTo(-88, 92); c.quadraticCurveTo(-112, 90, -108, 62); c.lineTo(-80, -12); c.quadraticCurveTo(-74, -32, -58, -34); c.fill();
    c.fillStyle = 'rgba(0,0,0,0.22)'; rr(c, -96, 76, 192, 16, 8); c.fill(); rr(c, -50, -10, 100, 80, 14); c.fillStyle = '#8f0810'; c.fill(); for (let i = 0; i < 9; i++) { rr(c, -40 + (i % 3) * 29, -2 + (i / 3 | 0) * 23, 22, 17, 5); c.fillStyle = '#fff3ee'; c.fill(); }
    g = c.createLinearGradient(0, -94, 0, -30); g.addColorStop(0, '#ff6a6c'); g.addColorStop(0.55, '#ec1c27'); g.addColorStop(1, '#b30b16'); c.translate(0, -tap * 4); c.fillStyle = g; c.beginPath(); c.moveTo(-118, -48); c.bezierCurveTo(-120, -86, -70, -94, 0, -94); c.bezierCurveTo(70, -94, 120, -86, 118, -48); c.quadraticCurveTo(116, -26, 96, -28); c.lineTo(70, -31); c.quadraticCurveTo(56, -34, 54, -50); c.quadraticCurveTo(0, -60, -54, -50); c.quadraticCurveTo(-56, -34, -70, -31); c.lineTo(-96, -28); c.quadraticCurveTo(-116, -26, -118, -48); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-92, -68); c.quadraticCurveTo(-60, -84, -6, -84); c.stroke(); c.restore();
  }
  function pole(c, t, cc) { c.save(); c.translate(W / 2 - 8, 200); c.rotate(-0.04 + Math.sin(t * 1.8) * 0.02); const g = c.createLinearGradient(-112, 0, -102, 0); g.addColorStop(0, '#f2f2f4'); g.addColorStop(1, '#8b8b92'); c.fillStyle = g; rr(c, -112, -92, 9, 190, 4); c.fill(); c.beginPath(); c.arc(-107.5, -94, 9, 0, 7); c.fill(); c.translate(0, -22); cloth(c, cc, t, 204, 128, 11); c.restore(); }
  const halos = {}, halo = col => halos[col] || (halos[col] = (() => { const o = document.createElement('canvas'); o.width = o.height = 130; const q = o.getContext('2d'), g = q.createRadialGradient(65, 65, 22, 65, 65, 65); g.addColorStop(0, `rgba(${col},0.55)`); g.addColorStop(1, `rgba(${col},0)`); q.fillStyle = g; q.fillRect(0, 0, 130, 130); return o; })());
  function cube(c, t, pop, inside, glow) { // ледяной куб
    const w = 300, hh = 236; c.save(); c.translate(W / 2, 222 + Math.sin(t * 2.6) * 5); c.rotate(Math.sin(t * 1.9) * 0.035); const s = 0.8 + 0.2 * back(pop / 0.4); c.scale(s, s);
    c.drawImage(halo(glow), -260, -260, 520, 520); let g;
    c.save(); rr(c, -w / 2, -hh / 2, w, hh, 40); c.clip(); g = c.createLinearGradient(0, -hh / 2, 0, hh / 2); g.addColorStop(0, '#d8f3ff'); g.addColorStop(0.35, '#64b3de'); g.addColorStop(1, '#a9dcf3'); c.fillStyle = g; c.fillRect(-w / 2, -hh / 2, w, hh); c.save(); inside(c); c.restore();
    g = c.createLinearGradient(-w / 2, -hh / 2, w / 2, hh / 2); g.addColorStop(0, 'rgba(255,255,255,0.5)'); g.addColorStop(0.32, 'rgba(255,255,255,0.06)'); g.addColorStop(0.5, 'rgba(255,255,255,0.22)'); g.addColorStop(0.6, 'rgba(255,255,255,0.04)'); g.addColorStop(1, 'rgba(255,255,255,0.3)'); c.fillStyle = g; c.fillRect(-w / 2, -hh / 2, w, hh);
    c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 2.5; c.lineJoin = 'bevel'; c.beginPath(); c.moveTo(150, -40); c.lineTo(112, -22); c.lineTo(98, 8); c.lineTo(66, 18); c.lineTo(52, 44); c.moveTo(98, 8); c.lineTo(108, 36); c.moveTo(-70, -118); c.lineTo(-62, -92); c.lineTo(-76, -74); c.stroke();
    const k = ((t + 1.2) % 2.6) / 0.8; if (k < 1) { c.transform(1, 0, -0.4, 1, 0, 0); const x = -260 + k * 520; g = c.createLinearGradient(x - 40, 0, x + 40, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(x - 40, -hh, 80, hh * 2); }
    c.restore(); rr(c, -w / 2 + 2, -hh / 2 + 2, w - 4, hh - 4, 38); c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 4; c.stroke(); c.restore();
  }
  const flake = (c, r) => { c.strokeStyle = 'rgba(7,48,79,0.75)'; c.lineWidth = r * 0.13; c.lineCap = 'round'; for (let i = 0; i < 6; i++) { c.rotate(Math.PI / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, r); c.moveTo(-r * 0.24, r * 0.86); c.lineTo(0, r * 0.6); c.lineTo(r * 0.24, r * 0.86); c.stroke(); } };
  const lock = (c, open) => { c.scale(1.12, 1.12); c.fillStyle = c.strokeStyle = '#07304f'; c.lineWidth = 15; c.lineCap = 'round'; c.beginPath(); c.arc(open * 34, -18 - open * 6, 33, Math.PI, 0); c.lineTo(33 + open * 34, 10); c.moveTo(-33 + open * 34, -18 - open * 6); c.lineTo(-33 + open * 34, open ? -4 : 10); c.stroke(); rr(c, -56, 4, 112, 82, 20); c.fill(); c.fillStyle = '#e9f9ff'; c.beginPath(); c.arc(0, 38, 11, 0, 7); c.fill(); rr(c, -5, 40, 10, 24, 5); c.fill(); };

  /* ---------- два стиля ---------- */
  const LOOK = {
    black: {
      hookY: 838, ink: '#fff', mail: ['#2c2c2e', '#fff', '#fff', '#8e8e93'],
      bg(c, w, hh) { c.fillStyle = '#000'; c.fillRect(-w, 0, w * 3, hh); },
      panel(c, w, y, hh) { c.fillStyle = '#1c1c1e'; rr(c, 0, y - 22, w, hh + 80, w > W + 4 ? 40 : 54); c.fill(); },
      pad(c, s, t) { const ABC = { 2: 'ABC', 3: 'DEF', 4: 'GHI', 5: 'JKL', 6: 'MNO', 7: 'PQRS', 8: 'TUV', 9: 'WXYZ' }, w = 340, hh = 114, g = 12, x0 = (W - w * 3 - g * 2) / 2; KEYS.forEach((k, i) => { if (!k) return; const x = x0 + (i % 3) * (w + g), y = 912 + (i / 3 | 0) * (hh + g), p = press(s, t, k); if (k === '<') return backspace(c, x + w / 2, y + hh / 2, '#fff', '#1c1c1e', p); const v = Math.round(58 + p * 66), q = ABC[k]; rr(c, x, y, w, hh, 18); c.fillStyle = `rgb(${v},${v},${v + 2})`; c.fill(); text(c, k, x + w / 2, y + (q ? 45 : 59), 54, 500, '#fff'); if (q) text(c, [...q].join('\u200a\u200a'), x + w / 2, y + 89, 21, 700, '#fff'); }); },
      btn(c, y, on, label, spin, t, p) { c.save(); c.translate(W / 2, y + 50); c.scale(1 - p * 0.03, 1 - p * 0.03); rr(c, -470, -50, 940, 100, 50); c.fillStyle = on ? '#3478f6' : '#1c1c1e'; c.fill(); if (spin) spinner(c, t); else text(c, label, 0, 2, 38, 600, on ? '#fff' : '#6c6c70'); c.restore(); },
      top(c, s, t, ava) { c.beginPath(); c.arc(90, 78, 44, 0, 7); c.fillStyle = '#1f1f22'; c.fill(); c.strokeStyle = 'rgba(255,255,255,0.13)'; c.lineWidth = 2; c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 5; c.lineCap = c.lineJoin = 'round'; c.beginPath(); if (t < s.scr + 0.15) { c.moveTo(76, 64); c.lineTo(104, 92); c.moveTo(104, 64); c.lineTo(76, 92); } else { c.moveTo(97, 61); c.lineTo(80, 78); c.lineTo(97, 95); } c.stroke(); ava(c, W - 90, 78, 44); c.beginPath(); c.arc(W - 90, 78, 45, 0, 7); c.strokeStyle = 'rgba(255,255,255,0.28)'; c.lineWidth = 3; c.stroke(); },
      first(c, s, t, nick) {
        const q = typed(s, t), LN = 'rgba(255,255,255,0.13)', line = y => { c.fillStyle = LN; c.fillRect(70, y, W - 140, 2); };
        phone(c, t, q.last ? cl(1 - (t - q.last) / 0.2) : 0); text(c, 'Номер', W / 2, 354, 66, 700, '#fff'); text(c, 'Введи свой номер', W / 2, 416, 36, 500, '#fff');
        const s1 = 'или ', s2 = 'возьми у ' + nick + ' ›'; c.font = `500 36px ${FONT}`; const w1 = c.measureText(s1).width, w2 = c.measureText(s2).width, x0 = W / 2 - (w1 + w2) / 2; text(c, s1, x0, 462, 36, 500, '#fff', 'left'); text(c, s2, x0 + w1, 462, 36, 500, '#4b8df8', 'left');
        line(502); if (q.f) { const p = 0.7 + 0.3 * back((t - q.since) / 0.3); c.save(); c.translate(116, 547); c.scale(p, p); rr(c, -28, -20, 56, 40, 8); c.clip(); c.drawImage(flat(q.f.code, 112, 80), -28, -20, 56, 40); c.restore(); text(c, q.f.name, 164, 549, 42, 500, '#4b8df8', 'left', 780); } else text(c, 'Страна', 88, 549, 42, 500, '#4b8df8', 'left');
        c.strokeStyle = '#5a5a5f'; c.lineWidth = 4; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(972, 535); c.lineTo(985, 548); c.lineTo(972, 561); c.stroke(); line(592); c.fillStyle = LN; c.fillRect(258, 594, 2, 86); line(680);
        const w = text(c, '+' + q.code, 88, 638, 48, 500, '#fff', 'left'); let cx = 88 + w + 4; if (q.f === s.f) { const n = shaped(s, q.num), r = text(c, n, 296, 638, 48, 500, '#fff', 'left'); text(c, s.shape.slice(n.length).replace(/\d/g, '0'), 296 + r, 638, 48, 500, '#4a4a4e', 'left'); if (q.num) cx = 296 + r + 2; } else text(c, 'Номер телефона', 296, 638, 44, 500, '#4a4a4e', 'left');
        if ((t - q.last) % 1 < 0.55) { c.fillStyle = '#3478f6'; c.fillRect(cx, 612, 4, 52); } this.btn(c, 702, q.ready, 'Продолжить', 0, t, cl(1 - Math.abs(t - s.sheet + 0.08) / 0.12));
      },
      sheet(c, s, t, full) { rr(c, 32, 800, 1016, 600, 70); c.fillStyle = '#1c1c1e'; c.fill(); c.strokeStyle = 'rgba(255,255,255,0.09)'; c.lineWidth = 2; c.stroke(); text(c, full, W / 2, 924, 88, 800, '#fff', 'center', 900); text(c, 'Всё верно?', W / 2, 1024, 40, 500, '#fff'); text(c, 'Изменить', W / 2, 1132, 40, 500, '#4b8df8'); this.btn(c, 1240, 1, 'Продолжить', t > s.yes + 0.1, t, cl(1 - Math.abs(t - s.yes) / 0.12)); },
      second(c, s, t, nick, full) {
        const q = codeState(s, t), gap = Math.min(150, 900 / s.n); pole(c, t, s.f.code); text(c, 'Введи код', W / 2, 354, 66, 700, '#fff'); text(c, 'Код для номера', W / 2, 416, 36, 500, '#fff'); text(c, full, W / 2, 462, 36, 700, '#fff', 'center', 900);
        for (let i = 0; i < s.n; i++) { const x = W / 2 + (i - (s.n - 1) / 2) * gap + q.sh, has = q.q && i < q.n, cur = !q.bad && !q.ok && i === (q.gone || !q.q ? 0 : q.n), p = has ? out((t - q.q.at - i * q.q.step) / 0.16) : 0, go = q.gone ? out((q.a - HOLD) / 0.2) : 0; rr(c, x - 57, 510, 114, 136, 30); c.lineWidth = 4; c.strokeStyle = q.ok ? '#34c759' : q.bad ? '#ff453a' : cur ? '#3478f6' : '#2f2f33'; c.stroke(); if (has && go < 1) { c.save(); c.globalAlpha *= p * (1 - go); c.translate(x, 581 + (1 - p) * 34 + go * 34); c.scale(0.6 + 0.4 * p, 0.6 + 0.4 * p); text(c, q.q.d[i], 0, 0, 62, 600, '#fff'); c.restore(); } }
        if (q.bad) text(c, 'Неверный код', W / 2, 676, 34, 500, '#ff453a'); if (q.ok) text(c, 'Код подошёл', W / 2, 676, 34, 600, '#34c759'); rr(c, 70, 702, 940, 100, 50); c.fillStyle = '#25344a'; c.fill(); text(c, 'Код пришлёт ' + nick, W / 2, 754, 38, 600, '#fff', 'center', 820);
      },
    },
    ice: {
      hookY: 836, ink: '#fff', mail: ['#eef9ff', '#07304f', '#1b7fc4', '#6d93ad'],
      bg(c, w, hh) { let g = c.createLinearGradient(0, 0, 0, hh); g.addColorStop(0, '#05070b'); g.addColorStop(1, '#0f1824'); c.fillStyle = g; c.fillRect(0, 0, w, hh); g = c.createRadialGradient(w / 2, hh * 0.18, 20, w / 2, hh * 0.18, 620); g.addColorStop(0, 'rgba(70,160,220,0.34)'); g.addColorStop(1, 'rgba(70,160,220,0)'); c.fillStyle = g; c.fillRect(0, 0, w, hh); },
      panel() { },
      pad(c, s, t) { const w = 316, hh = 112, g = 16, x0 = (W - w * 3 - g * 2) / 2; KEYS.forEach((k, i) => { if (!k) return; const x = x0 + (i % 3) * (w + g), y = 902 + (i / 3 | 0) * (hh + g), p = press(s, t, k); c.save(); c.translate(x + w / 2, y + hh / 2); c.scale(1 - p * 0.05, 1 - p * 0.05); if (k === '<') backspace(c, 0, 0, '#d7efff', '#07304f', p); else { rr(c, -w / 2, -hh / 2, w, hh, 34); c.fillStyle = `rgba(${150 + p * 20},${200 + p * 20},255,${0.12 + p * 0.5})`; c.fill(); c.strokeStyle = `rgba(190,230,255,${0.16 + p * 0.6})`; c.lineWidth = 2; c.stroke(); text(c, k, 0, 2, 54, 600, '#fff'); } c.restore(); }); },
      btn(c, y, on, label, spin, t, p) { c.save(); c.translate(W / 2, y + 52); c.scale(1 - p * 0.03, 1 - p * 0.03); rr(c, -456, -52, 912, 104, 52); if (on) { const g = c.createLinearGradient(-456, 0, 456, 0); g.addColorStop(0, '#2f9be8'); g.addColorStop(1, '#6fd0ff'); c.fillStyle = g; } else c.fillStyle = 'rgba(255,255,255,0.08)'; c.fill(); if (spin) spinner(c, t); else text(c, label, 0, 2, 40, 700, on ? '#04263f' : 'rgba(255,255,255,0.35)'); c.restore(); },
      top(c, s, t, ava, nick) { c.font = `700 34px ${FONT}`; const w = Math.min(560, c.measureText(nick).width), x = W / 2 - (w + 92) / 2; rr(c, x, 28, w + 92, 60, 30); c.fillStyle = 'rgba(255,255,255,0.1)'; c.fill(); ava(c, x + 32, 58, 24); text(c, nick, x + 66, 59, 34, 700, '#fff', 'left', 560); },
      first(c, s, t) {
        const q = typed(s, t); cube(c, t, t - q.since, k => { if (q.f) cloth(k, q.f.code, t, 232, 150, 9); else { k.rotate(t * 0.8); flake(k, 74); } }, '90,190,250'); text(c, q.f ? q.f.name : 'Выбери страну', W / 2, 410, 70, 800, '#fff', 'center', 900); text(c, 'введи код страны и номер', W / 2, 474, 34, 500, '#8fb6d2');
        rr(c, 84, 524, 912, 116, 34); c.fillStyle = 'rgba(150,205,255,0.1)'; c.fill(); c.strokeStyle = q.ready ? '#6fd0ff' : 'rgba(170,220,255,0.35)'; c.lineWidth = 3; c.stroke(); const w = text(c, '+' + q.code, 124, 584, 54, 800, '#fff', 'left'); c.fillStyle = 'rgba(170,220,255,0.3)'; c.fillRect(290, 550, 3, 64); let cx = 124 + w + 7;
        if (q.num) cx = 322 + text(c, shaped(s, q.num), 322, 584, 54, 700, '#fff', 'left') + 7; else text(c, q.f === s.f ? s.shape.replace(/\d/g, '0') : 'номер', 322, 584, 54, 600, 'rgba(255,255,255,0.2)', 'left');
        if ((t - q.last) % 1 < 0.55) { c.fillStyle = '#6fd0ff'; rr(c, cx, 553, 5, 60, 3); c.fill(); } this.btn(c, 670, q.ready, 'Забрать номер', 0, t, cl(1 - Math.abs(t - s.sheet + 0.08) / 0.12));
      },
      sheet(c, s, t, full) { rr(c, 40, 830, 1000, 560, 60); c.fillStyle = '#122131'; c.fill(); c.strokeStyle = 'rgba(170,220,255,0.3)'; c.lineWidth = 3; c.stroke(); text(c, full, W / 2, 950, 88, 800, '#fff', 'center', 880); text(c, 'твой номер?', W / 2, 1040, 40, 500, '#8fb6d2'); this.btn(c, 1110, 1, 'Да, это он', t > s.yes + 0.1, t, cl(1 - Math.abs(t - s.yes) / 0.12)); text(c, 'исправить', W / 2, 1290, 38, 600, '#6fc4f7'); },
      second(c, s, t, nick, full) {
        const q = codeState(s, t), gap = Math.min(172, 940 / s.n), bw = Math.min(140, gap - 18); cube(c, t, q.ok ? q.a : t - s.scr, k => lock(k, q.ok ? back(q.a / 0.3) : 0), q.ok ? '90,240,170' : q.bad ? '255,80,100' : '90,190,250');
        text(c, q.ok ? 'Подошёл!' : q.bad ? 'Не тот код' : 'Введи код', W / 2, 410, 70, 800, q.ok ? '#7df0b5' : q.bad ? '#ff7d8e' : '#fff'); text(c, 'для номера ' + full, W / 2, 474, 34, 500, '#8fb6d2', 'center', 900);
        for (let i = 0; i < s.n; i++) { const x = W / 2 + (i - (s.n - 1) / 2) * gap + q.sh, has = q.q && i < q.n && !q.gone, cur = !q.bad && !q.ok && i === (q.gone || !q.q ? 0 : q.n), p = has ? back((t - q.q.at - i * q.q.step) / 0.2) : 0, y = 636 - (q.ok ? Math.sin(cl((q.a - i * 0.06) / 0.3) * Math.PI) * 18 : 0); rr(c, x - bw / 2, y - 82, bw, 164, 36); c.fillStyle = q.ok ? 'rgba(90,240,170,0.16)' : q.bad ? 'rgba(255,80,100,0.14)' : 'rgba(150,205,255,0.1)'; c.fill(); c.lineWidth = cur ? 5 : 3; c.strokeStyle = q.ok ? '#7df0b5' : q.bad ? '#ff6b7f' : cur ? '#6fd0ff' : 'rgba(170,220,255,0.3)'; c.stroke(); if (has) { c.save(); c.translate(x, y + 3); c.scale(p, p); text(c, q.q.d[i], 0, 0, 84, 800, q.ok ? '#c9ffe4' : q.bad ? '#ffb3bd' : '#fff'); c.restore(); } else if (cur && t % 1 < 0.55) { c.fillStyle = '#6fd0ff'; rr(c, x - 2.5, y - 34, 5, 68, 3); c.fill(); } }
      },
    },
  };

  /* S — экран на холсте, a — секунды с начала сцены, o: ник, рисовальщик аватара, снег, держать ли последний кадр */
  function draw(c, S, it, a, o) {
    const s = script(it), t = o.hold ? Math.min(a * speed(it), s.ok + 0.7) : a * speed(it), L = LOOK[it.style] || LOOK.black, k = Math.min(S.w / W, S.h / H0), w = S.w / k, hh = S.h / k, dx = (w - W) / 2, extra = hh - H0, dy = extra * 0.45, full = '+' + s.dial + ' ' + s.shape, hook = (it.hook || '').trim();
    c.save(); c.beginPath(); c.rect(S.x, S.y, S.w, S.h); c.clip(); c.translate(S.x, S.y); c.scale(k, k); c.drawImage(layer('loginbg', [it.style === 'ice' ? 'i' : 'b', Math.ceil(S.w), Math.ceil(S.h)].join('|'), Math.ceil(S.w), Math.ceil(S.h), q => { q.scale(k, k); L.bg(q, w, hh); }), 0, 0, w, hh);
    const g = out((t - s.scr) / 0.4), part = (shift, body) => { c.save(); c.translate(shift, 0); c.save(); c.translate(0, extra); L.panel(c, w, 912, 550); c.translate(dx, 0); L.pad(c, s, t); c.restore(); c.translate(dx, dy); body(); if (hook) text(c, hook, W / 2, L.hookY, 50, 600, L.ink, 'center', 960); c.restore(); };
    if (t < s.scr + 0.4) part(-w * g, () => L.first(c, s, t, o.nick)); if (t >= s.scr) part(w * (1 - g), () => L.second(c, s, t, o.nick, full));
    c.save(); c.translate(dx, Math.min(dy, extra * 0.45)); L.top(c, s, t, o.ava, o.nick); c.restore();
    if (t >= s.sheet && t < s.scr + 0.4) { const q = out((t - s.sheet) / 0.38); c.save(); c.globalAlpha = 1 - g; c.fillStyle = `rgba(0,2,6,${0.62 * q})`; c.fillRect(0, 0, w, hh); c.translate(dx, extra + (1 - q) * 760 + g * 720); L.sheet(c, s, t, full); c.restore(); }
    if (it.style === 'ice' && o.snow) o.snow(c, w, hh);
    if (t >= s.ban && t < s.hide + 0.4) { const M = L.mail, y = -190 + 214 * back((t - s.ban) / 0.45) - 260 * out((t - s.hide) / 0.35), msg = ((it.text || '').trim() || 'лови свой код:') + ' '; c.save(); c.translate(dx, 0); c.fillStyle = 'rgba(0,0,0,0.28)'; rr(c, 22, y + 8, 1036, 174, 58); c.fill(); c.fillStyle = M[0]; rr(c, 28, y, 1024, 168, 54); c.fill(); o.ava(c, 122, y + 84, 56); text(c, o.nick, 208, y + 56, 40, 700, M[1], 'left', 620); const q = text(c, msg, 208, y + 112, 40, 400, M[1], 'left', 600); text(c, s.code, 208 + q, y + 112, 44, 700, M[2], 'left'); text(c, 'сейчас', 1000, y + 56, 30, 400, M[3], 'right'); c.restore(); }
    c.restore();
  }
  return { STYLES, SAMPLE, len, cues, draw };
};
