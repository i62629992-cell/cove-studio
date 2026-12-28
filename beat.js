/* © 2026 Cove (@covesms). Все права защищены: код и дизайн студии нельзя копировать без разрешения автора. All rights reserved, see LICENSE. */
/* beat.js — авторитм и конструктор спама: window.RHYTHM
   RHYTHM.open() — подарки на удары музыки, RHYTHM.spam() — собрать спам одним окном, RHYTHM.analyze(звук, частота) — удары, темп и место, где музыка становится громче. */
(function () {
  'use strict';
  const MAX = 60, SR = 22050, FR = 200; // слушаем первую минуту; 200 замеров в секунду
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rest = () => new Promise(r => setTimeout(r, 0));

  /* ---------- удары ----------
     Три полосы (низ, середина, верх), в каждой — прирост громкости. По нему темп, потом сетка «сдвиг + номер × шаг», подтянутая к самим ударам. */
  function band(x, type, f, sr) { // фильтр второго порядка
    const w = 2 * Math.PI * f / sr, c = Math.cos(w), al = Math.sin(w) / 1.4142, a0 = 1 + al, k = type === 'low' ? (1 - c) / 2 : (1 + c) / 2;
    const b0 = k / a0, b1 = (type === 'low' ? 1 - c : -(1 + c)) / a0, a1 = -2 * c / a0, a2 = (1 - al) / a0, y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < x.length; i++) { const v = x[i], o = b0 * v + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = o; y[i] = o; }
    return y;
  }
  const power = (x, sr, n) => { const e = new Float32Array(n); for (let i = 0; i < n; i++) { const a = Math.round(i * sr / FR), b = Math.min(x.length, Math.round((i + 1) * sr / FR)); let s = 0; for (let j = a; j < b; j++) s += x[j] * x[j]; e[i] = s / Math.max(1, b - a); } return e; };
  function rise(e, back) { // прирост в логарифме: тихий удар после тишины и громкий поверх громкого видны одинаково
    const n = e.length, o = new Float32Array(n); let top = 0; for (const v of e) if (v > top) top = v; const fl = top * 2e-4 + 1e-9, L = new Float32Array(n); for (let i = 0; i < n; i++) L[i] = Math.log10(fl + (e[i] + (e[i + 1] ?? e[i])) / 2);
    let sum = 0; for (let i = 1; i < n; i++) { let m = L[i - 1]; for (let k = 2; k <= back; k++) if (i - k >= 0 && L[i - k] > m) m = L[i - k]; sum += o[i] = Math.max(0, L[i] - m); }
    const k = n / FR / (sum || 1); for (let i = 0; i < n; i++) o[i] *= k; return o;
  }
  let busy = 0; const easy = async () => { const q = performance.now(); if (q - busy > 60) busy = q; else if (q - busy > 14) { await rest(); busy = performance.now(); } }; // считаем кусками, чтобы экран не замирал
  const at = (o, p) => { const i = Math.floor(p), f = p - i; return i < 0 || i + 1 >= o.length ? 0 : o[i] * (1 - f) + o[i + 1] * f; };
  async function analyze(x, sr, max = MAX) {
    if (x.length > max * sr) x = x.subarray(0, Math.floor(max * sr)); const dur = x.length / sr, n = Math.floor(dur * FR); if (dur < 1.5) return null; // слишком коротко
    const all = power(x, sr, n); let pk = 0; for (const v of all) if (v > pk) pk = v; if (pk < 1e-7) return null; await rest();
    const lo = power(band(band(x, 'low', 160, sr), 'low', 160, sr), sr, n); await rest(); const hi = power(band(x, 'high', 2500, sr), sr, n); await rest(); const mid = power(band(band(x, 'high', 200, sr), 'low', 2200, sr), sr, n); await rest();
    const a = rise(lo, 4), b = rise(mid, 3), c = rise(hi, 3), o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = a[i] + 0.8 * b[i] + 0.7 * c[i];
    const s = new Float32Array(n); let mean = 0; for (let i = 0; i < n; i++) { s[i] = ((o[i - 2] || 0) + 3 * (o[i - 1] || 0) + 4 * o[i] + 3 * (o[i + 1] || 0) + (o[i + 2] || 0)) / 12; mean += s[i]; } mean /= n;
    /* темп: насколько прирост повторяется через шаг, два шага и четыре */
    const ac = lag => { let q = 0; const m = n - lag; if (m < FR) return 0; for (let i = 0; i < m; i++) q += (s[i] - mean) * (s[i + lag] - mean); return q / m; }, top = Math.min(n - FR, Math.ceil(FR * 60 / 70 * 4) + 4), A = new Float32Array(top + 2);
    for (let l = Math.floor(FR / 6); l < A.length; l++) { A[l] = ac(l); await easy(); }
    const peak = p => { let m = -1e9; for (let l = Math.floor(p - 1.5); l <= Math.ceil(p + 1.5); l++) if (l < A.length && A[l] > m) m = A[l]; return m === -1e9 ? 0 : m; };
    let best = [];
    for (let p = FR * 60 / 180; p <= FR * 60 / 70; p += 0.5) { const bpm = 60 * FR / p; best.push([(peak(p) + 0.7 * peak(2 * p) + 0.5 * peak(4 * p) + 0.3 * peak(p / 2)) * Math.exp(-0.5 * (Math.log2(bpm / 125) / 0.7) ** 2), p]); }
    best = best.sort((u, v) => v[0] - u[0]).reduce((L, q) => L.length < 4 && !L.some(z => Math.abs(z[1] - q[1]) < 4) ? [...L, q] : L, []); await rest();
    /* шаг и сдвиг точно: перебираем шаг рядом с найденным и складываем прирост на всех линиях сетки */
    const comb = (p, off) => { let q = 0, k = 0; for (let t = off; t < n; t += p) { q += at(s, t); k++; } return q / Math.max(1, k); };
    let fit = null;
    for (const [w, p0] of best) {
      const st = Math.max(0.004, 0.6 * p0 / n); let g = null; for (let p = p0 * 0.985; p <= p0 * 1.015; p += st) { for (let off = 0; off < p; off += 1) { const q = comb(p, off); if (!g || q > g.q) g = { q, p, off }; } await easy(); }
      const v = g.q * Math.pow(Math.max(1e-6, w / best[0][0]), 0.8); if (!fit || v > fit.v) fit = Object.assign(g, { v }); await rest();
    }
    /* сетка могла встать между ударами: сравниваем, где громче бьёт — на линии или посередине */
    let { p, off } = fit; const am = new Float32Array(n); { const u = e => e.map(Math.sqrt), f = u(all), g = u(lo); for (let i = 3; i < n - 2; i++) am[i] = Math.max(0, Math.max(f[i], f[i + 1]) - Math.min(f[i - 1], f[i - 2], f[i - 3])) + Math.max(0, Math.max(g[i], g[i + 1], g[i + 2]) - Math.min(g[i - 1], g[i - 2], g[i - 3])); }
    const hit = o0 => { let q = 0, k = 0; for (let t = o0; t < n; t += p) { let m = 0; for (let i = Math.max(0, Math.round(t) - 4); i <= Math.min(n - 1, Math.round(t) + 4); i++) if (am[i] > m) m = am[i]; q += m; k++; } return q / Math.max(1, k); }; { const h = (off + p / 2) % p; if (hit(h) > hit(off) * 1.12) off = h; }
    /* подтягиваем сетку к самим ударам: взвешенная прямая через ближайшие всплески. Чёткая полоса важнее размытой: у баса начало вялое */
    const fine = new Float32Array(n); for (const e of [a, b, c]) { let q = 0, k = 0, m = 0; for (let t = off; t < n; t += p) { let v = 0; for (let i = Math.max(0, Math.round(t) - 6); i <= Math.min(n - 1, Math.round(t) + 6); i++) if (e[i] > v) v = e[i]; q += Math.min(v, 12); k++; } for (const v of e) m += v; const z = Math.max(0.05, q / k / (m / n) - 2) ** 2 * (e === a ? 0.15 : 1); for (let i = 1; i < n - 1; i++) fine[i] += z * (e[i - 1] + 2 * e[i] + e[i + 1]) / 4; }
    let last = n; { const w = FR / 2, v = i => { let q = 0; for (let k = i; k < Math.min(n, i + w); k++) q += all[k]; return q / w; }; let m = 0; for (let i = 0; i < n; i += w) m = Math.max(m, v(i)); while (last > w && v(last - w) < m * 3e-3) last -= w; } // хвост тишины в счёт не идёт
    for (let pass = 0; pass < 6; pass++) {
      const w = pass ? 5 : 9, H = []; for (let k = 0; off + k * p < last; k++) { const c0 = off + k * p; let m = 0, mi = 0; for (let i = Math.max(1, Math.ceil(c0 - w)); i <= Math.min(n - 2, c0 + w); i++) { const v = fine[i] * (1 - 0.5 * Math.abs(i - c0) / w); if (v > m) { m = v; mi = i; } } if (m > 0) { const y1 = fine[mi], y0 = fine[mi - 1], y2 = fine[mi + 1], d = y0 - 2 * y1 + y2; H.push([k, mi + (d < 0 ? clamp(0.5 * (y0 - y2) / d, -0.5, 0.5) : 0), y1]); } }
      if (H.length < 4) break; const lim = H.map(q => q[2]).sort((u, v) => u - v)[Math.floor(H.length * 0.7)], far = pass > 2 ? Math.max(1, 2.5 * H.map(([k, t]) => Math.abs(t - off - k * p)).sort((u, v) => u - v)[H.length >> 1]) : 99;
      let S = 0, Sk = 0, St = 0, Skk = 0, Skt = 0; for (const [k, t, y] of H) { if (y < lim * 0.3 || Math.abs(t - off - k * p) > far) continue; const g = Math.min(y, lim); S += g; Sk += g * k; St += g * t; Skk += g * k * k; Skt += g * k * t; }
      const D = S * Skk - Sk * Sk; if (D <= 0) break; const np = (S * Skt - Sk * St) / D, no = (St - np * Sk) / S; if (!(Math.abs(np / p - 1) < 0.02)) break; p = np; off = no;
    }
    while (off - p > -2) off -= p; while (off < -2) off += p; await rest();
    /* живая музыка и склейки: ведём удары по одному, каждый следующий — примерно через шаг. Берём их, только если ровная сетка заметно хуже */
    let T = []; for (let k = 0; off + k * p < last; k++) T.push(off + k * p);
    { const z = e => { let q = 0; for (const v of e) q += v * v; q = Math.sqrt(q / n) || 1; return e.map(v => v / q); }, f = z(fine), g = z(am), S = new Float32Array(n), B = new Int32Array(n).fill(-1), lo2 = Math.round(p * 0.6), hi2 = Math.round(p * 1.6), pen = new Float32Array(hi2 + 1); for (let d = lo2; d <= hi2; d++) pen[d] = 90 * Math.log(d / p) ** 2;
      for (let i = 0; i < last; i++) { let m = 0, mi = -1; for (let d = lo2; d <= hi2 && d <= i; d++) { const v = S[i - d] - pen[d]; if (v > m) { m = v; mi = i - d; } } S[i] = m + f[i] + g[i]; B[i] = mi; if (i % 200 === 0) await easy(); }
      let e = last - 1; for (let i = Math.max(0, last - hi2); i < last; i++) if (S[i] > S[e]) e = i; const L = []; for (; e >= 0; e = B[e]) L.unshift(e);
      const near = (t, w) => { let m = 0, mi = t; for (let i = Math.max(0, Math.round(t) - w); i <= Math.min(n - 1, Math.round(t) + w); i++) if (fine[i] > m) { m = fine[i]; mi = i; } return [m, mi]; }, top = L.map(t => near(t, 3)[0]).sort((u, v) => u - v)[L.length >> 1] || 0, sum = L => { let q = 0; for (const t of L) q += Math.min(near(t, 2)[0], top); return q; };
      if (L.length > 6 && sum(L) > 1.25 * Math.max(...[0, 0.25, 0.5, 0.75].map(q => sum(T.map(t => t + q * p))))) { T = L.map(t => near(t, 3)[1]); while (T[0] - p > -1) T.unshift(T[0] - p); } }
    const step = p / FR, first = off / FR + 0.0035; // прирост виден чуть раньше самого удара
    /* сила удара и громкость после него */
    const beats = [], db = e => 10 * Math.log10(e + 1e-9), avg = (e, i, j) => { let q = 0; i = clamp(Math.round(i), 0, n); j = clamp(Math.round(j), 0, n); for (let k = i; k < j; k++) q += e[k]; return j > i ? q / (j - i) : 0; };
    let big = 0; for (let k = 0; k < T.length && T[k] / FR < dur - 0.05; k++) { const c0 = T[k], t = Math.max(0, c0 / FR + 0.0035); let m = 0; for (let i = Math.max(0, Math.ceil(c0 - 7)); i <= Math.min(n - 1, c0 + 7); i++) if (o[i] > m) m = o[i]; beats.push({ t, k: m, v: db(avg(all, c0 - 2, c0 + p - 2)), lo: db(avg(lo, c0 - 2, c0 + p - 2)) }); }
    const ks = beats.map(q => q.k).sort((u, v) => u - v); big = ks[Math.floor(ks.length * 0.9)] || 1; beats.forEach(q => q.k = clamp(q.k / big, 0, 1));
    return { dur, bpm: 60 / step, first, step, beats, drop: drop(beats, step), all, sure: fit.q / (mean || 1) };
  }
  /* где музыка становится громче: до удара тихо, после — заметно громче и надолго */
  function drop(B, step) {
    const w = Math.max(4, Math.round(3.2 / step)), top = Math.max(...B.map(q => q.v)), mean = (i, j, f) => { let s = 0, c = 0; for (let k = Math.max(0, i); k < Math.min(B.length, j); k++) { s += f(B[k]); c++; } return c ? s / c : -90; }; let best = null;
    for (let i = 2; i < B.length - 3; i++) {
      if (B[i].t < 1) continue; const d = mean(i, i + w, q => q.v) - mean(i - w, i, q => q.v), l = clamp(mean(i, i + w, q => q.lo) - mean(i - w, i, q => q.lo), -6, 20), edge = B[i].v - B[i - 1].v, hold = mean(i, i + w, q => q.v) - top;
      const sc = d + 0.35 * l + 0.4 * clamp(edge, -6, 12) + 1.5 * B[i].k + Math.min(0, hold + 6); if (d > 2.5 && (!best || sc > best.sc)) best = { sc, i, d };
    }
    return best && best.sc > 5 ? { t: B[best.i].t, i: best.i, db: best.d } : null;
  }

  /* ---------- звук из файла ---------- */
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext, decode1 = buf => { let c; try { c = new OAC(1, 1, SR); } catch (e) { c = new OAC(1, 1, 44100); } return c.decodeAudioData(buf); };
  /* запасной путь: браузер не открыл видео целиком — достаём из mp4/mov сами кадры AAC и отдаём их как обычный звуковой файл */
  function aac(buf) {
    const V = new DataView(buf), U = new Uint8Array(buf), id = p => String.fromCharCode(U[p], U[p + 1], U[p + 2], U[p + 3]), kids = (a, b) => { const L = []; for (let p = a; p + 8 <= b;) { let n = V.getUint32(p), h = 8; if (n === 1) { n = V.getUint32(p + 8) * 4294967296 + V.getUint32(p + 12); h = 16; } if (!n) n = b - p; if (n < h) break; L.push({ t: id(p + 4), a: p + h, b: Math.min(b, p + n) }); p += n; } return L; };
    const go = (x, path) => { for (const t of path.split('/')) { x = x && kids(x.a, x.b).find(k => k.t === t); } return x; }, moov = kids(0, buf.byteLength).find(k => k.t === 'moov'); if (!moov) return null;
    for (const tr of kids(moov.a, moov.b).filter(k => k.t === 'trak')) {
      const h = go(tr, 'mdia/hdlr'); if (!h || id(h.a + 8) !== 'soun') continue; const st = go(tr, 'mdia/minf/stbl'), md = go(tr, 'mdia/mdhd'), sd = go(st, 'stsd'), sz = go(st, 'stsz'), sc = go(st, 'stsc'), co = go(st, 'stco') || go(st, 'co64'); if (!sd || !sz || !sc || !co) return null;
      let e = -1; for (let p = sd.a; p < sd.b - 4; p++) if (id(p) === 'esds') { e = p + 8; break; } if (e < 0) return null; const len = p => { let n = 0, b; do { b = U[p++]; n = n << 7 | b & 127; } while (b & 128); return [n, p]; };
      let q = len(e + 1)[1] + 3, cfg = 0; if (U[e] !== 3) return null; if (U[q] === 4) q = len(q + 1)[1] + 13; if (U[q] === 5) { q = len(q + 1)[1]; cfg = U[q] << 8 | U[q + 1]; } if (!cfg) return null;
      const obj = Math.min(4, cfg >> 11), fi = cfg >> 7 & 15, ch = cfg >> 3 & 15, rate = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000][fi]; if (!rate) return null;
      const el = go(tr, 'edts/elst'), v1 = el && U[el.a], skip = el && V.getUint32(el.a + 4) ? Math.max(0, v1 ? V.getInt32(el.a + 20) : V.getInt32(el.a + 12)) / (V.getUint32(md.a + (U[md.a] ? 20 : 12)) || rate) : 0;
      const one = V.getUint32(sz.a + 4), N = Math.min(V.getUint32(sz.a + 8), Math.ceil((MAX + 2) * rate / 1024)), size = i => one || V.getUint32(sz.a + 12 + i * 4), wide = co.t !== 'stco' && !!go(st, 'co64'), pos = i => wide ? V.getUint32(co.a + 8 + i * 8) * 4294967296 + V.getUint32(co.a + 12 + i * 8) : V.getUint32(co.a + 8 + i * 4), runs = V.getUint32(sc.a + 4), run = i => [V.getUint32(sc.a + 8 + i * 12), V.getUint32(sc.a + 12 + i * 12)];
      const out = []; let i = 0; for (let r = 0; r < runs && i < N; r++) { const [from, per] = run(r), to = r + 1 < runs ? run(r + 1)[0] : V.getUint32(co.a + 4) + 1; for (let c = from; c < to && i < N; c++) { let p = pos(c - 1); for (let k = 0; k < per && i < N; k++, i++) { const n = size(i), f = n + 7; out.push(new Uint8Array([255, 241, (obj - 1) << 6 | fi << 2 | ch >> 2, (ch & 3) << 6 | f >> 11, f >> 3 & 255, (f & 7) << 5 | 31, 252]), U.subarray(p, p + n)); p += n; } } }
      return { blob: new Blob(out), skip };
    }
    return null;
  }
  const mono = (b, skip = 0) => { const a = Math.round(skip * b.sampleRate), n = Math.min(b.length - a, Math.floor(MAX * b.sampleRate)), x = new Float32Array(Math.max(0, n)), c = b.numberOfChannels; for (let k = 0; k < c; k++) { const d = b.getChannelData(k); for (let i = 0; i < n; i++) x[i] += d[i + a] / c; } return { x, sr: b.sampleRate }; };
  async function sound(blob) { // файл → { x, sr } или понятная ошибка
    if (!OAC) throw new Error('Этот браузер не умеет разбирать звук. Откройте студию в Safari или Chrome.');
    try { const b = await decode1(await blob.arrayBuffer()); if (b && b.length) return mono(b); } catch (e) { }
    try { const q = aac(await blob.arrayBuffer()); if (q) return mono(await decode1(await q.blob.arrayBuffer()), q.skip); } catch (e) { }
    throw new Error('Не получилось прочитать звук. Возможно, в файле его нет. Попробуйте mp3 или другое видео.');
  }
  async function hear(blob) { const s = await sound(blob), a = await analyze(s.x, s.sr); if (!a) throw new Error('В этом файле слишком мало звука: нужна музыка хотя бы на пару секунд.'); return Object.assign(s, { a }); }

  /* ---------- подарки: наборы ---------- */
  const A = () => window.APP, G = () => window.GIFTS, $ = id => document.getElementById(id), BEARS = { id: 'bear', name: 'Мишки' }, sets = () => [BEARS, ...(G().SETS || [])], inSet = id => (id === 'bear' ? G().list.filter(g => g.name === 'Toy Bear') : G().set(id)).filter(g => !g.lock), first = id => inSet(id).length ? id : (sets().find(q => inSet(q.id).length) || BEARS).id;
  function choose(id, n, seed = 1) { // разные подряд: одинаковые названия не стоят рядом, пока есть из чего выбрать
    let h = seed * 7919 + 13; const rnd = () => (h = h * 16807 % 2147483647) / 2147483647, L = inSet(id).map(g => [rnd(), g]).sort((a, b) => a[0] - b[0]).map(q => q[1]), out = []; if (!L.length) return out; let pool = L.slice();
    while (out.length < n) { if (!pool.length) pool = L.slice(); const seen = out.slice(-6).map(g => g.name); let i = pool.findIndex(g => !seen.includes(g.name)); if (i < 0) i = pool.findIndex(g => g !== out[out.length - 1]); out.push(pool.splice(Math.max(0, i), 1)[0]); }
    return out.map(g => g.id);
  }
  const SVG = d => `<svg viewBox="0 0 24 24">${d}</svg>`, PLAY = SVG('<path d="M7.5 4.8v14.4L19.5 12z" fill="currentColor"/>'), PAUSE = SVG('<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/>'), CROSS = SVG('<path d="m6 6 12 12M18 6 6 18"/>'), MIX = SVG('<path d="M4 7h3.5c5 0 5.5 10 10.5 10H20M4 17h3.5c1.6 0 2.7-1 3.6-2.4M14 9.2C15 7.9 16.2 7 18 7h2M17.5 4.5 20 7l-2.5 2.5M17.5 14.5 20 17l-2.5 2.5"/>');
  const step = (k, v, lab, dis) => `<div class="rh-st" role="group" aria-label="${lab}"><button type="button" data-r="${k}:-1" aria-label="Меньше">−</button><b data-v="${k}">${v}</b><button type="button" data-r="${k}:1" aria-label="Больше">+</button></div>`;
  const setTiles = cur => `<div class="rh-sets strip">${sets().map(q => { const L = choose(q.id, 3, 3); return L.length ? `<button type="button" data-r="set:${q.id}" class="${q.id === cur ? 'on' : ''}" aria-pressed="${q.id === cur}"><i>${L.map(id => `<img src="${G().url(id)}" alt="" loading="lazy">`).join('')}</i>${q.name}</button>` : ''; }).join('')}</div>`;
  const clk = s => { s = Math.max(0, Math.round(s * 10) / 10 + 1e-6); return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0') + ',' + Math.floor(s * 10 % 10); }, word = n => A().plural(n, 'подарок', 'подарка', 'подарков');
  let input = null; function file(cb) { // свой выбор файла: телефон не всегда говорит, что это за тип
    if (!input) { input = document.createElement('input'); input.type = 'file'; input.hidden = true; input.id = 'rhFile'; input.accept = 'audio/*,video/*,.mp3,.m4a,.wav,.mp4,.mov'; document.body.append(input); }
    input.value = ''; input.onchange = () => { let f = input.files[0]; if (!f) return; if (!/^(audio|video)\//.test(f.type)) { const e = (/\.(\w+)$/.exec(f.name) || [])[1] || '', t = { mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', wav: 'audio/wav', mp4: 'video/mp4', mov: 'video/quicktime' }[e.toLowerCase()]; if (!t) { A().toast('Нужен звук или видео'); return; } f = new File([f], f.name, { type: t }); } cb(f); }; input.click();
  }

  /* ---------- авторитм: окно ---------- */
  let S = null, run = 0; // S — открытое окно, run — номер разбора: старый ответ не перебивает новый
  const LEAD = '<h2>Подарки в такт</h2>', isDlg = () => S && $('dlg').open && document.querySelector('.rh');
  const isGift = i => i.kind === 'nft', view = 6; // секунд звука на экране
  function open() {
    if (!A()) return; A().stop(); halt(); S = { peak: 0, shift: 0, mode: 'each', from: 'start', add: 0, set: first('bear'), seed: 1, v: 0, snd: false }; const L = sources(); L.length ? take(L[0]) : start();
  }
  function sources() { // что уже есть в ролике
    const P = A().P, m = P.music, f = m && !m.preset && A().beat.media(m.id), o = P.over && A().beat.media(P.over.id), L = [];
    if (f) L.push({ k: 'music', name: f.name, m: f, off: +m.off || 0 }); if (o && o.kind === 'video') L.push({ k: 'over', name: o.name, m: o, off: 0 });
    if (m && m.preset && window.MUSIC) L.push({ k: 'preset', name: (window.MUSIC.presets.find(x => x.id === m.preset) || {}).name || 'Музыка студии', id: m.preset, off: +m.off || 0 }); return L;
  }
  const box = h => A().dlg(`<div class="rh">${LEAD}${h}</div>`), esc = s => A().esc(s);
  function start(err) {
    halt(); S.a = null; const L = sources();
    box(`<p>${err ? esc(err) : 'Выберите музыку. Студия найдёт в ней удары, и подарки появятся точно на них.'}</p><div class="row"><button type="button" class="btn pri" data-r="file">Выбрать звук или видео</button></div><p class="hint">Подойдут mp3, m4a, wav и видео mp4, mov. Берём первую минуту.</p>
    ${L.length ? `<label class="f">Уже есть в ролике</label><div class="ml rh-ml">${L.map((x, i) => `<button type="button" data-r="have:${i}">${A().ico(x.k === 'over' ? 'film' : 'music')}<span>${esc(x.name)}</span></button>`).join('')}</div>` : ''}`);
  }
  async function take(x) { // x: файл с телефона или звук, который уже в ролике
    const my = ++run; halt(); S.src = x; S.a = null; box(`<div class="rh-wait"><i></i><p>Слушаем музыку…</p></div>`);
    try {
      let r; if (x.k === 'preset') { const b = await window.MUSIC.renderOffline(x.id, 0, 40, 44100), m = mono(b); r = Object.assign(m, { a: await analyze(m.x, m.sr) }); if (!r.a) throw new Error('В этой музыке не нашлось ударов.'); }
      else r = await hear(x.file || await (await fetch(x.m.url)).blob());
      if (my !== run || !isDlg()) return; const P = A().P, a = r.a, top = Math.max(...a.beats.map(b => b.v));
      Object.assign(S, { a, pcm: r.x, sr: r.sr, off: x.off || 0, len: a.dur - (x.off || 0), B: a.beats.filter(b => b.v > top - 35), peak: 0, exKey: '', snd: x.file ? false : !(P.silent ?? A().LS.get('cs.silent')), shift: 0, from: 'start' });
      S.drop = a.drop && a.drop.t - S.off > 0.3 ? a.drop.t - S.off : null; if (S.B.length < 2) throw new Error('В этой музыке не слышно ударов. Попробуйте другую.');
      if (!P.items.some(isGift)) S.add = 6; main();
    } catch (e) { if (my === run && isDlg()) start(e.message || 'Не получилось прочитать звук.'); }
  }
  /* где встанут подарки: B — удары во времени ролика, half — между ударами для «Всё быстрее» */
  function hits(from, n, more = 0) {
    const B = S.B.map(b => b.t - S.off + S.shift).filter(t => t > -0.02).map(t => Math.max(0, t)), i = B.findIndex(t => t >= from - 0.004), R = [], fine = S.a.step / 2 >= 0.14; if (i < 0) return R;
    for (let h = i * 2; R.length < n + more;) { const k = h >> 1; if (k >= B.length || (h & 1 && k + 1 >= B.length)) break; R.push(h & 1 ? (B[k] + B[k + 1]) / 2 : B[k]); const q = R.length / n; h += S.mode === 'each' ? 2 : S.mode === 'two' ? 4 : q <= 0.34 ? 4 : q <= 0.67 || !fine ? 2 : 1; }
    return R;
  }
  function extra() { // добавленные подарки: как в готовых сценариях, от того же человека, что и остальные
    const key = [S.set, S.add, S.seed].join(); if (S.exKey === key) return S.ex; const P = A().P, last = P.items.filter(isGift).pop(), who = last ? last.who : A().hero().id; S.exKey = key;
    return S.ex = choose(S.set, S.add, S.seed).map(id => Object.assign({ id: A().uid(), kind: 'nft', who, gap: 0, act: 0, hold: 0 }, G().item(id), { design: '', label: '' }, last && last.who === A().me().id ? {} : { pass: true }));
  }
  function lay() {
    const P = A().P, C = window.CHAT, src = P.items.slice(), g = src.reduce((a, x, i) => isGift(x) ? i : a, -1); src.splice(g < 0 ? src.length : g + 1, 0, ...extra());
    const Q = Object.assign({}, P, { items: [] }), me = A().me().id, end = () => { const L = C.plan(Object.assign({}, Q, { items: [...Q.items, { id: '_', kind: 'text', who: me, text: '', gap: 0, act: 0 }] })).list; return L[L.length - 1].start; };
    const N = src.filter(isGift).length, T = [], put = []; let H = null, k = 0, cur = null, ready = null, late = 0;
    src.forEach((x, i) => {
      if (isGift(x)) {
        const c = Object.assign({}, x), nx = src.slice(i + 1).find(y => y.kind !== 'date'); if (c.holdSync) delete c.hold; if (nx && isGift(nx)) c.hold = 0; c.gap = 0; c.late = true; if (cur === null) cur = end(); const act = C.plan(Object.assign({}, Q, { items: [c] })).list[0].act;
        if (!H) { ready = cur; const from = S.from === 'start' ? 0 : (S.from === 'drop' ? S.drop : S.from) - S.a.step * 0.3; H = hits(Math.max(cur + act, from), N, 40); S.pause = H.length ? H[0] - Math.max(0, cur) : 0; }
        while (k < H.length && H[k] < cur + act - 0.004) k++;
        const fit = k < H.length; if (fit || put.length) { const t = fit ? H[k++] : Math.max(cur + act, late + S.a.step); late = t; T.push(t); c.gap = t - act - cur; Q.items.push(c); if (fit) put.push({ t, id: x.gift, it: x }); // музыка кончилась — остальные идут следом в том же темпе
          cur = nx && isGift(nx) && !c.win ? t : null; return; }
      }
      if (x.kind !== 'date') T.push(null); Q.items.push(x); cur = null;
    });
    let cap = N; const from = put.length ? put[0].t : 0; if (put.length === N) while (cap < 40 && hits(from, cap + 1).length > cap) cap++;
    return { src, T, put, N, more: Math.max(0, cap - N), text: ready || 0 };
  }
  function main() {
    halt(); S.L = lay(); const seg = (k, v, L) => `<div class="seg">${L.map(([id, n, off]) => `<button type="button" data-r="${k}:${id}" class="${v === id ? 'on' : ''}" aria-pressed="${v === id}" ${off ? 'disabled' : ''}>${n}</button>`).join('')}</div>`;
    box(`<div class="filebox rh-src"><i class="th">${A().ico(S.src.k === 'over' ? 'film' : 'music')}</i><span>${esc(S.src.name)}</span><button type="button" class="btn" data-r="other">Другой</button></div>
    <canvas class="rh-w" aria-label="Звук с метками ударов"></canvas><canvas class="rh-o" aria-label="Весь трек"></canvas>
    <div class="rh-ctl"><button type="button" class="rh-play" data-r="play" aria-label="Послушать">${PLAY}</button><span class="rh-tip">Нажмите на волну, чтобы начать оттуда</span><div class="rh-st rh-sh" role="group" aria-label="Сдвиг ударов"><button type="button" data-r="sh:-10" aria-label="На 10 миллисекунд раньше">−</button><b data-v="sh"></b><button type="button" data-r="sh:10" aria-label="На 10 миллисекунд позже">+</button></div></div>
    <label class="f">Как ставить</label>${seg('mode', S.mode, [['each', 'На каждый удар'], ['two', 'Через один'], ['fast', 'Всё быстрее']])}
    <label class="f">Когда начать</label>${seg('from', S.from, [['start', 'С начала'], ['drop', 'Когда станет громче', S.drop === null]])}
    <div class="rh-n" role="status"></div><div class="rh-add"></div>
    <label class="chk">Звук в готовом видео<input type="checkbox" id="rhSnd" ${S.snd ? 'checked' : ''}></label><p class="hint rh-sn"></p>
    <div class="row rh-go"><button type="button" class="btn pri" data-r="put">Поставить</button></div>`);
    S.addOn = S.add > 0; adds(); show(); see(S.L.put[0]);
  }
  const see = h => { if (h) S.v = clamp(h.t - view * 0.3, 0, Math.max(0, S.len - view)); wave(); };
  function adds() { // «Добавить ещё подарков»
    const d = document.querySelector('.rh-add'); if (!d) return; const x = d.querySelector('.strip')?.scrollLeft;
    d.innerHTML = S.addOn ? `<div class="rh-r"><b>Добавить подарки</b><button type="button" class="ib" data-r="mix" aria-label="Другие подарки">${MIX}</button>${step('add', S.add, 'Сколько добавить')}</div>${setTiles(S.set)}` : S.L.more ? `<button type="button" class="btn w" data-r="addOn">${A().ico('plus')}Добавить ещё подарков</button>` : '';
    if (x) d.querySelector('.strip').scrollLeft = x;
  }
  function show() {
    const L = S.L, n = L.put.length, q = document.querySelector('.rh-n'); if (!q) return; const a = L.put[0], z = L.put[n - 1];
    q.innerHTML = !L.N ? '<b>В ролике пока нет подарков</b><span>Добавьте их ниже</span>' : !n ? '<b>Здесь не встанет ни один</b><span>Музыка кончается раньше, чем начинаются подарки</span>' : `<b>${n < L.N ? `Встанет ${n} из ${L.N}` : `Встанет ${n} ${word(n)}`}</b><span>${n > 1 ? `с ${clk(a.t)} до ${clk(z.t)}` : 'в ' + clk(a.t)}${S.pause > 2.5 && L.text > 0.2 ? `, перед ними пауза ${S.pause.toFixed(1).replace('.', ',')} с` : ''}${n < L.N ? '. Музыка кончится, остальные пойдут следом' : ''}</span>`;
    document.querySelector('.rh-sn').textContent = S.src.k === 'over' ? 'Видео поверх чата звучит, как и раньше.' : S.snd ? 'Музыка запишется в видео.' : 'Музыка играет только здесь, при просмотре. В TikTok добавите её сами.';
    const v = document.querySelector('[data-v="sh"]'), ms = Math.round(S.shift * 1000); v.innerHTML = `<small>сдвиг</small>${ms > 0 ? '+' : ms < 0 ? '−' : ''}${Math.abs(ms)} мс`; document.querySelectorAll('.rh [data-r^="from:"]').forEach(b => { const on = b.dataset.r === 'from:' + S.from; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); document.querySelectorAll('.rh [data-r^="mode:"]').forEach(b => { const on = b.dataset.r === 'mode:' + S.mode; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    document.querySelector('.rh [data-r="put"]').disabled = !n;
  }
  function redo(jump) { S.L = lay(); adds(); show(); if (jump) see(S.L.put[0]); else wave(); if (S.play) listen(pos()); }

  /* волна: столбики громкости, тонкие линии — удары, картинки подарков — где они появятся */
  const css = k => getComputedStyle(document.documentElement).getPropertyValue(k).trim();
  function bars(c, x, w, h, y0, t0, span, bw, col) { const a = S.a.all, m = S.peak || (S.peak = Math.sqrt(Float32Array.from(a).sort()[Math.floor(a.length * 0.97)]) || 1); for (let i = 0; i * bw < w; i++) { const A0 = Math.floor((t0 + i * bw / w * span + S.off) * FR), B0 = Math.max(A0 + 1, Math.floor((t0 + (i + 1) * bw / w * span + S.off) * FR)); let v = 0; for (let j = Math.max(0, A0); j < Math.min(a.length, B0); j++) if (a[j] > v) v = a[j]; const q = clamp(Math.sqrt(v) / m * h, 2 * x, h); c.fillStyle = col(t0 + (i + 0.5) * bw / w * span); c.beginPath(); const r = bw * 0.32; c.roundRect ? c.roundRect(i * bw + bw * 0.18, y0 - q / 2, bw * 0.64, q, r) : c.rect(i * bw + bw * 0.18, y0 - q / 2, bw * 0.64, q); c.fill(); } }
  function fit(e) { const x = Math.min(3, devicePixelRatio || 1), w = Math.round(e.clientWidth * x), h = Math.round(e.clientHeight * x); if (e.width !== w) e.width = w; if (e.height !== h) e.height = h; const c = e.getContext('2d'); c.clearRect(0, 0, w, h); return [c, x, w, h]; }
  function wave() {
    const e = document.querySelector('.rh-w'), o = document.querySelector('.rh-o'); if (!e || !e.clientWidth || !S.a) return; const mut = css('--mut'), ink = css('--ink2'), link = css('--link'), line = css('--line2'), at = S.play ? pos() : null;
    { const [c, x, w, h] = fit(e), px = t => (t - S.v) / view * w, top = 40 * x, mid = top + (h - top - 18 * x) / 2, H = h - top - 22 * x, first = S.L.put[0]?.t ?? 1e9;
      c.fillStyle = css('--fill'); for (const b of S.B) { const t = b.t - S.off + S.shift; if (t < S.v - 1 || t > S.v + view) continue; c.fillStyle = line; c.fillRect(Math.round(px(t)) - x / 2, top, x, h - top - 18 * x); }
      bars(c, x, w, H, mid, S.v, view, 4 * x, t => at !== null && t < at ? link : t < first - 0.02 ? line : ink);
      const near = S.L.put.filter(q => q.t > S.v - 0.5 && q.t < S.v + view + 0.5); for (const q of near) { const X = Math.round(px(q.t)); c.fillStyle = link; c.fillRect(X - x, top - 4 * x, 2 * x, h - top - 14 * x); }
      for (let i = 0; i < near.length; i++) { const q = near[i], X = px(q.t), gap = Math.min(i ? X - px(near[i - 1].t) : 1e9, near[i + 1] ? px(near[i + 1].t) - X : 1e9), s = clamp(gap * 1.15, 20 * x, 34 * x), m = q.id && G().media(q.id); if (m && m.ready) { c.save(); c.beginPath(); c.roundRect ? c.roundRect(X - s / 2, top - 5 * x - s, s, s, s * 0.26) : c.rect(X - s / 2, top - 5 * x - s, s, s); c.clip(); c.drawImage(m.el, X - s / 2, top - 5 * x - s, s, s); c.restore(); } else { if (m && !m.rh) { m.rh = 1; m.p.then(() => isDlg() && wave()); } c.fillStyle = link; c.beginPath(); c.arc(X, top - 14 * x, 5 * x, 0, 7); c.fill(); } }
      c.fillStyle = mut; c.font = `${11 * x}px ${css('--ui')}`; c.textAlign = 'center'; for (let t = Math.ceil(S.v); t < S.v + view; t++) { const X = px(t); if (X > 14 * x && X < w - 14 * x) c.fillText(Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'), X, h - 3 * x); }
      if (at !== null) { c.fillStyle = css('--ink'); c.fillRect(px(at) - x, top - 4 * x, 2 * x, h - top - 14 * x); } }
    { const [c, x, w, h] = fit(o), px = t => t / S.len * w, a = S.L.put[0]?.t, z = S.L.put[S.L.put.length - 1]?.t; c.fillStyle = css('--fill'); c.beginPath(); c.roundRect ? c.roundRect(px(S.v), 0, Math.min(1, view / S.len) * w, h, 9 * x) : c.rect(px(S.v), 0, Math.min(1, view / S.len) * w, h); c.fill();
      bars(c, x, w, h * 0.6, h / 2, 0, S.len, 3 * x, t => t >= a - 0.05 && t <= z + 0.05 ? link : S.drop !== null && t >= S.drop ? ink : mut); if (at !== null) { c.fillStyle = css('--ink'); c.fillRect(px(at) - x, 0, 2 * x, h); } }
  }
  /* послушать: сам звук и щелчок там, где встанет подарок */
  const pos = () => S.play.from + Math.max(0, S.play.ac.currentTime - S.play.at);
  function listen(from) {
    halt(); const ac = A().beat.audio(); if (!ac) { A().toast('Звук здесь недоступен'); return; } const src = ac.createBufferSource(), b = ac.createBuffer(1, S.pcm.length, S.sr), out = ac.createGain(), t0 = ac.currentTime + 0.06, L = [src]; b.getChannelData(0).set(S.pcm); src.buffer = b; out.gain.value = 0.8; src.connect(out); out.connect(ac.destination); from = clamp(from, 0, Math.max(0, S.len - 0.2)); src.start(t0, from + S.off);
    for (const h of S.L.put) { if (h.t < from) continue; const o = ac.createOscillator(), g = ac.createGain(), t = t0 + h.t - from; o.type = 'triangle'; o.frequency.setValueAtTime(1900, t); o.frequency.exponentialRampToValueAtTime(900, t + 0.05); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.7, t + 0.002); g.gain.exponentialRampToValueAtTime(0.001, t + 0.07); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 0.08); L.push(o); }
    S.play = { ac, from, at: t0, L }; playBtn(); const me = S.play, go = () => { if (!S || S.play !== me) return; if (!isDlg() || !document.querySelector('.rh-w') || pos() > S.len) { halt(); wave(); return; } if (!S.hand) S.v = clamp(pos() - view * 0.4, 0, Math.max(0, S.len - view)); wave(); requestAnimationFrame(go); }; go();
  }
  const playBtn = () => { const b = document.querySelector('.rh-play'); if (b) { b.innerHTML = S && S.play ? PAUSE : PLAY; b.setAttribute('aria-label', S && S.play ? 'Пауза' : 'Послушать'); } };
  function halt() { if (S && S.play) { S.play.L.forEach(n => { try { n.stop(); } catch (e) { } try { n.disconnect(); } catch (e) { } }); S.play = null; playBtn(); } }
  async function put(b) {
    halt(); if (window.CATALOG?.gate?.('many', S.L.put.length)) return; b.disabled = true; const x = S.src, L = S.L, k = L.put.length, first = L.put[0].t; let id = null; if (x.file) { const m = (await A().beat.add([x.file]))[0]; if (!m) { b.disabled = false; return; } id = m.id; }
    A().change(() => {
      const P = A().P; if (id) P.music = { id, vol: P.music?.vol ?? 70, off: 0, preset: '' }; if (x.k !== 'over') P.silent = !S.snd;
      P.items = A().beat.apply(L.src, L.T, true).items; if (!P.chat.instant && L.put[0].it === P.items.find(i => i.kind !== 'date')) P.chat.startPause = 0;
    });
    A().closeDlg(); window.CATALOG?.close?.(); A().pane('video'); G().need(A().P); A().seek(Math.max(0, first - 1.2)); A().toast(`Готово: ${k} ${word(k)} в такт. Нажмите «Играть»`); S = null;
  }

  /* ---------- конструктор спама ---------- */
  // наборы номеров: id, название, дизайн карточки. Страны без тех, что нельзя ставить в готовые ролики
  const NUMS = [['numbow', 'Номера', 'bow'], ['numice', 'Номера во льду', 'ice'], ['numbear', 'Мишки с флагом', 'angelheart'], ['nummam', 'Мамонты с флагом', 'mammoth']], LAND = ['JP', 'US', 'FR', 'KR', 'BR', 'GB', 'IT', 'CA', 'DE', 'ES', 'SE', 'AE', 'FI', 'TR', 'PL', 'MX', 'NO', 'CN'], numOf = id => NUMS.find(q => q[0] === id);
  const lands = (n, seed) => { const L = LAND.slice(); if (seed > 1) for (let i = L.length - 1, x = seed * 7919; i > 0; i--) { x = (x * 1103515245 + 12345) % 2147483648; const j = x % (i + 1); [L[i], L[j]] = [L[j], L[i]]; } return L.slice(0, n); };
  const numTiles = cur => NUMS.map(([id, name, d]) => `<button type="button" data-r="set:${id}" class="${id === cur ? 'on' : ''}" aria-pressed="${id === cur}"><i>${LAND.slice(0, 3).map(c => `<canvas data-n="${d}:${c}"></canvas>`).join('')}</i>${name}</button>`).join('');
  const numPics = () => document.querySelectorAll('.rh-z canvas[data-n]').forEach(c => { const [d, cc] = c.dataset.n.split(':'), k = Math.min(3, devicePixelRatio || 1), P = A().blank(); A().fix(P); c.width = c.height = 40 * k; P.chat.theme = 'black'; window.CHAT.nftThumb(c.getContext('2d'), c.width, c.height, P, { id: 'n', kind: 'nft', art: 'num:strip', country: cc, back: 'auto', num: '-' }, P.people.find(x => !x.me) || P.people[0], d, A().M); });
  let Z = null; const LOOK = [/* own */['haze', 'doodle'], ['grape', 'doodle'], ['dawn', 'doodle'], ['iris', ''], ['magenta', ''], ['berry', 'doodle'], ['meadow', 'doodle'], ['cosmos', 'space'], /* /own */['sapphire', 'doodle'], ['black', 'space'], ['toneRed', 'doodle'], ['toneOrange', 'doodle'], ['toneMint', 'doodle'], ['toneBlue', 'doodle'], ['toneViolet', 'doodle'], ['tonePink', 'doodle']];
  async function spam() {
    if (!A() || window.CATALOG?.gate?.('spam')) return; A().stop(); halt(); S = null; if (G()) await G().ready; if (!G() || !G().list.length) { A().toast('Подарки не загрузились. Проверьте интернет'); return; }
    const m = A().LS.get('cs.spam') || {}; Z = { text: m.text || 'ДАЙ ПОДАРОК', reply: m.reply ?? 'зря ты это начал', n: clamp(+m.n || 15, 3, 30), k: clamp(+m.k || 9, 3, 12), set: numOf(m.set) || sets().some(q => q.id === m.set) ? numOf(m.set) ? m.set : first(m.set) : first('black'), theme: LOOK.some(q => q[0] === m.theme) ? m.theme : LOOK[0][0], seed: 1, file: null, a: null };
    const T = window.CHAT.THEMES, bg = v => v.wall[0] === 'r' ? `radial-gradient(circle at 55% 30%,${v.wall[1]},${v.wall[2]} 50%,${v.wall[3]})` : `linear-gradient(160deg,${v.wall[1]},${v.wall[2]})`;
    A().dlg(`<div class="rh rh-z"><h2>Конструктор спама</h2><div class="rh-top"><div><label class="f" for="rhT">Что пишем</label><input type="text" id="rhT" value="${esc(Z.text)}" maxlength="60" autocomplete="off"><label class="f" for="rhA">Что ответят</label><input type="text" id="rhA" value="${esc(Z.reply)}" maxlength="80" placeholder="Без ответа" autocomplete="off"></div><canvas class="rh-pv" aria-hidden="true"></canvas></div>
    <div class="rh-r"><b>Сколько раз</b>${step('n', Z.n, 'Сколько раз написать')}</div>
    <div class="rh-r"><b>Подарков</b><button type="button" class="ib" data-r="mix" aria-label="Другие подарки">${MIX}</button>${step('k', Z.k, 'Сколько подарков')}</div>${setTiles(Z.set).replace('strip">', 'strip">' + numTiles(Z.set))}
    <label class="f">Тема</label><div class="themes strip rh-th">${LOOK.filter(q => T[q[0]]).map(([k]) => `<button type="button" data-r="theme:${k}" class="${k === Z.theme ? 'on' : ''}" aria-pressed="${k === Z.theme}"><i style="background:${bg(T[k])};--o:${T[k].other};--m:${T[k].me}"></i>${T[k].n}</button>`).join('')}</div>
    <div class="rh-au"></div><div class="row rh-go"><button type="button" class="btn pri" data-r="make">Собрать ролик</button></div></div>`);
    document.querySelectorAll('.rh-z .strip').forEach(s => { const on = s.querySelector('.on'); if (on) s.scrollLeft = on.offsetLeft - 60; }); numPics(); audioRow(); again();
  }
  function audioRow(say) {
    const d = document.querySelector('.rh-au'); if (!d) return; const w = Z.wait;
    d.innerHTML = Z.file ? `<div class="filebox"><i class="th">${w ? '<i class="rh-spin"></i>' : A().ico('music')}</i><span>${esc(Z.file.name)}<small>${w ? 'Слушаем музыку…' : Z.off > 0 ? 'Всё встанет на удары, трек начнётся с ' + clk(Z.off) : 'Всё встанет на удары'}</small></span><button type="button" class="ib" data-r="noSnd" aria-label="Убрать звук">${CROSS}</button></div>` : `<button type="button" class="btn w" data-r="snd">${A().ico('music')}Добавить звук</button><p class="hint">${say ? esc(say) : 'Не обязательно. С ним всё встанет на удары.'}</p>`;
  }
  async function zSound(f) {
    const z = Z, my = ++run; z.file = f; z.wait = true; z.a = null; z.off = 0; audioRow(); let say = '';
    try { const r = await hear(f); if (Z !== z || my !== run) return; z.a = r.a; } catch (e) { if (Z !== z || my !== run) return; z.file = null; say = e.message; } z.wait = false; again(); audioRow(say);
  }
  /* ролик как «Дай подарок, золото»: спам с первого кадра, ответ, подарки сначала через удар, потом подряд */
  function make(z) {
    const K = A().kit, N = z.n, text = (z.text || '').trim() || 'ДАЙ ПОДАРОК', reply = (z.reply || '').trim(), top = z.a && Math.max(...z.a.beats.map(b => b.v)), all = z.a ? z.a.beats.filter(b => b.v > top - 35).map(b => b.t) : Array.from({ length: 90 }, (_, i) => 0.46 + i * 0.4725), st = z.a ? z.a.step : 0.4725; let off = 0;
    while (all.length < 80) all.push(all[all.length - 1] + st); // короткий звук: дальше по той же сетке
    const go = off => {
      const B = all.map(t => t - off).filter(t => t > 0.02), next = t => { const i = B.findIndex(q => q >= t - 0.004); return i < 0 ? B.length - 1 : i; }; let m = Math.max(1, Math.round(st / (N < 7 ? 0.3 : 0.1575))); while (N * st / m > 3.6 && st / (m + 1) > 0.095) m++; const sp = st / m; let t0 = B[0] - Math.floor((B[0] - 0.03) / sp) * sp;
      const W = [-0.5, ...Array.from({ length: N - 1 }, (_, i) => +(t0 + i * sp).toFixed(3))], end = W[N - 1], read = Math.max(0.85, Math.min(1.6, 0.5 + reply.length * 0.025)); let r = reply ? next(end + 0.6) : 0, g = next(reply ? B[r] + read : end + 0.6); const d = z.a && z.a.drop ? z.a.drop.t - off : 0, need = B[g];
      if (d > need - 0.01 && d < 12) { g = next(d - 0.02); if (reply) { while (r + 1 < B.length && B[r + 1] <= B[g] - read) r++; } }
      return { B, W, end, r, g, need };
    };
    let q = go(0); if (z.a && z.a.drop && z.a.drop.t >= 12) { off = Math.round((z.a.drop.t - q.need - st) * 100) / 100; q = go(off); }
    const { B, W, end, r, g } = q, slow = st > 0.62, L = []; let k = g; const num = numOf(z.set), ids = num ? lands(z.k, z.seed) : choose(z.set, z.k, z.seed); ids.forEach((id, i) => { const at = +Math.min(1e3, B[k] ?? B[B.length - 1] + (k - B.length + 1) * st).toFixed(3); L.push(num ? K.numc(at, id, { design: num[2], back: 'auto' }) : K.gnft(at, id)); k += !slow && i < Math.ceil(z.k / 3) ? 2 : 1; });
    const p = K.shop(text.slice(0, 40), Object.assign({}, K.FLYUI, { theme: z.theme, pattern: (LOOK.find(q => q[0] === z.theme) || [])[1] || '', unread: 2, msgTime: '12:29', slide: 0.3, glide: false }), L[L.length - 1][0] + 2.2, [K.DAY, ...W.map((t, i) => [t, 'text', 'me', { text, act: i ? Math.min(0.1, t - W[i - 1]) : 0, clock: 0.16 }]),
      ...(reply ? [[+B[r].toFixed(3), 'text', '', { text: reply, time: '12:30', act: +clamp(B[r] - end - 0.25, 0.3, 2.2).toFixed(3) }]] : []), ...L]); z.off = off; return p;
  }
  let pv = 0, soon = 0; const again = () => { clearTimeout(soon); soon = setTimeout(preview, 120); };
  function preview() { // ролик в маленьком окошке, по кругу
    const c = document.querySelector('.rh-pv'), z = Z; if (!c || !z) return; const was = z.t || 0, Q = A().mine(make(z)); A().fix(Q); const pl = window.CHAT.plan(Q), x = Math.min(2, devicePixelRatio || 1), w = Math.round(c.clientWidth * x), ctx = c.getContext('2d'), my = ++pv; if (!w) return; c.width = w; c.height = Math.round(w * 4 / 3); let t0 = performance.now() - (was % pl.total) * 1000, last = 0;
    const go = n => { if (my !== pv || Z !== z || !c.isConnected || !$('dlg').open) return; requestAnimationFrame(go); if (n - last < 38 || document.hidden) return; last = n; z.t = (n - t0) / 1000 % (pl.total + 0.6); window.CHAT.render(ctx, Q, Math.min(z.t, pl.total - 0.01), { media: A().M, plan: pl }); }; requestAnimationFrame(go);
  }
  async function build(b) {
    const z = Z; if (z.wait) { A().toast('Ещё слушаем музыку'); return; } b.disabled = true; document.activeElement?.blur?.(); let id = null; if (z.file) id = (await A().beat.add([z.file]))[0]?.id; const p = make(z); if (id) p.music = { id, vol: 70, off: z.off, preset: '' };
    A().LS.set('cs.spam', { text: z.text, reply: z.reply, n: z.n, k: z.k, set: z.set, theme: z.theme }); Z = null; A().closeDlg(); window.CATALOG?.close?.(); A().projects.fresh(p); A().pane('video'); A().seek(0); A().toast(id ? (z.off > 0 ? `Готово. В TikTok ставьте этот трек с ${clk(z.off)}` : 'Готово. Звук только для просмотра, в TikTok добавите сами') : 'Ролик готов. Нажмите «Играть»');
  }

  /* ---------- нажатия ---------- */
  const D = $('dlgBody'), turn = (k, d) => { // счётчики: меняем число на месте
    const L = { add: [S, 'add', 0, S && S.add + S.L.more], n: [Z, 'n', 3, 30], k: [Z, 'k', 3, 12] }[k]; if (!L || !L[0]) return false; const [o, f, a, b] = L, v = clamp(o[f] + d, a, b); if (v === o[f]) return false; o[f] = v; const e = document.querySelector(`.rh [data-v="${k}"]`); if (e) e.textContent = v;
    if (k === 'add') { if (!v) S.addOn = false; S.L = lay(); show(); wave(); if (!v) adds(); } else again(); return true;
  };
  D.addEventListener('click', e => {
    const b = e.target.closest('[data-r]'); if (!b || b.disabled || !D.querySelector('.rh')) return; const [a, v] = b.dataset.r.split(':'); A().tap();
    const on = q => D.querySelectorAll(`[data-r^="${q}:"]`).forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
    if (a === 'file') file(f => take({ k: 'file', name: f.name, file: f, off: 0 })); else if (a === 'have') take(sources()[+v]); else if (a === 'other') start();
    else if (a === 'play') { if (S.play) { halt(); wave(); } else { S.hand = false; listen(Math.max(0, (S.L.put[0]?.t ?? 0) - 2)); } }
    else if (a === 'sh') { S.shift = clamp(Math.round(S.shift * 100 + v / 10) / 100, -0.3, 0.3); redo(); }
    else if (a === 'mode') { S.mode = v; redo(); } else if (a === 'from') { S.from = v; redo(true); }
    else if (a === 'addOn') { S.addOn = true; S.add = Math.min(6, S.L.more); redo(); D.querySelector('.rh-add').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
    else if (a === 'set') { if (Z) { const was = !!numOf(Z.set), now = !!numOf(v); if (was !== now && Z.text === (was ? 'ДАЙ НОМЕР' : 'ДАЙ ПОДАРОК')) $('rhT').value = Z.text = now ? 'ДАЙ НОМЕР' : 'ДАЙ ПОДАРОК'; Z.set = v; Z.seed = 1; on('set'); again(); } else { S.set = v; S.seed = 1; if (!S.add) S.add = Math.min(6, S.L.more); redo(); } }
    else if (a === 'mix') { if (Z) { Z.seed++; again(); } else { S.seed++; redo(); } }
    else if (a === 'put') put(b); else if (a === 'theme') { Z.theme = v; on('theme'); again(); } else if (a === 'snd') file(zSound); else if (a === 'noSnd') { run++; Object.assign(Z, { file: null, a: null, off: 0, wait: false }); audioRow(); again(); } else if (a === 'make') build(b);
    else if (e.detail === 0 || !held) turn(a, +v);
  });
  let hold = 0, held = false; // счётчик можно держать
  const drop1 = () => { clearTimeout(hold); setTimeout(() => held = false, 40); };
  D.addEventListener('pointerdown', e => { const b = e.target.closest('.rh-st [data-r]'); if (!b) return; const [a, v] = b.dataset.r.split(':'); if (a === 'sh') return; held = false; clearTimeout(hold); const go = () => { held = true; if (turn(a, +v) && b.isConnected) hold = setTimeout(go, 90); }; hold = setTimeout(go, 380); });
  for (const n of ['pointerup', 'pointercancel', 'pointerleave']) D.addEventListener(n, drop1);
  D.addEventListener('input', e => { if (!Z) return; if (e.target.id === 'rhT') Z.text = e.target.value; else if (e.target.id === 'rhA') Z.reply = e.target.value; else return; again(); });
  D.addEventListener('change', e => { if (e.target.id === 'rhSnd' && S) { S.snd = e.target.checked; show(); } });
  /* волна под пальцем: вести — листать, нажать — начать отсюда; нижняя полоска — весь трек */
  D.addEventListener('pointerdown', e => {
    const w = e.target.closest('.rh-w, .rh-o'); if (!w || !S || !S.a) return; const big = w.classList.contains('rh-w'), r = w.getBoundingClientRect(), x0 = e.clientX, v0 = S.v; let moved = false; S.hand = true; w.setPointerCapture?.(e.pointerId);
    const go = x => { S.v = clamp(big ? v0 - (x - x0) / r.width * view : (x - r.left) / r.width * S.len - view / 2, 0, Math.max(0, S.len - view)); if (!S.play) wave(); }; if (!big) go(x0);
    const mv = q => { if (big && !moved && Math.abs(q.clientX - x0) < 6) return; moved = true; go(q.clientX); }, up = q => { w.removeEventListener('pointermove', mv); w.removeEventListener('pointerup', up); w.removeEventListener('pointercancel', up); if (!S) return; S.hand = false; if (big && !moved && q.type === 'pointerup') { const t = S.v + (x0 - r.left) / r.width * view, B = S.B.map(b => b.t - S.off).filter(t => t > -0.02); S.from = B.reduce((a, b) => Math.abs(b - t) < Math.abs(a - t) ? b : a, B[0]); const was = S.v; redo(); S.v = was; if (S.play) listen(Math.max(0, S.from - 1)); else wave(); const f = S.L.put[0]; if (f && f.t > S.from + 0.05) A().toast('Раньше нельзя: сначала идут сообщения'); } };
    w.addEventListener('pointermove', mv); w.addEventListener('pointerup', up); w.addEventListener('pointercancel', up);
  });
  $('dlg').addEventListener('close', () => { halt(); run++; pv++; }); addEventListener('resize', () => { if (isDlg() && S.a) wave(); });

  window.RHYTHM = { open, spam, analyze, sound, aac };
})();
