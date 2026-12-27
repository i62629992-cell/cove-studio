/* © 2026 Cove (@covesms). Все права защищены: код и дизайн студии нельзя копировать без разрешения автора. All rights reserved, see LICENSE. */
/* art.js — процедурные иллюстрации коллекционных подарков (Canvas 2D, без картинок и сети).
 *
 *   ART.list  — [{ id, name, color }]
 *   ART.draw(ctx, id, cx, cy, size, t) — рисует предмет по центру (cx, cy) в квадрате size×size,
 *                                        t — время в секундах (лёгкая анимация-петля).
 *
 * Статичные слои кэшируются в offscreen-канвасах (ступени размера ~12%), анимированные части
 * рисуются вживую поверх. Все координаты внутри — в «единицах» квадрата: от -0.5 до 0.5.
 */
(function () {
  'use strict';

  const TAU = Math.PI * 2;
  let BA = 1; // базовая прозрачность (уважаем globalAlpha вызывающего кода)

  /* ---------- helpers ---------- */
  function alpha(c, a) { c.globalAlpha = BA * a; }
  function lin(c, x0, y0, x1, y1, st) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    for (let i = 0; i < st.length; i += 2) g.addColorStop(st[i], st[i + 1]);
    return g;
  }
  function rad(c, x0, y0, r0, x1, y1, r1, st) {
    const g = c.createRadialGradient(x0, y0, r0, x1, y1, r1);
    for (let i = 0; i < st.length; i += 2) g.addColorStop(st[i], st[i + 1]);
    return g;
  }
  function circ(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); }
  function ell(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot || 0, 0, TAU); }
  function poly(c, p) {
    c.beginPath(); c.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
    c.closePath();
  }
  // пульс 0..1 с острым пиком
  function twinkle(t, period, phase) {
    const s = Math.sin(TAU * (t / period + phase));
    return s > 0 ? s * s * s : 0;
  }
  // четырёхлучевая искорка
  function sparkle(c, x, y, r, a, glow) {
    if (a <= 0.02) return;
    alpha(c, a * 0.6);
    c.fillStyle = rad(c, x, y, 0, x, y, r * 0.8, [0, glow || 'rgba(255,255,255,0.85)', 1, 'rgba(255,255,255,0)']);
    circ(c, x, y, r * 0.8); c.fill();
    alpha(c, a);
    c.fillStyle = '#fff';
    const k = r * 0.13;
    c.beginPath();
    c.moveTo(x, y - r);
    c.quadraticCurveTo(x + k, y - k, x + r, y);
    c.quadraticCurveTo(x + k, y + k, x, y + r);
    c.quadraticCurveTo(x - k, y + k, x - r, y);
    c.quadraticCurveTo(x - k, y - k, x, y - r);
    c.fill();
    alpha(c, 1);
  }
  // мягкий блик-эллипс
  function gloss(c, x, y, rx, ry, rot, a) {
    c.save();
    c.translate(x, y); c.rotate(rot || 0); c.scale(rx, ry);
    c.fillStyle = rad(c, 0, 0, 0, 0, 0, 1, [0, 'rgba(255,255,255,' + a + ')', 0.55, 'rgba(255,255,255,' + (a * 0.45) + ')', 1, 'rgba(255,255,255,0)']);
    circ(c, 0, 0, 1); c.fill();
    c.restore();
  }
  // контактная тень
  function contactShadow(c, y, w, k) {
    c.save();
    c.translate(0, y); c.scale(1, 0.2);
    alpha(c, 0.9 * k);
    const r = w * (0.75 + 0.25 * k);
    c.fillStyle = rad(c, 0, 0, 0, 0, 0, r, [0, 'rgba(0,0,0,0.75)', 0.45, 'rgba(0,0,0,0.4)', 1, 'rgba(0,0,0,0)']);
    circ(c, 0, 0, r); c.fill();
    c.restore();
    alpha(c, 1);
  }
  // точка на квадратичной кривой
  function qpt(a, b, d, f) {
    const u = 1 - f;
    return [u * u * a[0] + 2 * u * f * b[0] + f * f * d[0], u * u * a[1] + 2 * u * f * b[1] + f * f * d[1]];
  }
  // пушистый мех вдоль кривой
  function fluff(c, a, b, d, n, r, shade) {
    c.lineCap = 'round';
    c.strokeStyle = shade || '#dfe4f3';
    c.lineWidth = r * 1.7;
    c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(b[0], b[1], d[0], d[1]); c.stroke();
    for (let i = 0; i < n; i++) {
      const f = i / (n - 1);
      const p = qpt(a, b, d, f);
      const rr = r * (0.92 + 0.16 * Math.sin(i * 2.7));
      const x = p[0], y = p[1] + (i % 2 ? r * 0.12 : -r * 0.12);
      c.fillStyle = rad(c, x - rr * 0.35, y - rr * 0.45, rr * 0.1, x, y, rr,
        [0, '#ffffff', 0.55, '#f1f3fb', 0.85, '#d3d9ec', 1, '#b9c0da']);
      circ(c, x, y, rr); c.fill();
    }
  }
  function gem(c, x, y, rx, ry, col) { // маленький овальный кабошон
    c.fillStyle = rad(c, x - rx * 0.3, y - ry * 0.35, rx * 0.05, x, y, Math.max(rx, ry) * 1.05,
      [0, col[0], 0.45, col[1], 1, col[2]]);
    ell(c, x, y, rx, ry); c.fill();
    c.lineWidth = Math.min(rx, ry) * 0.22; c.strokeStyle = 'rgba(90,50,0,0.55)'; c.stroke();
    gloss(c, x - rx * 0.32, y - ry * 0.38, rx * 0.42, ry * 0.26, -0.5, 0.95);
    alpha(c, 0.5); c.fillStyle = '#fff'; circ(c, x + rx * 0.35, y + ry * 0.4, Math.min(rx, ry) * 0.12); c.fill(); alpha(c, 1);
  }
  const GOLD_H = (c, x0, x1) => lin(c, x0, 0, x1, 0,
    [0, '#8a520b', 0.16, '#d99a2b', 0.38, '#fff0b0', 0.5, '#ffd766', 0.72, '#e8a326', 0.9, '#9c5d0d', 1, '#6e3d06']);

  /* =====================================================================
   * PLANET — планета с кольцом в шапке Санты (маскот)
   * ===================================================================== */
  const PX = 0, PY = 0.075, PR = 0.25, RT = -0.2;
  function planetRing(c, front) {
    c.save();
    c.translate(PX, PY); c.rotate(RT);
    c.beginPath(); c.rect(-1, front ? 0 : -1, 2, 1); c.clip();
    const ox = 0.47, oy = 0.13, ix = 0.33, iy = 0.082;
    c.beginPath();
    c.ellipse(0, 0, ox, oy, 0, 0, TAU); c.closePath();
    c.moveTo(ix, 0); c.ellipse(0, 0, ix, iy, 0, 0, TAU);
    c.fillStyle = lin(c, -ox, 0, ox, 0, [0, '#ff9a5a', 0.25, '#ffd27a', 0.5, '#fff1c4', 0.72, '#ffb3d9', 1, '#b78bff']);
    c.fill('evenodd');
    // объём кольца: светлее у переднего края
    c.fillStyle = lin(c, 0, -oy, 0, oy, front
      ? [0, 'rgba(120,40,90,0.35)', 0.55, 'rgba(255,255,255,0)', 1, 'rgba(255,255,255,0.25)']
      : [0, 'rgba(255,255,255,0.15)', 0.6, 'rgba(60,20,90,0.25)', 1, 'rgba(40,10,70,0.55)']);
    c.fill('evenodd');
    c.lineWidth = 0.007; c.strokeStyle = 'rgba(150,70,60,0.45)';
    ell(c, 0, 0, 0.405, 0.108); c.stroke();
    c.lineWidth = 0.004; c.strokeStyle = 'rgba(150,70,60,0.35)';
    ell(c, 0, 0, 0.37, 0.096); c.stroke();
    if (front) {
      c.lineWidth = 0.008; c.strokeStyle = 'rgba(255,255,255,0.7)';
      c.beginPath(); c.ellipse(0, 0, ox - 0.004, oy - 0.004, 0, 0.15, Math.PI - 0.15); c.stroke();
    }
    c.restore();
  }
  function planetBody(c) {
    c.save();
    circ(c, PX, PY, PR); c.clip();
    c.fillStyle = lin(c, 0, PY - PR, 0, PY + PR, [0, '#9a86ff', 1, '#5530e8']);
    c.fillRect(-0.5, -0.5, 1, 1);
    // полосы атмосферы
    c.save(); c.translate(PX, PY); c.rotate(RT);
    const bands = [[-0.2, 0.05, '#c4b6ff', 0.55], [-0.115, 0.03, '#4a2bd0', 0.4], [-0.03, 0.06, '#ad98ff', 0.4],
      [0.07, 0.035, '#3d1fb8', 0.45], [0.15, 0.05, '#b8a6ff', 0.35]];
    for (const b of bands) {
      alpha(c, b[3]); c.fillStyle = b[2];
      c.beginPath(); c.moveTo(-0.3, b[0]); c.quadraticCurveTo(0, b[0] + 0.05, 0.3, b[0]);
      c.lineTo(0.3, b[0] + b[1]); c.quadraticCurveTo(0, b[0] + b[1] + 0.05, -0.3, b[0] + b[1]); c.closePath(); c.fill();
    }
    alpha(c, 0.35); c.fillStyle = '#d9d0ff';
    ell(c, -0.15, 0.13, 0.03, 0.018); c.fill();
    ell(c, 0.17, -0.06, 0.022, 0.014); c.fill();
    alpha(c, 1);
    c.restore();
    // объём шара
    c.fillStyle = rad(c, PX - PR * 0.38, PY - PR * 0.42, PR * 0.05, PX, PY, PR * 1.02,
      [0, 'rgba(255,255,255,0.35)', 0.35, 'rgba(255,255,255,0.05)', 0.7, 'rgba(30,0,80,0.18)', 1, 'rgba(15,0,50,0.62)']);
    c.fillRect(-0.5, -0.5, 1, 1);
    // отражённый свет снизу-справа
    c.fillStyle = rad(c, PX - PR * 0.2, PY - PR * 0.25, PR * 0.7, PX - PR * 0.2, PY - PR * 0.25, PR * 1.25,
      [0, 'rgba(140,220,255,0)', 0.72, 'rgba(140,220,255,0)', 1, 'rgba(150,225,255,0.75)']);
    c.fillRect(-0.5, -0.5, 1, 1);
    c.restore();
    gloss(c, PX - PR * 0.5, PY - PR * 0.28, PR * 0.2, PR * 0.11, -0.9, 0.75);
    // щёчки и улыбка
    for (const s of [-1, 1]) {
      const x = PX + s * 0.13, y = PY + 0.015;
      c.fillStyle = rad(c, x, y, 0, x, y, 0.045, [0, 'rgba(255,120,200,0.85)', 1, 'rgba(255,120,200,0)']);
      ell(c, x, y, 0.045, 0.028); c.fill();
    }
    c.lineCap = 'round'; c.lineWidth = 0.014; c.strokeStyle = '#25105c';
    c.beginPath(); c.arc(PX, PY - 0.005, 0.034, 0.22 * Math.PI, 0.78 * Math.PI); c.stroke();
  }
  function planetEyes(c, open) {
    for (const s of [-1, 1]) {
      const x = PX + s * 0.075, y = PY - 0.045;
      if (open) {
        c.fillStyle = '#1b0f45';
        ell(c, x, y, 0.029, 0.038); c.fill();
        c.fillStyle = '#fff';
        circ(c, x - 0.009, y - 0.014, 0.011); c.fill();
        circ(c, x + 0.01, y + 0.013, 0.005); c.fill();
      } else {
        c.lineCap = 'round'; c.lineWidth = 0.013; c.strokeStyle = '#1b0f45';
        c.beginPath(); c.arc(x, y - 0.012, 0.027, 0.2 * Math.PI, 0.8 * Math.PI); c.stroke();
      }
    }
  }
  function santaHat(c) {
    c.save();
    c.translate(PX, PY); c.rotate(0.3); c.translate(0, -PR);
    // конус
    c.beginPath();
    c.moveTo(-0.17, 0.035);
    c.bezierCurveTo(-0.165, -0.12, -0.08, -0.25, 0.05, -0.265);
    c.bezierCurveTo(0.16, -0.275, 0.24, -0.215, 0.262, -0.12);
    c.bezierCurveTo(0.22, -0.16, 0.16, -0.175, 0.12, -0.13);
    c.bezierCurveTo(0.14, -0.08, 0.165, -0.02, 0.172, 0.035);
    c.closePath();
    c.fillStyle = rad(c, -0.05, -0.17, 0.01, 0.0, -0.1, 0.3, [0, '#ff8a92', 0.4, '#ec2c43', 0.8, '#b3132e', 1, '#7d0a1f']);
    c.fill();
    c.save(); c.clip();
    // складка
    c.lineWidth = 0.03; c.strokeStyle = 'rgba(90,0,20,0.35)';
    c.beginPath(); c.moveTo(0.12, -0.13); c.quadraticCurveTo(0.1, -0.2, 0.03, -0.24); c.stroke();
    c.lineCap = 'round'; c.lineWidth = 0.022; c.strokeStyle = 'rgba(255,220,225,0.45)';
    c.beginPath(); c.moveTo(-0.11, -0.02); c.quadraticCurveTo(-0.1, -0.15, -0.01, -0.22); c.stroke();
    c.restore();
    // меховая опушка
    fluff(c, [-0.2, 0.07], [0, -0.07], [0.205, 0.07], 9, 0.045);
    // помпон
    const bx = 0.27, by = -0.1;
    const pp = [[-0.03, -0.015, 0.035], [0.03, -0.02, 0.033], [0.025, 0.03, 0.032], [-0.028, 0.025, 0.032], [0, 0, 0.05]];
    for (const p of pp) {
      const x = bx + p[0], y = by + p[1], r = p[2];
      c.fillStyle = rad(c, x - r * 0.35, y - r * 0.45, r * 0.1, x, y, r, [0, '#ffffff', 0.6, '#eef1fb', 1, '#bfc6df']);
      circ(c, x, y, r); c.fill();
    }
    c.restore();
  }

  /* =====================================================================
   * ROCKET — ракета
   * ===================================================================== */
  function rocketFrame(c) { c.translate(0.035, -0.035); c.rotate(0.62); }
  function rocketBack(c) {
    c.save(); rocketFrame(c);
    // боковые стабилизаторы
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(s * 0.115, 0.02);
      c.bezierCurveTo(s * 0.2, 0.06, s * 0.245, 0.15, s * 0.235, 0.275);
      c.quadraticCurveTo(s * 0.17, 0.225, s * 0.095, 0.215);
      c.closePath();
      c.fillStyle = lin(c, s * 0.1, 0.02, s * 0.24, 0.27, [0, '#ff6b7a', 0.5, '#e11d3f', 1, '#8c0c25']);
      c.fill();
      c.lineWidth = 0.008; c.strokeStyle = 'rgba(255,190,200,0.6)';
      c.beginPath(); c.moveTo(s * 0.125, 0.045); c.bezierCurveTo(s * 0.19, 0.08, s * 0.22, 0.15, s * 0.222, 0.235); c.stroke();
    }
    // сопло
    poly(c, [-0.07, 0.205, 0.07, 0.205, 0.088, 0.265, -0.088, 0.265]);
    c.fillStyle = lin(c, -0.09, 0, 0.09, 0, [0, '#2a2f45', 0.35, '#9aa3c4', 0.55, '#d8def2', 1, '#30354d']);
    c.fill();
    c.fillStyle = '#1a1d2c'; ell(c, 0, 0.265, 0.088, 0.016); c.fill();
    c.restore();
  }
  function rocketBodyPath(c) {
    c.beginPath();
    c.moveTo(0, -0.37);
    c.bezierCurveTo(0.1, -0.31, 0.138, -0.16, 0.133, 0.02);
    c.bezierCurveTo(0.13, 0.12, 0.112, 0.185, 0.09, 0.22);
    c.lineTo(-0.09, 0.22);
    c.bezierCurveTo(-0.112, 0.185, -0.13, 0.12, -0.133, 0.02);
    c.bezierCurveTo(-0.138, -0.16, -0.1, -0.31, 0, -0.37);
    c.closePath();
  }
  function rocketFront(c) {
    c.save(); rocketFrame(c);
    rocketBodyPath(c);
    c.fillStyle = lin(c, -0.135, 0, 0.135, 0, [0, '#7d87ad', 0.2, '#dfe4f5', 0.4, '#ffffff', 0.62, '#e9ecf8', 0.85, '#a5adcb', 1, '#5c6588']);
    c.fill();
    c.save(); c.clip();
    // нос
    const red = lin(c, -0.135, 0, 0.135, 0, [0, '#a50f2c', 0.3, '#ff4d63', 0.45, '#ff8d99', 0.7, '#e3213f', 1, '#7d0820']);
    c.fillStyle = red;
    c.beginPath(); c.moveTo(-0.2, -0.5); c.lineTo(0.2, -0.5); c.lineTo(0.2, -0.205);
    c.quadraticCurveTo(0, -0.165, -0.2, -0.205); c.closePath(); c.fill();
    // полоса
    c.beginPath(); c.moveTo(-0.2, 0.125); c.quadraticCurveTo(0, 0.16, 0.2, 0.125);
    c.lineTo(0.2, 0.165); c.quadraticCurveTo(0, 0.2, -0.2, 0.165); c.closePath(); c.fill();
    // заклёпки
    c.fillStyle = 'rgba(90,100,140,0.55)';
    for (let i = -2; i <= 2; i++) { circ(c, i * 0.045, 0.09 + Math.abs(i) * -0.003 + 0.012, 0.007); c.fill(); }
    c.restore();
    // блик корпуса
    c.lineCap = 'round';
    c.lineWidth = 0.022; c.strokeStyle = 'rgba(255,255,255,0.8)';
    c.beginPath(); c.moveTo(-0.07, -0.25); c.quadraticCurveTo(-0.098, -0.1, -0.088, 0.08); c.stroke();
    // иллюминатор
    const wy = -0.065;
    c.fillStyle = lin(c, -0.07, wy - 0.07, 0.07, wy + 0.07, [0, '#ffffff', 0.5, '#aab3d3', 1, '#4b5478']);
    circ(c, 0, wy, 0.07); c.fill();
    c.fillStyle = rad(c, -0.02, wy - 0.025, 0.004, 0, wy, 0.054, [0, '#b8fbff', 0.35, '#43b7ff', 0.8, '#1747b8', 1, '#0c1f63']);
    circ(c, 0, wy, 0.053); c.fill();
    c.lineWidth = 0.006; c.strokeStyle = 'rgba(10,20,60,0.6)'; c.stroke();
    gloss(c, -0.018, wy - 0.022, 0.028, 0.016, -0.6, 0.95);
    alpha(c, 0.7); c.fillStyle = '#fff'; circ(c, 0.022, wy + 0.022, 0.007); c.fill(); alpha(c, 1);
    // центральный стабилизатор
    c.beginPath();
    c.moveTo(-0.017, 0.12); c.lineTo(0.017, 0.12); c.lineTo(0.02, 0.25);
    c.quadraticCurveTo(0, 0.262, -0.02, 0.25); c.closePath();
    c.fillStyle = lin(c, -0.02, 0, 0.02, 0, [0, '#ff7b88', 0.5, '#e11d3f', 1, '#86091f']);
    c.fill();
    c.restore();
  }
  function rocketLive(c, t) {
    c.save(); rocketFrame(c);
    const L = 0.035 * Math.sin(TAU * t * 4) + 0.02 * Math.sin(TAU * t * 6.5 + 1) + 0.015 * Math.sin(TAU * t * 9);
    const w = 1 + 0.06 * Math.sin(TAU * t * 5.5);
    // дымные клубы
    for (let i = 0; i < 4; i++) {
      const f = ((t * 0.9 + i / 4) % 1 + 1) % 1;
      const y = 0.4 + f * 0.12, x = Math.sin(i * 2.3 + 1) * 0.06 * f;
      const r = 0.03 + 0.045 * f;
      alpha(c, (1 - f) * 0.6);
      c.fillStyle = rad(c, x, y, 0, x, y, r, [0, 'rgba(255,230,250,0.9)', 1, 'rgba(200,170,255,0)']);
      circ(c, x, y, r); c.fill();
    }
    alpha(c, 1);
    c.globalCompositeOperation = 'lighter';
    // внешнее пламя
    const tip = 0.47 + L;
    c.fillStyle = rad(c, 0, 0.31, 0, 0, 0.31, 0.13, [0, 'rgba(255,140,60,0.45)', 1, 'rgba(255,80,60,0)']);
    circ(c, 0, 0.31, 0.13); c.fill();
    c.beginPath();
    c.moveTo(-0.078 * w, 0.262);
    c.bezierCurveTo(-0.095 * w, 0.34, -0.04, tip - 0.06, 0, tip);
    c.bezierCurveTo(0.04, tip - 0.06, 0.095 * w, 0.34, 0.078 * w, 0.262);
    c.closePath();
    c.fillStyle = rad(c, 0, 0.27, 0.0, 0, 0.27, tip - 0.25, [0, 'rgba(255,240,180,1)', 0.35, 'rgba(255,180,50,0.95)', 0.7, 'rgba(255,90,40,0.75)', 1, 'rgba(255,40,80,0)']);
    c.fill();
    // ядро
    const tip2 = 0.36 + L * 0.6;
    c.beginPath();
    c.moveTo(-0.04, 0.262);
    c.bezierCurveTo(-0.045, 0.3, -0.02, tip2 - 0.03, 0, tip2);
    c.bezierCurveTo(0.02, tip2 - 0.03, 0.045, 0.3, 0.04, 0.262);
    c.closePath();
    c.fillStyle = rad(c, 0, 0.265, 0, 0, 0.265, tip2 - 0.24, [0, 'rgba(255,255,255,1)', 0.6, 'rgba(255,250,200,0.9)', 1, 'rgba(255,220,120,0)']);
    c.fill();
    c.globalCompositeOperation = 'source-over';
    c.restore();
    sparkle(c, -0.3, -0.27, 0.05, twinkle(t, 2, 0));
    sparkle(c, 0.33, 0.12, 0.038, twinkle(t, 2, 0.45));
    sparkle(c, -0.38, 0.0, 0.03, twinkle(t, 2, 0.7));
  }

  /* =====================================================================
   * CRYSTAL — хрустальный шар на золотой подставке
   * ===================================================================== */
  const CY = -0.075, CR = 0.265;
  function crystalBack(c) {
    // внешнее свечение
    c.fillStyle = rad(c, 0, CY, CR * 0.8, 0, CY, CR * 1.55, [0, 'rgba(150,100,255,0.35)', 1, 'rgba(120,80,255,0)']);
    circ(c, 0, CY, CR * 1.55); c.fill();
    c.fillStyle = rad(c, 0.03, CY + 0.04, 0.02, 0, CY, CR, [0, '#4a2fa8', 0.55, '#24166b', 1, '#0d0a33']);
    circ(c, 0, CY, CR); c.fill();
  }
  function crystalLive(c, t) {
    c.save();
    circ(c, 0, CY, CR * 0.985); c.clip();
    c.globalCompositeOperation = 'lighter';
    const p = 0.5 + 0.5 * Math.sin(TAU * t / 3);
    const gy = CY + 0.03, gr = 0.17 + 0.04 * p;
    c.fillStyle = rad(c, 0, gy, 0, 0, gy, gr, [0, 'rgba(255,200,255,' + (0.75 + 0.25 * p) + ')', 0.3, 'rgba(200,110,255,0.5)', 1, 'rgba(90,40,220,0)']);
    circ(c, 0, gy, gr); c.fill();
    c.translate(0, CY + 0.02);
    c.lineCap = 'round'; c.lineJoin = 'round';
    const cols = [['rgba(120,170,255,0.28)', 'rgba(190,235,255,0.75)'], ['rgba(255,110,210,0.28)', 'rgba(255,205,240,0.75)'], ['rgba(160,100,255,0.3)', 'rgba(230,200,255,0.75)']];
    const base = TAU * t / 4;
    for (let k = 0; k < 3; k++) {
      const a0 = base + k * TAU / 3;
      c.beginPath();
      for (let j = 0; j <= 14; j++) {
        const f = j / 14, r = 0.025 + f * 0.2, an = a0 + f * 2.7;
        const x = Math.cos(an) * r, y = Math.sin(an) * r * 0.7;
        if (j) c.lineTo(x, y); else c.moveTo(x, y);
      }
      c.strokeStyle = cols[k][0]; c.lineWidth = 0.05; c.stroke();
      c.strokeStyle = cols[k][1]; c.lineWidth = 0.014; c.stroke();
    }
    // звёздочки на орбитах
    c.fillStyle = '#fff';
    for (let i = 0; i < 6; i++) {
      const an = -base * 1.3 + i * TAU / 6, r = 0.08 + (i % 3) * 0.045;
      const x = Math.cos(an) * r, y = Math.sin(an) * r * 0.7;
      alpha(c, 0.45 + 0.55 * twinkle(t, 2, i / 6));
      circ(c, x, y, 0.008 + (i % 2) * 0.004); c.fill();
    }
    alpha(c, 1);
    c.globalCompositeOperation = 'source-over';
    c.restore();
  }
  function crystalFront(c) {
    c.save();
    circ(c, 0, CY, CR); c.clip();
    c.fillStyle = rad(c, -0.03, CY - 0.04, CR * 0.6, 0, CY, CR, [0, 'rgba(120,180,255,0)', 0.7, 'rgba(140,190,255,0.12)', 1, 'rgba(170,215,255,0.6)']);
    c.fillRect(-0.5, -0.5, 1, 1);
    c.restore();
    c.lineCap = 'round';
    c.lineWidth = 0.014; c.strokeStyle = 'rgba(255,255,255,0.5)';
    c.beginPath(); c.arc(0, CY, CR * 0.86, 3.55, 4.35); c.stroke();
    c.lineWidth = 0.01; c.strokeStyle = 'rgba(200,240,255,0.45)';
    c.beginPath(); c.arc(0, CY, CR * 0.88, 0.35, 1.0); c.stroke();
    gloss(c, -0.105, CY - 0.13, 0.1, 0.055, -0.7, 0.9);
    alpha(c, 0.85); c.fillStyle = '#fff'; circ(c, 0.12, CY + 0.1, 0.014); c.fill(); alpha(c, 1);

    // подставка: основание
    c.beginPath();
    c.moveTo(-0.27, 0.395);
    c.quadraticCurveTo(-0.265, 0.315, -0.13, 0.3);
    c.lineTo(0.13, 0.3);
    c.quadraticCurveTo(0.265, 0.315, 0.27, 0.395);
    c.quadraticCurveTo(0, 0.44, -0.27, 0.395);
    c.closePath();
    c.fillStyle = GOLD_H(c, -0.27, 0.27); c.fill();
    c.fillStyle = lin(c, 0, 0.3, 0, 0.43, [0, 'rgba(255,255,255,0.35)', 0.4, 'rgba(255,255,255,0)', 1, 'rgba(60,20,0,0.45)']); c.fill();
    c.lineWidth = 0.008; c.strokeStyle = 'rgba(255,245,200,0.7)';
    c.beginPath(); c.moveTo(-0.2, 0.33); c.quadraticCurveTo(0, 0.36, 0.2, 0.33); c.stroke();
    // ножка
    poly(c, [-0.085, 0.245, 0.085, 0.245, 0.12, 0.305, -0.12, 0.305]);
    c.fillStyle = GOLD_H(c, -0.12, 0.12); c.fill();
    c.fillStyle = 'rgba(70,30,0,0.3)'; c.fill();
    // чаша-оправа
    c.beginPath();
    c.moveTo(-0.205, 0.1);
    c.quadraticCurveTo(0, 0.2, 0.205, 0.1);
    c.lineTo(0.15, 0.245);
    c.quadraticCurveTo(0, 0.28, -0.15, 0.245);
    c.closePath();
    c.fillStyle = GOLD_H(c, -0.205, 0.205); c.fill();
    c.fillStyle = lin(c, 0, 0.1, 0, 0.27, [0, 'rgba(255,255,255,0.3)', 0.5, 'rgba(255,255,255,0)', 1, 'rgba(70,25,0,0.4)']); c.fill();
    c.lineWidth = 0.01; c.strokeStyle = '#fff4c4';
    c.beginPath(); c.moveTo(-0.2, 0.105); c.quadraticCurveTo(0, 0.2, 0.2, 0.105); c.stroke();
    // зубцы оправы
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(s * 0.205, 0.1); c.quadraticCurveTo(s * 0.235, 0.05, s * 0.215, 0.0);
      c.quadraticCurveTo(s * 0.2, 0.07, s * 0.17, 0.125); c.closePath();
      c.fillStyle = GOLD_H(c, s * 0.17, s * 0.235); c.fill();
    }
    gem(c, 0, 0.2, 0.034, 0.026, ['#ffd1f0', '#ff3fa8', '#8a0a55']);
    gem(c, -0.105, 0.19, 0.02, 0.017, ['#d4fbff', '#38c8ff', '#0a4a8a']);
    gem(c, 0.105, 0.19, 0.02, 0.017, ['#d4fbff', '#38c8ff', '#0a4a8a']);
  }
  function crystalSpark(c, t) {
    sparkle(c, 0.3, -0.27, 0.045, twinkle(t, 2.4, 0));
    sparkle(c, -0.31, -0.02, 0.035, twinkle(t, 2.4, 0.5));
  }

  /* =====================================================================
   * LAMP — лава-лампа
   * ===================================================================== */
  const LT = -0.315, LB = 0.12, LWT = 0.1, LWB = 0.185;
  function lampGlassPath(c) {
    c.beginPath();
    c.moveTo(-LWT, LT); c.lineTo(LWT, LT);
    c.quadraticCurveTo(LWB * 0.82, (LT + LB) / 2, LWB, LB);
    c.lineTo(-LWB, LB);
    c.quadraticCurveTo(-LWB * 0.82, (LT + LB) / 2, -LWT, LT);
    c.closePath();
  }
  function lampBack(c) {
    c.fillStyle = rad(c, 0, -0.05, 0.05, 0, -0.05, 0.42, [0, 'rgba(255,70,160,0.4)', 1, 'rgba(255,60,150,0)']);
    circ(c, 0, -0.05, 0.42); c.fill();
    lampGlassPath(c);
    c.fillStyle = lin(c, 0, LT, 0, LB, [0, '#5a12b8', 0.45, '#b01fb0', 1, '#ff2f6d']);
    c.fill();
    c.save(); c.clip();
    c.fillStyle = rad(c, 0, LB + 0.02, 0.01, 0, LB, 0.3, [0, 'rgba(255,230,140,0.85)', 0.4, 'rgba(255,120,80,0.35)', 1, 'rgba(255,80,120,0)']);
    c.fillRect(-0.3, -0.4, 0.6, 0.6);
    c.restore();
  }
  const BLOBS = [ // x, y, amp, phase, rx, ry
    [-0.035, -0.08, 0.13, 0.0, 0.062, 0.078],
    [0.06, 0.0, 0.12, 0.42, 0.05, 0.058],
    [-0.06, 0.05, 0.06, 0.72, 0.065, 0.048],
    [0.02, -0.22, 0.05, 0.2, 0.04, 0.05],
    [0.075, -0.14, 0.07, 0.6, 0.03, 0.034],
  ];
  function lampLive(c, t) {
    c.save();
    lampGlassPath(c); c.clip();
    c.beginPath();
    const pos = [];
    for (let i = 0; i < BLOBS.length; i++) {
      const b = BLOBS[i];
      const ph = TAU * (t / 4 + b[3]);
      const y = b[1] + b[2] * Math.sin(ph);
      const st = 1 + 0.14 * Math.cos(ph * 2);
      const x = b[0] + 0.012 * Math.sin(ph + i);
      const rx = b[4] / Math.sqrt(st), ry = b[5] * st;
      pos.push(x, y, rx, ry);
      c.moveTo(x + rx, y); c.ellipse(x, y, rx, ry, 0, 0, TAU);
    }
    // лужица воска на дне
    const py = LB + 0.01 - 0.008 * Math.sin(TAU * t / 4);
    c.moveTo(0.2, py); c.ellipse(0, py, 0.2, 0.055, 0, 0, TAU);
    c.moveTo(0.04 + 0.05, py - 0.05); c.ellipse(0.04, py - 0.05, 0.05, 0.035 + 0.01 * Math.sin(TAU * t / 4 + 2), 0, 0, TAU);
    c.fillStyle = lin(c, 0, LT, 0, LB, [0, '#fff07a', 0.45, '#ffb43a', 1, '#ff6a2a']);
    c.fill();
    // блики на каплях
    c.fillStyle = 'rgba(255,255,230,0.55)';
    for (let i = 0; i < pos.length; i += 4) {
      ell(c, pos[i] - pos[i + 2] * 0.35, pos[i + 1] - pos[i + 3] * 0.4, pos[i + 2] * 0.32, pos[i + 3] * 0.22, -0.5); c.fill();
    }
    c.restore();
  }
  function lampFront(c) {
    // объём стекла
    c.save();
    lampGlassPath(c); c.clip();
    c.fillStyle = lin(c, -LWB, 0, LWB, 0, [0, 'rgba(30,0,40,0.55)', 0.2, 'rgba(30,0,40,0)', 0.75, 'rgba(30,0,40,0)', 1, 'rgba(30,0,40,0.55)']);
    c.fillRect(-0.3, -0.4, 0.6, 0.6);
    c.restore();
    c.lineCap = 'round';
    c.lineWidth = 0.022; c.strokeStyle = 'rgba(255,255,255,0.55)';
    c.beginPath(); c.moveTo(-0.07, LT + 0.04); c.quadraticCurveTo(-0.115, -0.1, -0.135, 0.07); c.stroke();
    c.lineWidth = 0.008; c.strokeStyle = 'rgba(255,255,255,0.4)';
    c.beginPath(); c.moveTo(0.085, LT + 0.05); c.quadraticCurveTo(0.125, -0.12, 0.15, 0.05); c.stroke();
    lampGlassPath(c); c.lineWidth = 0.006; c.strokeStyle = 'rgba(255,200,240,0.5)'; c.stroke();
    // крышка
    const metal = (x0, x1) => lin(c, x0, 0, x1, 0, [0, '#2a2c44', 0.18, '#7c82a8', 0.4, '#f2f4ff', 0.55, '#c5cae6', 0.8, '#6a7096', 1, '#23253a']);
    poly(c, [-0.055, -0.45, 0.055, -0.45, 0.112, LT + 0.005, -0.112, LT + 0.005]);
    c.fillStyle = metal(-0.112, 0.112); c.fill();
    c.fillStyle = '#e8ebff'; ell(c, 0, -0.45, 0.055, 0.012); c.fill();
    c.fillStyle = metal(-0.115, 0.115); ell(c, 0, LT + 0.005, 0.115, 0.016); c.fill();
    // основание
    c.beginPath();
    c.moveTo(-LWB - 0.008, LB - 0.005); c.lineTo(LWB + 0.008, LB - 0.005);
    c.lineTo(0.112, 0.27);
    c.quadraticCurveTo(0.235, 0.37, 0.25, 0.43);
    c.quadraticCurveTo(0, 0.47, -0.25, 0.43);
    c.quadraticCurveTo(-0.235, 0.37, -0.112, 0.27);
    c.closePath();
    c.fillStyle = metal(-0.25, 0.25); c.fill();
    c.fillStyle = lin(c, 0, LB, 0, 0.46, [0, 'rgba(255,255,255,0.15)', 0.4, 'rgba(255,255,255,0)', 1, 'rgba(0,0,20,0.4)']); c.fill();
    c.fillStyle = metal(-LWB - 0.01, LWB + 0.01); ell(c, 0, LB - 0.002, LWB + 0.01, 0.022); c.fill();
    c.fillStyle = 'rgba(255,90,170,0.35)';
    c.beginPath(); c.moveTo(-0.13, 0.25); c.lineTo(0.13, 0.25); c.lineTo(0.115, 0.275); c.lineTo(-0.115, 0.275); c.closePath(); c.fill();
    c.lineWidth = 0.008; c.strokeStyle = 'rgba(255,255,255,0.55)';
    c.beginPath(); c.moveTo(-0.18, 0.41); c.quadraticCurveTo(0, 0.44, 0.18, 0.41); c.stroke();
  }
  function lampSpark(c, t) {
    sparkle(c, 0.27, -0.2, 0.04, twinkle(t, 2, 0.1));
    sparkle(c, -0.28, 0.05, 0.032, twinkle(t, 2, 0.6));
  }

  /* =====================================================================
   * STOCKING — рождественский носок с леденцом
   * ===================================================================== */
  const SX = -0.045, SY = 0.02;
  function stockingPath(c) {
    c.beginPath();
    c.moveTo(-0.165, -0.17);
    c.lineTo(0.105, -0.17);
    c.lineTo(0.11, 0.07);
    c.bezierCurveTo(0.112, 0.125, 0.16, 0.14, 0.23, 0.155);
    c.bezierCurveTo(0.34, 0.18, 0.355, 0.355, 0.225, 0.365);
    c.lineTo(0.02, 0.365);
    c.bezierCurveTo(-0.12, 0.365, -0.185, 0.29, -0.172, 0.15);
    c.closePath();
  }
  function candyCane(c) {
    c.save();
    c.translate(0.07, -0.05); c.rotate(0.2);
    c.beginPath();
    c.moveTo(0, 0.05); c.lineTo(0, -0.29);
    c.arc(-0.075, -0.29, 0.075, 0, -Math.PI, true);
    c.lineTo(-0.15, -0.255);
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = '#f3eef3'; c.lineWidth = 0.056; c.stroke();
    c.setLineDash([0.028, 0.03]); c.lineCap = 'butt';
    c.strokeStyle = '#e6283f'; c.lineWidth = 0.056; c.stroke();
    c.setLineDash([]);
    // объём
    c.save(); c.translate(0.014, 0.006);
    c.strokeStyle = 'rgba(80,0,30,0.3)'; c.lineWidth = 0.022; c.lineCap = 'round'; c.stroke();
    c.restore();
    c.save(); c.translate(-0.012, -0.006);
    c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 0.012; c.stroke();
    c.restore();
    c.restore();
  }
  function stockingStatic(c) {
    c.save(); c.translate(SX, SY);
    // петелька
    c.lineWidth = 0.018; c.strokeStyle = '#d9a43a';
    ell(c, -0.13, -0.29, 0.035, 0.05, -0.3); c.stroke();
    candyCane(c);
    // носок
    stockingPath(c);
    c.fillStyle = lin(c, -0.17, -0.17, 0.3, 0.37, [0, '#ff4d5e', 0.45, '#e01b35', 1, '#8f0b22']);
    c.fill();
    c.save(); c.clip();
    c.fillStyle = rad(c, -0.06, -0.02, 0.01, -0.04, 0.05, 0.3, [0, 'rgba(255,170,175,0.5)', 1, 'rgba(255,150,160,0)']);
    c.fillRect(-0.3, -0.3, 0.7, 0.7);
    // пятка и мысок
    c.fillStyle = rad(c, 0.28, 0.24, 0.01, 0.28, 0.3, 0.13, [0, '#ffffff', 0.7, '#f1eef3', 1, '#cfd3e6']);
    c.beginPath(); c.moveTo(0.19, 0.4); c.quadraticCurveTo(0.17, 0.25, 0.27, 0.15); c.lineTo(0.4, 0.15); c.lineTo(0.4, 0.4); c.closePath(); c.fill();
    c.fillStyle = rad(c, -0.15, 0.3, 0.01, -0.15, 0.33, 0.14, [0, '#ffffff', 0.7, '#f1eef3', 1, '#cfd3e6']);
    c.beginPath(); c.moveTo(-0.25, 0.2); c.quadraticCurveTo(-0.08, 0.22, -0.04, 0.4); c.lineTo(-0.25, 0.4); c.closePath(); c.fill();
    c.setLineDash([0.016, 0.014]); c.lineWidth = 0.008; c.strokeStyle = 'rgba(200,20,50,0.7)';
    c.beginPath(); c.moveTo(0.205, 0.38); c.quadraticCurveTo(0.185, 0.25, 0.28, 0.165); c.stroke();
    c.beginPath(); c.moveTo(-0.2, 0.215); c.quadraticCurveTo(-0.08, 0.235, -0.055, 0.38); c.stroke();
    c.setLineDash([]);
    // внутренняя тень по краю
    stockingPath(c); c.lineWidth = 0.045; c.strokeStyle = 'rgba(70,0,20,0.3)'; c.stroke();
    c.restore();
    // ободок света справа
    c.save(); stockingPath(c); c.clip();
    c.lineWidth = 0.014; c.strokeStyle = 'rgba(255,190,200,0.55)';
    c.translate(-0.008, -0.006); stockingPath(c); c.stroke();
    c.restore();
    // снежинка
    c.save(); c.translate(-0.035, 0.07);
    c.strokeStyle = 'rgba(255,255,255,0.92)'; c.lineCap = 'round'; c.lineWidth = 0.011;
    for (let i = 0; i < 6; i++) {
      c.save(); c.rotate(i * TAU / 6);
      c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -0.06);
      c.moveTo(0, -0.035); c.lineTo(0.016, -0.05); c.moveTo(0, -0.035); c.lineTo(-0.016, -0.05);
      c.stroke(); c.restore();
    }
    c.restore();
    // меховой отворот
    c.beginPath();
    c.moveTo(-0.205, -0.25); c.lineTo(0.145, -0.25); c.lineTo(0.145, -0.135); c.lineTo(-0.205, -0.135); c.closePath();
    c.fillStyle = lin(c, 0, -0.25, 0, -0.13, [0, '#ffffff', 0.6, '#eef0f8', 1, '#c6cce2']);
    c.fill();
    fluff(c, [-0.205, -0.25], [-0.03, -0.262], [0.145, -0.25], 8, 0.032);
    fluff(c, [-0.205, -0.13], [-0.03, -0.118], [0.145, -0.13], 8, 0.03, '#d5dbee');
    for (const p of [[-0.13, -0.2, 0.04], [-0.02, -0.19, 0.038], [0.08, -0.2, 0.036]]) {
      const x = p[0], y = p[1], r = p[2];
      c.fillStyle = rad(c, x - r * 0.4, y - r * 0.5, r * 0.1, x, y, r, [0, '#ffffff', 0.7, '#f3f5fb', 1, 'rgba(220,225,240,0)']);
      circ(c, x, y, r); c.fill();
    }
    // остролист
    const hx = -0.14, hy = -0.2;
    for (const s of [-1, 1]) {
      c.save(); c.translate(hx, hy); c.rotate(s * 0.7 - 0.2);
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(0.03, -0.035, 0.085, -0.008);
      c.quadraticCurveTo(0.07, 0.01, 0.085, 0.018);
      c.quadraticCurveTo(0.03, 0.035, 0, 0);
      c.closePath();
      c.fillStyle = lin(c, 0, -0.03, 0.08, 0.03, [0, '#5fe08a', 0.5, '#1f9d55', 1, '#0d5a2e']); c.fill();
      c.lineWidth = 0.005; c.strokeStyle = 'rgba(200,255,210,0.6)';
      c.beginPath(); c.moveTo(0.01, 0); c.lineTo(0.07, 0.004); c.stroke();
      c.restore();
    }
    for (const p of [[-0.15, -0.205], [-0.125, -0.19], [-0.135, -0.225]]) {
      c.fillStyle = rad(c, p[0] - 0.006, p[1] - 0.007, 0.001, p[0], p[1], 0.019, [0, '#ff9a9a', 0.5, '#e3132f', 1, '#7a0516']);
      circ(c, p[0], p[1], 0.018); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.85)'; circ(c, p[0] - 0.006, p[1] - 0.006, 0.005); c.fill();
    }
    c.restore();
  }
  function stockingSpark(c, t) {
    sparkle(c, SX + 0.19, SY - 0.36, 0.04, twinkle(t, 2.6, 0));
    sparkle(c, SX + 0.3, SY + 0.12, 0.03, twinkle(t, 2.6, 0.5));
    // падающие снежинки
    c.fillStyle = '#fff';
    for (let i = 0; i < 4; i++) {
      const f = ((t / 3 + i / 4) % 1 + 1) % 1;
      const x = [-0.36, 0.33, -0.3, 0.38][i] + 0.025 * Math.sin(TAU * (f * 2 + i * 0.3));
      const y = -0.42 + f * 0.75;
      alpha(c, Math.sin(Math.PI * f) * 0.8);
      circ(c, x, y, 0.009 + (i % 2) * 0.005); c.fill();
    }
    alpha(c, 1);
  }

  /* =====================================================================
   * GHOST — розовое привидение с большим глазом и крылышками
   * ===================================================================== */
  const GY = -0.055;
  function ghostPath(c) {
    const r = 0.205, cy = GY - 0.03;
    c.beginPath();
    c.moveTo(-r, cy);
    c.arc(0, cy, r, Math.PI, 0);
    c.bezierCurveTo(r + 0.005, cy + 0.12, r + 0.03, cy + 0.22, r + 0.035, cy + 0.27);
    // волнистый подол
    const x0 = r + 0.035, x1 = -(r + 0.035), n = 4, y0 = cy + 0.27;
    const w = (x0 - x1) / n;
    for (let i = 0; i < n; i++) {
      const xa = x0 - i * w, xb = xa - w;
      c.quadraticCurveTo((xa + xb) / 2 + 0.01, y0 + 0.075, xb, y0);
    }
    c.bezierCurveTo(-(r + 0.03), cy + 0.22, -(r + 0.005), cy + 0.12, -r, cy);
    c.closePath();
  }
  function ghostWing(c, s, t) {
    const a = Math.sin(TAU * t * 0.8) * 0.28;
    c.save();
    c.translate(s * 0.17, GY + 0.0);
    c.scale(s, 1);
    c.rotate(-0.25 - a);
    c.beginPath();
    c.moveTo(0, 0.02);
    c.bezierCurveTo(0.04, -0.08, 0.15, -0.135, 0.19, -0.08);
    c.bezierCurveTo(0.2, -0.05, 0.18, -0.03, 0.155, -0.025);
    c.quadraticCurveTo(0.175, 0.005, 0.135, 0.015);
    c.quadraticCurveTo(0.145, 0.045, 0.1, 0.045);
    c.quadraticCurveTo(0.09, 0.075, 0.05, 0.06);
    c.closePath();
    c.fillStyle = lin(c, 0, -0.1, 0.15, 0.06, [0, '#ffffff', 0.5, '#f3e6ff', 1, '#bda3ff']);
    c.fill();
    c.lineWidth = 0.007; c.strokeStyle = 'rgba(150,110,230,0.5)';
    c.beginPath(); c.moveTo(0.05, 0.0); c.quadraticCurveTo(0.1, -0.04, 0.15, -0.05); c.stroke();
    c.beginPath(); c.moveTo(0.05, 0.03); c.quadraticCurveTo(0.08, 0.01, 0.12, 0.005); c.stroke();
    c.restore();
  }
  function ghostUnder(c, t) { ghostWing(c, -1, t); ghostWing(c, 1, t); }
  function ghostBody(c) {
    ghostPath(c);
    c.fillStyle = rad(c, -0.07, GY - 0.13, 0.01, 0, GY + 0.02, 0.32, [0, '#ffe6f4', 0.35, '#ffadd8', 0.75, '#ff7cc2', 1, '#d2479a']);
    c.fill();
    c.save(); c.clip();
    c.fillStyle = rad(c, -0.03, GY - 0.05, 0.15, -0.03, GY - 0.05, 0.31, [0, 'rgba(190,150,255,0)', 0.75, 'rgba(190,150,255,0)', 1, 'rgba(200,165,255,0.75)']);
    c.fillRect(-0.4, -0.4, 0.8, 0.8);
    ghostPath(c); c.lineWidth = 0.03; c.strokeStyle = 'rgba(160,30,110,0.22)'; c.stroke();
    c.restore();
    gloss(c, -0.1, GY - 0.16, 0.075, 0.04, -0.6, 0.85);
    // щёчки
    for (const s of [-1, 1]) {
      const x = s * 0.125, y = GY + 0.07;
      c.fillStyle = rad(c, x, y, 0, x, y, 0.04, [0, 'rgba(255,80,150,0.7)', 1, 'rgba(255,80,150,0)']);
      ell(c, x, y, 0.042, 0.026); c.fill();
    }
    // ротик
    c.fillStyle = '#7a1446';
    c.beginPath(); c.moveTo(-0.025, GY + 0.1); c.quadraticCurveTo(0, GY + 0.15, 0.025, GY + 0.1); c.closePath(); c.fill();
    c.fillStyle = '#ff6fa8';
    ell(c, 0, GY + 0.122, 0.012, 0.007); c.fill();
  }
  function ghostEye(c, open) {
    const ex = 0, ey = GY - 0.035;
    if (!open) {
      c.lineCap = 'round'; c.lineWidth = 0.016; c.strokeStyle = '#7a1446';
      c.beginPath(); c.arc(ex, ey - 0.03, 0.07, 0.22 * Math.PI, 0.78 * Math.PI); c.stroke();
      c.lineWidth = 0.009;
      for (const s of [-1, 0, 1]) {
        const a = Math.PI * (0.5 + s * 0.2), x = ex + Math.cos(a) * 0.07, y = ey - 0.03 + Math.sin(a) * 0.07;
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 0.022, y + Math.sin(a) * 0.022); c.stroke();
      }
      return;
    }
    c.save();
    c.translate(ex, ey);
    c.fillStyle = rad(c, -0.02, -0.03, 0.01, 0, 0, 0.1, [0, '#ffffff', 0.8, '#f3ecfb', 1, '#d8c8ee']);
    ell(c, 0, 0, 0.085, 0.092); c.fill();
    c.lineWidth = 0.008; c.strokeStyle = 'rgba(140,40,110,0.45)'; c.stroke();
    c.save(); ell(c, 0, 0, 0.085, 0.092); c.clip();
    const ix = 0.004, iy = 0.008;
    c.fillStyle = rad(c, ix, iy + 0.02, 0.005, ix, iy, 0.062, [0, '#c9a8ff', 0.5, '#7b4cf0', 1, '#2c1478']);
    circ(c, ix, iy, 0.062); c.fill();
    c.fillStyle = '#140826'; circ(c, ix, iy, 0.035); c.fill();
    c.restore();
    c.fillStyle = '#fff';
    circ(c, ix - 0.025, iy - 0.028, 0.02); c.fill();
    circ(c, ix + 0.022, iy + 0.022, 0.009); c.fill();
    c.restore();
    // ресничка-веко
    c.lineCap = 'round'; c.lineWidth = 0.01; c.strokeStyle = '#7a1446';
    c.beginPath(); c.ellipse(ex, ey, 0.09, 0.097, 0, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
  }
  function ghostSpark(c, t) {
    sparkle(c, 0.3, -0.3, 0.04, twinkle(t, 2.5, 0.0), 'rgba(255,190,230,0.9)');
    sparkle(c, -0.33, 0.12, 0.032, twinkle(t, 2.5, 0.5), 'rgba(255,190,230,0.9)');
    // сердечко
    const f = ((t / 2.5) % 1 + 1) % 1;
    const hx = 0.27 + 0.02 * Math.sin(TAU * f), hy = 0.12 - f * 0.22, hs = 0.03 * (0.7 + 0.3 * f);
    alpha(c, Math.sin(Math.PI * f) * 0.9);
    c.fillStyle = '#ff5fa8';
    c.beginPath();
    c.moveTo(hx, hy + hs * 0.9);
    c.bezierCurveTo(hx - hs * 1.6, hy - hs * 0.2, hx - hs * 0.6, hy - hs * 1.3, hx, hy - hs * 0.35);
    c.bezierCurveTo(hx + hs * 0.6, hy - hs * 1.3, hx + hs * 1.6, hy - hs * 0.2, hx, hy + hs * 0.9);
    c.fill();
    alpha(c, 1);
  }

  /* =====================================================================
   * DIAMOND — гранёный бриллиант
   * ===================================================================== */
  const DO = -0.035;
  const DPT = { A: [-0.15, -0.2], B: [0.15, -0.2], G0: [-0.34, -0.075], G1: [-0.17, -0.075], G2: [0, -0.075], G3: [0.17, -0.075], G4: [0.34, -0.075], K: [0, 0.34] };
  const DFACETS = [
    // [вершины, цвет1, цвет2]
    [['G0', 'A', 'G1'], '#c9f6ff', '#6fd8ff'],
    [['A', 'G2', 'G1'], '#7fdcff', '#2e9bf0'],
    [['A', 'B', 'G2'], '#f2fdff', '#a5ecff'],
    [['B', 'G3', 'G2'], '#56c4ff', '#1c6fe0'],
    [['B', 'G4', 'G3'], '#9be6ff', '#3aa6f5'],
    [['G0', 'G1', 'K'], '#4fb8ff', '#1648b8'],
    [['G1', 'G2', 'K'], '#d6f7ff', '#4aa8f8'],
    [['G2', 'G3', 'K'], '#2f8ff0', '#0f3796'],
    [['G3', 'G4', 'K'], '#6cc9ff', '#1a4fb5'],
  ];
  function diamondOutline(c) {
    const P = DPT;
    c.beginPath();
    c.moveTo(P.A[0], P.A[1] + DO); c.lineTo(P.B[0], P.B[1] + DO); c.lineTo(P.G4[0], P.G4[1] + DO);
    c.lineTo(P.K[0], P.K[1] + DO); c.lineTo(P.G0[0], P.G0[1] + DO); c.closePath();
  }
  function diamondStatic(c) {
    c.fillStyle = rad(c, 0, 0.0, 0.05, 0, 0.0, 0.48, [0, 'rgba(90,220,255,0.35)', 1, 'rgba(90,200,255,0)']);
    circ(c, 0, 0, 0.48); c.fill();
    for (const f of DFACETS) {
      const p = f[0].map(k => DPT[k]);
      c.beginPath(); c.moveTo(p[0][0], p[0][1] + DO);
      for (let i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1] + DO);
      c.closePath();
      const xs = p.map(q => q[0]), ys = p.map(q => q[1] + DO);
      c.fillStyle = lin(c, Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), [0, f[1], 1, f[2]]);
      c.fill();
    }
    // «огонь» — радужные отсветы
    c.save(); diamondOutline(c); c.clip();
    c.globalCompositeOperation = 'lighter';
    alpha(c, 0.35);
    c.fillStyle = rad(c, -0.12, 0.05 + DO, 0, -0.12, 0.05 + DO, 0.12, [0, 'rgba(255,120,220,0.9)', 1, 'rgba(255,120,220,0)']);
    circ(c, -0.12, 0.05 + DO, 0.12); c.fill();
    c.fillStyle = rad(c, 0.14, 0.0 + DO, 0, 0.14, 0.0 + DO, 0.1, [0, 'rgba(255,240,120,0.9)', 1, 'rgba(255,240,120,0)']);
    circ(c, 0.14, 0.0 + DO, 0.1); c.fill();
    c.fillStyle = rad(c, 0.04, 0.17 + DO, 0, 0.04, 0.17 + DO, 0.09, [0, 'rgba(140,255,200,0.9)', 1, 'rgba(140,255,200,0)']);
    circ(c, 0.04, 0.17 + DO, 0.09); c.fill();
    alpha(c, 1);
    c.globalCompositeOperation = 'source-over';
    c.restore();
    // рёбра
    c.lineJoin = 'round';
    c.strokeStyle = 'rgba(235,252,255,0.75)'; c.lineWidth = 0.006;
    for (const f of DFACETS) {
      const p = f[0].map(k => DPT[k]);
      c.beginPath(); c.moveTo(p[0][0], p[0][1] + DO);
      for (let i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1] + DO);
      c.closePath(); c.stroke();
    }
    // поясок
    c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = 0.01;
    c.beginPath(); c.moveTo(DPT.G0[0], DPT.G0[1] + DO); c.lineTo(DPT.G4[0], DPT.G4[1] + DO); c.stroke();
    diamondOutline(c); c.lineWidth = 0.01; c.strokeStyle = 'rgba(200,245,255,0.95)'; c.stroke();
    gloss(c, -0.04, -0.17 + DO, 0.09, 0.022, -0.05, 0.9);
  }
  function diamondLive(c, t) {
    // световая волна по граням
    const f = ((t / 3) % 1 + 1) % 1;
    if (f < 0.45) {
      const k = f / 0.45, x = -0.55 + k * 1.1;
      c.save(); diamondOutline(c); c.clip();
      c.globalCompositeOperation = 'lighter';
      c.translate(x, 0); c.rotate(0.45);
      alpha(c, Math.sin(Math.PI * k) * 0.8);
      c.fillStyle = lin(c, -0.07, 0, 0.07, 0, [0, 'rgba(255,255,255,0)', 0.5, 'rgba(255,255,255,0.85)', 1, 'rgba(255,255,255,0)']);
      c.fillRect(-0.07, -0.6, 0.14, 1.2);
      alpha(c, 1);
      c.globalCompositeOperation = 'source-over';
      c.restore();
    }
    sparkle(c, DPT.B[0] - 0.01, DPT.B[1] + DO, 0.075, twinkle(t, 3, 0.2));
    sparkle(c, DPT.G0[0] + 0.01, DPT.G0[1] + DO, 0.055, twinkle(t, 3, 0.55));
    sparkle(c, 0.02, 0.12 + DO, 0.045, twinkle(t, 3, 0.85));
  }

  /* =====================================================================
   * CROWN — корона
   * ===================================================================== */
  const KO = 0.02;
  const CROWN_TIPS = [[-0.335, -0.1], [-0.175, -0.19], [0, -0.265], [0.175, -0.19], [0.335, -0.1]];
  function crownPath(c) {
    c.beginPath();
    c.moveTo(-0.3, 0.2 + KO);
    c.lineTo(-0.335, -0.1 + KO);
    c.quadraticCurveTo(-0.25, -0.02 + KO, -0.225, 0.02 + KO);
    c.lineTo(-0.175, -0.19 + KO);
    c.quadraticCurveTo(-0.11, -0.05 + KO, -0.075, -0.02 + KO);
    c.lineTo(0, -0.265 + KO);
    c.lineTo(0.075, -0.02 + KO);
    c.quadraticCurveTo(0.11, -0.05 + KO, 0.175, -0.19 + KO);
    c.lineTo(0.225, 0.02 + KO);
    c.quadraticCurveTo(0.25, -0.02 + KO, 0.335, -0.1 + KO);
    c.lineTo(0.3, 0.2 + KO);
    c.quadraticCurveTo(0, 0.27 + KO, -0.3, 0.2 + KO);
    c.closePath();
  }
  function crownStatic(c) {
    c.fillStyle = rad(c, 0, 0.02, 0.05, 0, 0.02, 0.46, [0, 'rgba(255,200,60,0.32)', 1, 'rgba(255,190,60,0)']);
    circ(c, 0, 0.02, 0.46); c.fill();
    crownPath(c);
    c.fillStyle = GOLD_H(c, -0.335, 0.335); c.fill();
    c.save(); c.clip();
    c.fillStyle = lin(c, 0, -0.27, 0, 0.27, [0, 'rgba(255,255,230,0.45)', 0.45, 'rgba(255,255,255,0)', 1, 'rgba(90,40,0,0.45)']);
    c.fillRect(-0.4, -0.4, 0.8, 0.8);
    // фаски
    crownPath(c); c.lineWidth = 0.035; c.strokeStyle = 'rgba(120,60,0,0.25)'; c.stroke();
    c.translate(0.006, 0.008); crownPath(c); c.lineWidth = 0.012; c.strokeStyle = 'rgba(255,250,215,0.65)'; c.stroke();
    c.restore();
    crownPath(c); c.lineWidth = 0.007; c.strokeStyle = 'rgba(90,45,0,0.6)'; c.stroke();
    // обод
    c.beginPath();
    c.moveTo(-0.315, 0.07 + KO); c.quadraticCurveTo(0, 0.14 + KO, 0.315, 0.07 + KO);
    c.lineTo(0.3, 0.2 + KO); c.quadraticCurveTo(0, 0.27 + KO, -0.3, 0.2 + KO); c.closePath();
    c.fillStyle = GOLD_H(c, -0.32, 0.32); c.fill();
    c.fillStyle = lin(c, 0, 0.07 + KO, 0, 0.26 + KO, [0, 'rgba(255,255,220,0.35)', 0.5, 'rgba(255,255,255,0)', 1, 'rgba(80,35,0,0.5)']); c.fill();
    c.lineWidth = 0.012; c.strokeStyle = '#fff3c0';
    c.beginPath(); c.moveTo(-0.312, 0.075 + KO); c.quadraticCurveTo(0, 0.145 + KO, 0.312, 0.075 + KO); c.stroke();
    c.lineWidth = 0.007; c.strokeStyle = 'rgba(110,55,0,0.6)';
    c.beginPath(); c.moveTo(-0.3, 0.2 + KO); c.quadraticCurveTo(0, 0.27 + KO, 0.3, 0.2 + KO); c.stroke();
    // жемчужины на обод
    for (let i = -4; i <= 4; i++) {
      if (i === 0 || Math.abs(i) === 2) continue;
      const x = i * 0.068, y = 0.172 + KO + 0.033 * (1 - (x * x) / 0.09) ;
      c.fillStyle = rad(c, x - 0.004, y - 0.005, 0.001, x, y, 0.013, [0, '#fff', 0.6, '#f6e6d8', 1, '#b89a80']);
      circ(c, x, y, 0.012); c.fill();
    }
    // камни
    gem(c, 0, 0.17 + KO, 0.052, 0.04, ['#ffb3c0', '#ff1f4b', '#7a0018']);
    gem(c, -0.16, 0.155 + KO, 0.034, 0.03, ['#c9f3ff', '#2fa8ff', '#08337a']);
    gem(c, 0.16, 0.155 + KO, 0.034, 0.03, ['#c8ffd9', '#20d07a', '#065a2c']);
    gem(c, 0, -0.07 + KO, 0.028, 0.036, ['#f0d8ff', '#a04bff', '#3d0a85']);
    gem(c, -0.19, -0.04 + KO, 0.018, 0.022, ['#ffb3c0', '#ff1f4b', '#7a0018']);
    gem(c, 0.19, -0.04 + KO, 0.018, 0.022, ['#ffb3c0', '#ff1f4b', '#7a0018']);
    // жемчуг на зубцах
    for (let i = 0; i < CROWN_TIPS.length; i++) {
      const x = CROWN_TIPS[i][0], y = CROWN_TIPS[i][1] + KO - 0.02, r = i === 2 ? 0.04 : 0.032;
      c.fillStyle = rad(c, x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r, [0, '#ffffff', 0.5, '#fbeee3', 0.85, '#d7bca6', 1, '#a2836b']);
      circ(c, x, y, r); c.fill();
    }
  }
  function crownLive(c, t) {
    // бегущий блик по золоту
    const f = ((t / 3.5) % 1 + 1) % 1;
    if (f < 0.4) {
      const k = f / 0.4;
      c.save(); crownPath(c); c.clip();
      c.globalCompositeOperation = 'lighter';
      c.translate(-0.5 + k * 1.0, 0); c.rotate(0.35);
      alpha(c, Math.sin(Math.PI * k) * 0.55);
      c.fillStyle = lin(c, -0.05, 0, 0.05, 0, [0, 'rgba(255,250,210,0)', 0.5, 'rgba(255,250,220,0.9)', 1, 'rgba(255,250,210,0)']);
      c.fillRect(-0.05, -0.6, 0.1, 1.2);
      alpha(c, 1);
      c.globalCompositeOperation = 'source-over';
      c.restore();
    }
    sparkle(c, 0.015, -0.3 + KO, 0.06, twinkle(t, 2.6, 0.1));
    sparkle(c, 0.33, -0.13 + KO, 0.042, twinkle(t, 2.6, 0.45));
    sparkle(c, -0.15, 0.15 + KO, 0.04, twinkle(t, 2.6, 0.75));
  }

  /* ---------- реестр предметов ---------- */
  const bob = (t, per, amp) => Math.sin(TAU * t / per) * amp;
  // мигание: закрыты ~0.13 с раз в период
  const blink = (t, per) => { const f = (((t / per + 0.4) % 1) + 1) % 1; return f < 0.13 / per ? 1 : 0; };
  const ITEMS = {
    planet: {
      name: 'Планета', color: '#7b5cff',
      seq: [{ s: 1, v: t => blink(t, 3.6), fn: (c, v) => { planetRing(c, false); planetBody(c); planetEyes(c, !v); planetRing(c, true); santaHat(c); } },
        { l: (c, t) => { sparkle(c, -0.37, -0.22, 0.045, twinkle(t, 2.4, 0)); sparkle(c, 0.4, 0.2, 0.035, twinkle(t, 2.4, 0.4)); sparkle(c, 0.36, -0.36, 0.03, twinkle(t, 2.4, 0.7)); } }],
      motion: t => ({ y: bob(t, 3, 0.018), r: Math.sin(TAU * t / 3 + 1) * 0.035 }),
      shadow: [0.42, 0.26],
    },
    rocket: {
      name: 'Ракета', color: '#ff5d6c',
      seq: [{ s: 1, fn: c => { rocketBack(c); rocketFront(c); } }, { l: rocketLive }],
      motion: t => ({ x: bob(t, 2, 0.008), y: bob(t, 2, 0.016) * Math.cos(TAU * t / 2 + 0.5), r: Math.sin(TAU * t / 2) * 0.02 }),
    },
    crystal: {
      name: 'Хрустальный шар', color: '#9a6bff',
      seq: [{ s: 1, bb: [-0.42, -0.5, 0.42, 0.34], fn: crystalBack }, { l: crystalLive },
        { s: 1, bb: [-0.29, -0.36, 0.29, 0.45], fn: crystalFront }, { l: crystalSpark }],
      motion: t => ({ y: bob(t, 4, 0.006) }),
      shadow: [0.42, 0.3],
    },
    lamp: {
      name: 'Лава-лампа', color: '#ff4fa3',
      seq: [{ s: 1, bb: [-0.43, -0.48, 0.43, 0.38], fn: lampBack }, { l: lampLive },
        { s: 1, bb: [-0.27, -0.47, 0.27, 0.48], fn: lampFront }, { l: lampSpark }],
      motion: t => ({ y: bob(t, 4, 0.004) }),
      shadow: [0.445, 0.27],
    },
    stocking: {
      name: 'Носок Санты', color: '#e8304a',
      seq: [{ s: 1, fn: stockingStatic }, { l: stockingSpark }],
      motion: t => ({ r: Math.sin(TAU * t / 3) * 0.07, px: -0.175, py: -0.3 }),
      shadow: [0.44, 0.24],
    },
    ghost: {
      name: 'Призрачок', color: '#ff7ac8',
      seq: [{ l: ghostUnder }, { s: 1, v: t => blink(t, 3.2), fn: (c, v) => { ghostBody(c); ghostEye(c, !v); } }, { l: ghostSpark }],
      motion: t => ({ y: bob(t, 2.5, 0.03), r: Math.sin(TAU * t / 2.5 + 0.8) * 0.04 }),
      shadow: [0.38, 0.22], lift: (t) => 1 - 0.25 * (0.5 - 0.5 * Math.sin(TAU * t / 2.5)),
    },
    diamond: {
      name: 'Бриллиант', color: '#4fd8ff',
      seq: [{ s: 1, fn: diamondStatic }, { l: diamondLive }],
      motion: t => ({ y: bob(t, 3, 0.02) }),
      shadow: [0.43, 0.22], lift: (t) => 1 - 0.2 * (0.5 - 0.5 * Math.sin(TAU * t / 3)),
    },
    crown: {
      name: 'Корона', color: '#ffc23d',
      seq: [{ s: 1, fn: crownStatic }, { l: crownLive }],
      motion: t => ({ y: bob(t, 3.5, 0.012), r: Math.sin(TAU * t / 3.5 + 0.6) * 0.03 }),
      shadow: [0.355, 0.3],
    },
  };

  /* ---------- кэш статичных слоёв ----------
   * Размер кэша: точный (в пикселях) для размеров, которые запрашиваются повторно, иначе —
   * ближайшая ступень (шаг ~12%), чтобы анимация масштаба не плодила канвасы.
   * При отсутствии поворота слой кладётся в целые пиксели без масштабирования — это самый
   * быстрый путь drawImage. */
  const FULL_BB = [-0.65, -0.65, 0.65, 0.65];
  const cache = new Map();      // LRU: key -> canvas
  const CACHE_MAX = 80;
  const hits = new Map();       // точный размер -> сколько раз запрошен
  function bucket(px) {
    px = Math.max(12, Math.min(1400, px));
    return Math.ceil(Math.pow(2, Math.ceil(Math.log2(px) * 6 - 1e-6) / 6));
  }
  function pickRes(px) {
    const r = Math.max(8, Math.min(1400, Math.round(px)));
    const n = (hits.get(r) || 0) + 1;
    if (hits.size > 300) hits.clear();
    hits.set(r, n);
    return n >= 3 ? r : bucket(px);
  }
  function layer(id, li, L, v, b) {
    const key = id + '|' + li + '|' + v + '|' + b;
    let cv = cache.get(key);
    if (cv) { cache.delete(key); cache.set(key, cv); return cv; }
    const bb = L.bb || FULL_BB;
    const x0 = Math.floor(bb[0] * b), y0 = Math.floor(bb[1] * b);
    const w = Math.max(1, Math.ceil(bb[2] * b) - x0), h = Math.max(1, Math.ceil(bb[3] * b) - y0);
    cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const c = cv.getContext('2d');
    c.setTransform(b, 0, 0, b, -x0, -y0);
    const oldBA = BA; BA = 1;
    try { L.fn(c, v); } catch (e) { /* пустой слой лучше, чем падение рендера */ }
    BA = oldBA;
    cv._px = x0; cv._py = y0; cv._b = b;
    cache.set(key, cv);
    if (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value);
    return cv;
  }
  function blit(ctx, cv) {
    const m = ctx.getTransform(), b = cv._b;
    if (m.b === 0 && m.c === 0 && Math.abs(m.a - b) < 1e-3 && Math.abs(m.d - b) < 1e-3 &&
        m.e === Math.round(m.e) && m.f === Math.round(m.f)) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(cv, m.e + cv._px, m.f + cv._py);
      ctx.setTransform(m);
    } else {
      ctx.drawImage(cv, cv._px / b, cv._py / b, cv.width / b, cv.height / b);
    }
  }

  function draw(ctx, id, cx, cy, size, t) {
    const it = ITEMS[id];
    if (!it || !ctx || !(size > 0) || !isFinite(cx) || !isFinite(cy) || !isFinite(size)) return;
    t = +t; if (!isFinite(t)) t = 0;
    ctx.save();
    const oldBA = BA;
    try {
      BA = ctx.globalAlpha;
      const m0 = ctx.getTransform();
      const sc = Math.sqrt(Math.abs(m0.a * m0.d - m0.b * m0.c)) || 1;
      const b = pickRes(size * sc);
      ctx.translate(cx, cy);
      ctx.scale(size, size);
      ctx.imageSmoothingEnabled = true;
      ctx.globalCompositeOperation = 'source-over';
      const mo = it.motion(t);
      if (it.shadow) contactShadow(ctx, it.shadow[0], it.shadow[1], it.lift ? it.lift(t) : 1);
      ctx.translate(mo.x || 0, mo.y || 0);
      if (mo.r) {
        const px = mo.px || 0, py = mo.py || 0;
        ctx.translate(px, py); ctx.rotate(mo.r); ctx.translate(-px, -py);
      } else {
        // прилипаем к целым пикселям: быстрый путь drawImage и чёткость
        const m = ctx.getTransform();
        if (m.b === 0 && m.c === 0) ctx.setTransform(m.a, 0, 0, m.d, Math.round(m.e), Math.round(m.f));
      }
      const seq = it.seq;
      for (let i = 0; i < seq.length; i++) {
        const L = seq[i];
        if (L.s) blit(ctx, layer(id, i, L, L.v ? L.v(t) : 0, b));
        else L.l(ctx, t);
        ctx.globalAlpha = BA;
        ctx.globalCompositeOperation = 'source-over';
      }
    } finally {
      BA = oldBA;
      ctx.restore();
    }
  }

  window.ART = {
    list: Object.keys(ITEMS).map(id => ({ id, name: ITEMS[id].name, color: ITEMS[id].color })),
    draw,
  };
})();
