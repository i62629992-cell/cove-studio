/* Дополнительные дизайны NFT-номеров. h — помощники из render.js.
   Тяжёлое рисуем один раз: fill/over кэширует render.js, остальное — part() ниже.
   Всё движение — чистая функция age и t: экспорт идёт по кадрам. */
window.NUMFX = h => {
  const { clamp, ease, back, rnd, font, rr, txt, songLine, bands, tone, hexA, hash } = h, PI = Math.PI, TAU = PI * 2;
  const flag = (c, cc, x, y, w, hh) => window.FLAGS.draw(c, cc, x, y, w, hh);

  /* ---------- общее ---------- */
  // кусочек дизайна в offscreen-холсте; разрешение берём из текущего масштаба (с шагом √2), поэтому чётко и в превью, и в экспорте
  function part(c, slot, key, x, y, w, hh, paint) {
    const m = c.getTransform(), s = clamp(Math.hypot(m.a, m.b) || 1, 0.7, 8), q = Math.pow(2, Math.ceil(Math.log2(s) * 2 - 0.02) / 2);
    const cv = h.layer('nx-' + slot, key + '|' + q.toFixed(2), Math.ceil(w * q), Math.ceil(hh * q), k => { k.scale(q, q); k.translate(-x, -y); paint(k); });
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(cv, x, y, cv.width / q, cv.height / q);
  }
  // краска для печати по светлой бумаге: темнее, пока не читается
  const speck = (c, r, n, x, y, w, hh, col, s0, s1, a0, a1) => { c.fillStyle = col; for (let i = 0; i < n; i++) { c.globalAlpha = a0 + r() * (a1 - a0); const s = s0 + r() * (s1 - s0); c.fillRect(x + r() * w, y + r() * hh, s, s); } c.globalAlpha = 1; };
  const line2 = (c, pts) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); };
  const polyR = (c, pts, r) => { c.beginPath(); const n = pts.length, m0 = [(pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2]; c.moveTo(m0[0], m0[1]); pts.forEach((p, i) => { const q = pts[(i + 1) % n]; c.arcTo(p[0], p[1], q[0], q[1], r); }); c.closePath(); };

  /* ---------- Лёд: флаг, вмёрзший в глыбу ---------- */
  const IC = { w: 254, h: 286 }, NAVY = '#07304f';
  const FRONT = [[7, 34], [128, 29], [247, 33], [250, 150], [244, 272], [130, 277], [12, 273], [4, 160]], LID = [[7, 34], [30, 10], [128, 6], [228, 9], [247, 33], [128, 29]], ALL = [[7, 34], [30, 10], [128, 6], [228, 9], [247, 33], [250, 150], [244, 272], [130, 277], [12, 273], [4, 160]];
  const CRACK = [[250, 62], [226, 74], [214, 92], [192, 98], [181, 118], [158, 126], [150, 141], [128, 147]];
  const feather = (c, R, x, y, a, l, d) => { // морозный узор: веточка с ответвлениями
    c.beginPath(); c.moveTo(x, y); const ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l; c.lineTo(ex, ey); c.stroke(); if (d <= 0) return; const n = Math.max(3, Math.floor(l / 4.2)); for (let i = 1; i < n; i++) { const k = i / n, q = l * 0.42 * (1 - k * 0.75) * (0.8 + R() * 0.4); for (const s of [-1, 1]) feather(c, R, x + Math.cos(a) * l * k, y + Math.sin(a) * l * k, a + s * 0.95, q, d - 1); }
  };
  const ice = {
    w: IC.w, h: IC.h, bare: 1, noShine: 1, line: 1, flag: [126, 98, 158], stars: [[30, 22], [236, 128]],
    fill(c) {
      const sc = c.getTransform().a, R = rnd(6061);
      c.save(); c.shadowColor = 'rgba(4,30,60,0.42)'; c.shadowBlur = 20 * sc; c.shadowOffsetY = 8 * sc; polyR(c, ALL, 9); c.fillStyle = '#7fc3e6'; c.fill(); c.restore();
      c.save(); polyR(c, FRONT, 8); c.clip(); const g = c.createLinearGradient(0, 28, 0, 278); g.addColorStop(0, '#bfe9fb'); g.addColorStop(0.3, '#6fbce4'); g.addColorStop(0.58, '#79c2e6'); g.addColorStop(0.72, '#c9ecfa'); g.addColorStop(1, '#e9f9ff'); c.fillStyle = g; c.fillRect(0, 0, 254, 286);
      const q = c.createRadialGradient(126, 98, 20, 126, 104, 128); q.addColorStop(0, 'rgba(18,96,158,0.7)'); q.addColorStop(0.6, 'rgba(30,120,180,0.4)'); q.addColorStop(1, 'rgba(60,150,205,0)'); c.fillStyle = q; c.fillRect(0, 26, 254, 170);
      for (let i = 0; i < 14; i++) { const x = R() * 254, y = 30 + R() * 130, s = 24 + R() * 50; c.fillStyle = `rgba(${R() < 0.5 ? '255,255,255' : '12,82,140'},${0.05 + R() * 0.07})`; c.beginPath(); c.moveTo(x, y); c.lineTo(x + s, y + (R() - 0.5) * s); c.lineTo(x + (R() - 0.3) * s, y + s * (0.5 + R() * 0.6)); c.fill(); }
      c.restore();
    },
    art(c, o) { // флаг застыл на взмахе; за трещиной картинка преломляется
      part(c, 'icef', o.cc, -118, -66, 236, 132, k => {
        const cv = document.createElement('canvas'), m = k.getTransform().a; cv.width = Math.ceil(236 * m); cv.height = Math.ceil(132 * m); const q = cv.getContext('2d'); q.scale(m, m); q.translate(118, 66); h.cloth(q, o.cc, 0, 0, 158, 1.15);
        k.drawImage(cv, -118, -66, 236, 132);
        k.save(); k.beginPath(); CRACK.forEach((p, i) => i ? k.lineTo(p[0] - 126, p[1] - 98) : k.moveTo(p[0] - 126, p[1] - 98)); k.lineTo(118, 66); k.lineTo(118, -30); k.closePath(); k.clip(); k.clearRect(-118, -66, 236, 132); k.drawImage(cv, -118 + 5, -66 + 5.5, 236, 132); k.fillStyle = 'rgba(190,232,255,0.2)'; k.globalCompositeOperation = 'source-atop'; k.fillRect(-118, -66, 236, 132); k.restore();
        cv.width = cv.height = 0;
      });
    },
    over(c) {
      const R = rnd(20240); c.save(); polyR(c, FRONT, 8); c.clip();
      const g = c.createLinearGradient(0, 28, 254, 160); g.addColorStop(0, 'rgba(225,247,255,0.34)'); g.addColorStop(0.34, 'rgba(180,228,250,0.10)'); g.addColorStop(0.5, 'rgba(255,255,255,0.20)'); g.addColorStop(0.62, 'rgba(160,220,248,0.08)'); g.addColorStop(1, 'rgba(210,242,255,0.26)'); c.fillStyle = g; c.fillRect(0, 26, 254, 150);
      // широкие косые отсветы
      for (const [x, w, a] of [[34, 20, 0.2], [62, 7, 0.16], [168, 11, 0.12]]) { c.fillStyle = `rgba(255,255,255,${a})`; c.beginPath(); c.moveTo(x + 52, 28); c.lineTo(x + w + 52, 28); c.lineTo(x + w - 10, 168); c.lineTo(x - 10, 168); c.fill(); }
      // пузырьки воздуха цепочками
      for (let i = 0; i < 8; i++) { const x = i === 7 ? 92 : i % 2 ? 214 + R() * 24 : 16 + R() * 26; let y = 150 - R() * 30; for (let j = 0; j < 7; j++) { const s = 0.5 + R() * 1.5; y -= 5 + R() * 9; c.fillStyle = 'rgba(255,255,255,0.5)'; c.beginPath(); c.ellipse(x + (R() - 0.5) * 3, y, s * 0.75, s * 1.25, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(10,70,120,0.25)'; c.lineWidth = 0.3; c.stroke(); } }
      // трещины: плоскость скола + светлая и тёмная кромка
      const crack = (p, d) => { c.fillStyle = 'rgba(255,255,255,0.2)'; c.beginPath(); p.forEach((q, i) => i ? c.lineTo(...q) : c.moveTo(...q)); for (let i = p.length - 1; i >= 0; i--) c.lineTo(p[i][0] + d[0] * (1 - i / p.length), p[i][1] + d[1] * (1 - i / p.length)); c.fill(); c.lineJoin = 'bevel'; c.lineWidth = 1; c.strokeStyle = 'rgba(8,60,105,0.35)'; line2(c, p.map(q => [q[0] + 0.9, q[1] + 1])); c.stroke(); c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineCap = 'round'; for (let i = 1; i < p.length; i++) { c.lineWidth = 1.7 * (1 - i / p.length) + 0.45; line2(c, [p[i - 1], p[i]]); c.stroke(); } };
      crack(CRACK, [-6, 20]); crack([[214, 92], [218, 112], [208, 128], [211, 143]], [7, 3]); crack([[181, 118], [170, 104], [172, 92]], [-5, 1]); crack([[4, 118], [20, 124], [30, 138], [48, 142], [56, 153]], [2, -13]); crack([[92, 29], [97, 41], [90, 50], [94, 60]], [9, 0]);
      // иней снизу — светлое поле под надписи
      const f = c.createLinearGradient(0, 138, 0, 184); f.addColorStop(0, 'rgba(240,251,255,0)'); f.addColorStop(1, 'rgba(240,251,255,0.9)'); c.fillStyle = f; c.fillRect(0, 138, 254, 150);
      for (let i = 0; i < 2300; i++) { const k = R(), y = 278 - k * k * 150, a = clamp((y - 128) / 60, 0, 1); c.fillStyle = `rgba(255,255,255,${(0.75 * a * R()).toFixed(2)})`; const s = 0.4 + R() * 1.3; c.fillRect(R() * 254, y, s, s); }
      c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,0.72)'; c.lineWidth = 0.65;
      for (const [x, y, a, l] of [[5, 40, 0.55, 40], [5, 40, 1.15, 34], [8, 36, 0.12, 34], [248, 40, 2.75, 30], [248, 38, 2.2, 24]]) feather(c, R, x, y, a, l, 2);
      // светлая толща по краям
      polyR(c, FRONT, 8); for (const [w, a] of [[26, 0.06], [17, 0.09], [10, 0.13], [5, 0.24], [2.4, 0.65]]) { c.lineWidth = w; c.strokeStyle = `rgba(255,255,255,${a})`; c.stroke(); } c.restore();
      // верхняя грань
      c.save(); polyR(c, ALL, 9); c.clip(); line2(c, LID); c.closePath(); const l = c.createLinearGradient(0, 6, 0, 34); l.addColorStop(0, '#ffffff'); l.addColorStop(0.5, '#d5f2fd'); l.addColorStop(1, '#a5dcf4'); c.fillStyle = l; c.fill(); speck(c, R, 320, 8, 6, 238, 26, '#fff', 0.5, 1.6, 0.3, 0.95);
      c.fillStyle = 'rgba(40,130,185,0.2)'; c.beginPath(); c.moveTo(60, 30); c.lineTo(84, 9); c.lineTo(120, 8); c.lineTo(100, 29); c.fill(); c.beginPath(); c.moveTo(176, 30); c.lineTo(170, 9); c.lineTo(184, 9); c.lineTo(196, 31); c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = 2; line2(c, [[7, 34], [128, 29.5], [247, 33]]); c.stroke(); c.restore();
      polyR(c, ALL, 9); c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 1.3; c.stroke();
    },
    text(c, o) {
      const cut = (s, y, px, wt, mw) => { txt(c, s, 127, y + 1.1, mw, px, wt, 'rgba(255,255,255,0.95)'); txt(c, s, 127, y, mw, px, wt, NAVY); };
      cut(o.code, 181, 40, 900, 210); cut(o.name, 212, 19.5, 800, 218); if (o.num) txt(c, o.num, 127, 20, 80, 11.5, 800, '#0d4a75');
      if (o.line) songLine(c, o.line, 127, 244, 216, 14.5, NAVY); else { c.strokeStyle = 'rgba(7,48,79,0.75)'; c.lineWidth = 1.3; c.lineCap = 'round'; c.save(); c.translate(127, 243); for (let i = 0; i < 6; i++) { c.rotate(PI / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 9); c.moveTo(-2.6, 7.4); c.lineTo(0, 5); c.lineTo(2.6, 7.4); c.stroke(); } c.restore(); c.beginPath(); c.moveTo(66, 243); c.lineTo(110, 243); c.moveTo(144, 243); c.lineTo(188, 243); c.stroke(); }
    },
  };

  /* ---------- движения льда: a — секунды с появления. pre — до карточки (сдвиг), top — поверх неё, post — уже на месте ---------- */
  const out = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3), turn = (c, x, y, a, sx, sy) => { c.translate(x, y); c.rotate(a); c.scale(sx || 1, sy || 1); c.translate(-x, -y); };
  const chips = (c, seed, n, a, len, at) => { // осколки: вылетают из точки и падают
    if (a < 0 || a > len) return; const r = rnd(seed); c.save();
    for (let i = 0; i < n; i++) { const [x0, y0, dir] = at(r, i), v = 60 + r() * 170, w = dir + (r() - 0.5) * 1.1, s = 1.6 + r() * 4.4, x = x0 + Math.cos(w) * v * a, y = y0 + Math.sin(w) * v * a + 330 * a * a; c.save(); c.globalAlpha = clamp((1 - a / len) * 2, 0, 1); c.translate(x, y); c.rotate(r() * 6 + a * (r() - 0.5) * 22); c.fillStyle = r() < 0.45 ? '#ffffff' : r() < 0.5 ? '#bfe9fb' : '#86cdf0'; c.beginPath(); c.moveTo(-s, s * 0.5); c.lineTo(-s * 0.1, -s); c.lineTo(s, s * 0.35); c.closePath(); c.fill(); c.restore(); } c.restore();
  };
  const mist = (c, x, y, rad, al) => { const g = c.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, `rgba(226,246,255,${al})`); g.addColorStop(1, 'rgba(226,246,255,0)'); c.fillStyle = g; c.fillRect(x - rad, y - rad, rad * 2, rad * 2); };
  const gleam = (c, k, al) => { if (k <= 0 || k >= 1) return; const x = -90 + k * 420; c.save(); polyR(c, ALL, 9); c.clip(); c.globalAlpha *= al * Math.sin(k * PI); c.transform(1, 0, -0.42, 1, 60, 0); const g = c.createLinearGradient(x - 34, 0, x + 34, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(x - 34, -10, 68, 310); c.restore(); };
  const edge = (r, i) => { const s = i % 3; return s === 0 ? [8, 60 + r() * 190, PI] : s === 1 ? [246, 60 + r() * 190, 0] : [20 + r() * 210, 12, -PI / 2]; };
  ice.moves = {
    shake: { name: 'Тряска', len: 1.05, pre(c, a) { const k = clamp(1 - a / 0.55, 0, 1); c.translate(Math.sin(a * 74) * 5.5 * k, Math.sin(a * 61 + 1) * 2.2 * k); turn(c, 127, 278, Math.sin(a * 58) * 0.055 * k); const p = a > 0.5 ? Math.sin(clamp((a - 0.5) / 0.22, 0, 1) * PI) * 0.05 : 0; turn(c, 127, 160, 0, 1 + p, 1 + p); },
      top(c, a) { const k = 1 - out((a - 0.46) / 0.16); if (k > 0) { c.save(); polyR(c, ALL, 9); c.clip(); c.fillStyle = `rgba(232,248,255,${0.88 * k})`; c.fillRect(0, 0, 254, 286); c.restore(); } gleam(c, (a - 0.52) / 0.5, 0.9); }, post(c, a) { chips(c, 11, 10, a - 0.05, 0.6, edge); chips(c, 12, 26, a - 0.5, 0.55, edge); } },
    drop: { name: 'Падение', len: 0.95, pre(c, a) { const T = 0.3; if (a < T) { const k = clamp((a - 0.13) / (T - 0.13), 0, 1); if (a < 0.13) { c.globalAlpha = 0; return; } c.globalAlpha *= clamp((a - 0.13) / 0.05, 0, 1); c.translate(0, -125 * (1 - k * k)); turn(c, 127, 140, -0.1 * (1 - k)); return; } const b = a - T, hop = b < 0.2 ? Math.sin(b / 0.2 * PI) * 15 : b < 0.31 ? Math.sin((b - 0.2) / 0.11 * PI) * 4 : 0, sq = b < 0.07 ? Math.sin(b / 0.07 * PI) * 0.075 : 0; c.translate(0, -hop); turn(c, 127, 278, Math.sin(clamp(b / 0.2, 0, 1) * PI) * 0.025, 1 + sq * 0.7, 1 - sq); },
      post(c, a) { const b = a - 0.3; if (b < 0) return; const k = clamp(b / 0.6, 0, 1); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) mist(c, 127 + s * (70 + i * 26 + out(k) * 66), 272 - i * 5 - k * 12, 20 + k * 26, 0.5 * (1 - k)); chips(c, 21, 26, b, 0.7, (r, i) => [30 + r() * 194, 272, i % 2 ? -0.7 : -PI + 0.7]); } },
    slide: { name: 'Скольжение', len: 0.9, pre(c, a) { const k = clamp(a / 0.34, 0, 1), q = 1 - Math.pow(1 - k, 2.2), b = a - 0.34; c.translate(-330 * (1 - q) + (b > 0 ? Math.sin(b * 17) * 9 * Math.exp(-b * 7) : 0), 0); turn(c, 127, 278, b > 0 ? Math.sin(b * 17 + 0.6) * 0.05 * Math.exp(-b * 7) : -0.05 * k); },
      top(c, a) { gleam(c, (a - 0.36) / 0.5, 0.9); }, post(c, a) { const k = clamp(a / 0.34, 0, 1), f = 1 - clamp((a - 0.25) / 0.5, 0, 1); for (let i = 0; i < 7; i++) mist(c, 10 + (i / 6) * 200 * k - (1 - k) * 150, 276, 15 + i * 2, 0.42 * f); chips(c, 31, 18, a - 0.3, 0.55, r => [225 + r() * 20, 250 + r() * 24, -0.6]); } },
    freeze: { name: 'Заморозка', len: 1.0, pre(c, a, t, o) { const k = out((a - 0.12) / 0.52), y = 292 - k * 300; if (k < 1) { c.save(); c.translate(126, 98); c.globalAlpha *= 1; h.cloth(c, o.cc, 0, 0, 158, t); c.restore(); } c.beginPath(); c.moveTo(-40, 330); for (let i = 0; i <= 16; i++) c.lineTo(-40 + i * 21, y + (i % 2 ? -13 : 5) * (0.5 + ((i * 37) % 10) / 12)); c.lineTo(296, 330); c.closePath(); c.clip(); },
      post(c, a) { const k = out((a - 0.12) / 0.52), y = 292 - k * 300; if (k > 0 && k < 1) { const f = 1 - k * 0.5; for (let i = 0; i < 7; i++) mist(c, 14 + i * 38, y, 26, 0.6 * f); chips(c, 41, 16, a - 0.12, 0.6, (r, i) => [r() * 254, 260 - i * 14, -PI / 2]); } gleam(c, (a - 0.6) / 0.4, 1); } },
    live: { name: 'Живой лёд', loop: 1, pre(c, a, t) { const k = a < 0.35 ? h.back(a / 0.35) : 1; turn(c, 127, 160, Math.sin(a * 2.1) * 0.022, 0.86 + 0.14 * k, 0.86 + 0.14 * k); c.translate(0, Math.sin(a * 2.9) * -3); },
      top(c, a) { gleam(c, ((a + 1.55) % 1.9) / 0.75, 0.85); }, post(c, a) { const r = rnd(51), f = clamp(a / 0.5, 0, 1); for (let i = 0; i < 9; i++) { const v = (r() + a * (0.22 + r() * 0.16)) % 1, x = 14 + r() * 226 + Math.sin(a * 1.3 + i) * 8; mist(c, x, 284 - v * 46, 13 + v * 20, 0.34 * f * Math.sin(v * PI)); } for (let i = 0; i < 12; i++) { const v = (r() + a * (0.3 + r() * 0.2)) % 1, x = 6 + r() * 242 + Math.sin(a * 2 + i) * 5; c.globalAlpha = f * Math.sin(v * PI); c.fillStyle = '#fff'; h.sparkle(c, x, 20 + v * 262, 2.2 + r() * 2.6); } c.globalAlpha = 1; } },
  };

  return { designs: { ice }, names: { ice: 'Лёд' } };
};
