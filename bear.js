/* © 2026 Cove (@covesms). Все права защищены: код и дизайн студии нельзя копировать без разрешения автора. All rights reserved, see LICENSE. */
/* Мишка-ангел: свой рисунок. Сначала прижимает сердце и дремлет, потом показывает его со светом и искрами.
   BEAR.draw(c, { cc, a, t }) — центр в (0, 0), размах примерно ±78; cc — страна на сердце (без неё сердце розовое),
   a — секунды с появления, t — общее время. */
(() => {
  const TAU = Math.PI * 2, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = k => { k = cl(k); return k * k * (3 - 2 * k); }, back = k => { k = cl(k); return 1 + 2.4 * Math.pow(k - 1, 3) + 1.4 * Math.pow(k - 1, 2); };
  const OUT = '#a07444', lin = (c, x0, y0, x1, y1, ...s) => { const g = c.createLinearGradient(x0, y0, x1, y1); s.forEach((q, i) => g.addColorStop(i / (s.length - 1), q)); return g; };
  const rad = (c, x, y, r, ...s) => { const g = c.createRadialGradient(x - r * 0.3, y - r * 0.4, r * 0.05, x, y, r); s.forEach((q, i) => g.addColorStop(i / (s.length - 1), q)); return g; };
  const ell = (c, x, y, rx, ry, rot = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); };
  const fur = (c, x, y, r) => rad(c, x, y, r * 1.25, '#fffaf0', '#fbe9cd', '#e9c899', '#c99b63');
  const heart = (c, s) => { c.beginPath(); c.moveTo(0, -0.24 * s); c.bezierCurveTo(-0.1 * s, -0.5 * s, -0.56 * s, -0.5 * s, -0.54 * s, -0.08 * s); c.bezierCurveTo(-0.52 * s, 0.2 * s, -0.16 * s, 0.34 * s, 0, 0.52 * s); c.bezierCurveTo(0.16 * s, 0.34 * s, 0.52 * s, 0.2 * s, 0.54 * s, -0.08 * s); c.bezierCurveTo(0.56 * s, -0.5 * s, 0.1 * s, -0.5 * s, 0, -0.24 * s); c.closePath(); };
  const spark = (c, x, y, r) => { c.beginPath(); c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r); c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r); c.fill(); };

  function feather(c, ang, len, w, light) { // перо с загнутым вверх кончиком
    c.save(); c.rotate(ang); c.beginPath(); c.moveTo(2, w * 0.35); c.bezierCurveTo(len * 0.45, w * 1.05, len * 0.92, w * 0.7, len, -w * 0.55); c.bezierCurveTo(len * 0.8, -w * 0.25, len * 0.45, -w * 0.75, 2, -w * 0.4); c.closePath();
    c.fillStyle = light ? lin(c, 0, 0, len, 0, '#fff0b0', '#ffd75e', '#fff3c2') : lin(c, 0, 0, len, 0, '#e79a1c', '#ffc93c', '#fff0ae'); c.fill(); c.strokeStyle = '#c17a10'; c.lineWidth = 1.2; c.stroke(); c.restore();
  }
  function wing(c, d, open, t) {
    c.save(); c.translate(d * 18, 14); c.scale(d, 1); c.rotate(0.12 - open * 0.26 + Math.sin(t * 2.7) * (0.045 + open * 0.05));
    for (let i = 0; i < 7; i++) { const k = i / 6; feather(c, 0.42 - k * 1.42, 38 + Math.pow(k, 1.3) * 34, 9.5 + k * 1.5, 0); }
    for (let i = 0; i < 5; i++) { const k = i / 4; feather(c, 0.3 - k * 1.22, 27 + k * 17, 8, 1); }
    c.restore();
  }
  function foot(c, d, t) {
    c.save(); c.translate(d * 45, 57); c.rotate(d * (0.22 + Math.sin(t * 2.2 + d) * 0.04)); ell(c, 0, 0, 19, 18); c.fillStyle = fur(c, 0, 0, 19); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.5; c.stroke();
    ell(c, 0, 1, 13.5, 13); c.fillStyle = '#fff1d8'; c.fill(); c.fillStyle = '#ef8fa0'; c.save(); c.translate(0, 5); heart(c, 13); c.fill(); c.restore(); for (const [x, y] of [[-8, -3], [0, -7.5], [8, -3]]) { ell(c, x, y, 2.9, 3.3); c.fill(); } c.restore();
  }
  function arm(c, d, open) {
    const hx = d * (8 + open * 20), hy = 34 + open * 1, sx = d * 25, sy = 13, ex = d * (39 + open * 3), ey = 30, path = () => { c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(ex, ey, hx + d * 7, hy + 1); };
    c.lineCap = 'round'; path(); c.strokeStyle = '#b8a78f'; c.lineWidth = 21; c.stroke(); path(); c.strokeStyle = '#ffffff'; c.lineWidth = 18.4; c.stroke();
    c.save(); c.translate(hx + d * 8, hy + 1); c.rotate(d * 0.25); c.fillStyle = lin(c, 0, -11, 0, 11, '#fff0a8', '#ffc532', '#c97f0c'); c.beginPath(); c.roundRect(-3, -10.5, 6.5, 21, 3); c.fill(); c.strokeStyle = '#b06f0b'; c.lineWidth = 0.9; c.stroke(); c.restore();
    ell(c, hx, hy, 11, 10.5); c.fillStyle = fur(c, hx, hy, 11); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.4; c.stroke();
  }
  function head(c, open, t, sway, blink) {
    c.save(); c.translate(sway * 2.4 * (1 - open * 0.4), -27 + (1 - open) * 5); c.rotate(sway * (0.08 - open * 0.035));
    for (const d of [-1, 1]) { ell(c, d * 25, -25, 12.5, 12); c.fillStyle = fur(c, d * 25, -25, 12.5); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.5; c.stroke(); ell(c, d * 25, -23.5, 7.2, 7); c.fillStyle = '#f5b3a4'; c.fill(); }
    c.beginPath(); c.moveTo(0, -34); c.bezierCurveTo(25, -34, 36, -16, 36, 3); c.bezierCurveTo(36, 23, 19, 31, 0, 31); c.bezierCurveTo(-19, 31, -36, 23, -36, 3); c.bezierCurveTo(-36, -16, -25, -34, 0, -34); c.closePath(); c.fillStyle = fur(c, 0, -2, 35); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.6; c.stroke();
    const lx = sway * 4 * (1 - open * 0.5), ey = 3 + (1 - open) * 3; c.fillStyle = 'rgba(244,130,120,0.38)'; for (const d of [-1, 1]) { ell(c, lx * 0.7 + d * 22, ey + 10, 6.5, 4.2); c.fill(); }
    ell(c, lx, 15, 15.5, 11.5); c.fillStyle = '#fff8ea'; c.fill(); c.strokeStyle = 'rgba(160,116,68,0.35)'; c.lineWidth = 1; c.stroke();
    const see = open > 0.45 && !blink; c.strokeStyle = c.fillStyle = '#23140c'; c.lineCap = 'round';
    for (const d of [-1, 1]) { const x = lx * 0.8 + d * 14; if (see) { ell(c, x, ey, 4.7, 5.6); c.fill(); c.fillStyle = '#fff'; ell(c, x - 1.4, ey - 2, 1.8, 2); c.fill(); ell(c, x + 1.6, ey + 2, 0.9, 0.9); c.fill(); c.fillStyle = '#23140c'; } else { c.lineWidth = 2.2; c.beginPath(); c.arc(x, ey - 3, 5, 0.35, Math.PI - 0.35); c.stroke(); c.lineWidth = 1.4; c.beginPath(); c.moveTo(x + d * 4.6, ey - 0.8); c.lineTo(x + d * 7, ey + 0.4); c.stroke(); } }
    const nx = lx * 1.15; if (open > 0.3) { const m = open * 8; c.beginPath(); c.moveTo(nx - 7, 16.5); c.quadraticCurveTo(nx, 19, nx + 7, 16.5); c.quadraticCurveTo(nx + 5, 17 + m, nx, 17.5 + m); c.quadraticCurveTo(nx - 5, 17 + m, nx - 7, 16.5); c.fillStyle = '#8b2f2a'; c.fill(); c.fillStyle = '#ff8d8d'; ell(c, nx, 16 + m * 0.82, 3.2, m * 0.24); c.fill(); }
    else { c.strokeStyle = '#4a2c1a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(nx, 13); c.lineTo(nx, 16); c.moveTo(nx - 6, 16.5); c.quadraticCurveTo(nx - 3, 20, nx, 16.5); c.quadraticCurveTo(nx + 3, 20, nx + 6, 16.5); c.stroke(); }
    c.fillStyle = '#23140c'; c.beginPath(); c.moveTo(nx - 5.6, 7.6); c.quadraticCurveTo(nx, 4.6, nx + 5.6, 7.6); c.quadraticCurveTo(nx + 4, 13.4, nx, 13.8); c.quadraticCurveTo(nx - 4, 13.4, nx - 5.6, 7.6); c.fill(); c.fillStyle = 'rgba(255,255,255,0.65)'; ell(c, nx - 1.6, 8.2, 1.9, 1); c.fill();
    c.restore();
  }
  function halo(c, t, sway, open) {
    c.save(); c.translate(sway * 5, -79 - open * 4 + Math.sin(t * 2.3) * 2); c.rotate(sway * 0.17); const ring = (w, s) => { ell(c, 0, 0, 25, 8.5); c.lineWidth = w; c.strokeStyle = s; c.stroke(); };
    ring(17, 'rgba(255,214,70,0.10)'); ring(12, 'rgba(255,214,70,0.18)'); ring(7, '#c98a10'); ring(5.2, lin(c, -25, 0, 25, 0, '#ffd34d', '#fff6cf', '#ffc02e', '#ffe27a')); ring(1.2, 'rgba(255,255,255,0.75)'); c.restore();
  }

  function draw(c, o) {
    const t = o.t, a = Math.max(0, o.a), q = a % 4.8, open = sm((q - 0.5) / 0.4) - sm((q - 3.7) / 0.4), burst = cl((q - 0.6) / 0.2) * cl(1 - (q - 1) / 1.5), sway = Math.sin(t * 1.9), k = 0.6 + 0.4 * back(a / 0.4), sc = o.cc ? window.FLAGS.main(o.cc) : '#5aa9e6';
    c.save(); c.scale(k, k); c.lineJoin = 'round';
    c.fillStyle = 'rgba(0,0,0,0.3)'; ell(c, 0, 75, 58, 6); c.fill();
    if (open > 0.02) { // сияние за спиной
      let g = c.createRadialGradient(0, 8, 10, 0, 8, 96); g.addColorStop(0, `rgba(255,232,140,${0.55 * open})`); g.addColorStop(1, 'rgba(255,214,90,0)'); c.fillStyle = g; c.fillRect(-96, -88, 192, 192);
      if (burst > 0) { c.save(); c.translate(0, 8); c.rotate(t * 0.35); g = c.createRadialGradient(0, 0, 10, 0, 0, 94); g.addColorStop(0, `rgba(255,240,170,${0.75 * burst})`); g.addColorStop(1, 'rgba(255,225,120,0)'); c.fillStyle = g; for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 94, i * TAU / 12, (i + 0.42) * TAU / 12); c.fill(); } c.restore(); }
    }
    c.save(); const br = 1 + Math.sin(t * 2.4) * 0.008; c.translate(0, 74); c.scale(2 - br, br); c.translate(0, -74 - open * 1.5);
    wing(c, -1, open, t); wing(c, 1, open, t);
    // рубашка
    c.beginPath(); c.moveTo(-22, 2); c.bezierCurveTo(-36, 18, -40, 46, -41, 68); c.quadraticCurveTo(0, 80, 41, 68); c.bezierCurveTo(40, 46, 36, 18, 22, 2); c.closePath(); c.fillStyle = lin(c, 0, 0, 0, 76, '#ffffff', '#f6f3ee', '#d9d3cb'); c.fill(); c.strokeStyle = '#b8a78f'; c.lineWidth = 1.5; c.stroke();
    c.strokeStyle = 'rgba(150,135,118,0.4)'; c.lineWidth = 1.3; c.beginPath(); for (const x of [-22, -9, 11, 24]) { c.moveTo(x * 0.7, 44); c.quadraticCurveTo(x * 0.95, 56, x, 70); } c.stroke();
    c.beginPath(); c.moveTo(-41, 67); c.quadraticCurveTo(0, 79, 41, 67); c.lineWidth = 6; c.strokeStyle = '#b8740e'; c.stroke(); c.lineWidth = 4; c.strokeStyle = lin(c, -41, 0, 41, 0, '#ffc83a', '#fff2b4', '#ffb91f'); c.stroke();
    foot(c, -1, t); foot(c, 1, t);
    // шарф цвета страны
    c.save(); c.translate(17, 12); c.rotate(-0.12 + Math.sin(t * 2.2) * 0.05); c.beginPath(); c.roundRect(-7, 0, 14, 45, 3); c.fillStyle = sc; c.fill(); c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 1.2; c.stroke(); c.fillStyle = 'rgba(255,255,255,0.85)'; c.fillRect(-7, 30, 14, 3.4); c.fillRect(-7, 36.5, 14, 3.4); c.restore();
    head(c, open, t, sway, q > 2.4 && q < 2.52);
    c.lineCap = 'round'; c.beginPath(); c.moveTo(-25, 7); c.quadraticCurveTo(0, 21, 25, 7); c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 12; c.stroke(); c.strokeStyle = sc; c.lineWidth = 9.6; c.stroke(); c.strokeStyle = 'rgba(255,255,255,0.28)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-24, 5); c.quadraticCurveTo(0, 18, 24, 5); c.stroke();
    halo(c, t, sway, open);
    // сердце
    const s = 36 + open * 22 + burst * Math.sin(q * 9) * 1.6; c.save(); c.translate(0, 37 - open * 5);
    if (open > 0.02) { const g = c.createRadialGradient(0, 0, 4, 0, 0, 52); g.addColorStop(0, `rgba(255,250,215,${0.95 * open})`); g.addColorStop(0.55, `rgba(255,232,130,${0.45 * open})`); g.addColorStop(1, 'rgba(255,220,100,0)'); c.fillStyle = g; c.fillRect(-52, -52, 104, 104); }
    c.save(); heart(c, s); c.clip(); if (o.cc) window.FLAGS.draw(c, o.cc, -0.7 * s, -0.5 * s, 1.4 * s, 1.05 * s); else { c.fillStyle = lin(c, 0, -s / 2, 0, s / 2, '#ff8fc0', '#ff3f8e', '#d4145f'); c.fillRect(-s, -s, s * 2, s * 2); }
    c.fillStyle = lin(c, 0, -s / 2, 0, s / 2, 'rgba(255,255,255,0.28)', 'rgba(255,255,255,0)', 'rgba(0,0,0,0.22)'); c.fillRect(-s, -s, s * 2, s * 2); c.fillStyle = 'rgba(255,255,255,0.55)'; ell(c, -0.3 * s, -0.25 * s, 0.12 * s, 0.055 * s, -0.7); c.fill(); c.restore(); heart(c, s); c.strokeStyle = lin(c, 0, -s / 2, 0, s / 2, '#fff0b0', '#f2b021'); c.lineWidth = 2; c.stroke(); c.restore();
    arm(c, -1, open); arm(c, 1, open); c.restore();
    if (q > 0.6 && q < 2.8) { const al = c.globalAlpha, v = (q - 0.6) / 2.2; c.fillStyle = '#fff6c8'; for (let i = 0; i < 18; i++) { const w = i * 2.39996, r = 40 + (1 - Math.pow(1 - v, 2.4)) * (26 + (i * 7) % 26), y = Math.sin(w) * r * 0.86 - 4 + v * v * 10; c.globalAlpha = al * cl((1 - v) * 1.8) * (0.55 + 0.45 * Math.sin(t * 9 + i * 1.7)); spark(c, Math.cos(w) * r, y, 2.6 + (i % 4) * 1.3); } c.globalAlpha = al; }
    c.restore();
  }
  /* ---------- со звездой: объёмный рисунок — мех, рубашка со складками, браслеты, лента через плечо ---------- */
  const LINE = '#a9713c', GOLDL = '#b8761a';
  const stops = (g, ...q) => { for (let i = 0; i < q.length; i += 2) g.addColorStop(q[i], q[i + 1]); return g; };
  const plush = (c, x, y, r) => stops(c.createRadialGradient(x - r * 0.28, y - r * 0.42, r * 0.08, x, y, r * 1.22), 0, '#fdebc6', 0.38, '#fadcae', 0.7, '#efc08a', 0.92, '#d59a62', 1, '#bd7f47');
  const gold = (c, x0, y0, x1, y1) => stops(c.createLinearGradient(x0, y0, x1, y1), 0, '#b96f0e', 0.28, '#f7ae26', 0.55, '#ffe27a', 0.78, '#ffc53a', 1, '#fff0b2');
  // форма: заливка, мягкая тень по внутреннему краю, контур
  function form(c, path, fill, line = LINE, lw = 1.1, sh = 'rgba(140,72,24,') { path(); c.fillStyle = fill; c.fill(); c.save(); path(); c.clip(); for (const [w, a] of [[11, 0.07], [7, 0.09], [3.6, 0.13]]) { path(); c.lineWidth = w; c.strokeStyle = sh + a + ')'; c.stroke(); } c.restore(); path(); c.lineWidth = lw; c.strokeStyle = line; c.stroke(); }

  function quill(c, x, y, ang, len, w, tone) { // широкое перо со скруглённым концом
    c.save(); c.translate(x, y); c.rotate(ang); const path = () => { c.beginPath(); c.moveTo(-3, -w * 0.4); c.bezierCurveTo(len * 0.35, -w * 0.62, len * 0.78, -w * 0.66, len * 0.96, -w * 0.3); c.bezierCurveTo(len * 1.1, w * 0.1, len * 0.94, w * 0.52, len * 0.66, w * 0.55); c.bezierCurveTo(len * 0.35, w * 0.58, 0, w * 0.5, -3, w * 0.36); c.closePath(); };
    path(); c.fillStyle = tone ? stops(c.createLinearGradient(0, -w * 0.5, len * 0.5, w * 0.6), 0, '#fffbe0', 0.5, '#ffe58c', 1, '#f6b63c') : stops(c.createLinearGradient(0, -w * 0.5, len * 0.6, w * 0.6), 0, '#fff0b0', 0.45, '#ffd05a', 1, '#ea9c22'); c.fill(); c.lineWidth = 1.1; c.strokeStyle = GOLDL; c.stroke();
    c.beginPath(); c.moveTo(len * 0.3, -w * 0.34); c.quadraticCurveTo(len * 0.72, -w * 0.42, len * 0.88, -w * 0.12); c.lineWidth = 1.5; c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,240,0.65)'; c.stroke(); c.restore();
  }
  function wingP(c, d, open, t) {
    c.save(); c.translate(d * 20, 20); c.scale(d * 0.93, 0.93); c.rotate(0.2 - open * 0.16 + Math.sin(t * 5.2) * (0.025 + open * 0.045));
    const at = k => { const u = 1 - k; return [3 * u * u * k * 22 + 3 * u * k * k * 40 + k * k * k * 45, 2 * u * u * u + 3 * u * u * k * 0 + 3 * u * k * k * -12 + k * k * k * -40]; };
    const row = (n, k0, k1, a0, a1, l0, l1, w, tone) => { for (let i = 0; i < n; i++) { const f = i / (n - 1), [x, y] = at(k0 + (k1 - k0) * f); quill(c, x, y, a0 + (a1 - a0) * f, l0 + (l1 - l0) * f, w, tone); } };
    row(6, 0.1, 0.92, 0.86, -0.5, 33, 27, 17, 0); row(5, 0.08, 0.84, 0.72, -0.45, 23, 19, 14, 1); row(4, 0.05, 0.66, 0.55, -0.4, 13, 12, 11, 1);
    // верхний край крыла: сужается и загибается наружу острым кончиком
    const horn = () => { c.beginPath(); c.moveTo(-6, 8); c.bezierCurveTo(8, -3, 24, -8, 32, -30); c.bezierCurveTo(36, -44, 37, -58, 45, -60); c.bezierCurveTo(52, -61, 51, -50, 48, -41); c.bezierCurveTo(43, -23, 32, -9, 15, -1); c.bezierCurveTo(6, 4, 0, 8, -6, 10); c.closePath(); };
    horn(); c.fillStyle = gold(c, 2, 10, 50, -60); c.fill(); c.lineWidth = 1.2; c.strokeStyle = GOLDL; c.stroke();
    c.lineCap = 'round'; c.beginPath(); c.moveTo(44.5, -55); c.bezierCurveTo(39, -44, 38, -20, 14, -3); c.lineWidth = 1.8; c.strokeStyle = 'rgba(255,252,225,0.8)'; c.stroke(); c.restore();
  }
  function footP(c, d, t) {
    c.save(); c.translate(d * 53, 57); form(c, () => ell(c, -d * 12, 1, 18, 15, -d * 0.2), plush(c, -d * 12, -2, 19)); c.rotate(d * (0.27 + Math.sin(t * 2.2 + d) * 0.03));
    form(c, () => ell(c, 0, 0, 18, 19.5), plush(c, 0, 0, 20)); ell(c, d * 0.6, 0.6, 13.6, 15); c.fillStyle = stops(c.createLinearGradient(0, -14, 0, 15), 0, '#fbdfb3', 1, '#eabf88'); c.fill();
    const pad = f => { f(); c.fillStyle = stops(c.createLinearGradient(0, -12, 0, 13), 0, '#6d3c22', 1, '#35190d'); c.fill(); }; c.save(); c.translate(d * 0.6, 6); pad(() => heart(c, 15)); c.restore(); for (const [x, y, r] of [[-8.6, -3, 0.35], [0, -8, 0], [8.6, -3, -0.35]]) pad(() => ell(c, x + d * 0.6, y, 3.2, 4.2, r));
    c.fillStyle = 'rgba(255,225,200,0.5)'; ell(c, d * 0.6 - 3, 3, 2.2, 1.1, -0.5); c.fill(); for (const [x, y] of [[-9.4, -4.8], [-0.8, -9.8], [7.8, -4.8]]) { ell(c, x + d * 0.6, y, 1, 1.3); c.fill(); } c.restore();
  }
  function armP(c, d, o) {
    const hx = 7 + o * 14.5, hy = 37 - o * 1; c.save(); c.scale(d, 1); c.lineCap = c.lineJoin = 'round';
    // предплечье и лапа
    const fore = () => { c.beginPath(); c.moveTo(31, 26.5); c.bezierCurveTo(24, 24.5, hx + 7, 22.5, hx - 1, 24.5); c.bezierCurveTo(hx - 15, 27, hx - 15.5, 46, hx - 3, 49.5); c.bezierCurveTo(hx + 7, 52, 25, 51, 32, 49.5); c.closePath(); };
    const sleeve = () => { c.beginPath(); c.moveTo(12, 4); c.bezierCurveTo(26, 0, 39, 9, 43, 27); c.bezierCurveTo(45, 40, 42, 50, 35, 52); c.quadraticCurveTo(30, 53, 28, 50); c.bezierCurveTo(24.5, 43, 23, 34, 23.5, 27); c.bezierCurveTo(20, 22, 13, 14, 12, 4); c.closePath(); };
    form(c, sleeve, stops(c.createLinearGradient(14, 8, 46, 48), 0, '#fffaf2', 0.6, '#f8eee2', 1, '#d9c6b6'), '#b39a84', 1, 'rgba(130,100,110,');
    c.save(); sleeve(); c.clip(); c.lineWidth = 2; c.strokeStyle = 'rgba(140,112,112,0.17)'; for (const [a, b, e, f, g, h] of [[20, 9, 32, 16, 34, 34], [27, 6, 40, 18, 40, 44], [16, 13, 25, 19, 30, 26]]) { c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo(e, f, g, h); c.stroke(); } c.restore();
    form(c, fore, plush(c, hx + 4, 36, 15), LINE, 1.4);
    c.lineWidth = 1; c.strokeStyle = 'rgba(150,96,48,0.4)'; for (const y of [34.5, 40.5]) { c.beginPath(); c.moveTo(hx - 9.4, y); c.quadraticCurveTo(hx - 6, y + 1.4, hx - 3.6, y + 0.6); c.stroke(); }
    c.fillStyle = 'rgba(255,255,255,0.4)'; ell(c, hx, 30.5, 5, 2.2, -0.15); c.fill();
    for (const [x, r] of [[31.5, 13.6], [26.6, 12.6]]) { const ring = () => { c.beginPath(); c.moveTo(x + 1, 38 - r); c.bezierCurveTo(x - 4.4, 33, x - 4.4, 43, x + 1.4, 38 + r); }; ring(); c.lineWidth = 5.2; c.strokeStyle = '#96560b'; c.stroke(); ring(); c.lineWidth = 3.7; c.strokeStyle = stops(c.createLinearGradient(0, 25, 0, 51), 0, '#ffd152', 0.3, '#fff3b8', 0.55, '#ffbe2e', 1, '#c67a10'); c.stroke(); }
    c.restore();
  }
  function headP(c, open, t, sway, blink, smile) {
    c.save(); c.translate(sway * 3.4 * (1 - open * 0.5), -23 + (1 - open) * 7); c.rotate(sway * (0.09 - open * 0.045) + 0.06 * open);
    for (const d of [-1, 1]) { form(c, () => ell(c, d * 27, -26, 13, 13), plush(c, d * 27, -26, 13)); ell(c, d * 26, -24.5, 8, 8.2); c.fillStyle = stops(c.createRadialGradient(d * 26, -20, 1, d * 26, -24, 9), 0, '#ffd3bd', 1, '#df8f75'); c.fill(); }
    form(c, () => { c.beginPath(); c.moveTo(0, -35); c.bezierCurveTo(24, -35, 37.5, -17, 37.5, 3); c.bezierCurveTo(37.5, 23, 22, 31, 0, 31); c.bezierCurveTo(-22, 31, -37.5, 23, -37.5, 3); c.bezierCurveTo(-37.5, -17, -24, -35, 0, -35); c.closePath(); }, plush(c, 0, -2, 38), LINE, 1.2);
    const lx = sway * 6 * (1 - open * 0.65), ey = 7.5 + (1 - open) * 2; c.fillStyle = stops(c.createRadialGradient(-10, -21, 1, -10, -21, 17), 0, 'rgba(255,240,205,0.45)', 1, 'rgba(255,240,205,0)'); ell(c, -10, -21, 17, 11, -0.35); c.fill();
    for (const d of [-1, 1]) { const x = lx * 0.7 + d * 22; c.fillStyle = stops(c.createRadialGradient(x, ey + 9, 0, x, ey + 9, 8), 0, 'rgba(240,130,95,0.24)', 1, 'rgba(240,120,90,0)'); ell(c, x, ey + 9, 8, 6); c.fill(); }
    ell(c, lx, 18, 18, 13); c.fillStyle = stops(c.createRadialGradient(lx - 3, 13, 1, lx, 18, 16), 0, '#fff6df', 0.65, '#ffebc8', 1, '#efc896'); c.fill();
    const see = open > 0.45 && !blink; c.lineCap = 'round';
    for (const d of [-1, 1]) { const x = lx * 0.85 + d * 14.5; if (see) { ell(c, x, ey, 4.9, 5.2); c.fillStyle = stops(c.createLinearGradient(0, ey - 5, 0, ey + 5), 0, '#0f0805', 0.6, '#24130b', 1, '#6b3d22'); c.fill(); c.fillStyle = '#fff'; ell(c, x - 1.5, ey - 2, 1.35, 1.5); c.fill(); c.globalAlpha *= 0.7; ell(c, x + 1.7, ey + 2, 0.8, 0.8); c.fill(); c.globalAlpha /= 0.7; }
      else { c.strokeStyle = '#2a160c'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(x - 5.4, ey); c.quadraticCurveTo(x, ey + 4, x + 5.4, ey); c.stroke(); c.lineWidth = 1.3; c.beginPath(); c.moveTo(x + d * 4.4, ey + 1); c.lineTo(x + d * 7, ey + 2.8); c.stroke(); } }
    const nx = lx * 1.2, m = smile * 8.5; if (smile > 0.25) { const mouth = () => { c.beginPath(); c.moveTo(nx - 8.4, 19.5); c.quadraticCurveTo(nx - 4, 21.6, nx, 19.8); c.quadraticCurveTo(nx + 4, 21.6, nx + 8.4, 19.5); c.quadraticCurveTo(nx + 6.4, 20 + m, nx, 20.6 + m); c.quadraticCurveTo(nx - 6.4, 20 + m, nx - 8.4, 19.5); c.closePath(); }; mouth(); c.fillStyle = '#7c2d22'; c.fill(); c.save(); mouth(); c.clip(); ell(c, nx, 22 + m, 5.2, m * 0.5); c.fillStyle = '#f28d83'; c.fill(); c.restore(); mouth(); c.lineWidth = 1; c.strokeStyle = '#5a2417'; c.stroke(); }
    else { c.strokeStyle = '#7a4a28'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(nx, 16); c.lineTo(nx, 20); c.moveTo(nx - 7, 20.5); c.quadraticCurveTo(nx - 3.4, 24.4, nx, 20); c.quadraticCurveTo(nx + 3.4, 24.4, nx + 7, 20.5); c.stroke(); }
    c.beginPath(); c.moveTo(nx - 7.6, 10.4); c.bezierCurveTo(nx - 6, 5.8, nx + 6, 5.8, nx + 7.6, 10.4); c.bezierCurveTo(nx + 8, 13.6, nx + 3, 17.6, nx, 17.6); c.bezierCurveTo(nx - 3, 17.6, nx - 8, 13.6, nx - 7.6, 10.4); c.fillStyle = stops(c.createLinearGradient(0, 8, 0, 18), 0, '#3a2114', 1, '#0d0603'); c.fill(); c.fillStyle = 'rgba(255,255,255,0.8)'; ell(c, nx - 2.2, 9.4, 2.8, 1.2, -0.1); c.fill(); c.restore();
  }
  function haloP(c, t, sway, open) {
    c.save(); c.translate(7 + sway * 5, -63 - open * 3 + Math.sin(t * 2.3) * 1.8); c.rotate(0.17 + sway * 0.16); const ring = (w, s, y = 0) => { ell(c, 0, y, 24, 7.6); c.lineWidth = w; c.strokeStyle = s; c.stroke(); };
    for (const [w, a] of [[25, 0.045], [20, 0.06], [15.5, 0.08], [11.5, 0.13]]) ring(w, `rgba(255,205,50,${a})`); ring(6.2, '#b06d0e'); ring(5, stops(c.createLinearGradient(-26, -8, 26, 8), 0, '#ffbf2d', 0.3, '#ffe88c', 0.55, '#ffb21c', 0.8, '#ffdd66', 1, '#e8940f')); c.lineCap = 'round'; c.lineWidth = 1.7; c.strokeStyle = 'rgba(255,253,230,0.95)'; c.beginPath(); c.ellipse(0, -0.9, 24, 7.6, 0, 1.75, 2.9); c.stroke(); c.beginPath(); c.ellipse(0, -0.9, 24, 7.6, 0, -1.3, -0.35); c.stroke(); c.restore();
  }
  function starP(c, r, k, t) { // гранёная звезда: у каждого луча светлая и тёмная сторона
    const R = i => i % 2 ? r * 0.4 : i % 4 ? r * 0.66 : i % 8 ? r * 0.84 : r * 1.16, P = i => { const w = i * Math.PI / 8 - Math.PI / 2; return [Math.cos(w) * R(i % 16), Math.sin(w) * R(i % 16)]; }, all = () => { c.beginPath(); for (let i = 0; i < 16; i++) c[i ? 'lineTo' : 'moveTo'](...P(i)); c.closePath(); };
    all(); c.lineWidth = 3; c.strokeStyle = '#c67c0c'; c.stroke(); for (let i = 0; i < 16; i += 2) for (const e of [-1, 1]) { c.beginPath(); c.moveTo(0, 0); c.lineTo(...P(i)); c.lineTo(...P((i + e + 16) % 16)); c.closePath(); c.fillStyle = e < 0 ? '#ffdf66' : '#f5a51c'; c.fill(); }
    c.save(); all(); c.clip(); c.fillStyle = stops(c.createRadialGradient(0, 0, 0, 0, 0, r * 0.95), 0, '#fffdf0', 0.14 + k * 0.06, 'rgba(255,248,205,0.9)', 0.5, 'rgba(255,228,120,0.35)', 1, 'rgba(255,220,100,0)'); c.fillRect(-r * 1.2, -r * 1.2, r * 2.4, r * 2.4); c.restore();
    c.save(); c.globalAlpha *= 0.45 + k * 0.35; c.fillStyle = '#fffbe6'; spark(c, 0, 0, r * (0.62 + 0.12 * Math.sin(t * 6))); c.rotate(Math.PI / 4); spark(c, 0, 0, r * 0.45); c.restore();
  }
  function drawStar(c, o) {
    const t = o.t, a = Math.max(0, o.a), k = 0.6 + 0.4 * back(a / 0.4), q = (a + 2.6) % 3.1, // круг 3,1 с: вспышка и улыбка, моргнул, спокойно держит звезду, обнимает и качается
      open = 1 - sm((q - 1.7) / 0.2) + sm((q - 2.98) / 0.12), smile = q < 1.2 ? 1 - sm((q - 0.8) / 0.18) : sm((q - 2.98) / 0.12), burst = cl(q / 0.12) * cl(1 - (q - 0.3) / 0.85), hug = cl((q - 1.75) / 1.3), sway = Math.sin(t * 2) * 0.35 * open - Math.sin(hug * Math.PI * 3) * (1 - open * 0.6), hop = Math.sin(cl(q / 0.45) * Math.PI) * 3 - Math.sin(cl((q - 0.85) / 0.35) * Math.PI) * 2;
    c.save(); c.scale(k, k); c.lineJoin = 'round'; c.fillStyle = 'rgba(0,0,0,0.12)'; for (const w of [64, 56, 48]) { ell(c, 0, 75, w, w * 0.09); c.fill(); }
    if (burst > 0) { let g = stops(c.createRadialGradient(0, 14, 8, 0, 14, 96), 0, `rgba(255,226,110,${0.6 * burst})`, 1, 'rgba(255,205,60,0)'); c.fillStyle = g; c.fillRect(-96, -82, 192, 192); c.save(); c.translate(0, 16); c.rotate(t * 0.3); g = stops(c.createRadialGradient(0, 0, 10, 0, 0, 94), 0, `rgba(255,242,170,${0.8 * burst})`, 1, 'rgba(255,215,90,0)'); c.fillStyle = g; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 94, i * TAU / 9, (i + 0.36 + (i % 3) * 0.08) * TAU / 9); c.fill(); } c.restore(); }
    c.save(); const br = 1 + Math.sin(t * 2.4) * 0.008; c.translate(0, 74); c.scale(2 - br, br); c.translate(0, -74 - open * 1.5 - hop);
    wingP(c, -1, open, t); wingP(c, 1, open, t);
    const robe = () => { c.beginPath(); c.moveTo(-17, 0); c.bezierCurveTo(-34, 14, -38, 42, -43, 65); c.bezierCurveTo(-28, 77, 28, 77, 43, 65); c.bezierCurveTo(38, 42, 34, 14, 17, 0); c.closePath(); };
    form(c, robe, stops(c.createLinearGradient(-43, 0, 43, 0), 0, '#cbb6a4', 0.25, '#f6ece0', 0.5, '#fffaf1', 0.78, '#f2e6d9', 1, '#c3ad9b'), '#b39a84', 1, 'rgba(110,80,90,');
    c.save(); robe(); c.clip(); c.lineCap = 'round'; for (const [x, w, al] of [[-31, 5, 0.2], [-20, 3.4, 0.26], [-9, 4, 0.16], [27, 4.4, 0.2]]) { c.beginPath(); c.moveTo(x * 0.62, 38); c.quadraticCurveTo(x * 0.86, 54, x, 76); c.lineWidth = w; c.strokeStyle = `rgba(140,112,112,${al})`; c.stroke(); } c.restore();
    const hem = () => { c.beginPath(); c.moveTo(-43, 64); c.bezierCurveTo(-26, 76, 26, 76, 43, 64); }; c.lineCap = 'round'; hem(); c.lineWidth = 8; c.strokeStyle = '#94560b'; c.stroke(); hem(); c.lineWidth = 6; c.strokeStyle = stops(c.createLinearGradient(-43, 0, 43, 0), 0, '#d98c14', 0.22, '#fff0ae', 0.42, '#ffbd2d', 0.7, '#ffe788', 1, '#d08410'); c.stroke();
    // лента через плечо с волнистым концом: голубая, а у номера — из флага страны
    const sash = () => { c.beginPath(); c.moveTo(9, -1); c.bezierCurveTo(17, -5, 28, -2, 33, 8); c.bezierCurveTo(35, 21, 25, 34, 18, 46); c.bezierCurveTo(15, 56, 21, 66, 22, 76); c.bezierCurveTo(16, 82, 12, 74, 6, 79); c.bezierCurveTo(1, 83, -3, 77, -8, 79); c.bezierCurveTo(-7, 64, -2, 51, 4, 40); c.bezierCurveTo(10, 27, 12, 13, 9, -1); c.closePath(); };
    c.save(); sash(); c.clip(); if (o.cc) { c.save(); c.transform(1, 0, -0.2, 1, 0, 0); window.FLAGS.draw(c, o.cc, 9, -4, 29, 88); c.restore(); } else { c.fillStyle = stops(c.createLinearGradient(-6, 60, 36, 0), 0, '#3b86d6', 0.3, '#8fd0ff', 0.5, '#4d9fe9', 0.72, '#a9defe', 1, '#3f8bd8'); c.fillRect(-14, -8, 60, 96); }
    c.lineCap = 'round'; for (const [x, w, col] of [[0, 4, 'rgba(10,30,90,0.20)'], [4.5, 2.2, 'rgba(255,255,255,0.42)'], [10, 4, 'rgba(10,30,90,0.18)'], [14.5, 1.8, 'rgba(255,255,255,0.38)']]) { c.beginPath(); c.moveTo(15 + x, -4); c.bezierCurveTo(20 + x, 18, 5 + x, 38, 0 + x, 52); c.quadraticCurveTo(-2 + x, 66, -3 + x * 1.15, 84); c.lineWidth = w; c.strokeStyle = col; c.stroke(); } c.restore(); sash(); c.lineWidth = 1.3; c.strokeStyle = o.cc ? 'rgba(50,40,50,0.6)' : '#2a62a8'; c.stroke();
    footP(c, -1, t); footP(c, 1, t);
    c.save(); robe(); c.clip(); c.fillStyle = stops(c.createRadialGradient(0, 34, 4, 0, 34, 40), 0, `rgba(255,206,90,${0.2 + 0.3 * open})`, 1, 'rgba(255,220,100,0)'); c.fillRect(-44, -8, 88, 84); c.restore();
    headP(c, open, t, sway, q > 0.88 && q < 1.02, smile); haloP(c, t, sway, open);
    const s = 20 + open * 6 + Math.sin(t * 5) * (0.4 + burst * 1.2); c.save(); c.translate(0, 36 - open * 2); const R = 26 + open * 18, A = 0.3 + open * 0.6; c.fillStyle = stops(c.createRadialGradient(0, 0, 2, 0, 0, R), 0, `rgba(255,236,150,${A * 0.8})`, 0.45, `rgba(255,212,80,${A * 0.45})`, 1, 'rgba(255,210,70,0)'); c.fillRect(-R, -R, R * 2, R * 2); c.rotate(Math.sin(t * 1.6) * 0.06); starP(c, s, open, t); c.restore();
    armP(c, -1, open); armP(c, 1, open);
    const cape = () => { c.beginPath(); c.moveTo(12, 5); c.bezierCurveTo(22, -1, 36, 5, 42, 18); c.bezierCurveTo(43, 22, 39, 25, 35, 23); c.bezierCurveTo(29, 20, 24, 25, 21, 33); c.bezierCurveTo(17, 27, 16, 15, 12, 5); c.closePath(); };
    c.save(); cape(); c.clip(); if (o.cc) window.FLAGS.draw(c, o.cc, 11, 0, 32, 32); else { c.fillStyle = stops(c.createLinearGradient(12, 6, 42, 26), 0, '#7cc4fa', 0.4, '#4a9ce8', 0.7, '#a4dbfe', 1, '#3b86d6'); c.fillRect(8, -4, 40, 40); }
    c.lineCap = 'round'; for (const [y, w, col] of [[0, 2.6, 'rgba(10,30,90,0.18)'], [4, 1.8, 'rgba(255,255,255,0.45)'], [8.5, 2.6, 'rgba(10,30,90,0.16)']]) { c.beginPath(); c.moveTo(15, 8 + y); c.quadraticCurveTo(27, 4 + y, 41, 16 + y); c.lineWidth = w; c.strokeStyle = col; c.stroke(); } c.restore(); cape(); c.lineWidth = 1; c.strokeStyle = o.cc ? 'rgba(50,40,50,0.5)' : '#2f6fb8'; c.stroke(); c.restore();
    if (q > 0.05 && q < 1.35) { const al = c.globalAlpha, v = (q - 0.05) / 1.3; c.fillStyle = '#fff0a0'; for (let i = 0; i < 20; i++) { const w = i * 2.39996, r = 58 + (1 - Math.pow(1 - v, 2.4)) * (16 + (i * 7) % 26); c.globalAlpha = al * cl((1 - v) * 1.8) * (0.55 + 0.45 * Math.sin(t * 9 + i * 1.7)); spark(c, Math.cos(w) * r, Math.sin(w) * r * 0.86 - 2 + v * v * 10, 2 + (i % 4) * 1.1); } c.globalAlpha = al; }
    c.restore();
  }
  window.BEAR = { draw, star: drawStar };
  if (window.ART) { // мишка среди обычных подарков, без номера
    const was = ART.draw; ART.list.unshift({ id: 'angel', name: 'Мишка-ангел', color: '#e9b44c' });
    ART.draw = (ctx, id, cx, cy, size, t) => { if (id !== 'angel') return was(ctx, id, cx, cy, size, t); ctx.save(); ctx.translate(cx, cy + size * 0.04); ctx.scale(size / 176, size / 176); drawStar(ctx, { a: t + 0.6, t }); ctx.restore(); };
  }
})();
