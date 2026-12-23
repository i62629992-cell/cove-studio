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
  const rgb = hex => { const n = parseInt(hex.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const toHex = a => '#' + a.map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, k) => { const p = rgb(a), q = rgb(b); return toHex(p.map((v, i) => v + (q[i] - v) * k)); };
  const lum = hex => { const [r, g, b] = rgb(hex).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const hsl = hex => { const [r, g, b] = rgb(hex).map(v => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; if (!d) return [0, 0, l]; const s = d / (1 - Math.abs(2 * l - 1)), H = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [H / 6, s, l]; };
  const fromHsl = (H, s, l) => { const f = n => { const k = (n + H * 12) % 12; return 255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return toHex([f(0), f(8), f(4)]); };
  // краска для печати по светлой бумаге: темнее, пока не читается
  const inkOf = (hex, max) => { let c = hex, i = 0; while (lum(c) > (max || 0.14) && i++ < 24) c = tone(c, -0.08); return c; };
  const spaced = (c, s, x, y, px, wt, col, gap) => { c.font = font(px, wt); c.fillStyle = col; c.textBaseline = 'middle'; c.textAlign = 'left'; const ws = [...s].map(q => c.measureText(q).width); let q = x - (ws.reduce((a, b) => a + b, 0) + gap * (ws.length - 1)) / 2; [...s].forEach((ch, i) => { c.fillText(ch, q, y); q += ws[i] + gap; }); };
  const arcText = (c, s, r, mid, px, wt, gap, inner) => { // буквы по дуге; inner — нижняя дуга, читается слева направо
    c.font = font(px, wt); c.textAlign = 'center'; c.textBaseline = 'middle'; const ws = [...s].map(q => c.measureText(q).width + gap), all = ws.reduce((a, b) => a + b, 0), d = inner ? -1 : 1; let a = mid - d * all / 2 / r;
    [...s].forEach((ch, i) => { a += d * ws[i] / 2 / r; c.save(); c.rotate(a); c.translate(0, inner ? r : -r); c.fillText(ch, 0, 0); c.restore(); a += d * ws[i] / 2 / r; });
  };
  const speck = (c, r, n, x, y, w, hh, col, s0, s1, a0, a1) => { c.fillStyle = col; for (let i = 0; i < n; i++) { c.globalAlpha = a0 + r() * (a1 - a0); const s = s0 + r() * (s1 - s0); c.fillRect(x + r() * w, y + r() * hh, s, s); } c.globalAlpha = 1; };
  const line2 = (c, pts) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); };
  const polyR = (c, pts, r) => { c.beginPath(); const n = pts.length, m0 = [(pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2]; c.moveTo(m0[0], m0[1]); pts.forEach((p, i) => { const q = pts[(i + 1) % n]; c.arcTo(p[0], p[1], q[0], q[1], r); }); c.closePath(); };

  /* ---------- 1. Слиток ---------- */
  const IN = { w: 272, h: 232, l: 15, t: 13, r: 257, b: 215 };
  const DARK = '#4d2c04';
  const engr = (c, s, x, y, mw, px, wt, al) => { txt(c, s, x, y + 0.9, mw, px, wt, 'rgba(255,246,205,0.75)', al); txt(c, s, x, y, mw, px, wt, DARK, al); };
  const punch = (c, x, y, w, hh, r) => { // клеймо, вдавленное в металл
    c.save(); rr(c, x, y, w, hh, r); const g = c.createLinearGradient(0, y, 0, y + hh); g.addColorStop(0, '#a87420'); g.addColorStop(1, '#dcae49'); c.fillStyle = g; c.fill();
    c.lineWidth = 1; const e = c.createLinearGradient(0, y, 0, y + hh); e.addColorStop(0, 'rgba(84,48,4,0.85)'); e.addColorStop(0.5, 'rgba(110,66,8,0.35)'); e.addColorStop(1, 'rgba(255,248,214,0.95)'); c.strokeStyle = e; c.stroke(); c.restore();
  };
  const ingot = {
    w: IN.w, h: IN.h, r: 13, line: 1, frame: 1, flag: [136, 53, 70], stars: [],
    fill(c) {
      const { w, h: H, l, t, r, b } = IN, face = [[l, t], [r, t], [r, b], [l, b]], R = rnd(7717);
      const quad = (p, x0, y0, x1, y1, cols) => { const g = c.createLinearGradient(x0, y0, x1, y1); cols.forEach((q, i) => g.addColorStop(i / (cols.length - 1), q)); c.fillStyle = g; line2(c, p); c.closePath(); c.fill(); };
      quad([[0, 0], [w, 0], face[1], face[0]], 0, 0, w, 0, ['#fbe6a4', '#fffbe4', '#f6d987', '#fff3c6', '#e9c061']);
      quad([[0, 0], face[0], face[3], [0, H]], 0, 0, 0, H, ['#f9e09a', '#dcaa40', '#efc766', '#c08a28']);
      quad([[w, 0], [w, H], face[2], face[1]], 0, 0, 0, H, ['#c9942f', '#9a661a', '#b98228', '#7a4b0f']);
      quad([[0, H], face[3], face[2], [w, H]], 0, 0, w, 0, ['#8a5813', '#b98025', '#7c4d0e', '#a06c1c', '#663c08']);
      c.save(); c.beginPath(); c.rect(l, t, r - l, b - t); c.clip();
      const g = c.createLinearGradient(l, t, r, b); [['#f0cb68', 0], ['#e0b048', 0.2], ['#f9e29b', 0.42], ['#e6b850', 0.6], ['#f3d077', 0.8], ['#cf9a36', 1]].forEach(q => g.addColorStop(q[1], q[0])); c.fillStyle = g; c.fillRect(l, t, r - l, b - t);
      for (let i = 0; i < 2600; i++) { // шлифовка: тонкие штрихи вдоль слитка
        const y = t + R() * (b - t), x = l - 30 + R() * (r - l + 30), k = R(); c.globalAlpha = 0.04 + R() * 0.1; c.fillStyle = k < 0.55 ? '#fffbe2' : '#94600f'; c.fillRect(x, y, 60 + R() * 200, 0.16 + R() * 0.26);
      }
      c.globalAlpha = 1;
      for (let i = 0; i < 7; i++) { const x = l + R() * (r - l), y = t + R() * (b - t), q = 0.4 + R() * 0.7; c.fillStyle = 'rgba(96,56,4,0.45)'; c.beginPath(); c.arc(x, y, q, 0, 7); c.fill(); c.fillStyle = 'rgba(255,250,220,0.7)'; c.beginPath(); c.arc(x + 0.3, y + 0.5, q * 0.6, 0, 7); c.fill(); }
      // мягкая тень по краю грани: лицо слитка чуть утоплено
      c.strokeStyle = 'rgba(110,64,4,0.10)'; for (let i = 1; i < 7; i++) { c.lineWidth = i * 2; c.strokeRect(l, t, r - l, b - t); } c.restore();
      c.lineCap = 'round'; c.lineWidth = 1.1; c.strokeStyle = 'rgba(255,253,235,0.95)'; line2(c, [face[3], face[0], face[1]]); c.stroke(); c.strokeStyle = 'rgba(84,46,2,0.6)'; line2(c, [face[1], face[2], face[3]]); c.stroke();
      c.lineWidth = 0.8; c.strokeStyle = 'rgba(255,250,220,0.7)'; line2(c, [[3, 3], face[0]]); c.stroke(); c.strokeStyle = 'rgba(70,38,2,0.45)'; line2(c, [[w - 3, H - 3], face[2]]); c.stroke();
      rr(c, 0.6, 0.6, w - 1.2, H - 1.2, 12.4); c.strokeStyle = 'rgba(255,240,190,0.55)'; c.lineWidth = 1.2; c.stroke();
      // клейма
      punch(c, 29, 43, 56, 21, 10.5); txt(c, '999,9', 57, 54, 48, 13, 800, DARK);
      punch(c, 187, 43, 56, 21, 4); spaced(c, 'COVE', 215, 54, 12, 800, DARK, 1.4);
    },
    art(c, o) {
      part(c, 'ingf', o.cc, -42, -32, 84, 64, k => { // флаг лежит в выбранном гнезде
        const W = 66, H = 44, x = -W / 2, y = -H / 2; k.lineWidth = 2.6; const g = k.createLinearGradient(0, y - 3, 0, y + H + 3); g.addColorStop(0, '#7b4a08'); g.addColorStop(0.5, '#b98328'); g.addColorStop(1, '#fff4c8');
        rr(k, x - 2.2, y - 2.2, W + 4.4, H + 4.4, 6.5); k.fillStyle = '#5a3405'; k.fill(); k.strokeStyle = g; k.stroke();
        k.save(); rr(k, x, y, W, H, 4.5); k.clip(); flag(k, o.cc, x, y, W, H);
        const s = k.createLinearGradient(0, y, 0, y + H); s.addColorStop(0, 'rgba(40,18,0,0.55)'); s.addColorStop(0.14, 'rgba(40,18,0,0.08)'); s.addColorStop(0.5, 'rgba(255,255,255,0.10)'); s.addColorStop(1, 'rgba(0,0,0,0.05)'); k.fillStyle = s; k.fillRect(x, y, W, H);
        k.fillStyle = 'rgba(255,255,255,0.16)'; k.beginPath(); k.moveTo(x, y + H); k.lineTo(x + 22, y); k.lineTo(x + 38, y); k.lineTo(x + 16, y + H); k.fill(); k.restore();
      });
    },
    text(c, o, t) {
      // медленный блик по лицевой грани — под надписями
      const p = (t * 0.17) % 1 * 1.8 - 0.4, x = IN.l + p * (IN.r - IN.l);
      if (p > -0.35 && p < 1.35) { c.save(); c.beginPath(); c.rect(IN.l, IN.t, IN.r - IN.l, IN.b - IN.t); c.clip(); c.globalCompositeOperation = 'soft-light'; c.transform(1, 0, -0.35, 1, 40, 0); const g = c.createLinearGradient(x - 46, 0, x + 46, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.85)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(x - 46, 0, 92, IN.h); c.restore(); }
      part(c, 'ingc', o.code, 18, 80, 236, 62, k => { // выпуклые цифры: тень снизу, свет сверху
        k.font = font(58, 900); const s = o.code, y = 112, z = clamp(222 / k.measureText(s).width, 0.45, 1), f = (dx, dy, col) => txt(k, s, 136 + dx, y + dy, 222, 58, 900, col);
        k.save(); k.shadowColor = 'rgba(70,36,0,0.55)'; k.shadowBlur = 7; k.shadowOffsetY = 4; f(0, 1.5, '#8a5710'); k.restore();
        for (let i = 6; i > 0; i--) f(i * 0.3 * z, i * 0.42 * z, i > 3 ? '#643a06' : '#8a5810'); k.lineJoin = 'round'; k.lineWidth = 2.2 * z; k.strokeStyle = '#7a4a0a'; k.strokeText(s, 136, y, 222); f(-0.7 * z, -0.9 * z, '#fffdf0');
        const g = k.createLinearGradient(0, 90, 0, 134); g.addColorStop(0, '#fffbe0'); g.addColorStop(0.5, '#fbdf8c'); g.addColorStop(0.56, '#efc45c'); g.addColorStop(1, '#fff0b8'); f(0, 0, g);
      });
      engr(c, o.name, 136, 153, 220, 19.5, 800); if (o.num) engr(c, o.num, 215, 75, 52, 11, 700);
      if (o.line) { songLine(c, o.line, 136, 188.8, 222, 14.5, 'rgba(255,246,205,0.7)'); songLine(c, o.line, 136, 188, 222, 14.5, DARK); }
      else for (const [q, col] of [[0.9, 'rgba(255,246,205,0.8)'], [0, 'rgba(77,44,4,0.8)']]) { c.fillStyle = col; c.fillRect(66, 185.5 + q, 50, 1); c.fillRect(156, 185.5 + q, 50, 1); for (const dx of [-9, 0, 9]) { const z = dx ? 2.4 : 4; c.beginPath(); c.moveTo(136 + dx, 186 + q - z); c.lineTo(136 + dx + z, 186 + q); c.lineTo(136 + dx, 186 + q + z); c.lineTo(136 + dx - z, 186 + q); c.fill(); } }
    },
  };

  /* ---------- 2. Неон ---------- */
  // цифры, согнутые из одной трубки: [ширина, путь] в долях высоты
  const TUBE = {
    0: [0.58, 'M .36 .005 C .52 .05 .58 .22 .58 .5 C .58 .82 .48 1 .29 1 C .1 1 0 .82 0 .5 C 0 .22 .06 .05 .22 .005'], 1: [0.34, 'M .02 .22 L .28 0 L .28 1'],
    2: [0.56, 'M .02 .27 C .02 -.09 .54 -.09 .54 .27 C .54 .52 .18 .7 .02 1 L .56 1'], 3: [0.56, 'M .03 .17 C .14 -.07 .52 -.05 .52 .25 C .52 .42 .38 .48 .22 .48 C .42 .48 .56 .56 .56 .74 C .56 1.08 .1 1.09 0 .81'],
    4: [0.6, 'M .44 1 L .44 0 L 0 .69 L .6 .69'], 5: [0.56, 'M .5 0 L .1 0 L .05 .45 C .2 .32 .56 .34 .56 .67 C .56 1.05 .12 1.11 0 .84'],
    6: [0.57, 'M .47 .01 C .2 .1 .01 .4 .01 .68 C .01 1.1 .56 1.1 .56 .68 C .56 .3 .1 .28 .03 .58'], 7: [0.54, 'M 0 0 L .54 0 C .38 .3 .23 .62 .19 1'],
    8: [0.58, 'M .25 .46 C -.04 .36 .02 0 .29 0 C .56 0 .62 .36 .29 .47 C -.08 .57 -.08 1 .29 1 C .66 1 .66 .6 .35 .49'], 9: [0.57, 'M .1 .99 C .37 .9 .56 .6 .56 .32 C .56 -.1 .01 -.1 .01 .32 C .01 .7 .47 .72 .54 .42'],
    '+': [0.5, 'M .25 .3 L .25 .8 M 0 .55 L .5 .55'], '-': [0.4, 'M .04 .55 L .36 .55'],
  };
  function tubePath(c, s, cx, y, H, maxW) { // путь надписи; для букв вернёт false — их рисуем обводкой шрифта
    if (![...s].every(q => TUBE[q] || q === ' ')) return false;
    const gap = 0.2, ws = [...s].map(q => q === ' ' ? 0.14 : TUBE[q][0]), all = ws.reduce((a, b) => a + b, 0) + gap * (ws.length - 1), k = Math.min(H, maxW / all); let x = cx - all * k / 2; const y0 = y - k / 2; c.beginPath();
    [...s].forEach((q, i) => { if (q !== ' ') { const v = TUBE[q][1].split(/\s+/); for (let j = 0; j < v.length;) { const op = v[j++], n = op === 'C' ? 6 : 2, a = v.slice(j, j + n).map((z, m) => m % 2 ? y0 + z * k : x + z * k); j += n; if (op === 'M') c.moveTo(...a); else if (op === 'L') c.lineTo(...a); else c.bezierCurveTo(...a); } } x += (ws[i] + gap) * k; });
    return true;
  }
  const neonCol = cc => { let [H, s, l] = hsl(window.FLAGS.main(cc)); s = Math.max(s, 0.92); l = clamp(l, 0.56, 0.64); while (lum(fromHsl(H, s, l)) < 0.2 && l < 0.74) l += 0.01; return fromHsl(H, s, l); };
  const frameTube = c => { // контур одной трубкой: внизу разрыв, концы уходят в колпачки
    const x = 14, y = 14, w = 244, H = 230, r = 24, gp = 15; c.beginPath(); c.moveTo(x + w / 2 - gp, y + H); c.arcTo(x, y + H, x, y, r); c.arcTo(x, y, x + w, y, r); c.arcTo(x + w, y, x + w, y + H, r); c.arcTo(x + w, y + H, x, y + H, r); c.lineTo(x + w / 2 + gp, y + H);
  };
  const glowStroke = (c, col, path, k) => { // свечение + стекло + горячая сердцевина
    c.save(); c.lineCap = c.lineJoin = 'round'; path(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 18; i++) { const q = i / 17; c.lineWidth = (34 - 27 * Math.sqrt(q)) * k; c.strokeStyle = hexA(col, 0.012 + 0.032 * q); c.stroke(); } c.globalCompositeOperation = 'source-over';
    c.lineWidth = 4.6 * k; c.strokeStyle = col; c.stroke(); c.lineWidth = 2.5 * k; c.strokeStyle = mix(col, '#ffffff', 0.62); c.stroke(); c.lineWidth = 1.1 * k; c.strokeStyle = '#fff'; c.stroke(); c.restore();
  };
  const WARM = '#ffb45e';
  const codePath = (c, s) => tubePath(c, s, 0, 0, 44, 196);
  const neon = {
    w: 272, h: 258, r: 24, line: 1, frame: 1, flag: [136, 67, 96], stars: [],
    fill(c, o) {
      const R = rnd(4243), col = neonCol(o.cc), W = 272, H = 258, bw = 38, bh = 14.6, tint = mix('#35231f', o.bk[2], 0.3); c.fillStyle = '#0c090a'; c.fillRect(0, 0, W, H);
      for (let q = 0, y = -4; y < H; y += bh, q++) for (let x = -(q % 2) * bw / 2 - 6; x < W; x += bw) {
        const k = R(), b = mix(tint, k < 0.12 ? '#5a3a30' : k > 0.86 ? '#120d0e' : '#241817', 0.35 + R() * 0.4), j = R() * 0.8; rr(c, x + 0.9, y + 0.9 + j * 0.3, bw - 1.9, bh - 1.9, 1.6); c.fillStyle = b; c.fill();
        c.fillStyle = 'rgba(255,220,200,0.07)'; c.fillRect(x + 2, y + 1.1, bw - 4, 0.8); c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(x + 2, y + bh - 2.2, bw - 4, 1);
        for (let i = 0; i < 7; i++) { c.fillStyle = R() < 0.6 ? 'rgba(0,0,0,0.22)' : 'rgba(255,230,210,0.07)'; c.fillRect(x + 1 + R() * (bw - 4), y + 1.5 + R() * (bh - 4), 0.6 + R() * 2.2, 0.5 + R() * 1); }
      }
      o.pic(c);
      // свет трубки ложится на кирпич: color-dodge сохраняет швы
      c.save(); c.lineJoin = c.lineCap = 'round'; c.globalCompositeOperation = 'color-dodge'; for (let i = 0; i < 26; i++) { const q = i / 25; frameTube(c); c.lineWidth = 92 - 80 * q; c.strokeStyle = hexA(col, 0.012 + 0.018 * q); c.stroke(); } c.restore();
      const v = c.createRadialGradient(136, 150, 20, 136, 140, 130); v.addColorStop(0, 'rgba(5,3,5,0.62)'); v.addColorStop(0.7, 'rgba(5,3,5,0.38)'); v.addColorStop(1, 'rgba(5,3,5,0)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
      // провод и колпачки в разрыве
      c.lineCap = 'round'; c.strokeStyle = '#050405'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(123, 244); c.bezierCurveTo(128, 254, 144, 236, 149, 244); c.stroke();
      c.save(); c.translate(2.5, 4); frameTube(c); c.strokeStyle = 'rgba(0,0,0,0.55)'; c.lineWidth = 5; c.stroke(); c.restore();
      glowStroke(c, col, () => frameTube(c), 1.05);
      for (const x of [118, 144]) { rr(c, x, 240.4, 10, 7.2, 2); c.fillStyle = '#17131a'; c.fill(); c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 0.7; c.stroke(); }
      for (const [x, y, z] of [[14, 84, 0], [14, 178, 0], [258, 84, 0], [258, 178, 0], [84, 14, 1], [188, 14, 1]]) { c.save(); c.translate(x, y); if (z) c.rotate(PI / 2); rr(c, -4.6, -1.9, 9.2, 3.8, 1.2); c.fillStyle = '#2b2529'; c.fill(); c.fillStyle = 'rgba(255,255,255,0.32)'; c.fillRect(-4, -1.6, 8, 0.8); c.restore(); }
      c.strokeStyle = 'rgba(255,255,255,0.09)'; c.lineWidth = 1.2; rr(c, 0.6, 0.6, W - 1.2, H - 1.2, 23.4); c.stroke();
    },
    art(c, o, a, t) {
      const fx = s => Math.sin(s * 91.7) * Math.sin(s * 37.3); // «шум» от времени
      const warm = a < 0.62 ? (a < 0.1 ? 0 : a < 0.17 ? 0.8 : a < 0.27 ? 0.12 : a < 0.33 ? 0.95 : a < 0.41 ? 0.3 : 0.9) : 1, w = (t % 5.3), dip = w > 4.1 && w < 4.16 ? 0.3 : w > 4.22 && w < 4.26 ? 0.2 : 0;
      const on = clamp(warm * (0.975 + 0.025 * fx(t)) - dip, 0, 1);
      part(c, 'neof', o.cc, -76, -56, 152, 112, k => { // световой короб
        const W = 92, H = 61, x = -W / 2, y = -H / 2; k.save(); k.globalCompositeOperation = 'lighter'; const g = k.createRadialGradient(0, 0, 26, 0, 0, 74); g.addColorStop(0, 'rgba(255,236,214,0.42)'); g.addColorStop(1, 'rgba(255,236,214,0)'); k.fillStyle = g; k.fillRect(-76, -56, 152, 112); k.restore();
        rr(k, x - 4, y - 4, W + 8, H + 8, 6); k.fillStyle = '#0d0b0e'; k.fill(); k.strokeStyle = 'rgba(255,255,255,0.28)'; k.lineWidth = 0.9; k.stroke();
        k.save(); rr(k, x, y, W, H, 3); k.clip(); flag(k, o.cc, x, y, W, H); const q = k.createRadialGradient(0, 0, 6, 0, 0, 58); q.addColorStop(0, 'rgba(255,255,255,0.22)'); q.addColorStop(0.6, 'rgba(255,255,255,0.05)'); q.addColorStop(1, 'rgba(0,0,0,0.28)'); k.fillStyle = q; k.fillRect(x, y, W, H); k.restore();
        rr(k, x + 0.5, y + 0.5, W - 1, H - 1, 2.6); k.strokeStyle = 'rgba(255,255,255,0.55)'; k.lineWidth = 1; k.stroke();
        for (const [p, q2] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { k.fillStyle = '#8d868c'; k.beginPath(); k.arc(p * (W / 2 + 1.9), q2 * (H / 2 + 1.9), 0.95, 0, 7); k.fill(); }
      });
      const fall = k => { k.font = font(48, 700); const m = k.measureText(o.code).width; k.font = font(48 * Math.min(1, 196 / m), 700); k.textAlign = 'center'; k.textBaseline = 'middle'; };
      c.save(); c.translate(0, 70);
      part(c, 'neo0', o.code, -120, -40, 240, 80, k => { // погасшие трубки и их тень на стене
        k.lineCap = k.lineJoin = 'round'; for (const [dx, dy, col, w] of [[2.5, 4, 'rgba(0,0,0,0.6)', 5], [0, 0, '#6d5f58', 4.6], [0, 0, '#94857a', 1.6]]) { k.save(); k.translate(dx, dy); k.strokeStyle = col; k.lineWidth = w; if (codePath(k, o.code)) k.stroke(); else { fall(k); k.lineWidth = w * 0.5; k.strokeText(o.code, 0, 2); } k.restore(); }
      });
      if (on > 0.01) { c.globalAlpha *= on; part(c, 'neo1', o.code, -120, -40, 240, 80, k => {
        if (codePath(k, o.code)) glowStroke(k, WARM, () => codePath(k, o.code), 1.06);
        else { fall(k); k.lineJoin = 'round'; k.save(); k.shadowColor = WARM; k.shadowBlur = 26; k.strokeStyle = WARM; k.lineWidth = 3; k.strokeText(o.code, 0, 2); k.strokeText(o.code, 0, 2); k.restore(); k.strokeStyle = '#fff3e0'; k.lineWidth = 1.3; k.strokeText(o.code, 0, 2); }
      }); }
      c.restore();
    },
    text(c, o) {
      txt(c, o.name, 136, 180, 212, 19.5, 800, '#fff'); songLine(c, o.line, 136, 211, 212, 14.5, '#f4e6dc');
      if (!o.line) { const col = neonCol(o.cc); c.lineCap = 'round'; for (const [w, q] of [[7, hexA(col, 0.18)], [2.6, col], [1, '#fff']]) { c.lineWidth = w; c.strokeStyle = q; c.beginPath(); c.moveTo(92, 208); for (let x = 92; x <= 180; x += 2) c.lineTo(x, 208 + Math.sin((x - 92) / 88 * PI * 6) * 3.4); c.stroke(); } }
      if (o.num) txt(c, o.num, 32, 36, 52, 12, 700, '#fff', 'left');
    },
  };

  /* ---------- 3. Паспорт (игрушечный) ---------- */
  const PP = { w: 276, h: 256 }, PINK = '#2b2430';
  const stampInk = o => { const [H, s] = hsl(o.bk[1]); return s > 0.15 && (H < 0.12 || H > 0.86) ? '#2237a8' : '#c4242f'; };
  const passport = {
    w: PP.w, h: PP.h, r: 18, line: 1, frame: 1, flag: [78, 92, 118], stars: [],
    fill(c, o) {
      const { w, h: H } = PP, R = rnd(991), A = inkOf(o.bk[1], 0.2), B = '#b27b24', x = 7, y = 6, pw = w - 14, ph = H - 13;
      c.fillStyle = mix(o.bk[2], '#1a1418', 0.25); c.fillRect(0, 0, w, H); speck(c, R, 900, 0, 0, w, H, '#fff', 0.4, 0.9, 0.03, 0.12);
      for (let i = 3; i > 0; i--) { rr(c, x + i * 0.4, y + i * 1.3, pw - i * 0.8, ph, 11); c.fillStyle = i % 2 ? '#d9ccb4' : '#efe5d0'; c.fill(); } // страницы под верхней
      c.save(); rr(c, x, y, pw, ph, 11); const g = c.createLinearGradient(0, 0, w, H); g.addColorStop(0, '#fffaf0'); g.addColorStop(0.5, mix('#fbf1df', o.bk[1], 0.07)); g.addColorStop(1, '#f6e9d2'); c.fillStyle = g; c.fill(); c.clip();
      // гильош: сетка волн и две розетки
      c.lineWidth = 0.55; for (let i = 0; i < 44; i++) { c.strokeStyle = hexA(i % 2 ? A : B, 0.2); c.beginPath(); for (let q = 0; q <= w; q += 3) { const yy = -10 + i * 6.4 + Math.sin(q / 21 + i * 0.33) * 6 + Math.sin(q / 57 - i * 0.2) * 7; q ? c.lineTo(q, yy) : c.moveTo(q, yy); } c.stroke(); }
      const ros = (cx, cy, rad, n, m, col, al) => { c.strokeStyle = hexA(col, al); for (let j = 0; j < m; j++) { c.beginPath(); for (let i = 0; i <= 260; i++) { const th = i / 260 * TAU, r = rad * (0.62 + 0.38 * Math.cos(n * th + j / m * TAU)) * (0.86 + 0.14 * Math.cos(3 * n * th)); c.lineTo(cx + Math.cos(th) * r, cy + Math.sin(th) * r); } c.stroke(); } };
      ros(214, 156, 62, 6, 9, A, 0.27); ros(214, 156, 30, 5, 6, B, 0.34); ros(34, 226, 44, 7, 7, B, 0.22);
      speck(c, R, 700, 0, 0, w, H, '#7a5a30', 0.3, 0.8, 0.04, 0.13);
      const sh = c.createLinearGradient(x, 0, x + 20, 0); sh.addColorStop(0, 'rgba(80,50,20,0.22)'); sh.addColorStop(1, 'rgba(80,50,20,0)'); c.fillStyle = sh; c.fillRect(x, y, 20, ph);
      // шапка
      txt(c, 'ПУТЕШЕСТВИЕ НОМЕРА', 20, 25, 160, 12.5, 800, A, 'left'); c.fillStyle = A; c.fillRect(20, 35.5, 236, 1.4);
      // бумажный самолётик с пунктиром — чтобы сразу было видно, что это игра
      c.save(); c.translate(240, 23); c.rotate(-0.25); c.fillStyle = A; c.beginPath(); c.moveTo(14, -6); c.lineTo(-9, 1); c.lineTo(-2, 3.6); c.closePath(); c.fill(); c.fillStyle = tone(A, 0.35); c.beginPath(); c.moveTo(14, -6); c.lineTo(-2, 3.6); c.lineTo(2, 9); c.closePath(); c.fill(); c.restore();
      c.strokeStyle = A; c.lineWidth = 1.1; c.lineCap = 'round'; c.setLineDash([2.4, 3.4]); c.beginPath(); c.moveTo(190, 29); c.quadraticCurveTo(208, 14, 227, 24); c.stroke(); c.setLineDash([]);
      // подписи полей
      txt(c, 'КОД', 150, 49, 60, 9.5, 700, '#7c6d62', 'left'); txt(c, 'ОТКУДА', 150, 97, 90, 9.5, 700, '#7c6d62', 'left'); txt(c, 'ГОДЕН', 20, 153, 90, 9.5, 700, '#7c6d62', 'left'); txt(c, 'пока играет песня', 20, 168, 132, 14, 700, PINK, 'left');
      c.fillStyle = hexA(A, 0.55); for (let q = 20; q < 256; q += 5) c.fillRect(q, 191, 2.6, 0.9);
      c.restore();
    },
    art(c, o, a, t) {
      part(c, 'pasf', o.cc, -72, -56, 144, 112, k => { // фото-карточка на цветных уголках
        const W = 112, H = 80, x = -W / 2, y = -H / 2; k.save(); k.rotate(-0.022); k.save(); k.shadowColor = 'rgba(60,35,10,0.45)'; k.shadowBlur = 14; k.shadowOffsetY = 5; k.fillStyle = '#fff'; k.fillRect(x - 4, y - 4, W + 8, H + 8); k.restore();
        flag(k, o.cc, x, y, W, H); const g = k.createLinearGradient(x, y, x + W, y + H); g.addColorStop(0, 'rgba(255,255,255,0.3)'); g.addColorStop(0.35, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,0.14)'); k.fillStyle = g; k.fillRect(x, y, W, H); k.strokeStyle = 'rgba(0,0,0,0.16)'; k.lineWidth = 0.7; k.strokeRect(x, y, W, H); k.restore();
        // кусочки малярной ленты
        for (const [px, py, r] of [[-W / 2 + 2, -H / 2 - 1, -0.72], [W / 2 - 1, -H / 2 + 1, 0.68]]) { k.save(); k.translate(px, py); k.rotate(r); k.beginPath(); k.moveTo(-17, -6); for (let i = 0; i <= 6; i++) k.lineTo(-17 + (i % 2 ? 1.8 : 0), -6 + i * 2); k.lineTo(17, 6); for (let i = 0; i <= 6; i++) k.lineTo(17 - (i % 2 ? 1.8 : 0), 6 - i * 2); k.closePath(); k.fillStyle = 'rgba(244,205,112,0.88)'; k.fill(); k.fillStyle = 'rgba(255,255,255,0.25)'; k.fillRect(-15, -5, 30, 3); k.restore(); }
      });
      // печать: падает, вдавливается, вокруг на миг расходится кольцо
      const p = clamp((a - 0.42) / 0.2, 0, 1), hit = a - 0.62; if (p <= 0) return;
      const ink = stampInk(o), sc = p < 1 ? 2.1 - 1.1 * p * p : 1 - 0.05 * Math.exp(-hit * 16) * Math.cos(hit * 40); c.save(); c.translate(134, 67);
      if (hit > 0 && hit < 0.4) { const q = hit / 0.4; c.strokeStyle = hexA(ink, 0.4 * (1 - q)); c.lineWidth = 3 * (1 - q) + 0.3; c.beginPath(); c.arc(0, 0, 44 + 14 * ease(q), 0, 7); c.stroke(); }
      c.rotate(-0.2 - (1 - p) * 0.35); c.scale(sc * 0.93, sc * 0.93); c.globalAlpha *= p < 1 ? 0.75 * p : 0.94;
      part(c, 'pass', ink, -56, -48, 112, 96, k => {
        const r = 42, N = rnd(5150); k.strokeStyle = k.fillStyle = ink; k.lineWidth = 2.6; k.beginPath(); k.arc(0, 0, r, 0, 7); k.stroke(); k.lineWidth = 1; k.beginPath(); k.arc(0, 0, r - 4, 0, 7); k.stroke(); k.beginPath(); k.arc(0, 0, r - 17, 0, 7); k.stroke();
        arcText(k, 'COVE', r - 10.4, 0, 11, 900, 2.6); arcText(k, 'ЛЕТИМ', r - 10.4, 0, 10, 800, 2, 1);
        for (const s of [-1, 1]) for (const q of [0.98, 2.16]) { k.save(); k.rotate(s * q); k.translate(0, -(r - 10.6)); h.star5(k, 3); k.restore(); }
        k.globalCompositeOperation = 'destination-out'; rr(k, -53, -13.5, 106, 27, 4); k.fill(); k.globalCompositeOperation = 'source-over'; rr(k, -51.5, -12, 103, 24, 3.5); k.lineWidth = 2.2; k.stroke(); txt(k, 'ОДОБРЕНО', 0, 0.6, 94, 16.5, 900, ink);
        // неровная краска
        k.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 620; i++) { k.globalAlpha = 0.25 + N() * 0.65; const s = 0.3 + N() * N() * 1.5; k.beginPath(); k.arc((N() - 0.5) * 112, (N() - 0.5) * 96, s * 0.6, 0, 7); k.fill(); }
        for (let i = 0; i < 5; i++) { const x = (N() - 0.5) * 90, y = (N() - 0.5) * 80, g = k.createRadialGradient(x, y, 0, x, y, 16); g.addColorStop(0, 'rgba(0,0,0,0.38)'); g.addColorStop(1, 'rgba(0,0,0,0)'); k.globalAlpha = 1; k.fillStyle = g; k.fillRect(-56, -48, 112, 96); }
      });
      c.restore();
    },
    text(c, o) {
      txt(c, o.code, 149, 70, 100, 32, 900, PINK, 'left'); txt(c, o.name, 150, 112, 107, 17, 800, PINK, 'left'); if (o.num) txt(c, o.num, 256, 49, 62, 11.5, 800, '#7c6d62', 'right');
      if (o.line) songLine(c, o.line, 138, 217, 234, 14.5, PINK);
      else { c.strokeStyle = '#2a3d8f'; c.lineWidth = 1.7; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(92, 222); c.bezierCurveTo(98, 198, 114, 200, 104, 218); c.bezierCurveTo(98, 230, 112, 226, 118, 214); c.bezierCurveTo(116, 226, 126, 226, 130, 214); c.bezierCurveTo(130, 228, 138, 220, 142, 213); c.bezierCurveTo(140, 226, 150, 224, 154, 216); c.bezierCurveTo(158, 208, 150, 208, 152, 220); c.bezierCurveTo(158, 230, 172, 214, 190, 212); c.stroke(); }
    },
  };

  /* ---------- 4. Билет ---------- */
  const TK = { w: 244, h: 308, cut: 240, n: 9 }, PAPER = '#f5ead3', TINK = '#27201d';
  const tkTop = (c, w) => { const { cut, n } = TK, r = 7; c.beginPath(); c.moveTo(r, 0); c.lineTo(w - r, 0); c.arc(w, 0, r, PI, PI / 2, true); c.lineTo(w, cut - n); c.arc(w, cut, n, -PI / 2, -PI, true); perf(c, w - n, n, cut, 1); c.arc(0, cut, n, 0, -PI / 2, true); c.lineTo(0, r); c.arc(0, 0, r, PI / 2, 0, true); c.closePath(); };
  const perf = (c, x0, x1, y, up) => { const n = 24, d = (x1 - x0) / n; for (let i = 0; i < n; i++) { const a = x0 + d * i; c.lineTo(a + d * 0.22, y); c.arc(a + d * 0.5, y, Math.abs(d) * 0.28, d > 0 ? PI : 0, d > 0 ? 0 : PI, d < 0 ? !!up : !up); c.lineTo(a + d, y); } };
  const tkStub = (c, w) => { const { cut, h: H, n } = TK, r = 7; c.beginPath(); c.moveTo(n, cut); perf(c, n, w - n, cut, 1); c.arc(w, cut, n, PI, PI / 2, true); c.lineTo(w, H - r); c.arc(w, H, r, -PI / 2, PI, true); c.lineTo(r, H); c.arc(0, H, r, 0, -PI / 2, true); c.lineTo(0, cut + n); c.arc(0, cut, n, PI / 2, 0, true); c.closePath(); };
  const paper = (c, path, seed) => { // картон: тень, волокна, потёртые края
    const R = rnd(seed), { w, h: H } = TK; c.save(); c.shadowColor = 'rgba(0,0,0,0.42)'; c.shadowBlur = 16 * Math.hypot(c.getTransform().a, c.getTransform().b); c.shadowOffsetY = 6 * c.getTransform().a; c.fillStyle = PAPER; path(c, w); c.fill(); c.restore(); c.save(); path(c, w); c.clip();
    const g = c.createLinearGradient(0, 0, w, H); g.addColorStop(0, '#fbf3e2'); g.addColorStop(0.5, PAPER); g.addColorStop(1, '#ead9b9'); c.fillStyle = g; c.fillRect(0, 0, w, H);
    speck(c, R, 2600, 0, 0, w, H, '#6b4a20', 0.3, 0.9, 0.03, 0.14); speck(c, R, 1200, 0, 0, w, H, '#fff', 0.3, 1, 0.1, 0.45); c.lineWidth = 0.4;
    for (let i = 0; i < 90; i++) { const x = R() * w, y = R() * H, a = R() * TAU, l = 3 + R() * 7; c.strokeStyle = `rgba(110,78,36,${0.08 + R() * 0.16})`; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 1, y + Math.sin(a) * l * 0.5 - 1, x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
    path(c, w); for (const [q, a] of [[9, 0.05], [5, 0.07], [2, 0.12]]) { c.lineWidth = q; c.strokeStyle = `rgba(120,80,30,${a})`; c.stroke(); } c.restore();
  };
  const tkInk = o => inkOf(o.bk[1], 0.15);
  const ticket = {
    w: TK.w, h: TK.h, bare: 1, noShine: 1, line: 1, flag: [122, 82, 126], stars: [],
    fill(c, o) {
      const A = tkInk(o), R = rnd(313), { w, cut } = TK; paper(c, tkTop, 88); c.save(); tkTop(c, w); c.clip();
      // старая афиша: лучи из-за флага, рамка, шапка
      c.save(); rr(c, 12, 12, w - 24, cut - 26, 5); c.clip(); c.translate(122, 82); c.fillStyle = hexA(A, 0.15); for (let i = 0; i < 24; i++) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 230, i * TAU / 24, (i + 0.5) * TAU / 24); c.fill(); } c.restore();
      const f = c.createLinearGradient(0, 118, 0, 160); f.addColorStop(0, hexA(PAPER, 0)); f.addColorStop(1, hexA(PAPER, 0.92)); c.fillStyle = f; c.fillRect(13, 118, w - 26, cut - 133);
      c.strokeStyle = A; c.lineWidth = 1.8; rr(c, 12, 12, w - 24, cut - 26, 5); c.stroke(); c.lineWidth = 0.7; rr(c, 15, 15, w - 30, cut - 32, 3); c.stroke();
      c.fillStyle = A; c.fillRect(15, 15, w - 30, 22); spaced(c, 'БИЛЕТ', 122, 26.6, 14, 900, '#fff6e2', 5); txt(c, 'COVE', 24, 26.6, 50, 10.5, 800, '#fff6e2', 'left'); txt(c, '1 место', w - 24, 26.6, 50, 10.5, 700, '#fff6e2', 'right');
      // недопечатка: краска легла неровно
      speck(c, R, 520, 12, 12, w - 24, cut - 26, PAPER, 0.4, 1.3, 0.25, 0.8); c.restore();
    },
    art(c, o) {
      part(c, 'tckf', o.cc + tkInk(o), -76, -54, 152, 108, k => {
        const W = 114, H = 73, x = -W / 2, y = -H / 2, A = tkInk(o), R = rnd(77); k.fillStyle = A; k.fillRect(x + 2.6, y + 3, W + 3, H + 3); k.fillStyle = '#fff8e8'; k.fillRect(x - 3.4, y - 3.4, W + 6.8, H + 6.8); k.strokeStyle = TINK; k.lineWidth = 1.3; k.strokeRect(x - 3.4, y - 3.4, W + 6.8, H + 6.8);
        k.save(); k.beginPath(); k.rect(x, y, W, H); k.clip(); flag(k, o.cc, x, y, W, H); k.globalCompositeOperation = 'multiply'; k.fillStyle = '#fdf6e8'; k.fillRect(x, y, W, H); k.globalCompositeOperation = 'source-over';
        k.fillStyle = 'rgba(30,18,10,0.10)'; for (let q = 0, yy = y; yy < y + H; yy += 2.1, q++) for (let xx = x + (q % 2) * 1.05; xx < x + W; xx += 2.1) { const s = 0.62 * (yy - y) / H + 0.12; k.beginPath(); k.arc(xx, yy, s, 0, 7); k.fill(); } // растр
        speck(k, R, 420, x, y, W, H, '#fff6e2', 0.3, 1, 0.2, 0.7); k.restore(); k.strokeStyle = 'rgba(39,32,29,0.65)'; k.lineWidth = 0.8; k.strokeRect(x, y, W, H);
      });
    },
    text(c, o, t) {
      const A = tkInk(o), { w, cut, h: H } = TK;
      txt(c, o.code, 122.9, 147.2, 204, 39, 900, hexA(A, 0.45)); txt(c, o.code, 122, 146, 204, 39, 900, TINK); txt(c, o.name, 122, 175, 206, 18, 800, A);
      if (o.line) songLine(c, o.line, 122, 205.5, 204, 13.5, TINK); else { c.fillStyle = A; for (const s of [-1, 1]) c.fillRect(122 + (s < 0 ? -66 : 16), 203, 50, 1.2); c.save(); c.translate(122, 203.6); h.star5(c, 5.5); c.restore(); }
      // корешок держится на перфорации и чуть покачивается
      c.save(); c.translate(TK.n, cut); c.rotate(0.017 + Math.sin(t * 1.35) * 0.007); c.translate(-TK.n, -cut + 1.4);
      part(c, 'tcks', o.code + A, -26, cut - 26, w + 52, H - cut + 56, k => {
        paper(k, tkStub, 41); const R = rnd(hash(o.code + 'k') || 3); let x = 26; k.fillStyle = TINK; while (x < w - 27) { const b = 0.9 + Math.floor(R() * 4) * 0.85, g = 1 + Math.floor(R() * 3) * 0.9; k.fillRect(x, cut + 14, Math.min(b, w - 26 - x), 34); x += b + g; }
        speck(k, R, 200, 24, cut + 12, w - 48, 38, PAPER, 0.3, 0.9, 0.3, 0.8);
      });
      txt(c, o.num ? 'КОРЕШОК ' + o.num : 'КОРЕШОК НА ПАМЯТЬ', 122, cut + 58.5, 190, 10.5, 700, TINK); c.restore();
    },
  };

  /* ---------- 5. Лёд ---------- */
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

  /* ---------- 6. Пластинка ---------- */
  const VN = { w: 288, h: 264, sx: 13, sy: 13, s: 160, cx: 205, cy: 93, r: 73 };
  const vinyl = {
    w: VN.w, h: VN.h, r: 22, line: 1, frame: 1, flag: [VN.cx, VN.cy, 56], stars: [],
    fill(c, o) {
      const { w, h: H, sx, sy, s } = VN, R = rnd(1973); // стол из ореха
      const g = c.createLinearGradient(0, 0, w, H); g.addColorStop(0, '#5d3a22'); g.addColorStop(0.5, '#472a18'); g.addColorStop(1, '#331d10'); c.fillStyle = g; c.fillRect(0, 0, w, H);
      for (let p = 0; p < 4; p++) { const y0 = p * 66, a = R() * 9, z = 0.6 + R(); c.save(); c.beginPath(); c.rect(0, y0, w, 66); c.clip(); c.fillStyle = p % 2 ? 'rgba(0,0,0,0.12)' : 'rgba(255,200,140,0.05)'; c.fillRect(0, y0, w, 66); for (let i = 0; i < 46; i++) { c.strokeStyle = R() < 0.62 ? `rgba(20,8,2,${0.1 + R() * 0.24})` : `rgba(226,160,100,${0.05 + R() * 0.12})`; c.lineWidth = 0.4 + R() * 1.1; c.beginPath(); const yy = y0 - 6 + i * 1.7; for (let x = 0; x <= w; x += 8) c.lineTo(x, yy + Math.sin(x / 52 * z + a) * 4 + Math.sin(x / 19 + a * 2 + i * 0.12) * 0.9); c.stroke(); } c.restore(); c.fillStyle = 'rgba(12,5,0,0.6)'; c.fillRect(0, y0 - 0.6, w, 1.2); c.fillStyle = 'rgba(255,205,150,0.12)'; c.fillRect(0, y0 + 0.7, w, 0.7); }
      const d = c.createLinearGradient(0, 170, 0, H); d.addColorStop(0, 'rgba(22,10,4,0)'); d.addColorStop(0.35, 'rgba(22,10,4,0.55)'); d.addColorStop(1, 'rgba(22,10,4,0.75)'); c.fillStyle = d; c.fillRect(0, 170, w, H - 170);
      // конверт
      const k = c.getTransform().a, A = o.bk[1], cream = '#f4e7cc', light = lum(A) > 0.32; c.save(); c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = 13 * k; c.shadowOffsetY = 5 * k; c.fillStyle = A; c.fillRect(sx, sy, s, s); c.restore();
      c.save(); c.beginPath(); c.rect(sx, sy, s, s); c.clip(); c.fillStyle = A; c.fillRect(sx, sy, s, s);
      const X = sx + s, Y = sy, cols = [tone(A, -0.42), cream, tone(A, -0.2), mix(A, cream, 0.45), tone(A, -0.55)]; [118, 96, 74, 52, 30].forEach((q, i) => { c.fillStyle = cols[i]; c.beginPath(); c.arc(X, Y, q, 0, 7); c.fill(); }); // дуги, как на обложках семидесятых
      c.save(); c.translate(sx, sy); c.scale(s / Math.min(w, H), s / Math.min(w, H)); o.pic(c); c.restore();
      txt(c, 'COVE', sx + 11, sy + 17, 60, 12, 900, light ? '#1d1613' : cream, 'left'); txt(c, 'сторона А', sx + 11, sy + 31, 60, 9.5, 600, light ? 'rgba(29,22,19,0.85)' : 'rgba(244,231,204,0.9)', 'left');
      c.strokeStyle = 'rgba(255,255,255,0.10)'; c.lineWidth = 2.4; c.beginPath(); c.arc(sx + s / 2, sy + s / 2, 71, 0, 7); c.stroke(); c.strokeStyle = 'rgba(0,0,0,0.10)'; c.lineWidth = 1.2; c.beginPath(); c.arc(sx + s / 2, sy + s / 2, 69, 0, 7); c.stroke(); // след от пластинки на картоне
      speck(c, R, 900, sx, sy, s, s, '#fff', 0.3, 0.9, 0.04, 0.2); speck(c, R, 500, sx, sy, s, s, '#000', 0.3, 0.9, 0.05, 0.2);
      for (let i = 0; i < 420; i++) { // потёртые кромки, сильнее всего по углам
        const e = i % 4, z = R(), q = (R() < 0.5 ? z * z * z : 1 - z * z * z) * s, near = 1 - Math.min(q, s - q) / (s / 2), m = R() * R() * (1 + 4 * near * near), v = 0.4 + R() * 1.3; c.fillStyle = `rgba(250,240,220,${(0.15 + R() * 0.5 * near).toFixed(2)})`; c.beginPath(); c.ellipse(e === 0 ? sx + m : e === 1 ? X - m : sx + q, e === 2 ? sy + m : e === 3 ? sy + s - m : sy + q, v, v * (0.5 + R() * 0.6), R() * 3, 0, 7); c.fill();
      }
      const e = c.createLinearGradient(X - 16, 0, X, 0); e.addColorStop(0, 'rgba(0,0,0,0)'); e.addColorStop(1, 'rgba(0,0,0,0.3)'); c.fillStyle = e; c.fillRect(X - 16, sy, 16, s); c.fillStyle = 'rgba(255,255,255,0.4)'; c.fillRect(X - 1, sy, 1, s); c.restore();
      c.strokeStyle = 'rgba(255,214,170,0.22)'; c.lineWidth = 1.4; rr(c, 0.7, 0.7, w - 1.4, H - 1.4, 21.3); c.stroke();
    },
    art(c, o, a) {
      const r = VN.r, edge = VN.sx + VN.s - VN.cx, out = ease((a - 0.05) / 0.75), dx = -(1 - out) * 98, w0 = 2.1, b = Math.max(0, a - 0.35), ang = -0.35 + w0 * (b < 1 ? b * b / 2 : b - 0.5); // разгон за секунду, дальше ровно
      c.save(); c.beginPath(); c.rect(edge, -90, 200, 260); c.clip(); c.translate(dx, 0);
      part(c, 'vind', 'd', -92, -86, 184, 184, k => {
        const q = k.getTransform().a; k.save(); k.shadowColor = 'rgba(0,0,0,0.65)'; k.shadowBlur = 11 * q; k.shadowOffsetY = 5 * q; k.fillStyle = '#0b0b0d'; k.beginPath(); k.arc(0, 0, r, 0, 7); k.fill(); k.restore();
        const R = rnd(45); for (let i = 0; i < 46; i++) { const z = 34 + i * 0.83; k.strokeStyle = R() < 0.5 ? `rgba(255,255,255,${0.04 + R() * 0.09})` : 'rgba(0,0,0,0.55)'; k.lineWidth = 0.45; k.beginPath(); k.arc(0, 0, z, 0, 7); k.stroke(); }
        for (const z of [46, 57.5, 65]) { k.strokeStyle = 'rgba(0,0,0,0.9)'; k.lineWidth = 1.5; k.beginPath(); k.arc(0, 0, z, 0, 7); k.stroke(); }
        // блики винила — узкие секторы от центра, стоят на месте, пока диск крутится
        k.save(); k.beginPath(); k.arc(0, 0, r - 1.6, 0, 7); k.clip(); for (const [an, wd, al] of [[-0.95, 0.42, 0.30], [2.19, 0.42, 0.26], [0.45, 0.2, 0.12], [3.6, 0.2, 0.12]]) for (let i = 0; i < 12; i++) { const e = wd * (1 - i / 12); k.fillStyle = `rgba(214,226,255,${al / 10})`; k.beginPath(); k.moveTo(0, 0); k.arc(0, 0, r, an - e, an + e); k.fill(); } k.restore();
        k.strokeStyle = 'rgba(255,255,255,0.22)'; k.lineWidth = 0.9; k.beginPath(); k.arc(0, 0, r - 0.6, 0, 7); k.stroke();
      });
      c.save(); c.rotate(ang);
      part(c, 'vinl', o.cc, -r, -r, r * 2, r * 2, k => { // то, что крутится: этикетка-флаг и пара пылинок
        k.fillStyle = '#f4e9d3'; k.beginPath(); k.arc(0, 0, 32, 0, 7); k.fill(); k.save(); k.beginPath(); k.arc(0, 0, 23.5, 0, 7); k.clip(); flag(k, o.cc, -31.4, -23.6, 62.8, 47.2); k.restore(); k.strokeStyle = 'rgba(30,20,10,0.5)'; k.lineWidth = 0.7; k.beginPath(); k.arc(0, 0, 23.6, 0, 7); k.stroke(); k.beginPath(); k.arc(0, 0, 31.6, 0, 7); k.stroke();
        k.fillStyle = '#2a1f1a'; arcText(k, 'COVE · СТОРОНА А', 27.6, 0, 6, 800, 0.55); arcText(k, '33 ОБ/МИН', 27.6, 0, 5.6, 700, 0.5, 1);
        k.lineCap = 'round'; for (const [z, s, l, al] of [[42, 0.3, 0.5, 0.2], [52, 2.4, 0.35, 0.22], [61, 4.1, 0.42, 0.2], [68, 1.3, 0.25, 0.16], [49, 5.2, 0.2, 0.2]]) { k.strokeStyle = `rgba(255,255,255,${al})`; k.lineWidth = 0.8; k.beginPath(); k.arc(0, 0, z, s, s + l); k.stroke(); }
      });
      c.restore(); c.fillStyle = '#17110e'; c.beginPath(); c.arc(0, 0, 2.3, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 0.6; c.stroke();
      c.restore();
      // тень из конверта на пластинку
      const g = c.createLinearGradient(edge, 0, edge + 9, 0); g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.save(); c.beginPath(); c.arc(dx, 0, r, 0, 7); c.clip(); c.fillStyle = g; c.fillRect(edge, -r, 9, r * 2); c.restore();
    },
    text(c, o) {
      const light = lum(o.bk[1]) > 0.32; txt(c, o.code, VN.sx + 10, VN.sy + 131, 140, 46, 900, light ? '#1d1613' : '#fff6e2', 'left');
      txt(c, o.name, 144, 194, 250, 20, 800, '#fff3dc'); songLine(c, o.line, 144, 227, 252, 14.5, '#f1dcc0'); if (o.num) txt(c, o.num, 274, 176, 60, 11.5, 700, '#f1dcc0', 'right');
      if (!o.line) { c.fillStyle = 'rgba(241,220,192,0.8)'; for (let i = 0; i < 31; i++) { const e = 2 + 9 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.6)) * (1 - Math.abs(i - 15) / 20); rr(c, 144 + (i - 15) * 5 - 1.1, 226 - e, 2.2, e * 2, 1.1); c.fill(); } }
    },
  };

  return { designs: { ingot, neon, passport, ticket, ice, vinyl }, names: { ingot: 'Слиток', neon: 'Неон', passport: 'Паспорт', ticket: 'Билет', ice: 'Лёд', vinyl: 'Пластинка' } };
};
