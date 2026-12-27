/* © 2026 Cove (@covesms). Все права защищены: код и дизайн студии нельзя копировать без разрешения автора. All rights reserved, see LICENSE. */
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
  let liveC = null;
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
    art(c, o, a, t) { // флаг застыл на взмахе; за трещиной картинка преломляется
      if (o.move === 'live') { // «Живой лёд»: флаг внутри глыбы продолжает развеваться
        const m = c.getTransform(), k = Math.hypot(m.a, m.b), W = Math.ceil(236 * k), H = Math.ceil(132 * k); liveC = h.fitCanvas(liveC, W, H); const q = liveC.getContext('2d'); q.setTransform(k, 0, 0, k, 118 * k, 66 * k); h.cloth(q, o.cc, 0, 0, 158, t); q.setTransform(1, 0, 0, 1, 0, 0);
        const cr = () => { c.beginPath(); CRACK.forEach((p, i) => i ? c.lineTo(p[0] - 126, p[1] - 98) : c.moveTo(p[0] - 126, p[1] - 98)); c.lineTo(118, 66); };
        c.save(); cr(); c.lineTo(-118, 66); c.lineTo(-118, -66); c.lineTo(118, -66); c.lineTo(118, -30); c.closePath(); c.clip(); c.drawImage(liveC, -118, -66, 236, 132); c.restore();
        c.save(); cr(); c.lineTo(118, -30); c.closePath(); c.clip(); c.drawImage(liveC, -113, -60.5, 236, 132); c.restore(); return;
      }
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
      if (o.line) songLine(c, o.line, 127, 244, 216, 14.5, NAVY, 3); else { c.strokeStyle = 'rgba(7,48,79,0.75)'; c.lineWidth = 1.3; c.lineCap = 'round'; c.save(); c.translate(127, 243); for (let i = 0; i < 6; i++) { c.rotate(PI / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 9); c.moveTo(-2.6, 7.4); c.lineTo(0, 5); c.lineTo(2.6, 7.4); c.stroke(); } c.restore(); c.beginPath(); c.moveTo(66, 243); c.lineTo(110, 243); c.moveTo(144, 243); c.lineTo(188, 243); c.stroke(); }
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
    live: { name: 'Живой лёд', loop: 1, pre(c, a, t) { const k = a < 0.35 ? h.back(a / 0.35) : 1; turn(c, 127, 160, Math.sin(a * 2.4) * 0.036, 0.86 + 0.14 * k, 0.86 + 0.14 * k); c.translate(0, Math.sin(a * 2.9) * -4.5); },
      top(c, a) { const k = ((a + 1.55) % 1.9) / 0.75; for (const [y, hh, al] of [[-20, 184, 0.85], [164, 200, 0.2]]) { c.save(); c.beginPath(); c.rect(-40, y, 340, hh); c.clip(); gleam(c, k, al); c.restore(); } } /* по надписям блик идёт еле заметно, чтобы текст читался */, post(c, a) { const r = rnd(51), f = clamp(a / 0.5, 0, 1); for (let i = 0; i < 9; i++) { const v = (r() + a * (0.22 + r() * 0.16)) % 1, x = 14 + r() * 226 + Math.sin(a * 1.3 + i) * 8; mist(c, x, 284 - v * 46, 13 + v * 20, 0.34 * f * Math.sin(v * PI)); } for (let i = 0; i < 12; i++) { const v = (r() + a * (0.3 + r() * 0.2)) % 1, x = 6 + r() * 242 + Math.sin(a * 2 + i) * 5; c.globalAlpha = f * Math.sin(v * PI); c.fillStyle = '#fff'; h.sparkle(c, x, 20 + v * 262, 2.2 + r() * 2.6); } c.globalAlpha = 1; } },
  };

  /* ---------- «Паспорт»: SIM-карта в цветах флага и характеристики номера ---------- */
  const goldG = (c, y0, y1) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, '#fff0a8'); g.addColorStop(0.45, '#ffc93a'); g.addColorStop(1, '#cf8409'); return g; };
  function simPath(c, w, hh, r, cut) { const x = w / 2, y = hh / 2; c.beginPath(); c.moveTo(-x + r, -y); c.lineTo(x - cut, -y); c.lineTo(x, -y + cut); c.lineTo(x, y - r); c.quadraticCurveTo(x, y, x - r, y); c.lineTo(-x + r, y); c.quadraticCurveTo(-x, y, -x, y - r); c.lineTo(-x, -y + r); c.quadraticCurveTo(-x, -y, -x + r, -y); c.closePath(); }
  function sim(c, o, a, t) {
    const w = 96, hh = 124, k = h.back(clamp(a / 0.45, 0, 1)), turnY = Math.sin(t * 1.7) * 0.34 + (1 - out(a / 0.7)) * 2.6, sx = Math.cos(turnY), side = Math.sin(turnY) * 7;
    c.save(); c.translate(0, Math.sin(t * 2.1) * 2.5); c.rotate(Math.sin(t * 1.3) * 0.05 - 0.05); c.scale(k, k);
    c.fillStyle = 'rgba(0,0,0,0.28)'; c.beginPath(); c.ellipse(0, hh / 2 + 9, 44 * Math.abs(sx) + 6, 6, 0, 0, 7); c.fill();
    const face = Math.max(0.08, Math.abs(sx)); // толщина карты видна с торца
    for (let i = 4; i >= 1; i--) { c.save(); c.translate(-side * i / 4, 0); c.scale(face, 1); simPath(c, w, hh, 13, 27); c.fillStyle = i === 4 ? '#8a929e' : '#c9ced6'; c.fill(); c.restore(); }
    c.scale(face, 1); c.save(); simPath(c, w, hh, 13, 27); c.clip(); window.FLAGS.draw(c, o.cc, -hh * 0.75, -hh / 2, hh * 1.5, hh);
    let g = c.createLinearGradient(-w / 2, -hh / 2, w / 2, hh / 2); g.addColorStop(0, 'rgba(255,255,255,0.35)'); g.addColorStop(0.4, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,0.25)'); c.fillStyle = g; c.fillRect(-w, -hh, w * 2, hh * 2);
    c.fillStyle = 'rgba(10,12,18,0.72)'; c.fillRect(-w / 2, hh / 2 - 33, w, 33); txt(c, o.code, 0, hh / 2 - 16, w - 14, 21, 800, '#fff');
    const cy = -9; c.fillStyle = 'rgba(0,0,0,0.3)'; rr(c, -26, cy - 20 + 2, 52, 42, 9); c.fill(); c.fillStyle = goldG(c, cy - 21, cy + 21); rr(c, -26, cy - 21, 52, 42, 9); c.fill();
    c.strokeStyle = 'rgba(120,72,0,0.75)'; c.lineWidth = 1.5; rr(c, -9, cy - 10, 18, 20, 5); c.stroke(); c.beginPath(); for (const d of [-1, 1]) { c.moveTo(d * 9, cy - 5); c.lineTo(d * 26, cy - 5); c.moveTo(d * 9, cy + 6); c.lineTo(d * 26, cy + 6); } c.moveTo(0, cy - 21); c.lineTo(0, cy - 10); c.moveTo(0, cy + 10); c.lineTo(0, cy + 21); c.stroke();
    const q = ((t + 0.6) % 2.4) / 0.8; if (q < 1) { const x = -110 + q * 220; c.transform(1, 0, -0.35, 1, 0, 0); g = c.createLinearGradient(x - 20, 0, x + 20, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(x - 20, -hh, 40, hh * 2); }
    c.restore(); simPath(c, w - 2, hh - 2, 12, 27); c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 1.6; c.stroke(); c.restore();
  }
  const pass = {
    w: 246, h: 344, r: 26, line: 1, frame: 1, flag: [123, 88, 120], art: sim, stars: [], fill(c, o) { h.giftBack(c, o, 246, 344, 88); },
    text(c, o, t) {
      txt(c, 'Номер от ' + o.from, 123, 181, 218, 16.5, 700, '#fff'); txt(c, o.name + (o.num ? ' ' + o.num : ''), 123, 202, 218, 13.5, 500, 'rgba(255,255,255,0.82)');
      if (o.line) { rr(c, 27, 221, 192, 52, 17); c.fillStyle = 'rgba(255,255,255,0.2)'; c.fill(); c.strokeStyle = 'rgba(255,255,255,0.28)'; c.lineWidth = 1; c.stroke(); songLine(c, o.line, 123, 247.5, 172, 15, '#fff'); } // подпись облачком вместо характеристик
      else [['Страна', o.name], ['Код', o.code], ['Фон', o.bk[0]]].forEach(([a, b], i) => { const y = 229 + i * 22.5; txt(c, a, 104, y, 84, 13, 500, 'rgba(255,255,255,0.72)', 'right'); txt(c, b, 113, y, 116, 13, 700, '#fff', 'left'); });
      h.giftBtn(c, o, 123, 307, t);
    },
  };

  /* ---------- «Коробка»: подарок, обёрнутый во флаг, подпрыгивает и приоткрывается ---------- */
  function parcel(c, o, a, t) {
    const inn = h.back(clamp(a / 0.4, 0, 1)), b = (Math.max(0, a - 0.35) % 1.9) / 0.75, hop = b < 1 ? Math.sin(b * PI) : 0, land = b >= 1 && b < 1.25 ? Math.sin((b - 1) * 4 * PI) : 0, lift = hop * 9;
    c.save(); c.fillStyle = `rgba(0,0,0,${0.3 - hop * 0.12})`; c.beginPath(); c.ellipse(0, 62, 60 - hop * 10, 9, 0, 0, 7); c.fill();
    c.translate(0, 58 - hop * 13); c.scale(inn * (1 + land * 0.05), inn * (1 - land * 0.07)); c.rotate(Math.sin(b * PI * 2) * (b < 1 ? 0.07 : 0)); c.translate(0, -58);
    // грань: база (x,y), вдоль (ax,ay), вниз на d; рисуем флаг, затем тень и ленту
    const side = (x, y, ax, ay, d, part, dark, rb) => { c.save(); c.transform(ax / 100, ay / 100, 0, 1, x, y); c.beginPath(); c.rect(0, 0, 100, d); c.clip(); window.FLAGS.draw(c, o.cc, part ? -38 : -4, part ? -4 : -12, part ? 142 : 142, 84); if (dark) { c.fillStyle = `rgba(0,0,20,${dark})`; c.fillRect(0, 0, 100, d); } c.fillStyle = goldG(c, 0, d); c.fillRect(rb - 9, 0, 18 * (part ? 1.35 : 1), d); c.fillStyle = 'rgba(120,70,0,0.35)'; c.fillRect(rb - 9, 0, 1.6, d); c.restore(); };
    side(-54, -14, 66, 14, 62, 0, 0.02, 50); side(12, 0, 42, -17, 62, 1, 0.26, 46);
    c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.moveTo(-54, -10); c.lineTo(12, 4); c.lineTo(54, -13); c.lineTo(54, -5); c.lineTo(12, 13); c.lineTo(-54, -1); c.fill();
    c.translate(0, -lift); c.rotate(hop * -0.07); // крышка
    if (hop > 0.05) { c.save(); c.globalAlpha *= hop * 0.9; const g = c.createRadialGradient(0, 2, 0, 0, 2, 62); g.addColorStop(0, 'rgba(255,240,170,0.9)'); g.addColorStop(1, 'rgba(255,220,120,0)'); c.fillStyle = g; c.fillRect(-62, -24, 124, 50); c.restore(); }
    const A = [-60, -30], B = [13, -14], D = [60, -33], E = [-13, -47], mid = (p, q, k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k], quad = (...q) => { c.beginPath(); q.forEach((v, i) => i ? c.lineTo(...v) : c.moveTo(...v)); c.closePath(); };
    quad(A, B, D, E); c.save(); c.clip(); window.FLAGS.draw(c, o.cc, -64, -62, 128, 62); c.fillStyle = 'rgba(255,255,255,0.22)'; c.fillRect(-70, -60, 140, 60); c.restore();
    c.fillStyle = goldG(c, -47, -14); quad(mid(A, B, 0.41), mid(A, B, 0.59), mid(E, D, 0.59), mid(E, D, 0.41)); c.fill(); quad(mid(B, D, 0.38), mid(B, D, 0.62), mid(A, E, 0.62), mid(A, E, 0.38)); c.fill();
    side(A[0], A[1], 73, 16, 17, 0, 0, 50); side(B[0], B[1], 47, -19, 17, 1, 0.24, 46);
    c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(...A); c.lineTo(...B); c.lineTo(...D); c.stroke();
    // бант
    c.translate(0, -33); c.scale(1 + hop * 0.06, 1 + hop * 0.12); c.lineJoin = 'round'; c.strokeStyle = 'rgba(130,76,0,0.6)'; c.lineWidth = 1.3;
    for (const d of [-1, 1]) { c.save(); c.scale(d, 1);
      c.fillStyle = goldG(c, 0, 20); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(16, 2, 27, 17); c.lineTo(31, 8); c.lineTo(39, 7); c.quadraticCurveTo(24, -6, 2, -4); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = goldG(c, -34, 2); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(4, -30, 30, -42, 38, -26); c.bezierCurveTo(44, -10, 20, 2, 0, 0); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = 'rgba(150,88,0,0.55)'; c.beginPath(); c.moveTo(7, -4); c.bezierCurveTo(12, -20, 26, -28, 31, -21); c.bezierCurveTo(34, -11, 18, -4, 7, -4); c.fill(); c.restore(); }
    c.fillStyle = goldG(c, -9, 7); rr(c, -8, -9, 16, 15, 5); c.fill(); c.stroke(); c.restore();
  }
  const box = {
    w: 260, h: 282, r: 26, line: 1, frame: 1, flag: [130, 94, 120], art: parcel, stars: [], fill(c, o) { h.giftBack(c, o, 260, 282, 90); },
    text(c, o, t) { txt(c, o.name + ' [' + o.code + ']', 130, 176, 230, 18.5, 700, '#fff'); songLine(c, o.line, 130, 206, 232, 14.5, 'rgba(255,255,255,0.94)'); h.giftBtn(c, o, 130, 246, t); },
  };

  /* ---------- «Мишка-ангел»: держит звезду, лента из флага; второй вариант — с сердцем-флагом (рисунки в bear.js) ---------- */
  const angel = {
    w: 260, h: 318, r: 28, line: 1, frame: 1, flag: [130, 114, 128], art: (c, o, a, t) => { c.scale(1.12, 1.12); window.BEAR.star(c, { cc: o.cc, a, t }); }, stars: [], fill(c, o) { h.giftBack(c, o, 260, 318 + (o.more || 0), 110); },
    text(c, o, t) { const e = o.line ? 0 : 1; txt(c, o.name + ' [' + o.code + ']', 130, 216 + e * 7, 230, 18.5 + e, 700, '#fff'); if (o.big) h.bigDraw(c, o.big, 130, 231, o.age); else songLine(c, o.line, 130, 243, 232, 14.5 * (o.tk || 1), 'rgba(255,255,255,0.94)'); h.giftBtn(c, o, 130, 283 + (o.more || 0) - e * 7, t); },
  };

  const angelheart = Object.assign({}, angel, { art: (c, o, a, t) => window.BEAR.draw(c, { cc: o.cc, a, t }) });

  // Мамонт поднимает хоботом сердце-флаг, на шее шарф-флаг; it.skin — расцветка (рисунок в mammoth.js)
  const mammoth = Object.assign({}, angel, { art: (c, o, a, t) => { c.translate(-4, 0); c.scale(1.2, 1.2); window.MAMMOTH.draw(c, { skin: o.skin || 'ginger', cc: o.cc, a, t }); } });

  return { designs: { ice, mammoth, angel, angelheart, pass, box }, names: { ice: 'Лёд', mammoth: 'Мамонт', angel: 'Мишка-ангел', angelheart: 'Мишка с сердцем', pass: 'Паспорт', box: 'Коробка' } };
};
