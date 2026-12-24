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
  window.BEAR = { draw };
  if (window.ART) { // мишка среди обычных подарков, без номера
    const was = ART.draw; ART.list.unshift({ id: 'angel', name: 'Мишка-ангел', color: '#e9b44c' });
    ART.draw = (ctx, id, cx, cy, size, t) => { if (id !== 'angel') return was(ctx, id, cx, cy, size, t); ctx.save(); ctx.translate(cx, cy + size * 0.04); ctx.scale(size / 176, size / 176); draw(ctx, { a: t + 0.6, t }); ctx.restore(); };
  }
})();
