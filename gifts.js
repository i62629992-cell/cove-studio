/* © 2026 Cove (@covesms). Все права защищены: код и дизайн студии нельзя копировать без разрешения автора. All rights reserved, see LICENSE. */
/* Подарки Телеграма живьём.
   Первая половина — маленький проигрыватель Lottie на canvas 2D: разбирает файл один раз и рисует любой кадр, одинаково при каждом вызове.
   Вторая — window.GIFTS: список, загрузка, картинки, живые превью, NFT по ссылке. */
(function () {
  /* ---------- значения во времени ---------- */
  const F = Float64Array, RAD = Math.PI / 180, SMALL = 0.002, clamp = (v, a, b) => v < a ? a : v > b ? b : v, one = v => +(Array.isArray(v) ? v[0] : v) || 0, vec = v => Array.isArray(v) ? v : [+v || 0];
  const mul = (a, b, o) => { const x = a[0], y = a[1], z = a[2], w = a[3]; o[4] = x * b[4] + z * b[5] + a[4]; o[5] = y * b[4] + w * b[5] + a[5]; const p = b[0], q = b[1], r = b[2], s = b[3]; o[0] = x * p + z * q; o[1] = y * p + w * q; o[2] = x * r + z * s; o[3] = y * r + w * s; return o; };
  const bez = (P, j, t) => { const u = 1 - t; return u * u * (u * P[j] + 3 * t * P[j + 2]) + t * t * (3 * u * P[j + 4] + t * P[j + 6]); };
  const EASE = new Map();
  function ease(o, i) { // кривая скорости между ключами; у многомерных берётся первая ось, как в самом Телеграме
    if (!o || !i) return null; const a = clamp(one(o.x), 0, 1), b = one(o.y), c = clamp(one(i.x), 0, 1), d = one(i.y); if (Math.abs(a - b) < 1e-4 && Math.abs(c - d) < 1e-4) return null;
    const key = [a, b, c, d].join(); let e = EASE.get(key); if (e) return e;
    const x3 = 3 * a - 3 * c + 1, x2 = 3 * c - 6 * a, x1 = 3 * a, y3 = 3 * b - 3 * d + 1, y2 = 3 * d - 6 * b, y1 = 3 * b; let X = -1, Y = 0;
    e = x => { if (x === X) return Y; X = x; let lo = 0, hi = 1, t = x; for (let n = 0; n < 30; n++) { const q = ((x3 * t + x2) * t + x1) * t - x; if (q < 1e-7 && q > -1e-7) break; q > 0 ? hi = t : lo = t; const v = t - q / ((3 * x3 * t + 2 * x2) * t + x1); t = v > lo && v < hi ? v : (lo + hi) / 2; } return Y = ((y3 * t + y2) * t + y1) * t; };
    EASE.set(key, e); return e;
  }
  // Длина кривой меряется как в Skia: делим пополам, пока изгиб отходит от прямой больше чем на полпикселя. Тогда движение и обрезки совпадают с эталоном.
  class Meter {
    constructor() { this.d = [0]; this.t = [0]; this.s = [0]; this.len = 0; }
    add(p, j) { this.go(p[j], p[j + 1], p[j + 2], p[j + 3], p[j + 4], p[j + 5], p[j + 6], p[j + 7], 0, 1, j); }
    go(a, b, c, d, e, f, g, h, u, v, j) {
      const X = (g - a) / 3, Y = (h - b) / 3; if (v - u > 1e-5 && Math.max(Math.abs(a + X - c), Math.abs(b + Y - d), Math.abs(g - X - e), Math.abs(h - Y - f)) > 0.5) {
        const p = (a + c) / 2, q = (b + d) / 2, x = (c + e) / 2, y = (d + f) / 2, r = (e + g) / 2, s = (f + h) / 2, i = (p + x) / 2, k = (q + y) / 2, l = (x + r) / 2, m = (y + s) / 2, w = (u + v) / 2, z = (i + l) / 2, o = (k + m) / 2; this.go(a, b, p, q, i, k, z, o, u, w, j); this.go(z, o, l, m, r, s, g, h, w, v, j);
      } else { const l = Math.hypot(g - a, h - b); if (l > 0) { this.len += l; this.d.push(this.len); this.t.push(v); this.s.push(j); } }
    }
    at(l) { const D = this.d; let i = 1, n = D.length - 1; while (i < n) { const m = (i + n) >> 1; D[m] < l ? i = m + 1 : n = m; } const j = this.s[i], u = i > 1 && this.s[i - 1] === j ? this.t[i - 1] : 0; return [j, clamp(u + (this.t[i] - u) * (l - D[i - 1]) / (D[i] - D[i - 1]), 0, 1)]; }
  }
  function track(a, b, to, ti) { // движение по дуге: доля пути — по длине
    // касательные на той же прямой — едем прямо; эталон решает это в числах одинарной точности, и мы так же
    const R = Math.fround, N = v => { const s = String(Math.abs(v)), i = s.indexOf('.'); return i < 0 ? R(v) : R(R(R(+s.replace('.', '')) * R(10 ** (i + 1 - s.length))) * Math.sign(v)); }, dot = (x, y, u, v) => R(R(x * u) + R(y * v)), X = R(N(b[0]) - N(a[0])), Y = R(N(b[1]) - N(a[1])), S = dot(X, Y, X, Y);
    const on = v => { const x = N(v[0]), y = N(v[1]), l = dot(x, y, x, y), d = dot(X, Y, x, y); return S >= l && Math.abs(R(R(d * d) - R(S * l))) <= 1 / 4096; }; if (!S || (on(to) && on(ti))) return null;
    const P = [a[0], a[1], a[0] + to[0], a[1] + to[1], b[0] + ti[0], b[1] + ti[1], b[0], b[1]], M = new Meter(); M.add(P, 0); const len = M.len; if (!len) return null;
    return (w, o) => { const q = w * len; if (q < 0 || q > len) { const e = q < 0 ? 0.001 : 0.999, k = q < 0 ? 0 : 1, dx = (bez(P, 0, e) - P[k * 6]) * (k ? -1 : 1), dy = (bez(P, 1, e) - P[k * 6 + 1]) * (k ? -1 : 1), l = Math.hypot(dx, dy) || 1, r = k ? q - len : q; o[0] = P[k * 6] + dx / l * r; o[1] = P[k * 6 + 1] + dy / l * r; return o; }
      const t = M.at(q)[1]; o[0] = bez(P, 0, t); o[1] = bez(P, 1, t); return o; };
  }
  class Val { // свойство: постоянное или по ключам
    constructor(p, d, conv) {
      const k = p && p.k !== undefined ? p.k : d, to = conv || (Array.isArray(d) ? vec : one); this.f = NaN; this.i = 0; this.K = null;
      if (Array.isArray(k) && k[0] && typeof k[0] === 'object' && k[0].t !== undefined) {
        const K = this.K = k.map(q => ({ t: q.t, s: to(conv && Array.isArray(q.s) ? q.s[0] : q.s), h: q.h === 1, e: null, L: null }));
        k.forEach((q, i) => { if (i === k.length - 1) return; K[i].e = ease(q.o, q.i); if (q.to && q.ti && !conv && (q.to[0] || q.to[1] || q.ti[0] || q.ti[1])) K[i].L = track(K[i].s, K[i + 1].s, q.to, q.ti); });
        this.v = K[0].s; this.o = typeof this.v === 'number' ? null : new F(this.v.length); if (K.length < 2) this.K = null;
      } else this.v = to(k);
    }
    at(f) {
      const K = this.K; if (!K || f === this.f) return this.v; this.f = f; const n = K.length - 1; if (f <= K[0].t) return this.v = K[0].s; if (f >= K[n].t) return this.v = K[n].s;
      let i = this.i; if (!(K[i].t <= f && f < K[i + 1].t)) { i = 0; while (K[i + 1].t <= f) i++; this.i = i; }
      const a = K[i], b = K[i + 1]; if (a.h) return this.v = a.s; let w = (f - a.t) / (b.t - a.t); if (a.e) w = a.e(w); const o = this.o, A = a.s, B = b.s; if (a.L) return this.v = a.L(w, o); if (!o) return this.v = A + (B - A) * w;
      for (let j = Math.min(o.length, B.length); j--;) o[j] = A[j] + (B[j] - A[j]) * w; return this.v = o;
    }
  }
  class Move { // положение, поворот, размер → матрица
    constructor(k) {
      k = k || {}; const p = k.p || {}; this.a = new Val(k.a, [0, 0]); this.p = p.x ? null : new Val(k.p, [0, 0]); if (p.x) { this.x = new Val(p.x, 0); this.y = new Val(p.y, 0); }
      this.s = new Val(k.s, [100, 100]); this.r = new Val(k.r || k.rz, 0); this.sk = new Val(k.sk, 0); this.sa = new Val(k.sa, 0); this.o = new Val(k.o, 100); this.m = new F(6); this.f = NaN; this.st = ![this.a, this.p, this.x, this.y, this.s, this.r, this.sk, this.sa].some(v => v && v.K);
    }
    at(f) {
      if (f === this.f || (this.st && this.f === this.f)) return this.m; this.f = f; const m = this.m, s = this.s.at(f), a = this.a.at(f), r = this.r.at(f) * RAD, k = this.sk.at(f), p = this.p && this.p.at(f), co = Math.cos(r), si = Math.sin(r); m[0] = co; m[1] = si; m[2] = -si; m[3] = co; m[4] = p ? p[0] : this.x.at(f); m[5] = p ? p[1] : this.y.at(f);
      if (k) { const q = this.sa.at(f) * RAD, c = Math.cos(q), n = Math.sin(q), t = Math.tan(-clamp(k, -85, 85) * RAD); mul(m, [1 - t * n * c, -t * n * n, t * c * c, 1 + t * n * c, 0, 0], m); }
      m[0] *= s[0] / 100; m[1] *= s[0] / 100; m[2] *= s[1] / 100; m[3] *= s[1] / 100; m[4] -= m[0] * a[0] + m[2] * a[1]; m[5] -= m[1] * a[0] + m[3] * a[1]; return m;
    }
  }

  /* ---------- контуры: [{ p: точки подряд (x y, дальше по шесть чисел на изгиб), c: замкнут }] ---------- */
  function flat(s) {
    const V = s.v, n = V.length, m = s.c ? n : n - 1, o = new F(n ? 2 + m * 6 : 0); if (n) { o[0] = V[0][0]; o[1] = V[0][1]; }
    for (let i = 0, j = 2; i < m; i++, j += 6) { const a = V[i], b = V[(i + 1) % n], q = s.o[i], r = s.i[(i + 1) % n]; o[j] = a[0] + q[0]; o[j + 1] = a[1] + q[1]; o[j + 2] = b[0] + r[0]; o[j + 3] = b[1] + r[1]; o[j + 4] = b[0]; o[j + 5] = b[1]; } return o;
  }
  class Geo { constructor(st, fn, xor) { this.st = st; this.fn = fn; this.xor = xor; this.f = NaN; this.o = null; } at(f) { if (f !== this.f && !(this.st && this.o)) { this.o = this.fn(f); this.f = f; } return this.o; } }
  const loop = (pts, rev) => { const n = pts.length; if (rev) { pts = pts.slice().reverse().map(p => [p[0], p[1], p[4], p[5], p[2], p[3]]); pts.unshift(pts.pop()); } const o = new F(2 + n * 6); o[0] = pts[0][0]; o[1] = pts[0][1]; for (let i = 0, j = 2; i < n; i++, j += 6) { const a = pts[i], b = pts[(i + 1) % n]; o.set([a[4], a[5], b[2], b[3], b[0], b[1]], j); } return o; }; // точки: x y, вход, выход
  function leaf(s) {
    if (s.ty === 'sh') { const v = new Val(s.ks, null, flat), k = s.ks.k, one = Array.isArray(k) ? [].concat(k[0].s)[0] : k, o = [{ p: null, c: !!one.c }]; return new Geo(!v.K, f => { o[0].p = v.at(f); return o; }); }
    const p = new Val(s.p, [0, 0]), z = new Val(s.s, [0, 0]), r = new Val(s.r, 0), K = 0.5519150244935;
    return new Geo(!(p.K || z.K || r.K), f => {
      const [cx, cy] = p.at(f), q = z.at(f), a = q[0] / 2, b = q[1] / 2; let P;
      if (s.ty === 'el') { const h = a * K, v = b * K; P = [[cx, cy - b, cx - h, cy - b, cx + h, cy - b], [cx + a, cy, cx + a, cy - v, cx + a, cy + v], [cx, cy + b, cx + h, cy + b, cx - h, cy + b], [cx - a, cy, cx - a, cy + v, cx - a, cy - v]]; }
      else { const d = Math.min(r.at(f), Math.abs(a), Math.abs(b)), k = d * (1 - K), X = cx + a, Y = cy + b, x = cx - a, y = cy - b, t = (u, v) => [u, v, u, v, u, v]; P = d > 0 ? [[X, y + d, X, y + k, X, y + d], [X, Y - d, X, Y - d, X, Y - k], [X - d, Y, X - k, Y, X - d, Y], [x + d, Y, x + d, Y, x + k, Y], [x, Y - d, x, Y - k, x, Y - d], [x, y + d, x, y + d, x, y + k], [x + d, y, x + k, y, x + d, y], [X - d, y, X - d, y, X - k, y]] : [t(X, y), t(X, Y), t(x, Y), t(x, y)]; }
      return [{ p: loop(P, s.d === 3), c: true }];
    });
  }
  const bent = (C, m) => C.map(c => { const p = c.p, o = new F(p.length); for (let i = 0; i < o.length; i += 2) { o[i] = m[0] * p[i] + m[2] * p[i + 1] + m[4]; o[i + 1] = m[1] * p[i] + m[3] * p[i + 1] + m[5]; } return { p: o, c: c.c }; });
  const moved = (g, tr) => new Geo(g.st && tr.st, f => bent(g.at(f), tr.at(f)), g.xor);
  const merged = (G, xor) => new Geo(G.every(g => g.st), f => [].concat(...G.map(g => g.at(f))), xor);
  const lens = p => { const M = new Meter(); for (let j = 0; j + 7 < p.length; j += 6) M.add(p, j); return M; };
  const slice = (p, j, a, b, o) => { for (let k = 0; k < 2; k++) { const P0 = p[j + k], P1 = p[j + k + 2], P2 = p[j + k + 4], P3 = p[j + k + 6], q = (u, v, w) => { const L = (s, e, t) => s + (e - s) * t, A = L(P0, P1, u), B = L(P1, P2, u), C = L(P2, P3, u); return L(L(A, B, v), L(B, C, v), w); }; o[k] = q(a, a, a); o[k + 2] = q(a, a, b); o[k + 4] = q(a, b, b); o[k + 6] = q(b, b, b); } return o; };
  function piece(p, M, a, b) { // кусок контура от длины a до длины b
    const [i, s] = M.at(a), [k, e] = M.at(b), o = new F(2 + (k - i) + 6), t = new F(8);
    for (let g = i, j = 0; g <= k; g += 6, j += 6) { slice(p, g, g === i ? s : 0, g === k ? e : 1, t); if (!j) { o[0] = t[0]; o[1] = t[1]; } o.set(t.subarray(2), j + 2); } return o;
  }
  function trimmed(g, S) { // обрезка контура: s…e — доли длины, o — сдвиг начала
    const s = new Val(S.s, 0), e = new Val(S.e, 100), o = new Val(S.o, 0);
    return new Geo(g.st && !(s.K || e.K || o.K), f => {
      const C = g.at(f), u = s.at(f) / 100, v = e.at(f) / 100, w = Math.abs(v - u); if (w >= 1) return C; if (!(w > 0)) return [];
      let a = Math.min(u, v) + o.at(f) / 360; a -= Math.floor(a); const D = C.map(c => lens(c.p)), sum = D.reduce((q, d) => q + d.len, 0), out = [];
      const span = (x, y, glue) => { let q = 0; C.forEach((c, i) => { const d = D[i], l = d.len, from = Math.max(x - q, 0), to = Math.min(y - q, l); q += l; if (!(to > from)) return; const p = piece(c.p, d, from, to); if (glue && out.length) { const h = out[0].p, n = new F(h.length + p.length - 2); n.set(h); n.set(p.subarray(2), h.length); out[0] = { p: n, c: false }; } else out.push({ p, c: false }); }); };
      if (a + w <= 1) span(a * sum, (a + w) * sum); else { span(a * sum, sum); span(0, (a + w - 1) * sum, C.length === 1 && C[0].c); } return out;
    }, g.xor);
  }
  const trace = (c, C) => { for (const { p, c: end } of C) { const n = p.length; if (!n) continue; c.moveTo(p[0], p[1]); for (let i = 2; i < n; i += 6) c.bezierCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3], p[i + 4], p[i + 5]); if (end) c.closePath(); } };
  class Pen { // всё, что закрашивает одна заливка или обводка; неподвижное — один раз в Path2D
    constructor(G) { this.g = G.length > 1 ? merged(G) : G[0]; this.st = this.g.st; this.rule = this.g.xor ? 'evenodd' : 'nonzero'; this.p = null; this.f = NaN; this.b = null; }
    path() { if (!this.p) trace(this.p = new Path2D(), this.g.at(0)); return this.p; }
    box(f) { if (this.b && (this.st || f === this.f)) return this.b; this.f = f; const b = this.b = [1e9, 1e9, -1e9, -1e9]; for (const { p } of this.g.at(f)) for (let i = 0; i < p.length; i += 2) { if (p[i] < b[0]) b[0] = p[i]; if (p[i] > b[2]) b[2] = p[i]; if (p[i + 1] < b[1]) b[1] = p[i + 1]; if (p[i + 1] > b[3]) b[3] = p[i + 1]; } return b; }
  }

  /* ---------- краска ---------- */
  const CAP = ['butt', 'butt', 'round', 'square'], JOIN = ['miter', 'miter', 'round', 'bevel'], BLEND = ['source-over', 'multiply', 'screen', 'overlay', 'darken', 'lighten', 'color-dodge', 'color-burn', 'hard-light', 'soft-light', 'difference', 'exclusion', 'hue', 'saturation', 'color', 'luminosity', 'lighter'];
  const byte = v => Math.round(clamp(v, 0, 1) * 255);
  function stops(a, n) { // цвета и прозрачности стоят в разных местах: собираем общий ряд
    const C = [], O = [], P = [], at = (L, t, k) => { let i = 0; while (i < L.length && L[i][0] < t) i++; if (!i) return L[0][k]; if (i === L.length) return L[i - 1][k]; const x = L[i - 1], y = L[i]; return x[k] + (y[k] - x[k]) * ((t - x[0]) / (y[0] - x[0] || 1)); };
    let q = 0; for (let i = 0; i < n; i++) C.push([q = clamp(a[i * 4], q, 1), a[i * 4 + 1], a[i * 4 + 2], a[i * 4 + 3]]); q = 0; for (let i = n * 4; i + 1 < a.length; i += 2) O.push([q = clamp(a[i], q, 1), a[i + 1]]);
    while (C.length > 1 && !(C[1][0] > 0)) C.shift(); while (C.length > 1 && !(C[C.length - 2][0] < 1)) C.pop(); // несколько цветов в одной крайней точке: виден только ближний к середине
    if (!O.length) return C.map(c => [...c, 1]); for (const c of C) P.push([...c, at(O, c[0], 1)]); for (const o of O) if (!C.some(c => c[0] === o[0])) P.push([o[0], at(C, o[0], 1), at(C, o[0], 2), at(C, o[0], 3), o[1]]); return P.sort((x, y) => x[0] - y[0]);
  }
  let brush = null; // отсюда берём градиенты: они годятся для любого холста
  class Ink {
    constructor(s, tint) {
      this.tint = tint; this.o = new Val(s.o, 100); this.f = NaN; this.s = null; const V = [];
      if (s.g) { this.n = s.g.p; this.g = new Val(s.g.k, []); this.a = new Val(s.s, [0, 0]); this.b = new Val(s.e, [0, 0]); this.rad = s.t === 2; this.h = new Val(s.h, 0); this.ha = new Val(s.a, 0); V.push(this.g, this.a, this.b, this.h, this.ha); } else V.push(this.c = new Val(s.c, [0, 0, 0])); this.st = !V.some(v => v.K);
      if (s.w) { this.w = new Val(s.w, 0); this.cap = CAP[s.lc] || 'butt'; this.join = JOIN[s.lj] || 'miter'; this.ml = +s.ml || 4; const D = (s.d || []).map(x => new Val(x.v, 0)); if (D.length > 1) { this.off = D.pop(); this.d = D; } } // последнее число — всегда сдвиг штрихов, как бы оно ни называлось
    }
    css(r, g, b, a) { const t = this.tint; if (t) { const L = 0.2126 * r + 0.7152 * g + 0.0722 * b, q = (v, i) => v + (t[0][i] + (t[1][i] - t[0][i]) * L - v) * t[2]; r = q(r, 0); g = q(g, 1); b = q(b, 2); } return 'rgba(' + byte(r) + ',' + byte(g) + ',' + byte(b) + ',' + clamp(a, 0, 1).toFixed(4) + ')'; }
    style(f) {
      if (this.s !== null && (this.st || f === this.f)) return this.s; this.f = f; if (this.c) { const c = this.c.at(f); return this.s = this.css(c[0], c[1], c[2], 1); }
      const a = this.a.at(f), b = this.b.at(f), P = stops(this.g.at(f), this.n), r = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!P.length) return this.s = 'transparent'; if (r < 1e-4) { const q = P[P.length - 1]; return this.s = this.css(q[1], q[2], q[3], q[4]); }
      brush = brush || document.createElement('canvas').getContext('2d'); const h = this.rad ? clamp(this.h.at(f) / 100, -0.99, 0.99) * r : 0, q = h ? Math.atan2(b[1] - a[1], b[0] - a[0]) + this.ha.at(f) * RAD : 0; // h — блик сдвинут от середины
      const g = this.rad ? brush.createRadialGradient(a[0] + Math.cos(q) * h, a[1] + Math.sin(q) * h, 0, a[0], a[1], r) : brush.createLinearGradient(a[0], a[1], b[0], b[1]); for (const q of P) g.addColorStop(q[0], this.css(q[1], q[2], q[3], q[4])); return this.s = g;
    }
  }

  /* ---------- узлы рисунка: draw(холст, кадр, матрица, непрозрачность), box — занятый прямоугольник ---------- */
  const none = () => [1e9, 1e9, -1e9, -1e9], join = (B, b) => { if (b[0] < B[0]) B[0] = b[0]; if (b[1] < B[1]) B[1] = b[1]; if (b[2] > B[2]) B[2] = b[2]; if (b[3] > B[3]) B[3] = b[3]; }, meet = (B, b) => { B[0] = Math.max(B[0], b[0]); B[1] = Math.max(B[1], b[1]); B[2] = Math.min(B[2], b[2]); B[3] = Math.min(B[3], b[3]); };
  const put = (B, b, m, d) => { for (const x of [b[0] - d, b[2] + d]) for (const y of [b[1] - d, b[3] + d]) { const X = m[0] * x + m[2] * y + m[4], Y = m[1] * x + m[3] * y + m[5]; join(B, [X, Y, X, Y]); } };
  const POOL = []; let deep = 0, LP = null, LC = null, LM = null, LF = NaN; // LP… — контур, который уже лежит в холсте: заливке и обводке одного предмета он нужен один раз
  function apart(c, B, a, mode, fn) { // нарисовать отдельно и положить одним слоем
    const x = Math.max(0, Math.floor(B[0]) - 1), y = Math.max(0, Math.floor(B[1]) - 1), w = Math.min(c.canvas.width, Math.ceil(B[2]) + 1) - x, h = Math.min(c.canvas.height, Math.ceil(B[3]) + 1) - y; if (!(w > 0 && h > 0)) return;
    const s = POOL[deep] || (POOL[deep] = document.createElement('canvas').getContext('2d')), v = s.canvas; if (v.width < w || v.height < h) { v.width = Math.max(v.width, w); v.height = Math.max(v.height, h); } else { s.setTransform(1, 0, 0, 1, 0, 0); s.clearRect(0, 0, w, h); }
    deep++; try { fn(s, m => [m[0], m[1], m[2], m[3], m[4] - x, m[5] - y]); } finally { deep--; }
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = a; if (mode) c.globalCompositeOperation = mode; c.drawImage(v, 0, 0, w, h, x, y, w, h); c.restore();
  }
  function list(c, L, f, m, a) { // прозрачная группа из перекрытых частей рисуется целиком, иначе части просвечивают друг через друга
    if (a < 0.996 && L.length > 1) { const B = none(); let hit = false; for (const k of L) { const b = none(); k.box(f, m, b); if (b[0] > b[2]) continue; hit = hit || (b[0] < B[2] && b[2] > B[0] && b[1] < B[3] && b[3] > B[1]); join(B, b); } if (hit) return apart(c, B, a, null, (s, at) => list(s, L, f, at(m), 1)); }
    for (const k of L) k.draw(c, f, m, a);
  }
  class Draw {
    constructor(pen, ink) { this.pen = pen; this.ink = ink; }
    draw(c, f, m, a) {
      const i = this.ink, p = this.pen; a *= i.o.at(f) / 100; if (a < SMALL) return; const w = i.w ? i.w.at(f) : 1; if (!(w > 0)) return; c.setTransform(m[0], m[1], m[2], m[3], m[4], m[5]); c.globalAlpha = a > 1 ? 1 : a;
      if (!p.st && !(LP === p && LC === c && LM === m && LF === f)) { c.beginPath(); trace(c, p.g.at(f)); LP = p; LC = c; LM = m; LF = f; }
      if (!i.w) { c.fillStyle = i.style(f); p.st ? c.fill(p.path(), p.rule) : c.fill(p.rule); return; }
      c.strokeStyle = i.style(f); c.lineWidth = w; c.lineCap = i.cap; c.lineJoin = i.join; c.miterLimit = i.ml; if (i.d) { c.setLineDash(i.d.map(d => Math.max(0, d.at(f)))); c.lineDashOffset = i.off.at(f); } p.st ? c.stroke(p.path()) : c.stroke(); if (i.d) c.setLineDash([]);
    }
    box(f, m, B) { const b = this.pen.box(f), i = this.ink; if (b[0] <= b[2]) put(B, b, m, i.w ? i.w.at(f) * (i.join === 'miter' ? Math.min(i.ml, 4) : 1.5) / 2 : 0); }
  }
  class Group {
    constructor(L, tr) { this.L = L; this.tr = tr; this.q = new F(6); }
    draw(c, f, m, a) { const t = this.tr; if (t) { a *= t.o.at(f) / 100; m = mul(m, t.at(f), this.q); } if (a >= SMALL) list(c, this.L, f, m, a); }
    box(f, m, B) { const t = this.tr; if (t) { if (t.o.at(f) <= 0) return; m = mul(m, t.at(f), new F(6)); } for (const k of this.L) k.box(f, m, B); }
  }
  class Layer {
    constructor(l) { this.ip = l.ip; this.op = l.op; this.st = l.st || 0; this.sr = l.sr || 1; this.tr = new Move(l.ks); this.par = null; this.L = null; this.size = null; this.tt = l.tt || 0; this.mask = null; this.bm = BLEND[l.bm || 0]; this.w = new F(6); this.wf = NaN; this.q = new F(6); }
    world(f) { if (this.wf !== f) { this.wf = f; const m = this.tr.at(f); this.par ? mul(this.par.world(f), m, this.w) : this.w.set(m); } return this.w; }
    live(f) { return f >= this.ip && f < this.op && this.L && this.L.length > 0; }
    draw(c, f, m, a) {
      if (!this.live(f) || (a *= this.tr.o.at(f) / 100) < SMALL) return; const w = mul(m, this.world(f), this.q);
      if (this.tt) { // видно только там, где есть (или нет) слой-трафарет
        const B = none(), M = none(), k = this.mask, inv = this.tt === 2 || this.tt === 4; this.inner(f, w, B); if (k) k.box(f, m, M); if (!inv) meet(B, M); if (!(B[2] > B[0])) return;
        return apart(c, B, a, this.bm, (s, at) => { this.body(s, f, at(w), 1); apart(s, [0, 0, s.canvas.width, s.canvas.height], 1, inv ? 'destination-out' : 'destination-in', (z, to) => k && k.draw(z, f, to(at(m)), 1)); });
      }
      if (this.bm !== 'source-over') { const B = none(); this.inner(f, w, B); return apart(c, B, a, this.bm, (s, at) => this.body(s, f, at(w), 1)); }
      this.body(c, f, w, a);
    }
    body(c, f, w, a) {
      if (!this.size) return list(c, this.L, f, w, a);
      c.save(); c.setTransform(w[0], w[1], w[2], w[3], w[4], w[5]); c.beginPath(); LP = null; c.rect(0, 0, this.size[0], this.size[1]); c.clip(); list(c, this.L, (f - this.st) / this.sr, w, a); c.restore();
    }
    inner(f, w, B) { const s = this.size, b = none(); for (const k of this.L) k.box(s ? (f - this.st) / this.sr : f, w, b); if (s) { const q = none(); put(q, [0, 0, s[0], s[1]], w, 0); meet(b, q); } if (b[0] <= b[2]) join(B, b); }
    box(f, m, B) { if (this.live(f) && this.tr.o.at(f) > 0) this.inner(f, mul(m, this.world(f), new F(6)), B); }
  }

  /* ---------- сборка ---------- */
  function group(A, after, tint) { // after — обрезки и слияния из внешних групп: они действуют и на то, что внутри
    const fx = (s, G) => s.ty === 'mm' ? [merged(G, s.mm === 5 || s.mm === 3)] : (s.m === 2 && G.length > 1 ? [merged(G)] : G).map(g => trimmed(g, s)), later = i => A.slice(i + 1).filter(s => !s.hd && (s.ty === 'tm' || s.ty === 'mm')).concat(after), kids = []; let G = [], tr = null, pen = null, key = '';
    A.forEach((s, i) => {
      if (s.hd) return; const t = s.ty;
      if (t === 'tr') tr = new Move(s); else if (t === 'sh' || t === 'el' || t === 'rc') G.push(leaf(s)); else if (t === 'tm' || t === 'mm') { if (G.length) G = fx(s, G); }
      else if (t === 'gr') { const g = group(s.it || [], later(i), tint); if (g.node) kids.push(g.node); G.push(...g.G); }
      else if ((t === 'fl' || t === 'st' || t === 'gf' || t === 'gs') && G.length) { const L = later(i), k = G.length + '|' + L.length; if (!pen || key !== k) { pen = new Pen(L.reduce((q, e) => fx(e, q), G.slice())); key = k; } kids.push(new Draw(pen, new Ink(s, tint))); }
      if (t === 'tm' || t === 'mm') pen = null;
    });
    return { node: kids.length ? new Group(kids.reverse(), tr) : null, G: tr ? G.map(g => moved(g, tr)) : G };
  }
  function scene(J, LL, tint, only) { // слои снизу вверх; трафареты живут внутри того слоя, который они обрезают
    const by = {}, R = LL.map(l => { const o = new Layer(l); if (l.ind !== undefined) by[l.ind] = o; return o; }), out = [];
    LL.forEach((l, i) => {
      const o = R[i]; if (l.parent !== undefined) o.par = by[l.parent] || null; if (l.tt) o.mask = R[i - 1] || null; if (l.hd || (only && !only(l))) return;
      const e = (l.ef || []).find(e => e.ty === 20 && e.en !== 0), v = (n, d) => { const x = e.ef[n]; return x && x.v ? x.v.k : d; }, T = e ? [vec(v(0, [0, 0, 0])), vec(v(1, [1, 1, 1])), clamp(one(v(2, 100)) / 100, 0, 1)] : tint;
      if (l.ty === 0) { const a = (J.assets || []).find(a => a.id === l.refId); if (a && a.layers) { o.L = scene(J, a.layers, T); o.size = [l.w || a.w || J.w, l.h || a.h || J.h]; } }
      else if (l.ty === 4) { const g = group(l.shapes || [], [], T).node; o.L = g ? g.L : []; }
    });
    LL.forEach((l, i) => { if (!l.td && R[i].L) out.unshift(R[i]); }); return out;
  }
  const ID = [1, 0, 0, 1, 0, 0];
  class Anim { // один подарок
    constructor(J) {
      const g = J.layers.find(l => l.nm === 'Gift' && l.ty === 0), a = g && (J.assets || []).find(a => a.id === g.refId); this.ip = J.ip; this.len = Math.max(1, J.op - J.ip); this.fr = J.fr || 60; this.w = J.w || 512; this.h = J.h || 512;
      this.nft = !!a; this.L = a ? scene(J, a.layers) : scene(J, J.layers); this.J = a ? { assets: J.assets, layers: J.layers.filter(l => l !== g), w: this.w, h: this.h } : null; this.back = null; this.fade = !!JSON.stringify(J.layers.concat(...(J.assets || []).map(a => a.layers || []))).match(/"bm":[1-9]/);
    }
    // кадр f в квадрат: m — матрица, в которой сторона файла 512 единиц
    paint(c, f, m, a) {
      const B = none(); put(B, [0, 0, this.w, this.h], m, 0); LP = null;
      if (a < 0.996 || this.fade) return apart(c, B, a, null, (s, at) => { s.save(); this.shot(s, f, at(m)); s.restore(); }); c.save(); this.shot(c, f, m); c.restore();
    }
    shot(c, f, m) { c.setTransform(m[0], m[1], m[2], m[3], m[4], m[5]); c.beginPath(); c.rect(0, 0, this.w, this.h); c.clip(); list(c, this.L, f, m, 1); LP = null; }
    icon(color, px) { // значок узора: силуэт из файла, перекрашенный
      const I = this.ic = this.ic || { m: new Map() }, key = color + px; if (I.m.has(key)) return I.m.get(key); if (!I.L) { const A = this.J.assets || [], p = this.J.layers.find(l => l.nm === 'Pattern'), q = p && A.find(a => a.id === p.refId), i = q && q.layers.find(l => l.refId), z = i && A.find(a => a.id === i.refId); I.L = z ? scene(this.J, z.layers) : []; }
      if (!I.L.length) return null; const v = document.createElement('canvas'), x = v.getContext('2d'), n = v.width = v.height = Math.max(4, Math.ceil(px)); list(x, I.L, 0, [n / 512, 0, 0, n / 512, 0, 0], 1); LP = null; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, n, n); if (I.m.size > 40) I.m.clear(); I.m.set(key, v); return v;
    }
    ground(c, m) { if (!this.back) this.back = scene(this.J, this.J.layers); c.save(); list(c, this.back, 0, m, 1); c.restore(); LP = null; } // фон и узор NFT, неподвижны
  }

  /* Свои подарки студии (мамонты): рисуются кодом, файлов нет. Снаружи ведут себя как обычный NFT из файла */
  const MINE = new Map((window.MAMMOTH ? MAMMOTH.gifts : []).map(g => [g.id, g]));
  class Own {
    constructor(g) { this.g = g; this.ip = 0; this.fr = 60; this.len = MAMMOTH.LOOP * 60; this.w = this.h = 512; this.nft = true; }
    paint(c, f, m, a) { const go = (s, q) => { s.save(); s.setTransform(q[0], q[1], q[2], q[3], q[4], q[5]); s.globalAlpha = 1; s.translate(256, 268); s.scale(2.95, 2.95); MAMMOTH.draw(s, { skin: this.g.own, t: f / 60 }); s.restore(); }; if (a < 0.996) { const B = none(); put(B, [-20, -40, 532, 540], m, 0); return apart(c, B, a, null, (s, at) => go(s, at(m))); } go(c, m); }
    icon(color, px) { return MAMMOTH.icon(MAMMOTH.SKINS[this.g.own].sym, color, px); }
    ground(c, m) { c.save(); c.setTransform(m[0], m[1], m[2], m[3], m[4], m[5]); MAMMOTH.ground(c, this.g.own); c.restore(); }
  }

  /* ---------- window.GIFTS ---------- */
  const G = window.GIFTS = { list: [], lite: false, source: 'none', onload: null, exact: false }, BY = new Map(), DATA = new Map(), PICS = new Map(), KEEP = new Set(), KEY = 'cs.nft', CALM = matchMedia('(prefers-reduced-motion: reduce)');
  const good = r => !!r && /^[a-z0-9-]{1,80}$/.test(r.id) && (r.kind === 'star' || r.kind === 'nft'), note = r => { if (good(r) && !BY.has(r.id)) BY.set(r.id, r); }, say = () => { if (G.onload) G.onload(); };
  const mem = () => { try { const L = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(L) ? L.filter(good) : []; } catch (e) { return []; } };
  const get = async (u, n) => { try { const r = await fetch(u); if (r.ok) return await r.json(); return null; } catch (e) { if (!n) return null; await new Promise(q => setTimeout(q, 900)); return get(u, n - 1); } };
  G.ready = Promise.all([get('gifts/list.json', 1), window.MAMMOTH && MAMMOTH.ready]).then(([L]) => { L = Array.isArray(L) ? L.filter(good) : []; if (L.length) G.source = 'file'; const own = L.length ? mem().filter(r => !L.some(q => q.id === r.id)) : []; G.list = own.filter(r => !MINE.has(r.id)).concat(MINE.size && MAMMOTH.ok ? [...MINE.values()] : [], L); G.list.forEach(note); marks(L); return G.list; });
  // без полного доступа часть NFT под замком: сервер помечает их в списке (lock). NFT, добавленные по ссылке раньше, тогда тоже ждут
  function marks(L) { G.lite = L.some(g => g.lock); const by = new Map(L.map(g => [g.id, !!g.lock])); G.list.concat([...BY.values()]).forEach(g => { if (g.kind === 'nft' && !MINE.has(g.id) && (by.get(g.id) ?? G.lite)) g.lock = 1; else delete g.lock; }); }
  G.relock = async want => { await G.ready; if (G.lite === !!want || G.asking) return; G.asking = true; const L = await get('gifts/list.json', 1); G.asking = false; if (!Array.isArray(L)) return; marks(L.filter(good)); DATA.forEach((d, id) => { if (d.bad) DATA.delete(id); }); say(); window.CATALOG?.fresh?.(); }; // доступ открыли или он кончился, пока студия открыта
  G.shut = id => !!(BY.get(id) || {}).lock; G.open = () => G.lite ? G.list.filter(g => !g.lock) : G.list;
  // наборы NFT: по названию подарка или по фону. GIFTS.SETS — список, GIFTS.set('ny') — подарки набора
  G.SETS = [{ id: 'new', name: 'Новые', f: 1 }, ...(MINE.size ? [{ id: 'mammoth', name: 'Мамонты', n: /^Cove Mammoth$/ }] : []), { id: 'ny', name: 'Новый год', n: /^(Candy Cane|Ginger Cookie|Holiday Drink|Jingle Bells|Santa Hat|Sleigh Bell|Snow Globe|Snow Mittens|Spiced Wine|Winter Wreath|Xmas Stocking|Party Sparkler)$/ }, { id: 'black', name: 'Чёрные', b: /^Black$/ }, { id: 'onyx', name: 'Оникс', b: /^Onyx Black$/ },
    { id: 'gold', name: 'Золотые', b: /^(Pure Gold|Satin Gold|Mustard|Amber|Old Gold)$/ }, { id: 'pink', name: 'Розовые', b: /^(Raspberry|Rosewood|Fandango|Hot Pink|Mystic Pearl|Burgundy|Strawberry|Pastel Pink|Carmine)$/ }, { id: 'red', name: 'Красные', b: /^(Fire Engine|Tomato|Coral Red|Persimmon|Orange|Carrot Juice)$/ },
    { id: 'violet', name: 'Фиолетовые', b: /^(Electric Purple|Purple|Grape|Lavender|Dark Lilac|English Violet|Cyberpunk|Electric Indigo|Indigo Dye)$/ }, { id: 'ice', name: 'Ледяные', b: /^(Sky Blue|Silver Blue|Pacific Cyan|Aquamarine|Turquoise|Azure Blue|French Blue|Celtic Blue|Cobalt Blue|Neon Blue|Marine Blue|Navy Blue|Pacific Green|Moonstone)$/ },
    { id: 'green', name: 'Зелёные', b: /^(Malachite|Shamrock Green|Mint Green|Pine Green|Emerald|Pistachio|Khaki Green|Gunship Green|Light Olive|Lemongrass|Tactical Pine|Hunter Green|Camo Green|Jade Green|Ranger Green|Rifle Green)$/ }];
  G.inSet = (g, id) => { const q = G.SETS.find(x => x.id === id); return !!(q && g && g.kind === 'nft' && ((q.n && q.n.test(g.name)) || (q.b && q.b.test(g.backdrop || '')) || (id === 'ny' && g.ny) || (q.f && g.fresh))); };
  G.set = id => G.list.filter(g => G.inSet(g, id));
  G.get = id => BY.get(id) || null;
  G.url = id => MINE.has(id) ? MAMMOTH.url(id) : 'gifts/' + id + '.webp';
  G.has = id => !!(DATA.get(id) || {}).a;
  G.dur = id => { const a = (DATA.get(id) || {}).a; return a ? a.len / a.fr : 3; };
  // анимация лежит своим файлом или, если в списке есть pk, сжатой в пачке по пять: у страницы предел на число файлов
  const PACK = new Map(), file = async id => {
    const k = (BY.get(id) || {}).pk; if (!/^pack-\d{1,4}$/.test(k || '') || typeof DecompressionStream === 'undefined') return get('gifts/' + id + '.json', 1);
    if (!PACK.has(k)) { if (PACK.size > 5) PACK.delete(PACK.keys().next().value); PACK.set(k, get('gifts/' + k + '.json', 1)); } const J = await PACK.get(k); if (!J || !J[id]) { PACK.delete(k); return null; }
    const u = Uint8Array.from(atob(J[id]), c => c.charCodeAt(0)); return JSON.parse(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
  };
  G.load = id => {
    if (!/^[a-z0-9-]{1,80}$/.test(id)) return Promise.resolve(false); let d = DATA.get(id) || { a: null, p: null }; DATA.delete(id); DATA.set(id, d); if (d.a || d.p) return d.p || Promise.resolve(true);
    for (const [k, q] of DATA) { if (DATA.size <= 36) break; if (q.a && !KEEP.has(k)) DATA.delete(k); } // держим в памяти не больше трёх с половиной десятков, подарки открытого ролика не выбрасываем
    if (MINE.has(id)) { d.a = new Own(MINE.get(id)); return d.p = MAMMOTH.ready; } if (G.shut(id)) { d.bad = Date.now(); return Promise.resolve(false); }
    return d.p = file(id).then(J => { d.a = new Anim(J); d.p = null; say(); return true; }).catch(() => { d.p = null; d.bad = Date.now(); return false; });
  };
  G.media = id => { // картинка: для аватарок, миниатюр и пока анимация ещё едет
    let m = PICS.get(id); if (!/^[a-z0-9-]{1,80}$/.test(id)) return null; if (m && !(Date.now() - m.bad > 8000)) return m; const el = new Image(); PICS.set(id, m = { el, w: 0, h: 0, url: G.url(id), ready: false, key: 'gift:' + id, gift: true, kind: 'img', get name() { return (BY.get(id) || {}).name || 'Подарок'; }, get star() { return (BY.get(id) || {}).kind === 'star'; } });
    m.p = new Promise(q => { el.onload = () => { m.w = el.naturalWidth; m.h = el.naturalHeight; m.ready = true; q(true); say(); }; el.onerror = () => { m.bad = Date.now(); q(false); }; }); el.src = m.url; return m;
  };
  const refs = P => [...new Set([...JSON.stringify(P || {}).matchAll(/"gift":"([a-z0-9-]+)"|[",]gift:([a-z0-9-]+)(?=[",])/g)].map(m => m[1] || m[2]))];
  G.need = async P => { if (window.MAMMOTH) await MAMMOTH.ready; // всё, что нужно ролику: анимации и картинки. false — что-то не загрузилось, вместо анимации будет картинка
    for (const it of (P && P.items) || []) if (it.gift && it.g) note(Object.assign({}, it.g)); const L = refs(P); KEEP.clear(); L.forEach(id => KEEP.add(id));
    const ok = await Promise.all(L.map(async id => { const m = G.media(id), [a] = await Promise.all([G.load(id), m && m.p]); return a; })); return ok.every(Boolean);
  };

  /* кадр подарка в любой холст: середина (cx, cy), сторона size, время в секундах. opt.once — один раз и замирает, opt.fast — для показа на экране: 30 кадров в секунду и готовая картинка кадра; GIFTS.exact = true (запись) это выключает */
  const SPR = new Map();
  G.draw = (c, id, cx, cy, size, t, opt) => {
    const d = DATA.get(id), a = d && d.a, o = opt || {}, q = c.getTransform(), al = c.globalAlpha; if (!(size > 0) || al <= 0) return !!a; if (!a) { if (!d || (!d.p && !(Date.now() - d.bad < 8000))) G.load(id); poster(c, id, cx, cy, size); return false; }
    let f = Math.max(0, +t || 0) * a.fr; f = o.once ? Math.min(f, a.len - 1) : f % a.len; const fast = o.fast && !G.exact, soft = !!(BY.get(id) || {}).soft; if (fast) f = Math.floor(f / 2) * 2;
    const k = size / a.w, m = mul([q.a, q.b, q.c, q.d, q.e, q.f], [k, 0, 0, k, cx - size / 2, cy - size / 2], new F(6)); c.save(); c.shadowColor = 'transparent';
    if ((fast || soft) && Math.abs(m[1]) < 1e-6 && Math.abs(m[2]) < 1e-6 && m[0] > 0 && m[3] > 0) {
      const w = Math.max(1, Math.round(m[0] * a.w)), h = Math.max(1, Math.round(m[3] * a.h)), key = id + w; let s = SPR.get(key); if (s) SPR.delete(key); else { if (SPR.size > 7) { const [k, v] = SPR.entries().next().value; SPR.delete(k); s = v; } else s = { x: document.createElement('canvas').getContext('2d') }; s.x.canvas.width = w; s.x.canvas.height = h; s.f = NaN; } SPR.set(key, s);
      if (s.f !== f || s.a !== a) { s.x.setTransform(1, 0, 0, 1, 0, 0); s.x.clearRect(0, 0, w, h); a.paint(s.x, a.ip + f, [w / a.w, 0, 0, h / a.h, 0, 0], 1); if (soft) { const g = s.x.createLinearGradient(0, 0, 0, h * 0.09); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, 'rgba(0,0,0,0.45)'); g.addColorStop(1, '#000'); s.x.save(); s.x.setTransform(1, 0, 0, 1, 0, 0); s.x.globalAlpha = 1; s.x.globalCompositeOperation = 'destination-in'; s.x.fillStyle = g; s.x.fillRect(0, 0, w, h); s.x.restore(); } s.f = f; s.a = a; } c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(s.x.canvas, Math.round(m[4]), Math.round(m[5]));
    } else a.paint(c, a.ip + f, m, al);
    c.restore(); return true;
  };
  function poster(c, id, cx, cy, size) { // пока анимации нет. У NFT картинка вместе с фоном: края растворяем, предмет встаёт на своё место
    const m = G.media(id); if (!m || !m.ready) return; if ((BY.get(id) || {}).kind !== 'nft') return c.drawImage(m.el, cx - size / 2, cy - size / 2, size, size);
    if (!m.soft) { const v = m.soft = document.createElement('canvas'), n = v.width = v.height = 480, x = v.getContext('2d'), g = x.createRadialGradient(n / 2, n / 2, n * 0.3, n / 2, n / 2, n * 0.44); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, n, n); x.globalCompositeOperation = 'source-in'; x.drawImage(m.el, 0, 0, n, n); }
    const w = size / 0.63; c.drawImage(m.soft, cx - w / 2, cy - w / 2, w, w);
  }
  // фон NFT с узором из его файла: квадрат w с серединой (cx, cy); нет файла — картинка целиком
  G.ground = (c, id, cx, cy, w) => { const a = (DATA.get(id) || {}).a, q = c.getTransform(); if (!a || !a.nft) return false; const k = w / a.w; c.save(); a.ground(c, mul([q.a, q.b, q.c, q.d, q.e, q.f], [k, 0, 0, k, cx - w / 2, cy - w / 2], new F(6))); c.restore(); return true; };
  G.sym = (id, color, px) => { const a = (DATA.get(id) || {}).a; return a && a.nft ? a.icon(color, px) : null; }; // значок узора нужного цвета

  /* живые картинки в интерфейсе: один таймер на всех, 30 кадров в секунду, невидимые стоят */
  const LIVE = new Map(); let tick = 0, last = 0, turn = 0;
  const wake = () => { if (!tick && !document.hidden) tick = requestAnimationFrame(beat); }, eye = new IntersectionObserver(E => { E.forEach(e => { const l = LIVE.get(e.target); if (l) l.seen = e.isIntersecting; }); wake(); }, { rootMargin: '40px' });
  document.addEventListener('visibilitychange', wake); CALM.addEventListener('change', () => { LIVE.forEach(l => { l.done = false; }); wake(); });
  function beat(now) {
    tick = 0; if (now - last < 30) return wake(); last = now; const L = [...LIVE.values()].filter(l => l.on && l.seen && !l.done), end = performance.now() + 12; if (!L.length) return;
    for (let i = 0; i < L.length; i++) { const l = L[(turn + i) % L.length]; frame(l, now); if (performance.now() > end) { turn = (turn + i + 1) % L.length; break; } } wake(); // не успели всех за кадр — остальные рисуются в следующем
  }
  function frame(l, now) {
    const c = l.c, W = c.clientWidth, H = c.clientHeight, z = Math.min(2, window.devicePixelRatio || 1), w = Math.max(1, Math.round(W * z)), h = Math.max(1, Math.round(H * z)); if (!c.isConnected && l.was) return void LIVE.delete(c); l.was = c.isConnected; if (!W) return;
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; l.back = null; } const x = l.x, a = (DATA.get(l.id) || {}).a, s = Math.max(w, h), nft = l.bg && (BY.get(l.id) || {}).kind === 'nft';
    if (!a) { const m = G.media(l.id), d = DATA.get(l.id) || {}; if (!d.p && !(Date.now() - d.bad < 8000)) G.load(l.id); if (m && m.ready && l.pic !== m) { l.pic = m; x.clearRect(0, 0, w, h); nft ? x.drawImage(m.el, (w - s) / 2, (h - s) / 2, s, s) : poster(x, l.id, w / 2, h / 2, Math.min(w, h)); } return; }
    if (l.t0 === null) l.t0 = now; let f = (now - l.t0) / 1000 * a.fr; if (CALM.matches) { f = 0; l.done = true; } else if (l.once && f >= a.len - 1) { f = a.len - 1; l.done = true; } f %= a.len;
    x.setTransform(1, 0, 0, 1, 0, 0); if (nft && a.nft) { if (!l.back) { l.back = document.createElement('canvas'); l.back.width = w; l.back.height = h; a.ground(l.back.getContext('2d'), [s / a.w, 0, 0, s / a.h, (w - s) / 2, (h - s) / 2]); } x.drawImage(l.back, 0, 0); } else x.clearRect(0, 0, w, h);
    const g = nft && a.nft ? s * 0.63 : Math.min(w, h); a.paint(x, a.ip + f, [g / a.w, 0, 0, g / a.h, (w - g) / 2, (h - g) / 2], 1);
  }
  G.live = (c, id, opt) => {
    const o = opt || {}, l = { c, x: c.getContext('2d'), id, bg: !!o.bg, once: !!o.once, on: true, seen: false, t0: null, back: null, pic: null, done: false, was: false }; LIVE.set(c, l); eye.unobserve(c); eye.observe(c); G.media(id); G.load(id).then(() => { l.done = false; wake(); }); wake();
    return { play() { l.on = true; if (l.done || l.once) { l.t0 = null; l.done = false; } wake(); }, stop() { l.on = false; }, destroy() { l.on = false; if (LIVE.get(c) === l) { LIVE.delete(c); eye.unobserve(c); } } };
  };

  /* NFT по ссылке или названию с номером */
  G.byLink = async text => {
    await G.ready; let s = String(text || '').trim(); const u = /slug=([\w-]+)/i.exec(s); if (u) s = u[1]; else if (s.includes('/')) s = s.replace(/[?#].*$/, '').replace(/\/+$/, '').replace(/^.*\//, '');
    const m = /([a-z][a-z'’. -]*?)[\s#№-]+(\d{1,7})$/i.exec(s.replace(/\.(lottie\.json|json|webp|tgs|jpg)$/i, '')); if (!m) throw new Error('Не вижу здесь NFT. Пример: t.me/nft/PlushPepe-22');
    const id = m[1].toLowerCase().replace(/[^a-z]/g, '') + '-' + +m[2], r = BY.get(id); if (r) return r; if (!window.COVE_BOT) throw new Error('По ссылке NFT добавляются в студии из бота');
    let q; try { q = await (await fetch('nft?q=' + encodeURIComponent(id))).json(); } catch (e) { throw new Error('Нет связи. Попробуйте ещё раз'); } if (!good(q)) throw new Error((q && q.error) || 'Такого NFT не нашлось');
    BY.set(q.id, q); if (!G.list.some(x => x.id === q.id)) G.list.unshift(q); try { localStorage.setItem(KEY, JSON.stringify([q].concat(mem().filter(x => x.id !== q.id)).slice(0, 60))); } catch (e) { } return q;
  };
  G.item = (id, extra) => { const g = BY.get(id); return g ? Object.assign({ gift: id, g: Object.assign({}, g), art: 'avatar', num: '-', open: '' }, g.kind === 'star' ? { plain: 1, stars: String(g.stars || '') } : {}, extra) : null; };
})();
