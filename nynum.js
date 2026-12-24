/* Новогодние NFT-номера: шар, носок, снеговик, ёлка, часы. Всё нарисовано здесь.
   Каждый рисунок — функция (c, {cc, a, t}): центр (0,0), примерно ±80; a — возраст карточки, t — время ролика. */
window.NYNUM = (() => {
  const TAU = Math.PI * 2, cl = v => v < 0 ? 0 : v > 1 ? 1 : v, sm = v => { v = cl(v); return v * v * (3 - 2 * v); }, back = v => { v = cl(v) - 1; return 1 + 2.4 * v * v * v + 1.4 * v * v; };
  const rnd = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const st = (g, ...q) => { for (let i = 0; i < q.length; i += 2) g.addColorStop(q[i], q[i + 1]); return g; };
  const ln = (c, x0, y0, x1, y1, ...q) => st(c.createLinearGradient(x0, y0, x1, y1), ...q), rd = (c, x, y, r0, x1, y1, r1, ...q) => st(c.createRadialGradient(x, y, r0, x1, y1, r1), ...q);
  const dot = (c, x, y, r, ry = r, a = 0) => { c.beginPath(); c.ellipse(x, y, r, ry, a, 0, TAU); };
  const gold = (c, x0, y0, x1, y1) => ln(c, x0, y0, x1, y1, 0, '#b66d0c', 0.3, '#f9b52c', 0.52, '#fff0a8', 0.75, '#ffc233', 1, '#c57a10');
  const spark = (c, x, y, r) => { c.beginPath(); for (let i = 0; i < 8; i++) { const q = i % 2 ? r * 0.16 : r, w = i * Math.PI / 4; c.lineTo(x + Math.sin(w) * q, y - Math.cos(w) * q); } c.closePath(); c.fill(); };
  const star5 = (c, r) => { c.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? r * 0.46 : r, w = i * Math.PI / 5; c.lineTo(Math.sin(w) * q, -Math.cos(w) * q); } c.closePath(); };
  // статичные куски рисуем один раз
  let KEEP = new Map(); window.FLAGS.onready(() => { KEEP = new Map(); });
  const Q = 5; function bake(c, key, x, y, w, h, paint) { let v = KEEP.get(key); if (!v) { v = document.createElement('canvas'); v.width = w * Q; v.height = h * Q; const k = v.getContext('2d'); k.scale(Q, Q); k.translate(-x, -y); k.lineJoin = k.lineCap = 'round'; paint(k); KEEP.set(key, v); if (KEEP.size > 120) KEEP.delete(KEEP.keys().next().value); } c.imageSmoothingQuality = 'high'; c.drawImage(v, x, y, w, h); }

  // флаг, натянутый на шар
  function orb(c, cc, x, y, r, big) {
    c.save(); c.translate(x, y); c.scale(r / 50, r / 50); bake(c, 'orb' + cc, -52, -52, 104, 104, k => {
      const s = document.createElement('canvas'); s.width = 780; s.height = 520; window.FLAGS.draw(s.getContext('2d'), cc, 0, 0, 780, 520); k.save(); dot(k, 0, 0, 50); k.clip();
      for (let i = -50; i < 50; i += 0.25) { const n = i / 50, hh = Math.sqrt(Math.max(0, 1 - n * n)) * 50 + 0.4, u = Math.asin(n) / (Math.PI / 2); k.drawImage(s, Math.max(0, Math.min(777, 390 + u * 375)), 0, 2, 520, i, -hh, 0.5, hh * 2); }
      k.fillStyle = rd(k, -14, -18, 6, 0, 0, 51, 0, 'rgba(255,255,255,0.18)', 0.45, 'rgba(0,0,0,0)', 0.8, 'rgba(0,0,20,0.28)', 1, 'rgba(0,0,20,0.6)'); k.fillRect(-50, -50, 100, 100);
      k.strokeStyle = 'rgba(255,235,190,0.35)'; k.lineWidth = 3; k.beginPath(); k.arc(0, 0, 46, 0.5, 1.7); k.stroke(); k.restore();
      k.fillStyle = ln(k, -30, -38, -10, -8, 0, 'rgba(255,255,255,0.95)', 1, 'rgba(255,255,255,0.05)'); dot(k, -20, -25, 15, 9, -0.7); k.fill(); k.fillStyle = 'rgba(255,255,255,0.75)'; dot(k, -34, -5, 2.4, 4, 0.2); k.fill();
    }); c.restore();
  }
  // хвойная ветка с шапками снега
  function branch(c) {
    bake(c, 'branch', -90, -104, 180, 62, k => { const r = rnd(91); for (const d of [-1, 1]) for (let q = 0; q < 3; q++) for (let i = 0; i < 46; i++) { const f = i / 45, x = d * (4 + f * 72), y = -88 + f * f * 13 + (q - 1) * 1.5, a = (r() - 0.5) * 2.5; k.strokeStyle = ['#123d24', '#1d5c34', '#2b7d47', '#3f9a5c'][Math.floor(r() * 4)]; k.lineWidth = 1.5; k.beginPath(); k.moveTo(x, y); k.lineTo(x + d * (7 + r() * 5) * Math.cos(a), y + 12 * Math.sin(a) + 2); k.stroke(); }
      for (const [x, y, w] of [[-52, -87, 17], [-20, -92, 13], [22, -92, 14], [56, -86, 16]]) { k.fillStyle = ln(k, 0, y - 5, 0, y + 5, 0, '#ffffff', 1, '#c9dcf2'); k.beginPath(); k.moveTo(x - w, y + 3); k.quadraticCurveTo(x - w * 0.7, y - 5, x, y - 5); k.quadraticCurveTo(x + w * 0.7, y - 5, x + w, y + 3); k.quadraticCurveTo(x + w * 0.4, y + 1, x, y + 4); k.quadraticCurveTo(x - w * 0.5, y + 1, x - w, y + 3); k.fill(); } });
  }
  const LIT = ['#ffd24a', '#ff5a4f', '#4fc3ff', '#6fe07a', '#ff8ad0'];
  function lamp(c, x, y, r, i, t, on = 1) { const k = on * (0.45 + 0.55 * Math.max(0, Math.sin(t * 3.2 + i * 1.9))), col = LIT[i % 5], al = c.globalAlpha; c.globalAlpha = al * k * 0.75; c.fillStyle = rd(c, x, y, 0, x, y, r * 4, 0, col, 1, col + '00'); c.fillRect(x - r * 4, y - r * 4, r * 8, r * 8); c.globalAlpha = al; c.fillStyle = on > 0.1 ? col : '#5a5a5a'; dot(c, x, y, r, r * 1.25); c.fill(); c.globalAlpha = al * (0.4 + 0.6 * k); c.fillStyle = '#fff'; dot(c, x - r * 0.25, y - r * 0.35, r * 0.4); c.fill(); c.globalAlpha = al; }
  function flakes(c, t, n = 16) { const al = c.globalAlpha; c.fillStyle = '#fff'; for (let i = 0; i < n; i++) { const v = (i * 0.37 + t * (0.07 + (i % 4) * 0.018)) % 1; c.globalAlpha = al * 0.75 * Math.sin(v * Math.PI); dot(c, -95 + (i * 61.8) % 190 + Math.sin(t * 1.3 + i) * 5, -92 + v * 172, 0.9 + (i % 3) * 0.6); c.fill(); } c.globalAlpha = al; }
  const shade = (c, w, y = 76) => { c.fillStyle = 'rgba(0,0,0,0.12)'; for (const q of [1, 0.86, 0.7]) { dot(c, 0, y, w * q, w * 0.09 * q); c.fill(); } };
  const pop = a => 0.62 + 0.38 * back(a / 0.42);
  const bow = (c, s) => { c.save(); c.scale(s, s); c.strokeStyle = '#8f0f1c'; c.lineWidth = 1; for (const d of [-1, 1]) { c.fillStyle = ln(c, 0, -8, 0, 10, 0, '#ff5a5f', 1, '#b3121f'); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(d * 6, -13, d * 21, -12, d * 18, -1); c.bezierCurveTo(d * 17, 8, d * 6, 6, 0, 0); c.fill(); c.stroke(); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(d * 7, 8, d * 9, 18); c.lineTo(d * 4, 15); c.lineTo(d * 1.5, 18); c.closePath(); c.fill(); c.stroke(); } c.fillStyle = '#ff6d70'; dot(c, 0, 0, 4, 4.4); c.fill(); c.stroke(); c.restore(); };
  function gift(c, x, y, w, h, col, rib) { c.fillStyle = ln(c, x, 0, x + w, 0, 0, col, 1, col); c.fillRect(x, y, w, h); c.fillStyle = 'rgba(0,0,0,0.16)'; c.fillRect(x + w * 0.62, y, w * 0.38, h); c.fillStyle = rib; c.fillRect(x + w * 0.42, y, w * 0.16, h); c.fillRect(x, y + h * 0.36, w, h * 0.13); c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 0.8; c.strokeRect(x, y, w, h); }

  /* 1. Ёлочный шар: качается на ветке, по боку пробегает блик */
  function ball(c, o) {
    const { t, a } = o, w = Math.sin(t * 1.9) * 0.06 + Math.sin(a * 5.2) * 0.3 * Math.exp(-a * 1.7); flakes(c, t);
    c.save(); c.translate(0, -84); c.rotate(w); c.strokeStyle = '#e9c46a'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 30); c.stroke();
    c.fillStyle = rd(c, 0, 98, 40, 0, 98, 78, 0, 'rgba(255,215,130,0.32)', 1, 'rgba(255,215,130,0)'); c.fillRect(-80, 18, 160, 160); orb(c, o.cc, 0, 98, 56);
    c.save(); dot(c, 0, 98, 56); c.clip(); const g = ((t * 0.42) % 1.6) * 230 - 130; c.rotate(0.35); c.fillStyle = ln(c, g, 0, g + 34, 0, 0, 'rgba(255,255,255,0)', 0.5, 'rgba(255,255,255,0.42)', 1, 'rgba(255,255,255,0)'); c.fillRect(g - 10, -10, 60, 240); c.restore();
    c.fillStyle = gold(c, -11, 0, 11, 0); c.beginPath(); c.moveTo(-11, 45); c.lineTo(-9, 34); c.quadraticCurveTo(0, 30, 9, 34); c.lineTo(11, 45); c.quadraticCurveTo(0, 49, -11, 45); c.fill(); c.strokeStyle = '#8f5508'; c.lineWidth = 1; c.stroke(); for (const x of [-6, -2, 2, 6]) { c.beginPath(); c.moveTo(x, 35); c.lineTo(x * 1.15, 46); c.globalAlpha *= 0.5; c.stroke(); c.globalAlpha *= 2; } c.lineWidth = 2; c.strokeStyle = '#ffce4d'; dot(c, 0, 28, 4); c.stroke();
    c.restore(); branch(c); [[-66, -74], [-38, -80], [36, -80], [66, -73]].forEach(([x, y], i) => lamp(c, x, y, 3, i, t)); c.save(); c.translate(0, -84); c.rotate(w * 0.3); bow(c, 1.05); c.restore();
    c.fillStyle = '#fff7d0'; [[-46, -14], [50, 22], [38, -34]].forEach(([x, y], i) => { const k = Math.max(0, Math.sin(t * 2.6 + i * 2.1)); spark(c, x, y, 8 * k); });
  }

  /* 2. Носок: сам из флага, подарки выпрыгивают из него */
  function sock(c, o) {
    const { t, a } = o, w = Math.sin(t * 1.8) * 0.05 + Math.sin(a * 6) * 0.2 * Math.exp(-a * 1.8), up = i => 30 * (1 - back((a - 0.25 - i * 0.13) / 0.4)) + Math.sin(t * 2.4 + i * 1.7) * 1.4; flakes(c, t);
    c.save(); c.translate(4, -86); c.rotate(w); c.translate(-4, 86); c.strokeStyle = '#e8b63c'; c.lineWidth = 3; dot(c, 27, -52, 5, 9, 0.2); c.stroke();
    c.save(); c.beginPath(); c.rect(-90, -110, 180, 66); c.clip(); // то, что выглядывает
    c.save(); c.translate(-23, -38 + up(0)); c.rotate(-0.16); c.lineWidth = 8; c.lineCap = 'butt'; const cane = () => { c.beginPath(); c.moveTo(0, 20); c.lineTo(0, -30); c.arc(-9, -30, 9, 0, -Math.PI, true); c.lineTo(-18, -25); }; c.strokeStyle = '#c9c9d2'; c.lineWidth = 9.4; cane(); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 7.6; cane(); c.stroke(); c.strokeStyle = '#e0202f'; c.setLineDash([5, 6]); cane(); c.stroke(); c.setLineDash([]); c.restore();
    c.save(); c.translate(1, -58 + up(1)); c.rotate(0.07); gift(c, -13, -14, 27, 36, '#2f9e5a', '#ffe08a'); c.translate(1, -15); bow(c, 0.55); c.restore();
    c.save(); c.translate(22, -56 + up(2)); c.rotate(0.24); c.fillStyle = '#7a4d22'; c.fillRect(-1.6, 0, 3.2, 30); c.translate(0, -8); c.fillStyle = gold(c, -13, -13, 13, 13); star5(c, 15); c.fill(); c.strokeStyle = '#a5650c'; c.lineWidth = 1; c.stroke(); c.restore(); c.restore();
    const path = () => { c.beginPath(); c.moveTo(-29, -44); c.lineTo(29, -44); c.bezierCurveTo(30, -14, 28, 8, 34, 20); c.bezierCurveTo(44, 32, 66, 30, 68, 50); c.bezierCurveTo(69, 68, 50, 73, 28, 72); c.bezierCurveTo(-4, 71, -30, 62, -31, 34); c.closePath(); };
    c.save(); c.shadowColor = 'rgba(0,0,0,0.4)'; c.shadowBlur = 14; c.shadowOffsetY = 6; path(); c.fillStyle = '#333'; c.fill(); c.restore(); c.save(); path(); c.clip(); bake(c, 'sock' + o.cc, -44, -46, 124, 122, k => { window.FLAGS.draw(k, o.cc, -44, -34, 124, 108); k.strokeStyle = 'rgba(0,0,0,0.09)'; k.lineWidth = 0.9; for (let y = -44; y < 76; y += 4.4) for (let x = -44; x < 80; x += 5) { k.beginPath(); k.moveTo(x, y); k.lineTo(x + 2.5, y + 3); k.lineTo(x + 5, y); k.stroke(); } }); // вязка
    for (const [q, al] of [[18, 0.08], [11, 0.1], [5, 0.14]]) { path(); c.lineWidth = q; c.strokeStyle = `rgba(0,0,25,${al})`; c.stroke(); } c.fillStyle = ln(c, -30, 0, 30, 0, 0, 'rgba(255,255,255,0)', 0.3, 'rgba(255,255,255,0.28)', 0.55, 'rgba(255,255,255,0)'); c.fillRect(-32, -44, 64, 100); c.restore(); path(); c.lineWidth = 1.2; c.strokeStyle = 'rgba(20,20,40,0.55)'; c.stroke();
    bake(c, 'cuff', -44, -66, 88, 36, k => { const r = rnd(33); for (let i = 0; i < 150; i++) { const x = -35 + r() * 70, y = -57 + r() * 18, q = 4 + r() * 4; k.fillStyle = rd(k, x - 1, y - 2, 0, x, y, q, 0, '#ffffff', 0.7, '#f2f6fc', 1, 'rgba(200,214,234,0.55)'); dot(k, x, y, q); k.fill(); } }); c.restore();
    c.fillStyle = '#fff3b8'; [[-42, -84], [44, -88], [58, -26]].forEach(([x, y], i) => spark(c, x, y, 8 * Math.max(0, Math.sin(t * 2.6 + i * 2)))); 
  }

  /* 3. Снеговик: машет рукой и держит флаг; cloth — ткань на ветру из render.js */
  function snowman(c, o, cloth) {
    const { t, a } = o, col = window.FLAGS.main(o.cc), hop = Math.abs(Math.sin(cl(a / 0.9) * Math.PI * 2)) * 9 * (1 - cl(a / 0.9)), n = Math.sin(t * 2.2) * 0.05; flakes(c, t, 22); shade(c, 66);
    c.fillStyle = ln(c, 0, 62, 0, 80, 0, '#ffffff', 1, '#bcd2ec'); c.beginPath(); c.moveTo(-74, 77); c.quadraticCurveTo(-52, 62, -20, 66); c.quadraticCurveTo(20, 58, 74, 77); c.closePath(); c.fill();
    c.save(); c.translate(-24, -hop); const ballS = (x, y, r) => { dot(c, x, y, r, r * 0.95); c.fillStyle = rd(c, x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.05, 0, '#ffffff', 0.55, '#eef5fd', 0.85, '#c3d8ef', 1, '#9dbadb'); c.fill(); }, stick = (x0, y0, x1, y1, w) => { c.strokeStyle = '#5a3417'; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
    c.save(); c.translate(-27, 22); c.rotate(-0.75 + Math.sin(t * 6) * 0.28); stick(0, 0, -25, -3, 3.4); stick(-18, -2, -25, -11, 2.4); stick(-18, -2, -27, 5, 2.4); c.restore();
    stick(26, 24, 49, 14, 3.4); c.strokeStyle = gold(c, 47, 0, 51, 0); c.lineWidth = 3.4; c.beginPath(); c.moveTo(49, 70); c.lineTo(49, -66); c.stroke(); c.fillStyle = '#ffd75e'; dot(c, 49, -69, 4); c.fill(); cloth(c, o.cc, 81, -42, 62, t);
    ballS(0, 42, 34); c.fillStyle = '#23262e'; for (const y of [28, 41, 54]) { dot(c, 1, y, 2.9); c.fill(); }
    c.save(); c.translate(0, 8); c.rotate(n); ballS(0, -16, 25);
    c.fillStyle = '#1b1e25'; const bl = (t % 3.4) > 3.25 ? 0.15 : 1; for (const d of [-1, 1]) { dot(c, 2 + d * 8.5, -20, 3, 3.5 * bl); c.fill(); } c.fillStyle = '#fff'; if (bl === 1) for (const d of [-1, 1]) { dot(c, 1.2 + d * 8.5, -21.4, 1); c.fill(); }
    c.fillStyle = 'rgba(255,120,120,0.35)'; for (const d of [-1, 1]) { dot(c, 2 + d * 15, -12, 4.4, 3); c.fill(); } c.strokeStyle = '#1b1e25'; c.lineWidth = 1.8; c.beginPath(); c.arc(2, -13, 9, 0.5, Math.PI - 0.5); c.stroke();
    c.fillStyle = ln(c, 0, -18, 0, -10, 0, '#ffb04a', 1, '#e8690f'); c.beginPath(); c.moveTo(1, -17.5); c.lineTo(21, -12); c.lineTo(1, -11.5); c.quadraticCurveTo(-2, -14.5, 1, -17.5); c.fill();
    c.save(); c.translate(-2, -36); c.rotate(-0.1); c.fillStyle = ln(c, -16, 0, 16, 0, 0, '#17181d', 0.35, '#4a4e5a', 1, '#121317'); c.beginPath(); c.moveTo(-15, 1); c.lineTo(-17, -29); c.quadraticCurveTo(0, -34, 17, -29); c.lineTo(15, 1); c.closePath(); c.fill(); c.fillStyle = col; c.fillRect(-15.6, -8, 31.2, 7); c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(-9, -8, 5, 7); c.fillStyle = ln(c, -26, 0, 26, 0, 0, '#17181d', 0.35, '#565b68', 1, '#121317'); dot(c, 0, 1, 26, 5); c.fill(); c.fillStyle = '#fff'; dot(c, -3, -30.5, 13, 3.6); c.fill(); c.restore(); c.restore();
    // шарф в цвет страны
    c.fillStyle = col; c.strokeStyle = 'rgba(0,0,0,0.28)'; c.lineWidth = 1; const s1 = Math.sin(t * 3.4) * 4; c.beginPath(); c.moveTo(-13, 17); c.quadraticCurveTo(-20 - s1, 28, -17 - s1, 42); c.lineTo(-6 - s1, 43); c.quadraticCurveTo(-7, 30, -3, 19); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-23, 9); c.quadraticCurveTo(0, 20, 23, 9); c.quadraticCurveTo(27, 14, 23, 19); c.quadraticCurveTo(0, 30, -23, 19); c.quadraticCurveTo(-27, 14, -23, 9); c.fill(); c.stroke(); c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = 2; for (const x of [-15, -5, 6, 16]) { c.beginPath(); c.moveTo(x, 13 + (1 - x * x / 400) * 2); c.lineTo(x + 1, 24 - x * x / 100); c.stroke(); } c.restore();
  }

  /* 4. Ёлка: огни загораются снизу вверх, потом вспыхивает звезда; на ветках шары-флаги */
  function tree(c, o) {
    const { t, a } = o, on = a * 90; flakes(c, t, 18); shade(c, 60); const col = window.FLAGS.main(o.cc);
    c.fillStyle = rd(c, 0, 0, 10, 0, 0, 95, 0, 'rgba(255,205,110,0.28)', 1, 'rgba(255,205,110,0)'); c.fillRect(-95, -95, 190, 190);
    bake(c, 'tree', -72, -84, 144, 162, k => { k.fillStyle = ln(k, -8, 0, 8, 0, 0, '#4d2c12', 0.5, '#8a5528', 1, '#432510'); k.fillRect(-8, 56, 16, 18);
      for (const [y0, y1, w] of [[4, 62, 62], [-30, 32, 48], [-66, 0, 33]]) { const n = 6, P = () => { k.beginPath(); k.moveTo(0, y0); k.quadraticCurveTo(w * 0.35, y0 + (y1 - y0) * 0.6, w, y1 - 6); for (let i = 0; i < n; i++) { const x0 = w - i * 2 * w / n, x1 = x0 - 2 * w / n; k.quadraticCurveTo((x0 + x1) / 2, y1 + 9, x1, y1 - 6 + (i === n - 1 ? 0 : 5)); } k.quadraticCurveTo(-w * 0.35, y0 + (y1 - y0) * 0.6, 0, y0); k.closePath(); };
        k.save(); k.shadowColor = 'rgba(0,0,0,0.45)'; k.shadowBlur = 5 * Q; k.shadowOffsetY = 3 * Q; P(); k.fillStyle = ln(k, 0, y0, 0, y1, 0, '#3fae68', 0.55, '#1f7a45', 1, '#0f4c2a'); k.fill(); k.restore(); k.save(); P(); k.clip(); const r = rnd(7 + w); for (let i = 0; i < 90; i++) { const x = (r() - 0.5) * 2 * w, y = y0 + r() * (y1 - y0 + 6); k.strokeStyle = r() < 0.5 ? 'rgba(130,225,150,0.35)' : 'rgba(5,45,25,0.35)'; k.lineWidth = 1.2; k.beginPath(); k.moveTo(x, y); k.lineTo(x + x / w * 7, y + 6); k.stroke(); } k.restore();
        k.fillStyle = 'rgba(255,255,255,0.92)'; for (let i = 0; i < n; i++) { const x = w - (i + 0.5) * 2 * w / n; dot(k, x, y1 + 1.2 - Math.abs(x) / w * 2, w / n * 0.82, 2.7); k.fill(); } } });
    [[-40, 47], [-14, 55], [15, 52], [41, 46], [-29, 18], [2, 25], [30, 17], [-15, -13], [16, -11], [0, -38]].forEach(([x, y], i) => lamp(c, x, y, 2.5, i, t, cl((on - (62 - y)) / 14)));
    [[-27, 35, 11], [27, 35, 11], [0, 5, 12.5], [-19, -1, 6.5], [20, 2, 6.5], [1, -24, 7.5]].forEach(([x, y, r], i) => { c.save(); c.translate(x, y - r); c.rotate(Math.sin(t * 2.1 + i * 1.3) * 0.12); c.fillStyle = '#f2c14e'; c.fillRect(-1.8, -2.6, 3.6, 3.6); orb(c, o.cc, 0, r, r); c.restore(); });
    gift(c, -52, 54, 24, 21, col, '#fff2c0'); gift(c, 30, 58, 28, 17, '#d8a22a', '#b3121f'); c.save(); c.translate(-40, 53); bow(c, 0.5); c.restore();
    const k = sm((a - 1.35) / 0.25), pu = 1 + 0.06 * Math.sin(t * 4) + 0.5 * cl((a - 1.35) / 0.12) * cl(1 - (a - 1.45) / 0.5); c.save(); c.translate(0, -70); if (k > 0) { c.save(); c.globalAlpha *= k; c.fillStyle = rd(c, 0, 0, 2, 0, 0, 40 * pu, 0, 'rgba(255,240,170,0.85)', 1, 'rgba(255,215,90,0)'); c.fillRect(-60, -60, 120, 120); c.fillStyle = 'rgba(255,250,215,0.8)'; c.rotate(t * 0.3); spark(c, 0, 0, 27 * pu); c.restore(); } c.scale(pu, pu); star5(c, 13); c.fillStyle = k > 0.4 ? gold(c, -11, -11, 11, 11) : '#a9803a'; c.fill(); c.strokeStyle = '#9a5e0b'; c.lineWidth = 1; c.stroke(); c.restore();
  }

  /* 5. Часы: стрелка дотикивает до полуночи — салют */
  function clock(c, o) {
    const { t, a } = o, q = a % 6, tick = Math.min(4, Math.floor(q / 0.35)), f = cl((q - tick * 0.35) / 0.13), left = q >= 1.75 ? 0 : 5 - tick - back(f), mid = 1.6, col = window.FLAGS.main(o.cc), al = c.globalAlpha;
    // салют позади часов
    [[-58, -52, 0, '#ffd45e'], [60, -46, 0.22, col], [-66, 22, 0.5, '#ff6f61'], [68, 26, 0.72, '#7fd6ff'], [0, -80, 0.95, '#ffe9a8'], [-52, -62, 1.7, col], [58, -56, 1.95, '#ffd45e'], [66, 12, 2.4, '#ff8fcf'], [-68, 0, 2.7, '#8df0a8']].forEach(([x, y, d, k], j) => { const v = (q - mid - d) / 1.15; if (v <= 0 || v >= 1) return; const e = 1 - Math.pow(1 - v, 3); c.strokeStyle = c.fillStyle = k; c.lineCap = 'round'; for (let i = 0; i < 16; i++) { const w = i * TAU / 16 + j, r1 = e * (i % 2 ? 34 : 25), r0 = Math.max(0, r1 - 9 * (1 - v)); c.globalAlpha = al * cl((1 - v) * 1.7); c.lineWidth = 1.8; c.beginPath(); c.moveTo(x + Math.cos(w) * r0, y + Math.sin(w) * r0 + v * v * 9); c.lineTo(x + Math.cos(w) * r1, y + Math.sin(w) * r1 + v * v * 9); c.stroke(); dot(c, x + Math.cos(w) * r1, y + Math.sin(w) * r1 + v * v * 9, 1.5); c.fill(); } c.globalAlpha = al; });
    const hit = cl((q - mid) / 0.06) * cl(1 - (q - mid) / 0.9); c.save(); c.scale(1 + hit * 0.05, 1 + hit * 0.05); c.rotate(Math.sin(q * 26) * 0.02 * hit); c.fillStyle = rd(c, 0, 4, 50, 0, 4, 90, 0, `rgba(255,214,110,${0.3 + hit * 0.5})`, 1, 'rgba(255,214,110,0)'); c.fillRect(-90, -86, 180, 180);
    bake(c, 'clock' + o.cc, -72, -72, 144, 152, k => { k.save(); k.shadowColor = 'rgba(0,0,0,0.5)'; k.shadowBlur = 8 * Q; k.shadowOffsetY = 4 * Q; dot(k, 0, 4, 64); k.fillStyle = gold(k, -50, -50, 50, 60); k.fill(); k.restore(); dot(k, 0, 4, 64); k.lineWidth = 1.4; k.strokeStyle = '#8a5206'; k.stroke(); dot(k, 0, 4, 57); k.fillStyle = '#7d4a07'; k.fill(); k.save(); dot(k, 0, 4, 55); k.clip(); window.FLAGS.draw(k, o.cc, -83, -51, 166, 110); k.fillStyle = rd(k, 0, 4, 26, 0, 4, 56, 0, 'rgba(10,14,40,0.05)', 0.6, 'rgba(10,14,40,0.34)', 1, 'rgba(10,14,40,0.74)'); k.fillRect(-60, -56, 120, 120); k.restore();
      for (let i = 0; i < 60; i++) { k.save(); k.translate(0, 4); k.rotate(i * TAU / 60); k.fillStyle = i % 5 ? 'rgba(255,255,255,0.65)' : '#ffe08a'; k.fillRect(i % 5 ? -0.5 : -1.1, -53, i % 5 ? 1 : 2.2, i % 5 ? 3 : 5); k.restore(); }
      k.textAlign = 'center'; k.textBaseline = 'middle'; k.font = '700 11px Georgia, "Times New Roman", serif'; ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((s, i) => { const w = i * TAU / 12, x = Math.sin(w) * 41, y = 4.5 - Math.cos(w) * 41; k.lineWidth = 2.6; k.strokeStyle = 'rgba(15,12,30,0.75)'; k.strokeText(s, x, y); k.fillStyle = '#fff3c6'; k.fillText(s, x, y); }); });
    const hand = (ang, len, w) => { c.save(); c.translate(0, 4); c.rotate(ang); c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 5; c.beginPath(); c.moveTo(-w, 9); c.lineTo(-w * 0.8, -len * 0.62); c.lineTo(-w * 1.9, -len * 0.7); c.lineTo(0, -len); c.lineTo(w * 1.9, -len * 0.7); c.lineTo(w * 0.8, -len * 0.62); c.lineTo(w, 9); c.closePath(); c.fillStyle = gold(c, -w * 2, 0, w * 2, 0); c.fill(); c.shadowBlur = 0; c.strokeStyle = '#6a3c04'; c.lineWidth = 0.9; c.stroke(); c.restore(); };
    hand(-left * TAU / 60 / 12, 27, 2.4); hand(-left * TAU / 60, 46, 1.9); c.fillStyle = gold(c, -5, -1, 5, 9); dot(c, 0, 4, 5); c.fill(); c.strokeStyle = '#6a3c04'; c.lineWidth = 0.9; c.stroke();
    c.fillStyle = ln(c, -40, -40, 0, 10, 0, 'rgba(255,255,255,0.4)', 1, 'rgba(255,255,255,0)'); c.beginPath(); c.arc(0, 4, 54, Math.PI * 0.95, Math.PI * 1.55); c.quadraticCurveTo(-24, -22, -53, 12); c.fill();
    c.save(); c.translate(0, 64); for (const d of [-1, 1]) for (let i = 0; i < 7; i++) { c.save(); c.translate(d * (8 + i * 4), 1 - i * 1.7); c.rotate(d * (0.9 - i * 0.12)); c.fillStyle = i % 2 ? '#2b7d47' : '#1d5c34'; dot(c, 0, 0, 3, 9); c.fill(); c.restore(); } bow(c, 0.85); c.restore(); c.restore();
  }
  const wrap = f => (c, o, ...r) => { c.save(); c.lineJoin = 'round'; const k = pop(o.a); c.scale(k, k); f(c, o, ...r); c.restore(); };
  return { ball: wrap(ball), sock: wrap(sock), snowman: wrap(snowman), tree: wrap(tree), clock: wrap(clock) };
})();
