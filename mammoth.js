/* © 2026 Cove (@covesms). Все права защищены: код и дизайн студии нельзя копировать без разрешения автора. All rights reserved, see LICENSE. */
/* Мамонт — своя коллекция NFT студии (Cove Mammoth). В основе картинка владельца gifts/mammoth.webp: перекрашиваем мех, оживляем и надеваем шапки.
   MAMMOTH.draw(c, { skin, t, a, cc, happy }) — середина в (0, 0), размах примерно ±80. t — секунды, движение повторяется каждые 4 с.
   cc — страна: перед мамонтом сердце-флаг с бантом. MAMMOTH.gifts — карточки для GIFTS, MAMMOTH.icon — значки узоров, MAMMOTH.ready — картинка загрузилась. */
(() => {
  const TAU = Math.PI * 2, LOOP = 4, N0 = 800, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  const rnd = s => () => { s = s + 0x6D2B79F5 | 0; let q = Math.imul(s ^ s >>> 15, 1 | s); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; return ((q ^ q >>> 14) >>> 0) / 4294967296; };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), ramp = (P, k) => { k = cl(k) * (P.length - 1); const i = Math.min(P.length - 2, Math.floor(k)), a = P[i], b = P[i + 1], f = k - i; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; };
  const ell = (c, x, y, rx, ry, rot = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); };
  const lin = (c, x0, y0, x1, y1, ...s) => { const g = c.createLinearGradient(x0, y0, x1, y1); s.forEach((q, i) => g.addColorStop(i / (s.length - 1), q)); return g; };
  const rad = (c, x, y, r, ...s) => { const g = c.createRadialGradient(x - r * 0.32, y - r * 0.42, r * 0.04, x, y, r); s.forEach((q, i) => g.addColorStop(i / (s.length - 1), q)); return g; };
  const heart = (c, s) => { c.beginPath(); c.moveTo(0, -0.24 * s); c.bezierCurveTo(-0.1 * s, -0.5 * s, -0.56 * s, -0.5 * s, -0.54 * s, -0.08 * s); c.bezierCurveTo(-0.52 * s, 0.2 * s, -0.16 * s, 0.34 * s, 0, 0.52 * s); c.bezierCurveTo(0.16 * s, 0.34 * s, 0.52 * s, 0.2 * s, 0.54 * s, -0.08 * s); c.bezierCurveTo(0.56 * s, -0.5 * s, 0.1 * s, -0.5 * s, 0, -0.24 * s); c.closePath(); };
  const star = (c, r, n = 5, k = 0.45) => { c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r * k : r; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); };

  /* ---------- расцветки: fur — мех от тени к свету (нет — родной цвет), tusk — бивни, bk — фон карточки [середина, край, узор] ---------- */
  const SK = {
    ginger: { name: 'Ginger', bk: ['#e8b765', '#a8712a', '#6e430e'], bn: 'Amber', sym: 'paw' },
    ice: { name: 'Ice Age', fur: ['#0d3560', '#2a78b8', '#62b6e8', '#a9def8', '#f4fdff'], tusk: ['#58aee0', '#c4eeff', '#ffffff'], bk: ['#6cb6e6', '#2f6fae', '#174a80'], bn: 'Celtic Blue', sym: 'flake', glass: 1 },
    santa: { name: 'Santa', bk: ['#d9545a', '#97242c', '#5e0f18'], bn: 'Fire Engine', sym: 'tree', hat: 'santa' },
    gold: { name: 'Pure Gold', fur: ['#4c2a00', '#a86c04', '#e8ac1c', '#ffdb63', '#fffbe0'], tusk: ['#8f8f9c', '#e8e8f0', '#ffffff'], bk: ['#3c3f45', '#1b1d21', '#000000'], bn: 'Black', sym: 'crown', hat: 'crown' },
    onyx: { name: 'Night Boss', fur: ['#020203', '#101116', '#2a2c35', '#50545f', '#a4abba'], tusk: ['#9c6a08', '#f0be3e', '#fff0b0'], bk: ['#6b7079', '#363a41', '#101215'], bn: 'Onyx Black', sym: 'star', hat: 'shades' },
    lilac: { name: 'Lilac Dream', fur: ['#2f1a68', '#6a48b8', '#a182e4', '#cdb8fb', '#fbf7ff'], tusk: ['#b7a0d8', '#f6efff', '#ffffff'], bk: ['#b79aec', '#7a55c4', '#4a2c92'], bn: 'Lavender', sym: 'heart', hat: 'bow' },
    candy: { name: 'Candy Cane', fur: ['#6e123c', '#c43f78', '#f07aa8', '#ffb3cd', '#fff2f7'], tusk: ['#d8d8e0', '#ffffff', '#ffffff'], cane: [214, 38, 54], bk: ['#f29ab8', '#c4507e', '#8a2450'], bn: 'Strawberry', sym: 'candy', hat: 'bow' },
    tree: { name: 'Xmas Tree', fur: ['#021f10', '#0b542c', '#1f8a4c', '#4fbf7a', '#c4f5d3'], tusk: ['#c09a62', '#f6e4bd', '#fffaf0'], bk: ['#5dbb86', '#267a4c', '#0a4024'], bn: 'Pine Green', sym: 'tree', hat: 'star', lights: 1 },
    snow: { name: 'Snowball', fur: ['#57688a', '#a3b4cf', '#d3deec', '#f0f5fb', '#ffffff'], tusk: ['#c09a62', '#f6e4bd', '#fffaf0'], bk: ['#8fa6cc', '#566c96', '#304468'], bn: 'Moonstone', sym: 'flake', hat: 'muffs' },
    cosmo: { name: 'Cosmo', fur: ['#0c0636', '#33209a', '#7340dc', '#c661ea', '#ffc4f4'], tusk: ['#38a8c8', '#a6f4ff', '#ffffff'], bk: ['#5b3fb8', '#2a1a70', '#0e0636'], bn: 'Midnight Blue', sym: 'planet', dots: 1 },
  };
  for (const k in SK) for (const q of ['fur', 'tusk']) if (SK[k][q]) SK[k][q] = SK[k][q].map(rgb);

  /* ---------- картинка и перекраска: мех — по яркости в свой ряд цветов, бивни отдельно, глаз не трогаем ---------- */
  let IMG = null; const RAW = new Map(), MIP = new Map();
  const ready = new Promise(done => { const m = new Image(); m.onload = () => { IMG = m; done(true); }; m.onerror = () => done(false); m.src = 'gifts/mammoth.webp'; });
  const cv = (w, h) => { const v = document.createElement('canvas'); v.width = w; v.height = h; return v; };
  function skin(k) {
    let v = RAW.get(k); if (v || !IMG) return v; const s = SK[k]; v = cv(N0, N0); const c = v.getContext('2d', { willReadFrequently: true }); c.drawImage(IMG, 0, 0, N0, N0); RAW.set(k, v); if (!s.fur) return v;
    const D = c.getImageData(0, 0, N0, N0), d = D.data; for (let y = 0; y < N0; y++) for (let x = 0; x < N0; x++) {
      const i = (y * N0 + x) * 4; if (!d[i + 3]) continue; const r = d[i], g = d[i + 1], b = d[i + 2], hi = Math.max(r, g, b), lo = Math.min(r, g, b), L = (r * 0.36 + g * 0.5 + b * 0.14) / 255; if (Math.hypot(x - 326, y - 316) < 21 && hi < 120) continue;
      const tk = x < 334 && y > 322 && y < 525 ? sm(0.62, 0.42, (hi - lo) / (hi + 1)) * sm(105, 150, hi) : 0, f = ramp(s.fur, sm(0.02, 0.98, (L - 0.1) / 0.5) * 0.55 + cl((L - 0.1) / 0.52) * 0.45); let q = f;
      if (tk > 0) { const near = Math.hypot(x - 250, y - 430), a = Math.atan2(y - 430, x - 250), far = x < 160, w = far ? Math.atan2(y - 415, x - 150) : a; let u = ramp(s.tusk, cl((L - 0.4) / 0.5)); if (s.cane && Math.sin(w * 7.5) > 0) u = s.cane.map((z, j) => z * (0.55 + L * 0.55) + (j ? L * 22 : 0)); q = [0, 1, 2].map(j => f[j] + (u[j] - f[j]) * tk); }
      d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2];
    }
    c.putImageData(D, 0, 0); return v;
  }
  function mip(k, z) { // уменьшенные копии: мелкая карточка не рябит
    const n = z > 0.62 ? 800 : z > 0.31 ? 400 : z > 0.15 ? 200 : 100, key = k + n; let v = MIP.get(key); if (v) return v; let q = skin(k); if (!q) return null; for (let w = N0; w > n; w /= 2) { const p = cv(w / 2, w / 2), x = p.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(q, 0, 0, w / 2, w / 2); q = p; } MIP.set(key, q); return q;
  }

  /* ---------- движение: картинка лежит на сетке, узлы плавно сдвигаются. Ноги стоят на месте ---------- */
  function shift(x, y, w, out) {
    let dx = 0, dy = 0; const sn = Math.sin(w), s2 = Math.sin(w * 2), up = sm(700, 330, y);
    dx += sn * 7 * up; dy += -s2 * 5 * up; // дышит и переминается
    const hd = sm(520, 330, x) * (x > 262 ? sm(610, 500, y) : 1), na = 0.042 * Math.sin(w + 0.5) * hd, hx = x - 440, hy = y - 340; dx += -hy * na; dy += hx * na; // кивает
    if (x < 300 && y > 400) { const k = sm(420, 640, y) * sm(275, 235, x), a = 0.2 * Math.sin(w * 2 - 0.4) * k, tx = x - 215, ty = y - 440; dx += -ty * a; dy += tx * a * 0.6 - 7 * k * Math.sin(w); } // хобот
    const er = Math.hypot((x - 470) / 74, (y - 300) / 105); if (er < 1.25) { const k = sm(1.25, 0.35, er), f = 0.5 + 0.5 * Math.sin(w * 2 + 1), g = Math.max(0, Math.sin(w * 4)); dx += (f * 9 + g * 5) * k * sm(405, 500, x); dy += -f * 3 * k; } // ухо
    if (x > 676 && y > 480) { const k = sm(676, 720, x), a = 0.24 * Math.sin(w * 2) * k; dx += -(y - 505) * a; dy += (x - 684) * a; } // хвост
    out[0] = x + dx; out[1] = y + dy; return out;
  }
  const NX = 20, ST = N0 / NX; let CELL = null; // клетки, где есть рисунок
  function cells() { if (CELL) return CELL; const q = mip('ginger', 0.1), n = q.width, d = q.getContext('2d').getImageData(0, 0, n, n).data, k = n / NX; CELL = []; for (let j = 0; j < NX; j++) for (let i = 0; i < NX; i++) { let f = 0; for (let y = Math.max(0, j * k - 1); y < Math.min(n, (j + 1) * k + 1) && !f; y++) for (let x = Math.max(0, i * k - 1); x < Math.min(n, (i + 1) * k + 1); x++) if (d[(Math.floor(y) * n + Math.floor(x)) * 4 + 3] > 4) { f = 1; break; } if (f) CELL.push([i, j]); } return CELL; }
  function body(c, k, w) { // c: единица — точка картинки
    const m = c.getTransform(), z = Math.hypot(m.a, m.b), q = mip(k, z); if (!q) return; const r = q.width / N0, G = [], o = [0, 0]; for (let j = 0; j <= NX; j++) for (let i = 0; i <= NX; i++) { shift(i * ST, j * ST, w, o); G.push(o[0], o[1]); }
    c.save(); c.imageSmoothingQuality = 'high'; const e = Math.max(1.2, 0.9 / z);
    for (const [i, j] of cells()) { const a = (j * (NX + 1) + i) * 2, b = a + 2, d = a + (NX + 1) * 2, f = d + 2, ux = (G[b] - G[a] + G[f] - G[d]) / 2 / ST, uy = (G[b + 1] - G[a + 1] + G[f + 1] - G[d + 1]) / 2 / ST, vx = (G[d] - G[a] + G[f] - G[b]) / 2 / ST, vy = (G[d + 1] - G[a + 1] + G[f + 1] - G[b + 1]) / 2 / ST, cx = (G[a] + G[b] + G[d] + G[f]) / 4, cy = (G[a + 1] + G[b + 1] + G[d + 1] + G[f + 1]) / 4;
      const x0 = i * ST, y0 = j * ST, l = i ? e : 0, t = j ? e : 0, X = Math.max(0, x0 - l), Y = Math.max(0, y0 - t), W = Math.min(N0, x0 + ST + e) - X, H = Math.min(N0, y0 + ST + e) - Y; c.setTransform(m); c.transform(ux, uy, vx, vy, cx, cy); c.drawImage(q, X * r, Y * r, W * r, H * r, X - x0 - ST / 2, Y - y0 - ST / 2, W, H); }
    c.restore();
  }
  let SOFT = null; // меш рисуем на отдельный холст без сглаживания швов, потом кладём целиком
  function layer(c, k, w) { const m = c.getTransform(), z = cl(Math.hypot(m.a, m.b), 0.02, 2), n = Math.max(8, Math.ceil(N0 * 1.1 * z)), v = SOFT || (SOFT = cv(8, 8)), x = v.getContext('2d'); if (v.width !== n) v.width = v.height = n; else { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, n, n); } x.setTransform(z, 0, 0, z, N0 * 0.05 * z, N0 * 0.05 * z); body(x, k, w); c.drawImage(v, -N0 * 0.05, -N0 * 0.05, n / z, n / z); }

  /* ---------- украшения: своя система координат, середина — темя ---------- */
  const HAT = {
    santa(c, w) {
      c.save(); c.beginPath(); c.moveTo(-31, 4); c.bezierCurveTo(-30, -20, -8, -40, 14, -37); c.bezierCurveTo(32, -34, 44, -18, 47, 2 + Math.sin(w) * 1.5); c.bezierCurveTo(44, 6, 36, 6, 29, 5); c.closePath(); c.fillStyle = lin(c, -20, -34, 26, 8, '#ff6a63', '#dd272e', '#8f0c18'); c.fill();
      c.beginPath(); c.moveTo(4, -36); c.quadraticCurveTo(-14, -24, -19, -2); c.lineWidth = 4; c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,0.2)'; c.stroke(); c.beginPath(); c.moveTo(20, -34); c.quadraticCurveTo(20, -18, 27, -4); c.lineWidth = 3; c.strokeStyle = 'rgba(80,0,8,0.25)'; c.stroke();
      const r = rnd(5), puff = (x, y, q) => { ell(c, x, y, q, q); c.fillStyle = rad(c, x, y, q * 1.2, '#ffffff', '#f4f5fb', '#c6ccde'); c.fill(); }; for (let i = 0; i <= 26; i++) { const k = i / 26 * 2 - 1; puff(k * 32, 5 + k * k * 3 + (r() - 0.5) * 3.4, 4.6 + r() * 1.6); }
      const bx = 47, by = 6 + Math.sin(w) * 1.8; for (let i = 0; i < 16; i++) puff(bx + Math.cos(i * 1.3) * 4.4, by + Math.sin(i * 1.3) * 4.4, 3.4); puff(bx - 1, by - 1, 5); c.restore();
    },
    crown(c) {
      const w = 24; c.beginPath(); c.moveTo(-w, 8); c.lineTo(-w - 4, -16); c.lineTo(-w * 0.5, -3); c.lineTo(0, -25); c.lineTo(w * 0.5, -3); c.lineTo(w + 4, -16); c.lineTo(w, 8); c.quadraticCurveTo(0, 16, -w, 8); c.closePath(); c.fillStyle = lin(c, -w, -10, w, 12, '#fff7c8', '#f5bf2e', '#fff0a0', '#b87406'); c.fill(); c.lineWidth = 1; c.strokeStyle = '#8a5204'; c.stroke();
      c.beginPath(); c.moveTo(-w, 4); c.quadraticCurveTo(0, 12, w, 4); c.lineWidth = 3; c.strokeStyle = 'rgba(140,82,4,0.35)'; c.stroke(); [[-w - 4, -17, '#ff3d52'], [0, -26, '#3aa8ff'], [w + 4, -17, '#ff3d52']].forEach(([x, y, q]) => { ell(c, x, y, 3.6, 3.6); c.fillStyle = rad(c, x, y, 4.4, '#ffffff', q, '#3a1020'); c.fill(); }); [[-12, 4, '#2fd085'], [0, 6.4, '#ff3d52'], [12, 4, '#2fd085']].forEach(([x, y, q]) => { ell(c, x, y, 3, 2.6); c.fillStyle = rad(c, x, y, 3.6, '#ffffff', q, '#0b2a20'); c.fill(); });
    },
    bow(c, w, s) { c.save(); c.scale(1.25, 1.25); c.rotate(Math.sin(w) * 0.03); const A = s.cane ? ['#ffffff', '#ff5a6b', '#b8152f'] : ['#ffd9f0', '#ff6fb8', '#b82e7e']; for (const d of [-1, 1]) { c.save(); c.scale(d, 1); c.beginPath(); c.moveTo(1, 0); c.bezierCurveTo(6, -14, 22, -15, 21, -3); c.bezierCurveTo(23, 10, 8, 11, 1, 1); c.closePath(); c.fillStyle = lin(c, 0, -12, 14, 12, ...A); c.fill(); c.beginPath(); c.moveTo(4, -1); c.quadraticCurveTo(10, -5, 16, -4); c.lineWidth = 1.6; c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,0.6)'; c.stroke(); c.restore(); } ell(c, 0, 0, 5, 5.4); c.fillStyle = rad(c, 0, 0, 6, ...A); c.fill(); c.restore(); },
    star(c, w) { c.save(); c.translate(0, -13); c.rotate(-0.12 + Math.sin(w) * 0.07); const g = c.createRadialGradient(0, 0, 2, 0, 0, 30); g.addColorStop(0, 'rgba(255,240,150,0.8)'); g.addColorStop(1, 'rgba(255,220,90,0)'); c.fillStyle = g; c.fillRect(-30, -30, 60, 60); star(c, 17); c.lineJoin = 'round'; c.fillStyle = lin(c, -10, -12, 10, 12, '#fffbd0', '#ffd43c', '#e08e06'); c.fill(); c.lineWidth = 1; c.strokeStyle = '#a86304'; c.stroke(); star(c, 7.5); c.fillStyle = 'rgba(255,255,255,0.55)'; c.fill(); c.restore(); },
  };
  const BULB = ['#ff5a5f', '#ffd23f', '#4fc3ff', '#ff8ad4', '#ffffff'];
  function bulbs(c, w, P, s0) { c.beginPath(); P.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.lineWidth = 6; c.lineJoin = 'round'; c.strokeStyle = 'rgba(4,36,18,0.85)'; c.stroke(); P.forEach(([x, y], i) => { if (i % 2 === s0) return; const q = BULB[(i + s0) % 5], on = 0.5 + 0.5 * Math.sin(w * 4 + i * 2.1), al = c.globalAlpha, g = c.createRadialGradient(x, y + 10, 2, x, y + 10, 46); g.addColorStop(0, q); g.addColorStop(1, 'rgba(255,255,255,0)'); c.globalAlpha = al * 0.65 * on; c.fillStyle = g; c.fillRect(x - 46, y - 36, 92, 92); c.globalAlpha = al; ell(c, x, y + 11, 13, 17); c.fillStyle = rad(c, x, y + 11, 18, '#ffffff', q, q); c.fill(); }); }
  function flagHeart(c, cc, w, z) { // сердце-флаг с золотым бантом
    c.save(); c.shadowColor = 'rgba(0,0,0,0.45)'; c.shadowBlur = 16; c.shadowOffsetY = 6; heart(c, z); c.fillStyle = '#222'; c.fill(); c.restore(); c.save(); heart(c, z); c.clip(); window.FLAGS.draw(c, cc, -0.7 * z, -0.5 * z, 1.4 * z, 1.05 * z);
    const g = c.createLinearGradient(-z * 0.4, -z * 0.5, z * 0.3, z * 0.5); g.addColorStop(0, 'rgba(255,255,255,0.42)'); g.addColorStop(0.35, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,0.28)'); c.fillStyle = g; c.fillRect(-z, -z, z * 2, z * 2); ell(c, -z * 0.28, -z * 0.23, z * 0.13, z * 0.065, -0.6); c.fillStyle = 'rgba(255,255,255,0.75)'; c.fill(); c.restore();
  }

  /* ---------- всё вместе ---------- */
  const U = 160 / 660; // единиц рисунка на точку картинки
  function draw(c, o) {
    if (!IMG) return; const id = SK[o.skin] ? o.skin : 'ginger', s = SK[id], t = +o.t || 0, w = t / LOOP * TAU, k0 = o.a == null ? 1 : cl(o.a / 0.42) - 1, pop = o.a == null ? 1 : 0.62 + 0.38 * (1 + 2.4 * k0 * k0 * k0 + 1.4 * k0 * k0), P = [0, 0], al = c.globalAlpha;
    c.save(); c.scale(pop, pop); c.lineJoin = 'round'; if (o.shadow !== false) { c.save(); c.translate(4, 70); c.scale(1, 0.13); const g = c.createRadialGradient(0, 0, 8, 0, 0, 74); g.addColorStop(0, 'rgba(0,0,0,0.5)'); g.addColorStop(0.6, 'rgba(0,0,0,0.28)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(-76, -76, 152, 152); c.restore(); }
    c.scale(U, U); c.translate(-400, -398); layer(c, id, w);
    const nod = 0.042 * Math.sin(w + 0.5), at = (x, y, rot, z, f) => { shift(x, y, w, P); c.save(); c.translate(P[0], P[1]); c.rotate(rot + nod); c.scale(z, z); f(); c.restore(); };
    const q = ((t % LOOP) + LOOP) % LOOP, bl = Math.max(1 - Math.abs(q - 1.1) / 0.1, 1 - Math.abs(q - 2.95) / 0.1, 1 - Math.abs(q - 3.22) / 0.1, 0), F = s.fur ? 'rgb(' + ramp(s.fur, 0.42).map(Math.round) + ')' : '#8a5320', D = s.fur ? 'rgb(' + ramp(s.fur, 0.06).map(Math.round) + ')' : '#3a1d08';
    if (s.lights) { const L = [], M = []; for (let i = 0; i <= 10; i++) { const k = i / 10; shift(222 + k * 212, 236 + Math.sin(k * Math.PI) * 16 - Math.abs(Math.sin(i * 1.571)) * 9, w, P); L.push([...P]); } for (let i = 0; i <= 12; i++) { const k = i / 12; shift(498 + k * 200, 330 + Math.sin(k * Math.PI) * 74 + k * 70, w, P); M.push([...P]); } bulbs(c, w, M, 1); bulbs(c, w, L, 0); }
    if (s.dots) { const r = rnd(9); c.fillStyle = '#fff'; for (let i = 0; i < 60; i++) { const a = r() * TAU, z = Math.sqrt(r()), x = 455 + Math.cos(a) * z * 215, y = 375 + Math.sin(a) * z * 190; if (y < 200 + (x - 300) * 0.42) continue; shift(x, y, w, P); c.globalAlpha = al * (0.25 + 0.75 * Math.abs(Math.sin(w * 2 + i * 1.3))); c.save(); c.translate(P[0], P[1]); if (i % 4) { ell(c, 0, 0, 3.6, 3.6); } else star(c, 15, 4, 0.16); c.fill(); c.restore(); } c.globalAlpha = al; }
    if (s.hat === 'shades') at(326, 314, -0.03, 4.1, () => { // очки: ближнее стекло целиком, дальнее — краешком
      c.lineCap = 'round'; c.beginPath(); c.moveTo(11, -5); c.lineTo(29, -3); c.lineWidth = 2.6; c.strokeStyle = '#d9a52a'; c.stroke(); c.beginPath(); c.moveTo(-11, -4); c.quadraticCurveTo(-16, -8.5, -21, -5); c.lineWidth = 2; c.stroke();
      const g = (x, k) => { c.save(); c.translate(x, 0); c.scale(k, 1); c.beginPath(); c.moveTo(-12.5, -7.5); c.quadraticCurveTo(0, -10, 12.5, -7.5); c.quadraticCurveTo(13.5, 7, 3, 10); c.quadraticCurveTo(-10, 11, -12.5, -7.5); c.closePath(); c.fillStyle = lin(c, 0, -9, 0, 10, '#4a505e', '#08090c'); c.fill(); c.lineWidth = 1.7; c.strokeStyle = '#e9b83a'; c.stroke(); c.beginPath(); c.moveTo(-8, -5.5); c.lineTo(-2, -6.3); c.lineTo(-6, 6); c.lineTo(-9.5, 2); c.closePath(); c.fillStyle = 'rgba(255,255,255,0.3)'; c.fill(); c.restore(); }; g(-25.5, 0.42); g(0, 1); });
    else if (o.happy || bl > 0) at(326, 316, 0, 1, () => { const h = o.happy ? 1 : bl; ell(c, 0, 0, 22, 22); c.save(); c.clip(); c.fillStyle = F; c.fillRect(-24, -24, 48, 46 * h); c.restore(); if (h > 0.7) { c.beginPath(); c.moveTo(-17, o.happy ? 6 : 8); c.quadraticCurveTo(0, o.happy ? -16 : 19, 17, o.happy ? 6 : 8); c.lineWidth = 6.5; c.lineCap = 'round'; c.strokeStyle = D; c.stroke(); } });
    else at(326, 316, 0, 1, () => { ell(c, -6, -7, 5.4, 5.8); c.fillStyle = 'rgba(255,255,255,0.92)'; c.fill(); ell(c, 6, 7, 2.6, 2.6); c.fillStyle = 'rgba(255,255,255,0.45)'; c.fill(); });
    if (s.hat === 'muffs') { shift(466, 308, w, P); const ex = P[0], ey = P[1]; shift(330, 104, w, P); c.beginPath(); c.moveTo(ex, ey - 40); c.quadraticCurveTo(452, 86, P[0], P[1]); c.quadraticCurveTo(262, 104, 226, 178); c.lineCap = 'round'; c.lineWidth = 21; c.strokeStyle = '#2458b8'; c.stroke(); c.lineWidth = 7; c.strokeStyle = 'rgba(255,255,255,0.45)'; c.stroke(); const r = rnd(4); for (let i = 0; i < 46; i++) { const a = i * 2.4, z = Math.sqrt(1 - i / 46) * 50, x = ex + Math.cos(a) * z, y = ey + Math.sin(a) * z * 1.12; ell(c, x, y, 19 + r() * 5, 19 + r() * 5); c.fillStyle = rad(c, x, y, 26, '#cfe8ff', '#5aa2f2', '#1f55b4'); c.fill(); } }
    if (HAT[s.hat]) { const H = { santa: [320, 158, -0.1, 3.5], crown: [326, 118, 0.02, 3.3], bow: [412, 172, 0.42, 3.5], star: [338, 112, 0.1, 3.7] }[s.hat]; at(H[0], H[1], H[2], H[3], () => HAT[s.hat](c, w, s)); }
    if (o.cc) { const z = 300; c.save(); c.translate(566, 560 + Math.sin(w * 2) * 5); c.rotate(0.09 + Math.sin(w) * 0.035); flagHeart(c, o.cc, w, z); c.restore(); }
    if (s.glass) { c.fillStyle = '#fff'; for (let i = 0; i < 11; i++) { const k = Math.max(0, Math.sin(w * 2 + i * 1.9)), a = i * 2.4; c.globalAlpha = al * k; c.save(); c.translate(430 + Math.cos(a) * (150 + i * 14), 370 + Math.sin(a) * (120 + i * 14)); star(c, 26, 4, 0.16); c.fill(); c.restore(); } c.globalAlpha = al; }
    c.restore();
  }

  /* ---------- значки узора: сторона 1, середина в нуле ---------- */
  const SYM = {
    paw(c) { ell(c, 0, 0.14, 0.27, 0.22); c.fill(); for (const [x, y] of [[-0.3, -0.12], [-0.11, -0.28], [0.11, -0.28], [0.3, -0.12]]) { ell(c, x, y, 0.085, 0.115); c.fill(); } },
    flake(c) { c.lineWidth = 0.07; c.lineCap = 'round'; for (let i = 0; i < 6; i++) { c.save(); c.rotate(i * Math.PI / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -0.44); c.moveTo(-0.13, -0.38); c.lineTo(0, -0.25); c.lineTo(0.13, -0.38); c.stroke(); c.restore(); } },
    tree(c) { c.beginPath(); [[0, -0.46], [0.2, -0.16], [0.11, -0.16], [0.29, 0.1], [0.17, 0.1], [0.38, 0.34], [0.07, 0.34], [0.07, 0.46], [-0.07, 0.46], [-0.07, 0.34], [-0.38, 0.34], [-0.17, 0.1], [-0.29, 0.1], [-0.11, -0.16], [-0.2, -0.16]].forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.closePath(); c.fill(); },
    crown(c) { c.beginPath(); [[-0.38, 0.28], [-0.42, -0.2], [-0.18, 0.02], [0, -0.34], [0.18, 0.02], [0.42, -0.2], [0.38, 0.28]].forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.closePath(); c.fill(); },
    star(c) { star(c, 0.45); c.fill(); }, heart(c) { heart(c, 0.82); c.fill(); },
    candy(c) { c.lineCap = 'round'; c.lineWidth = 0.15; c.beginPath(); c.moveTo(0.1, 0.4); c.lineTo(0.1, -0.12); c.arc(-0.08, -0.14, 0.18, 0, Math.PI, true); c.stroke(); },
    planet(c) { ell(c, 0, 0, 0.23, 0.23); c.fill(); ell(c, 0, 0, 0.44, 0.13, -0.42); c.lineWidth = 0.055; c.stroke(); },
  };
  const IC = new Map(), icon = (sym, color, px) => { const key = sym + color + px; let v = IC.get(key); if (v) return v; const n = Math.max(4, Math.ceil(px)); v = cv(n, n); const x = v.getContext('2d'); x.translate(n / 2, n / 2); x.scale(n * 0.9, n * 0.9); x.fillStyle = x.strokeStyle = color; (SYM[sym] || SYM.star)(x); if (IC.size > 60) IC.clear(); IC.set(key, v); return v; };
  const SN = { paw: 'Paw', flake: 'Snowflake', tree: 'Fir Tree', crown: 'Crown', star: 'Star', heart: 'Heart', candy: 'Candy Cane', planet: 'Planet' };

  const gifts = Object.keys(SK).map((k, i) => ({ id: 'covemammoth-' + (i + 1), kind: 'nft', name: 'Cove Mammoth', model: SK[k].name, backdrop: SK[k].bn, symbol: SN[SK[k].sym], c: SK[k].bk, own: k, ny: ['ice', 'santa', 'candy', 'tree', 'snow'].includes(k) }));
  // фон карточки в квадрате 512: свет из середины и кольца значков
  function ground(c, k) { const s = SK[k], g = c.createRadialGradient(256, 236, 10, 256, 236, 330); g.addColorStop(0, s.bk[0]); g.addColorStop(1, s.bk[1]); c.fillStyle = g; c.fillRect(0, 0, 512, 512); const al = c.globalAlpha; for (let j = 0; j < 5; j++) { const N = [10, 12, 16, 20, 24][j], R = 128 + j * 52, z = 38 - j * 3, m = icon(s.sym, s.bk[2], 64); c.globalAlpha = al * 0.42 * Math.pow(0.82, j); for (let i = 0; i < N; i++) { const a = (i + (j % 2) / 2) / N * TAU; c.drawImage(m, 256 + Math.cos(a) * R - z / 2, 246 + Math.sin(a) * R - z / 2, z, z); } } c.globalAlpha = al; }
  const URLS = new Map(), url = id => { const g = gifts.find(q => q.id === id); if (!g || !IMG) return ''; let u = URLS.get(id); if (u) return u; const v = cv(288, 288), c = v.getContext('2d'); c.scale(288 / 512, 288 / 512); ground(c, g.own); c.translate(256, 262); c.scale(2.3, 2.3); draw(c, { skin: g.own, t: 0.3 }); u = v.toDataURL('image/webp', 0.92); URLS.set(id, u); return u; };
  window.MAMMOTH = { draw, ground, icon, url, gifts, SKINS: SK, LOOP, ready, get ok() { return !!IMG; } };
})();
