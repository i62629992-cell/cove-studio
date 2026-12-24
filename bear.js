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
  /* ---------- со звездой: рубашка с лентой через плечо, округлые крылья ---------- */
  function plume(c, ang, len, w, light) { // округлое перо
    c.save(); c.rotate(ang); c.beginPath(); c.moveTo(0, -w * 0.3); c.bezierCurveTo(len * 0.4, -w * 0.75, len * 0.8, -w * 0.8, len, -w * 0.25); c.bezierCurveTo(len * 1.06, w * 0.35, len * 0.82, w * 0.72, len * 0.55, w * 0.62); c.quadraticCurveTo(len * 0.2, w * 0.55, 0, w * 0.35); c.closePath();
    c.fillStyle = light ? lin(c, 0, 0, len, 0, '#ffd25a', '#ffe695', '#fff8d8') : lin(c, 0, 0, len, 0, '#d98c18', '#fbbf3a', '#ffeaa0'); c.fill(); c.strokeStyle = '#b8720f'; c.lineWidth = 1.2; c.stroke(); c.restore();
  }
  function wing2(c, d, open, t) {
    c.save(); c.translate(d * 20, 16); c.scale(d * 0.93, 0.98); c.rotate(0.1 - open * 0.2 + Math.sin(t * 5.2) * (0.03 + open * 0.05));
    // перья растут вдоль дуги крыла: снизу короткие, сверху длинные и смотрят вверх
    const at = k => [6 + 34 * k + 4 * k * k, 2 - 6 * k - 30 * k * k], row = (n, a0, a1, l0, l1, w, off, light) => { for (let i = 0; i < n; i++) { const k = i / (n - 1), [x, y] = at(k * off); c.save(); c.translate(x, y); plume(c, a0 + (a1 - a0) * Math.pow(k, 0.9), l0 + (l1 - l0) * k, w * (1 - k * 0.18), light); c.restore(); } };
    row(7, 0.62, -0.98, 27, 30, 13, 1, 0); row(5, 0.55, -0.85, 18, 19, 10.5, 0.86, 1);
    c.beginPath(); c.moveTo(-2, 0); c.bezierCurveTo(16, -9, 33, -17, 42, -46); c.bezierCurveTo(44, -54, 50, -52, 50, -44); c.bezierCurveTo(48, -22, 34, -4, 12, 6); c.quadraticCurveTo(2, 9, -2, 6); c.closePath(); c.fillStyle = lin(c, 0, 0, 48, -50, '#f0a92a', '#ffd662', '#fff6cc'); c.fill(); c.strokeStyle = '#b8720f'; c.lineWidth = 1.2; c.stroke();
    c.beginPath(); c.moveTo(45, -43); c.bezierCurveTo(41, -25, 31, -13, 14, -4); c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 1.8; c.lineCap = 'round'; c.stroke();
    c.restore();
  }
  function head2(c, open, t, sway, blink, smile) {
    c.save(); c.translate(sway * 3.4 * (1 - open * 0.5), -27 + (1 - open) * 7); c.rotate(sway * (0.09 - open * 0.045));
    for (const d of [-1, 1]) { ell(c, d * 24, -28, 12.5, 12.5); c.fillStyle = fur(c, d * 24, -28, 12.5); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.5; c.stroke(); ell(c, d * 23.5, -26.5, 7.4, 7.6); c.fillStyle = '#eeae9b'; c.fill(); }
    c.beginPath(); c.moveTo(0, -37); c.bezierCurveTo(23, -37, 34, -19, 34, 1); c.bezierCurveTo(34, 21, 20, 30, 0, 30); c.bezierCurveTo(-20, 30, -34, 21, -34, 1); c.bezierCurveTo(-34, -19, -23, -37, 0, -37); c.closePath(); c.fillStyle = fur(c, 0, -4, 34); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.6; c.stroke();
    const lx = sway * 6 * (1 - open * 0.65), ey = 5.5 + (1 - open) * 2.5; c.fillStyle = 'rgba(240,150,120,0.28)'; for (const d of [-1, 1]) { ell(c, lx * 0.7 + d * 19, ey + 8, 6, 4); c.fill(); }
    ell(c, lx, 18, 13.5, 10); c.fillStyle = '#fff6e4'; c.fill(); c.strokeStyle = 'rgba(160,116,68,0.3)'; c.lineWidth = 1; c.stroke();
    const see = open > 0.45 && !blink, INK = '#1d120b'; c.lineCap = 'round';
    for (const d of [-1, 1]) { const x = lx * 0.85 + d * 12.5; c.strokeStyle = c.fillStyle = INK; if (see) { ell(c, x, ey, 4, 4.8); c.fill(); c.fillStyle = '#fff'; ell(c, x - 1.2, ey - 1.7, 1.5, 1.7); c.fill(); } else { c.lineWidth = 2; c.beginPath(); c.moveTo(x - 5, ey); c.quadraticCurveTo(x, ey + 3.4, x + 5, ey); c.stroke(); c.lineWidth = 1.2; c.beginPath(); c.moveTo(x + d * 4, ey + 0.8); c.lineTo(x + d * 6.6, ey + 2.4); c.moveTo(x + d * 2, ey + 1.7); c.lineTo(x + d * 3.8, ey + 4); c.stroke(); } }
    const nx = lx * 1.2, m = smile * 7.5; if (smile > 0.25) { c.beginPath(); c.moveTo(nx - 7.5, 19.5); c.quadraticCurveTo(nx, 22, nx + 7.5, 19.5); c.quadraticCurveTo(nx + 5, 20 + m, nx, 20.5 + m); c.quadraticCurveTo(nx - 5, 20 + m, nx - 7.5, 19.5); c.fillStyle = '#93402f'; c.fill(); c.fillStyle = '#f39a8c'; ell(c, nx, 19 + m * 0.84, 3.2, m * 0.22); c.fill(); }
    else { c.strokeStyle = '#6b4428'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(nx, 16); c.lineTo(nx, 19.5); c.moveTo(nx - 6, 20); c.quadraticCurveTo(nx - 3, 23, nx, 19.5); c.quadraticCurveTo(nx + 3, 23, nx + 6, 20); c.stroke(); }
    c.fillStyle = INK; c.beginPath(); c.moveTo(nx - 6, 10.8); c.quadraticCurveTo(nx, 7.8, nx + 6, 10.8); c.quadraticCurveTo(nx + 4, 16.6, nx, 17); c.quadraticCurveTo(nx - 4, 16.6, nx - 6, 10.8); c.fill(); c.fillStyle = 'rgba(255,255,255,0.7)'; ell(c, nx - 1.6, 11.3, 2.1, 1); c.fill(); c.restore();
  }
  function foot2(c, d, t) {
    c.save(); c.translate(d * 46, 57); c.rotate(d * (0.24 + Math.sin(t * 2.2 + d) * 0.035)); ell(c, 0, 0, 19, 18.5); c.fillStyle = fur(c, 0, 0, 19); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.5; c.stroke(); ell(c, -d * 1.5, 1, 14, 14); c.fillStyle = '#fbe4c1'; c.fill();
    c.fillStyle = '#4b2a18'; c.save(); c.translate(-d * 1.5, 6); heart(c, 12.5); c.fill(); c.restore(); for (const [x, y] of [[-8.6, -2], [0, -7], [8.6, -2]]) { ell(c, x - d * 1.5, y, 2.9, 3.6); c.fill(); } c.restore();
  }
  function star(c, r, k) { // восемь лучей: четыре длинных, четыре коротких
    c.beginPath(); for (let i = 0; i < 16; i++) { const R = i % 2 ? r * 0.36 : i % 4 ? r * 0.62 : i % 8 ? r * 0.8 : r * 1.12, w = i * Math.PI / 8 - Math.PI / 2; c[i ? 'lineTo' : 'moveTo'](Math.cos(w) * R, Math.sin(w) * R); } c.closePath();
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, '#ffffff'); g.addColorStop(0.28 + k * 0.12, '#fffbe0'); g.addColorStop(0.62, '#ffe470'); g.addColorStop(1, '#ffc02a'); c.fillStyle = g; c.fill(); c.strokeStyle = '#e59a12'; c.lineWidth = 1.2; c.stroke();
  }
  function drawStar(c, o) {
    const t = o.t, a = Math.max(0, o.a), q = (a + 2.6) % 3.1, // круг 3,1 с: вспышка и улыбка, моргнул, спокойно держит звезду, обнимает и качается
      open = 1 - sm((q - 1.7) / 0.2) + sm((q - 2.98) / 0.12), smile = q < 1.2 ? 1 - sm((q - 0.8) / 0.18) : sm((q - 2.98) / 0.12), burst = cl(q / 0.12) * cl(1 - (q - 0.3) / 0.85), hug = cl((q - 1.75) / 1.3), sway = Math.sin(t * 2) * 0.35 * open - Math.sin(hug * Math.PI * 3) * (1 - open * 0.6), hop = Math.sin(cl(q / 0.45) * Math.PI) * 3 - Math.sin(cl((q - 0.85) / 0.35) * Math.PI) * 2, k = 0.6 + 0.4 * back(a / 0.4);
    c.save(); c.scale(k, k); c.lineJoin = 'round'; c.fillStyle = 'rgba(0,0,0,0.28)'; ell(c, 0, 75, 58, 5.5); c.fill();
    if (burst > 0) { c.save(); c.translate(0, 20); c.rotate(t * 0.3); const g = c.createRadialGradient(0, 0, 10, 0, 0, 92); g.addColorStop(0, `rgba(255,236,140,${0.85 * burst})`); g.addColorStop(1, 'rgba(255,215,90,0)'); c.fillStyle = g; for (let i = 0; i < 10; i++) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 92, i * TAU / 10, (i + 0.46) * TAU / 10); c.fill(); } c.restore(); }
    c.save(); const br = 1 + Math.sin(t * 2.4) * 0.008; c.translate(0, 74); c.scale(2 - br, br); c.translate(0, -74 - open * 1.5 - hop);
    wing2(c, -1, open, t); wing2(c, 1, open, t);
    const robe = () => { c.beginPath(); c.moveTo(-20, 2); c.bezierCurveTo(-34, 18, -37, 46, -38, 68); c.quadraticCurveTo(0, 80, 38, 68); c.bezierCurveTo(37, 46, 34, 18, 20, 2); c.closePath(); };
    robe(); c.fillStyle = lin(c, 0, 0, 0, 76, '#ffffff', '#f7f2ea', '#ddd3c6'); c.fill(); c.strokeStyle = '#b39f86'; c.lineWidth = 1.5; c.stroke();
    c.strokeStyle = 'rgba(150,130,108,0.42)'; c.lineWidth = 1.3; c.beginPath(); for (const x of [-25, -13]) { c.moveTo(x * 0.7, 42); c.quadraticCurveTo(x * 0.95, 56, x, 70); } c.stroke();
    // лента через плечо: голубая, а у номера — из флага страны
    c.save(); robe(); c.clip(); const sash = () => { c.beginPath(); c.moveTo(12, -2); c.bezierCurveTo(20, 18, 2, 40, -4, 80); c.lineTo(19, 80); c.bezierCurveTo(20, 52, 36, 30, 33, 2); c.closePath(); }; sash(); c.save(); c.clip(); if (o.cc) { c.transform(1, 0, -0.2, 1, 0, 0); window.FLAGS.draw(c, o.cc, 11, 0, 27, 80); c.transform(1, 0, 0.2, 1, 0, 0); } else { c.fillStyle = lin(c, 0, 0, 34, 0, '#4f9fe0', '#9fd4fb', '#5aa9e6'); c.fillRect(-10, -4, 60, 90); }
    c.strokeStyle = 'rgba(0,20,60,0.22)'; c.lineWidth = 2.4; for (const x of [0, 8]) { c.beginPath(); c.moveTo(19 + x, -2); c.bezierCurveTo(26 + x * 0.6, 20, 6 + x, 42, 3 + x, 80); c.stroke(); } c.restore(); sash(); c.strokeStyle = 'rgba(30,60,110,0.55)'; c.lineWidth = 1.3; c.stroke(); c.restore();
    c.beginPath(); c.moveTo(-38, 67); c.quadraticCurveTo(0, 79, 38, 67); c.lineWidth = 6; c.strokeStyle = '#b8740e'; c.stroke(); c.lineWidth = 4; c.strokeStyle = lin(c, -38, 0, 38, 0, '#ffc83a', '#fff2b4', '#ffb91f'); c.stroke();
    foot2(c, -1, t); foot2(c, 1, t); head2(c, open, t, sway, q > 0.88 && q < 1.02, smile);
    c.save(); c.translate(0, 7); halo(c, t, sway, open); c.restore();
    // звезда
    const s = 21 + open * 9 + Math.sin(t * 5) * (0.6 + burst * 1.4); c.save(); c.translate(0, 35 - open * 2); const R = 32 + open * 14, g = c.createRadialGradient(0, 0, 2, 0, 0, R), A = 0.35 + open * 0.6; g.addColorStop(0, `rgba(255,252,220,${A})`); g.addColorStop(0.45, `rgba(255,232,120,${A * 0.55})`); g.addColorStop(1, 'rgba(255,220,90,0)'); c.fillStyle = g; c.fillRect(-R, -R, R * 2, R * 2);
    c.rotate(Math.sin(t * 1.6) * 0.06); star(c, s, open); c.restore();
    arm(c, -1, open * 0.72); arm(c, 1, open * 0.72); c.restore();
    if (q > 0.05 && q < 1.35) { const al = c.globalAlpha, v = (q - 0.05) / 1.3; c.fillStyle = '#fff3b0'; for (let i = 0; i < 18; i++) { const w = i * 2.39996, r = 46 + (1 - Math.pow(1 - v, 2.4)) * (24 + (i * 7) % 26); c.globalAlpha = al * cl((1 - v) * 1.8) * (0.55 + 0.45 * Math.sin(t * 9 + i * 1.7)); spark(c, Math.cos(w) * r, Math.sin(w) * r * 0.86 - 2 + v * v * 10, 2.4 + (i % 4) * 1.2); } c.globalAlpha = al; }
    c.restore();
  }
  window.BEAR = { draw, star: drawStar };
  if (window.ART) { // мишка среди обычных подарков, без номера
    const was = ART.draw; ART.list.unshift({ id: 'angel', name: 'Мишка-ангел', color: '#e9b44c' });
    ART.draw = (ctx, id, cx, cy, size, t) => { if (id !== 'angel') return was(ctx, id, cx, cy, size, t); ctx.save(); ctx.translate(cx, cy + size * 0.04); ctx.scale(size / 176, size / 176); drawStar(ctx, { a: t + 0.6, t }); ctx.restore(); };
  }
})();
