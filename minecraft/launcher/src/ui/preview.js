// Живое превью: рисует сценку с теми визуалами, что включены.
const W = 680, H = 600, HOR = 350;
const img = (src) => { const i = new Image(); i.src = src; return i; };
const skies = Object.fromEntries(['night', 'storm', 'aurora', 'sunset'].map((n) => [n, img(`img/sky-${n}-s.jpg`)]));
const wing = img('img/wing.png');
const HORIZON = { night: '#1C4A9C', storm: '#77828E', aurora: '#14304A', sunset: '#F59A66' };

const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`;
const rnd = (i) => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5; return x - Math.floor(x); };

const tinted = { key: '', canvas: document.createElement('canvas') };
function tintWing(a, b) {
  const c = tinted.canvas; c.width = c.height = 256;
  const g = c.getContext('2d'), k = g.createLinearGradient(0, 0, 256, 0);
  k.addColorStop(0, a); k.addColorStop(1, b);
  g.drawImage(wing, 0, 0, 256, 256); g.globalCompositeOperation = 'source-in'; g.fillStyle = k; g.fillRect(0, 0, 256, 256);
  tinted.key = `${a}${b}`;
  return tinted;
}

export function startPreview(canvas, getCfg) {
  const g = canvas.getContext('2d');
  canvas.width = W; canvas.height = H;
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let raf = 0;

  const draw = (now) => {
    if (!canvas.isConnected) return;
    const cfg = getCfg();
    const m = cfg.modules;
    const t = still ? 0.9 : now / 1000;
    const col = (c) => (c === 'theme' ? cfg.theme.accent : c === 'theme2' ? cfg.theme.accent2 : c);
    const beat = (t % 2.2) / 2.2; // цикл «удар»
    const hit = beat < 0.16;

    // небо и земля
    const sky = skies[m.sky.style];
    if (m.sky.on && sky.complete && sky.naturalWidth) {
      g.filter = `brightness(${m.sky.bright})`;
      g.drawImage(sky, 40 + 18 * Math.sin(t * 0.05 * m.sky.speed), 0, 400, 270, 0, 0, W, HOR + 20);
      g.filter = 'none';
    } else {
      const k = g.createLinearGradient(0, 0, 0, HOR); k.addColorStop(0, '#78A7FF'); k.addColorStop(1, '#C0D8FF');
      g.fillStyle = k; g.fillRect(0, 0, W, HOR + 20);
    }
    const fog = m.fog.on ? col(m.fog.color) : m.sky.on ? HORIZON[m.sky.style] : '#C0D8FF';
    const gr = g.createLinearGradient(0, HOR, 0, H);
    gr.addColorStop(0, fog); gr.addColorStop(0.35, '#3F5F3C'); gr.addColorStop(1, '#4B7440');
    g.fillStyle = gr; g.fillRect(0, HOR, W, H - HOR);

    const cx = W / 2, foot = 486;
    const ellipse = (x, y, rx, color, a, w, blur) => {
      g.beginPath(); g.ellipse(x, y, rx, rx * 0.3, 0, 0, 7); g.strokeStyle = rgba(color, a); g.lineWidth = w; g.shadowColor = color; g.shadowBlur = blur; g.stroke(); g.shadowBlur = 0;
    };
    if (m.rangeCircle.on) ellipse(cx, H + 46, 116 * m.rangeCircle.radius, col(m.rangeCircle.near), 0.9, m.rangeCircle.width * 1.4, 6);
    if (m.jumpCircles.on) {
      const p = (t / Math.max(0.6, m.jumpCircles.life * 1.5)) % 1, c = col(m.jumpCircles.color), r = 34 * m.jumpCircles.size * (0.25 + 0.75 * (1 - (1 - p) ** 3)), a = 1 - p;
      if (m.jumpCircles.style === 'grid') {
        g.save(); g.translate(cx, foot + 12); g.scale(1, 0.3); g.beginPath();
        for (let i = -2; i <= 2; i++) { g.moveTo(i * r / 2, -r * 1.15); g.lineTo(i * r / 2, r * 1.15); g.moveTo(-r * 1.15, i * r / 2); g.lineTo(r * 1.15, i * r / 2); }
        g.restore(); g.strokeStyle = rgba(c, a); g.lineWidth = 3; g.shadowColor = c; g.shadowBlur = 14; g.stroke(); g.shadowBlur = 0;
      } else {
        ellipse(cx, foot + 12, r, c, a, 4, 14);
        if (m.jumpCircles.style === 'ripple') for (let i = 0; i < 9; i++) ellipse(cx + (rnd(i) - 0.5) * r * 1.5, foot + 12 + (rnd(i + 40) - 0.5) * r * 0.42, 5 + rnd(i + 9) * 13, c, a * 0.8, 1.5, 4);
      }
    }

    // противник
    g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(cx, foot + 10, 48, 12, 0, 0, 7); g.fill();
    const part = (x, y, w, h, c) => {
      g.fillStyle = c; g.fillRect(x, y, w, h);
      if (hit) { g.fillStyle = m.hitColor.on ? rgba(col(m.hitColor.color), m.hitColor.alpha) : 'rgba(255,0,0,.35)'; g.fillRect(x, y, w, h); }
    };
    if (m.wings.on && wing.complete && wing.naturalWidth) {
      const size = 150 * m.wings.size, flap = 0.92 + Math.sin(t * 2.4 * m.wings.speed) * 0.1;
      const tint = (tinted.key === `${col(m.wings.color)}${col(m.wings.tip)}` ? tinted : tintWing(col(m.wings.color), col(m.wings.tip))).canvas;
      for (const s of [-1, 1]) { g.save(); g.translate(cx + s * 6, foot - 150); g.scale(s * flap, 1); g.globalAlpha = m.wings.alpha; g.globalCompositeOperation = 'lighter'; g.drawImage(tint, 0, -size * 0.52, size, size); g.restore(); }
    }
    const sw = Math.sin(t * 4) * 5, sx = hit ? 5 : 0;
    part(cx - 30 + sx, foot - 78 + Math.max(0, sw) * 0.4, 28, 84, '#2C3350'); part(cx + 2 + sx, foot - 78 + Math.max(0, -sw) * 0.4, 28, 84, '#262C47');
    part(cx - 30 + sx, foot - 166, 60, 90, '#36B3A8'); part(cx - 56 + sx, foot - 164 + sw * 0.3, 25, 82, '#2FA197'); part(cx + 31 + sx, foot - 164 - sw * 0.3, 25, 82, '#2FA197');
    part(cx - 28 + sx, foot - 224, 56, 56, '#C99A7C'); part(cx - 28 + sx, foot - 224, 56, 17, '#3B2A20');
    g.fillStyle = '#fff'; g.fillRect(cx - 20 + sx, foot - 198, 14, 7); g.fillRect(cx + 6 + sx, foot - 198, 14, 7);
    g.fillStyle = '#35508F'; g.fillRect(cx - 13 + sx, foot - 198, 7, 7); g.fillRect(cx + 6 + sx, foot - 198, 7, 7);

    if (m.chinaHat.on && m.chinaHat.style === 'halo') ellipse(cx, foot - 250 - 60 * m.chinaHat.height + Math.sin(t * 1.6) * 3, 44 * m.chinaHat.radius * 1.3, cfg.theme.accent2, 0.95, 6, 18);
    else if (m.chinaHat.on) {
      const r = 72 * m.chinaHat.radius * 1.3, h = 100 * m.chinaHat.height * 1.2, y = foot - 224;
      const k = g.createLinearGradient(cx - r, 0, cx + r, 0); k.addColorStop(0, rgba(cfg.theme.accent, m.chinaHat.alpha)); k.addColorStop(0.5, rgba(cfg.theme.accent2, m.chinaHat.alpha)); k.addColorStop(1, rgba(cfg.theme.accent, m.chinaHat.alpha));
      g.fillStyle = k; g.beginPath(); g.moveTo(cx - r, y); g.quadraticCurveTo(cx, y + r * 0.36, cx + r, y); g.lineTo(cx, y - h); g.closePath(); g.fill();
      g.strokeStyle = rgba(cfg.theme.accent2, 0.9); g.lineWidth = 2; g.beginPath(); g.moveTo(cx - r, y); g.quadraticCurveTo(cx, y + r * 0.36, cx + r, y); g.stroke();
    }
    if (m.hitboxes.on) {
      const c = col(m.hitboxes.target), d = 11, st = m.hitboxes.style; g.strokeStyle = c; g.lineWidth = m.hitboxes.width * 1.2;
      const x0 = cx - 44, y0 = foot - 230, w = 88, h = 238, x1 = x0 + w, y1 = y0 + h;
      const flash = m.hitboxes.hurt && beat < 0.25 ? 0.35 * (1 - beat / 0.25) : 0;
      if (st === 'fill' || flash) { g.fillStyle = rgba(c, (st === 'fill' ? 0.18 : 0) + flash); g.fillRect(x0, y0 + d, w, h - d); }
      if (st === 'glow') { const k = g.createLinearGradient(0, y1, 0, y0); k.addColorStop(0, rgba(c, 0.6)); k.addColorStop(1, rgba(c, 0)); g.fillStyle = k; g.fillRect(x0, y0 + d, w, h - d); g.shadowColor = c; g.shadowBlur = 12; }
      g.beginPath();
      if (st === 'corners') {
        for (const [x, y, sx, sy] of [[x0, y0 + d, 1, 1], [x1, y0 + d, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) { g.moveTo(x + sx * 24, y); g.lineTo(x, y); g.lineTo(x, y + sy * 46); }
      } else {
        g.rect(x0, y0 + d, w, h - d);
        for (const x of [x0, x1]) { g.moveTo(x, y0 + d); g.lineTo(x + (x < cx ? d : -d), y0); }
        g.moveTo(x0 + d, y0); g.lineTo(x1 - d, y0);
      }
      g.stroke(); g.shadowBlur = 0;
      if (m.hitboxes.eyes) { g.strokeStyle = '#ff4b4b'; g.strokeRect(x0, y0 + 36, w, 0.5); }
    }
    if (m.targetMark.on) {
      const c = col(m.targetMark.color), a = t * m.targetMark.speed * 2;
      if (m.targetMark.style === 'ring') ellipse(cx, foot - 105 + Math.sin(a) * 92, 66, c, 0.95, 3.5, 18);
      else for (let i = 0; i < 3; i++) for (let j = 0; j < 14; j++) {
        const q = a * 1.6 + i * 2.09 - j * 0.09; g.fillStyle = rgba(c, (1 - j / 14) * 0.9); g.shadowColor = c; g.shadowBlur = 10;
        g.beginPath(); g.arc(cx + Math.cos(q) * 70, foot - 105 + Math.sin(q) * 20 + Math.sin(q + i) * 40, 6 * (1 - j / 18), 0, 7); g.fill(); g.shadowBlur = 0;
      }
    }

    const shape = (kind, x, y, s, c, a) => {
      g.save(); g.translate(x, y); g.fillStyle = rgba(c, a); g.strokeStyle = rgba(c, a); g.shadowColor = c; g.shadowBlur = 8;
      if (kind === 'heart') { g.scale(s / 16, s / 16); g.fill(new Path2D('M0 13C-20-1-13-14-5-14-2-14 0-11 0-9 0-11 2-14 5-14 13-14 20-1 0 13Z')); }
      else if (kind === 'star') { g.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? s * 0.26 : s; g.lineTo(Math.cos(i * Math.PI / 4) * r, Math.sin(i * Math.PI / 4) * r); } g.fill(); }
      else if (kind === 'snow') { g.lineWidth = Math.max(1, s / 7); g.beginPath(); for (let i = 0; i < 3; i++) { const q = i * Math.PI / 3; g.moveTo(Math.cos(q) * s, Math.sin(q) * s); g.lineTo(-Math.cos(q) * s, -Math.sin(q) * s); } g.stroke(); }
      else { const k = g.createRadialGradient(0, 0, 0, 0, 0, s * 1.2); k.addColorStop(0, rgba('#ffffff', a)); k.addColorStop(0.25, rgba(c, a * 0.8)); k.addColorStop(1, rgba(c, 0)); g.shadowBlur = 0; g.fillStyle = k; g.fillRect(-s * 1.3, -s * 1.3, s * 2.6, s * 2.6); }
      g.restore();
    };
    if (m.ambient.on) for (let i = 0; i < Math.min(70, m.ambient.count / 2); i++) {
      const z = 0.4 + rnd(i) * 0.9, x = (rnd(i + 100) * W + Math.sin(t * 0.4 + i) * 24) % W, y = (rnd(i + 200) * H * 0.95 - t * 9 * z + 9000) % (H * 0.95);
      shape(m.ambient.shape, x, y, m.ambient.size * 60 * z, col(m.ambient.color), 0.35 + 0.45 * Math.abs(Math.sin(t + i * 2)));
    }
    if (m.hitParticles.on) {
      const p = beat * 2.2 / Math.max(0.3, m.hitParticles.life);
      if (p < 1) for (let i = 0; i < m.hitParticles.count; i++) {
        const a = rnd(i) * 6.28, v = 60 + rnd(i + 30) * 120, kinds = ['heart', 'star', 'glow', 'snow'];
        shape(m.hitParticles.shape === 'mix' ? kinds[i % 4] : m.hitParticles.shape, cx + Math.cos(a) * v * p, foot - 130 + Math.sin(a) * v * p + (m.hitParticles.gravity ? 190 * p * p : 0), m.hitParticles.size * 46, col(m.hitParticles.color), 1 - p);
      }
    }
    if (m.damageNumbers.on && beat < 0.55) { g.font = `700 ${26 * m.damageNumbers.size}px Onest`; g.fillStyle = rgba(col(m.damageNumbers.color), 1 - beat / 0.55); g.fillText('7.5', cx + 66, foot - 170 - beat * 70); }

    // прицел
    const cy = foot - 128;
    if (m.crosshair.on) {
      const c = col(m.crosshair.target), s = m.crosshair.size * 2.6, gap = m.crosshair.gap * 2.2; g.strokeStyle = c; g.fillStyle = c; g.lineWidth = 3;
      if (m.crosshair.shape === 'dot') { g.beginPath(); g.arc(cx, cy, 2 + s / 4, 0, 7); g.fill(); }
      else if (m.crosshair.shape === 'circle') { g.beginPath(); g.arc(cx, cy, gap + s, 0, 7); g.stroke(); }
      else if (m.crosshair.shape === 'star') { g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 8; i++) { const r = (s + 6) * (i % 2 ? 0.36 : 1); g.lineTo(cx + Math.cos(i * Math.PI / 4) * r, cy + Math.sin(i * Math.PI / 4) * r); } g.closePath(); g.stroke(); }
      else { g.beginPath(); for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(cx + x * gap, cy + y * gap); g.lineTo(cx + x * (gap + s), cy + y * (gap + s)); } g.stroke(); }
      if (m.crosshair.cooldown) { g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(cx - 20, cy + 30, 40, 4); g.fillStyle = cfg.theme.accent2; g.fillRect(cx - 20, cy + 30, 40 * Math.min(1, beat * 1.7), 4); }
      if (m.crosshair.health && !m.targetHud.on) { g.font = '700 19px Onest'; g.textAlign = 'center'; g.fillStyle = '#FFD24D'; g.fillText('14', cx, cy + 56); g.textAlign = 'left'; }
    }

    // интерфейс
    const pill = (x, y, w, h, on) => { g.fillStyle = on ? cfg.theme.accent : 'rgba(10,16,32,.72)'; g.beginPath(); g.roundRect(x, y, w, h, 8); g.fill(); };
    const text = (s, x, y, size = 17, c = '#fff', al = 'left') => { g.font = `650 ${size}px Onest`; g.fillStyle = c; g.textAlign = al; g.fillText(s, x, y); g.textAlign = 'left'; };
    if (m.watermark.on) {
      const s = ['Cove', m.watermark.fps && '240 FPS', m.watermark.nick && 'Игрок', m.watermark.server && 'play.server', m.watermark.ping && '36 мс', m.watermark.clock && '21:40'].filter(Boolean).join('   ');
      g.font = '650 17px Onest'; const w = g.measureText(s).width + 26; pill((W - w) / 2, 14, w, 32); text(s, W / 2, 36, 17, '#fff', 'center');
    }
    if (m.session.on) { const more = m.session.today || m.session.total; pill(14, 14, 118, more ? 44 : 30); text('42:18', 26, 35, 16); if (more) text(m.session.today ? 'сегодня 2 ч 5 мин' : 'всего 38 ч', 26, 51, 10, '#a9b8d6'); }
    if (m.combo.on) { text(`×${3 + Math.floor(t / 2.2) % 4}`, cx - 66, cy + 24, 26 + (hit ? 6 : 0), cfg.theme.accent2, 'right'); text('серия', cx - 66, cy + 42, 13, '#d3def4', 'right'); }
    if (m.keystrokes.on) {
      const x = 16, y = H - 150, key = (l, a, b, w, on) => { pill(x + a, y + b, w, 32, on); text(l, x + a + w / 2, y + b + 22, 15, on ? '#07122c' : '#fff', 'center'); };
      key('W', 36, 0, 32, true); key('A', 0, 36, 32); key('S', 36, 36, 32); key('D', 72, 36, 32, Math.sin(t * 2) > 0); key(m.keystrokes.cps ? '8' : 'ЛКМ', 0, 72, 50, hit); key(m.keystrokes.cps ? '0' : 'ПКМ', 54, 72, 50);
      if (m.keystrokes.space) { pill(x, y + 108, 104, 18); g.fillStyle = '#fff'; g.fillRect(x + 30, y + 116, 44, 2); }
    }
    if (m.armor.on) ['373', '564', '527', '454'].forEach((v, i) => { const y = H - 124 + i * 28; g.fillStyle = '#5E5662'; g.beginPath(); g.roundRect(W - 74, y - 15, 19, 19, 4); g.fill(); text(m.armor.mode === 'percent' ? `${[92, 95, 95, 94][i]}%` : v, W - 48, y, 16, '#7BE38B'); });
    if (m.effects.on) [['Сила II', '1:24'], ['Скорость II', '0:48']].forEach(([n, d], i) => { pill(W - 146, 14 + i * 38, 132, 32); text(n, W - 136, 35 + i * 38, 14); text(d, W - 24, 35 + i * 38, 14, '#a9b8d6', 'right'); });
    if (m.targetHud.on) {
      const x = cx + 96, y = 288; pill(x, y, 186, 62); g.fillStyle = '#C99A7C'; g.fillRect(x + 10, y + 10, 42, 42); g.fillStyle = '#3B2A20'; g.fillRect(x + 10, y + 10, 42, 12);
      text('Противник', x + 62, y + 26, 16); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x + 62, y + 38, 110, 8); g.fillStyle = cfg.theme.accent; g.fillRect(x + 62, y + 38, 110 * 0.7, 8);
    }
    if (!still) raf = requestAnimationFrame(draw);
  };
  raf = requestAnimationFrame(draw);
  return { redraw: () => { if (still) requestAnimationFrame(draw); }, stop: () => cancelAnimationFrame(raf) };
}
