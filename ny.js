/* © 2026 Cove (@covesms). Все права защищены: код и дизайн студии нельзя копировать без разрешения автора. All rights reserved, see LICENSE. */
/* Новогоднее оформление: гирлянда под шапкой, ёлки и сугроб позади превью. В видео не попадает, нажимать не мешает.
   Само включается с 1 декабря по 14 января; выключатель хранится в cs.ny */
(function () {
  'use strict';
  const PI = Math.PI, BULBS = ['#ff4d4f', '#ffb938', '#35c27c', '#62b6ff', '#ffe9c4'];
  const rnd = s => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const get = () => { try { const v = localStorage.getItem('cs.ny'); if (v !== null) return v === '1'; } catch (e) { } const d = new Date(), m = d.getMonth(); return m === 11 || (m === 0 && d.getDate() < 15); };
  const canvas = (w, h, draw) => { const k = Math.min(2, window.devicePixelRatio || 1), c = document.createElement('canvas'); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k); c.style.width = w + 'px'; c.style.height = h + 'px'; const x = c.getContext('2d'); x.scale(k, k); draw(x); return c; };
  const layer = (box, cls, w, h, draw) => { const c = canvas(w, h, draw); c.className = cls; box.append(c); return c; };
  const glow = (x, a, b, r, col, al) => { const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, col); g.addColorStop(1, col + '00'); x.globalAlpha = al; x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); x.globalAlpha = 1; };

  /* ---------- гирлянда ---------- */
  function garland(w, dark) {
    const box = document.createElement('div'); box.className = 'ny-gar'; box.setAttribute('aria-hidden', 'true');
    const n = Math.max(2, Math.round(w / 150)), step = w / n, R = rnd(77), H = 34, L = [];
    for (let i = 0; i < n; i++) { const sag = 8 + R() * 3, q = step > 130 ? 5 : 4; for (let j = 0; j < q; j++) { const k = (j + 0.5) / q; L.push([i * step + k * step, sag * 4 * k * (1 - k), (k - 0.5) * -0.5 + (R() - 0.5) * 0.3, L.length % BULBS.length]); } L[L.length - 1].sag = sag; for (let j = 1; j <= q; j++) L[L.length - j].sag = sag; }
    const wire = x => { for (const [dy, col, lw] of [[1.2, 'rgba(0,0,0,.28)', 1.6], [0, dark ? '#2f6b4c' : '#1f6a45', 1.5]]) { x.strokeStyle = col; x.lineWidth = lw; x.beginPath(); for (let i = 0; i < n; i++) { const sag = L.filter(b => b[0] > i * step && b[0] < (i + 1) * step)[0].sag; x.moveTo(i * step, dy); x.quadraticCurveTo((i + 0.5) * step, sag * 2 + dy, (i + 1) * step, dy); } x.stroke(); } };
    const at = (x, b, f) => { x.save(); x.translate(b[0], b[1]); x.rotate(b[2]); f(x, BULBS[b[3]]); x.restore(); };
    const shape = x => { x.beginPath(); x.moveTo(-2.2, 4); x.bezierCurveTo(-5, 7, -4.4, 12, 0, 15.5); x.bezierCurveTo(4.4, 12, 5, 7, 2.2, 4); x.closePath(); };
    layer(box, '', w, H, x => { wire(x); for (const b of L) at(x, b, (x, c) => { shape(x); x.fillStyle = c; x.globalAlpha = dark ? 0.62 : 0.9; x.fill(); x.globalAlpha = 1; x.fillStyle = 'rgba(0,0,0,.18)'; x.beginPath(); x.ellipse(1.6, 9.5, 1.5, 4, -0.2, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.ellipse(-1.5, 8, 0.7, 2, 0.25, 0, 7); x.fill(); x.fillStyle = '#1c4a34'; x.beginPath(); x.roundRect(-2.4, -0.6, 4.8, 5, 1.2); x.fill(); x.fillStyle = 'rgba(255,255,255,.22)'; x.fillRect(-1.7, 0.2, 1, 3.4); }); });
    for (let g = 0; g < 3; g++) layer(box, 'ny-tw ny-t' + g, w, H, x => L.forEach((b, i) => { if (i % 3 !== g) return; at(x, b, (x, c) => { glow(x, 0, 9.5, 15, c, dark ? 0.55 : 0.4); shape(x); x.fillStyle = c; x.fill(); glow(x, -0.4, 9.5, 4.5, '#ffffff', 0.85); }); }));
    return box;
  }

  /* ---------- ёлка: ярусы из еловых лап, снег сверху ---------- */
  function fir(W, H, seed, dark) {
    const box = document.createElement('div'); box.className = 'ny-fir'; const R = rnd(seed), cx = W / 2, top = H * 0.125, bot = H * 0.9, tiers = 9, lamps = [], balls = [];
    const G = dark ? ['#0c2a20', '#123a2b', '#1a4d38', '#256448'] : ['#14503a', '#1b6547', '#258057', '#349a6b'];
    const bough = (x, bx, by, len, dir, tone) => { // одна лапа: ветка дугой и иголки по обе стороны
      const ex = bx + dir * len, ey = by + len * 0.36, qx = bx + dir * len * 0.55, qy = by + len * 0.04, m = Math.max(8, len / 1.7);
      for (let i = 0; i <= m; i++) { const t = i / m, u = 1 - t, px = u * u * bx + 2 * u * t * qx + t * t * ex, py = u * u * by + 2 * u * t * qy + t * t * ey, tx = 2 * u * (qx - bx) + 2 * t * (ex - qx), ty = 2 * u * (qy - by) + 2 * t * (ey - qy), a = Math.atan2(ty, tx), l = W * 0.052 * (1.05 - t * 0.5) * (0.8 + R() * 0.45);
        for (const s of [-1, 1]) { x.strokeStyle = G[Math.min(3, Math.max(0, tone + (s < 0 ? 1 : 0) - (R() < 0.35 ? 1 : 0)))]; x.lineWidth = 1.15; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a + s * 0.85) * l, py + Math.sin(a + s * 0.85) * l); x.stroke(); } }
      return [ex, ey, qx, qy];
    };
    layer(box, '', W, H, x => {
      x.lineCap = 'round'; const sh = x.createRadialGradient(cx, H * 0.95, 2, cx, H * 0.95, W * 0.44); sh.addColorStop(0, 'rgba(0,0,0,.4)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); x.save(); x.translate(0, H * 0.95 * 0.86); x.scale(1, 0.14); x.fillStyle = sh; x.fillRect(0, H * 0.4, W, H); x.restore();
      x.fillStyle = dark ? '#3a281d' : '#6b4a33'; x.fillRect(cx - W * 0.028, bot - H * 0.06, W * 0.056, H * 0.11);
      const body = x.createLinearGradient(0, top, 0, bot); body.addColorStop(0, G[1]); body.addColorStop(1, G[0]); x.fillStyle = body; x.beginPath(); x.moveTo(cx, top); x.lineTo(cx + W * 0.27, bot - 4); x.lineTo(cx - W * 0.27, bot - 4); x.fill();
      for (let k = tiers - 1; k >= 0; k--) { // снизу вверх: верхние ярусы ложатся на нижние
        const f = k / (tiers - 1), y = top + (bot - top) * (0.05 + f * 0.8), wide = W * (0.07 + 0.38 * Math.pow(f, 0.92)), cnt = 5 + Math.round(f * 5), ends = [];
        for (let i = 0; i < cnt; i++) for (const d of [-1, 1]) { const z = (i + 0.5) / cnt, len = wide * (0.35 + 0.65 * (1 - z * z)) * (0.92 + R() * 0.14); ends.push([...bough(x, cx + d * z * 1.5, y + z * H * 0.055, len, d, z < 0.4 ? 2 : 1), d, len]); }
        for (let i = 0; i < Math.round(3 + f * 5); i++) { const a = (R() - 0.5) * wide * 1.1; bough(x, cx + a * 0.55, y + H * 0.02, wide * (0.22 + R() * 0.2), a < 0 ? -1 : 1, 2); }
        // снег лежит на концах лап
        for (const [ex, ey, qx, qy, d, len] of ends) { if (R() < 0.38) continue; const n = 5 + Math.round(len / 9); for (let i = 0; i < n; i++) { const t = 0.35 + 0.65 * i / n, px = qx + (ex - qx) * t, py = qy + (ey - qy) * t - 1.5; x.fillStyle = `rgba(${dark ? '196,216,234' : '255,255,255'},${(dark ? 0.6 : 0.92) * (0.55 + R() * 0.45)})`; x.beginPath(); x.ellipse(px, py, 1.5 + R() * W * 0.011, 0.9 + R() * W * 0.006, d * 0.4, 0, 7); x.fill(); } }
        if (k) { const m = 2 + Math.round(f * 3); for (let i = 0; i < m; i++) { const z = (i + 0.5) / m * 2 - 1, px = cx + z * wide * 0.8, py = y + Math.abs(z) * wide * 0.24 + H * 0.035; ((i + k) % 2 ? lamps : balls).push([px + (R() - 0.5) * 6, py, (i + k * 2) % 4]); } }
      }
      for (const [px, py, c] of balls) { const r = W * 0.024, col = [['#ff7b74', '#d92f36', '#6e0f17'], ['#ffe2a0', '#e2a52e', '#7a4f0b'], ['#d7ecff', '#7fb2dc', '#2d5678'], ['#ffd9d3', '#e8635f', '#7c1d22']][c]; const g = x.createRadialGradient(px - r * 0.35, py - r * 0.4, r * 0.1, px, py, r); g.addColorStop(0, col[0]); g.addColorStop(0.45, col[1]); g.addColorStop(1, col[2]); x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); x.fillStyle = '#caa65a'; x.fillRect(px - 1.2, py - r - 1.6, 2.4, 2.2); }
      const s = W * 0.062, sy = top - s * 0.2; glow(x, cx, sy, s * 1.9, '#ffd36b', 0.5); for (const h of [0, 1]) for (let i = 0; i < 5; i++) { const a = -PI / 2 + i * PI * 0.4, b = a + (h ? 1 : -1) * PI / 5; x.beginPath(); x.moveTo(cx, sy); x.lineTo(cx + Math.cos(a) * s, sy + Math.sin(a) * s); x.lineTo(cx + Math.cos(b) * s * 0.44, sy + Math.sin(b) * s * 0.44); x.closePath(); x.fillStyle = h ? '#e9a72c' : '#ffdf8c'; x.fill(); }
    });
    for (let g = 0; g < 2; g++) layer(box, 'ny-tw ny-t' + g, W, H, x => lamps.forEach(([px, py], i) => { if (i % 2 !== g) return; glow(x, px, py, W * 0.075, '#ffc766', 0.6); x.fillStyle = '#fff3d2'; x.beginPath(); x.arc(px, py, 1.7, 0, 7); x.fill(); }));
    return box;
  }
  function hill(w, dark) {
    const h = 74; return layer(document.createDocumentFragment(), 'ny-hill', w, h, x => {
      for (const [a, y, p, c0, c1] of dark ? [[13, 30, 0.6, '#1b2430', '#10151b'], [10, 44, 2.6, '#2a3645', '#161c24']] : [[13, 30, 0.6, '#e8f0f8', '#dfe9f3'], [10, 44, 2.6, '#ffffff', '#f1f6fb']]) { const g = x.createLinearGradient(0, y - a, 0, h); g.addColorStop(0, c0); g.addColorStop(1, c1); x.fillStyle = g; x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= w + 8; i += 8) x.lineTo(i, y + Math.sin(i / w * PI * 2.2 + p) * a * -1 + Math.sin(i / 61 + p) * 2); x.lineTo(w, h); x.fill(); }
    });
  }

  let on = get(), key = '';
  function paint() {
    const head = document.getElementById('top'), st = document.getElementById('stage'), dark = document.documentElement.classList.contains('dark'); if (!head) return;
    const w = head.offsetWidth, sw = st ? st.offsetWidth : 0, sh = st ? st.offsetHeight : 0, k = [on, dark, w, sw, Math.round(sh / 40)].join(); if (k === key) return; key = k;
    document.querySelectorAll('#top>.ny-gar,#stage>.ny-back').forEach(n => n.remove()); document.documentElement.classList.toggle('ny', on); if (!on || !w) return;
    head.append(garland(w, dark)); if (!st || sw < 80 || sh < 120) return;
    const b = document.createElement('div'); b.className = 'ny-back'; b.setAttribute('aria-hidden', 'true'); b.append(hill(sw, dark));
    // большая ёлка слева, поменьше справа; на телефоне они выглядывают из-за превью
    const big = Math.min(sh * 0.62, sw > 700 ? 400 : 230), a = fir(big * 0.68, big, 31, dark), c = fir(big * 0.5, big * 0.74, 58, dark), wide = sw > 700, full = sw > w - 20; b.classList.toggle('part', !full && !wide); a.style.cssText = `left:${wide ? sw * 0.025 : -big * 0.27}px;bottom:${wide ? 4 : -6}px`; c.style.cssText = `right:${wide ? sw * 0.045 : full ? -big * 0.17 : 0}px;bottom:${wide ? 10 : -2}px`; b.append(a, c); st.prepend(b);
  }
  let tm = 0; const later = () => { clearTimeout(tm); tm = setTimeout(paint, 120); };
  window.NY = { get on() { return on; }, set(v) { on = !!v; try { localStorage.setItem('cs.ny', on ? '1' : '0'); } catch (e) { } paint(); }, garland, fir };
  const go = () => { paint(); addEventListener('resize', later); new MutationObserver(later).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] }); const a = document.getElementById('app'); if (a) new MutationObserver(later).observe(a, { attributes: true, attributeFilter: ['data-pane', 'data-kb'] }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
