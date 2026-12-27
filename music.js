/* © 2026 Cove (@covesms). Все права защищены: код и дизайн студии нельзя копировать без разрешения автора. All rights reserved, see LICENSE. */
/* music.js — procedural background music for the chat-video editor.
   Pure WebAudio synthesis (no files, no network), all patterns original.
   API: MUSIC.presets, MUSIC.start(ac, dest, id, offset, vol) -> {stop, setVolume, position},
        MUSIC.renderOffline(id, offset, seconds, sampleRate) -> Promise<AudioBuffer>,
        MUSIC.loopLength(id) -> seconds of one loop. */
(function () {
  'use strict';
  const mtof = n => 440 * Math.pow(2, (n - 69) / 12);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, +v || 0));
  // mulberry32 PRNG + integer hash: notes depend only on (preset, bar, step)
  function prng(a) {
    return function () {
      a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const hash = (a, b, c) => (Math.imul(a + 3, 0x9E3779B1) ^ Math.imul(b + 1, 0x85EBCA77) ^ Math.imul(c + 7, 0xC2B2AE3D)) >>> 0;

  // ---------- shared resources ----------
  const noiseCache = new WeakMap();
  function noiseBuf(ac) { // one deterministic 3 s noise buffer per context
    let b = noiseCache.get(ac); if (b) return b;
    const len = ac.sampleRate * 3; b = ac.createBuffer(1, len, ac.sampleRate);
    const d = b.getChannelData(0), r = prng(12345);
    for (let i = 0; i < len; i++) d[i] = r() * 2 - 1;
    noiseCache.set(ac, b); return b;
  }
  function curve(fn) { const c = new Float32Array(1024); for (let i = 0; i < 1024; i++) c[i] = fn(i / 511.5 - 1); return c; }
  const CLIP = curve(x => 0.78 * Math.tanh(1.3 * x) / Math.tanh(1.3)); // safety limiter, |y| <= 0.78
  const DRIVE = curve(x => Math.tanh(2.6 * x) / Math.tanh(2.6));       // 808/kick saturation

  // ---------- per-instance graph ----------
  function build(ac, dest, p, vol) {
    const all = [], N = n => (all.push(n), n);
    const G = v => { const g = N(ac.createGain()); g.gain.value = v; return g; };
    const F = (type, f, q) => { const b = N(ac.createBiquadFilter()); b.type = type; b.frequency.value = f; b.Q.value = q || 0.7; return b; };
    const bus = G(p.level);
    const eq = F('peaking', 2300, 0.8); eq.gain.value = -4.5; // carve the mids for chat blips
    const hp = F('highpass', 30);
    const comp = N(ac.createDynamicsCompressor());
    comp.threshold.value = -16; comp.knee.value = 8; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
    const clip = N(ac.createWaveShaper()); clip.curve = CLIP; clip.oversample = '2x';
    const out = G(clamp(vol, 0, 1));
    bus.connect(eq).connect(hp).connect(comp).connect(clip).connect(out).connect(dest);
    const pan = v => { const s = N(ac.createStereoPanner()); s.pan.value = v; s.connect(bus); return s; };
    const pl = pan(-0.35), pr = pan(0.35);
    const drive = N(ac.createWaveShaper()); drive.curve = DRIVE; drive.oversample = '2x'; drive.connect(G(0.55)).connect(bus);
    // dotted-8th feedback delay as a cheap "space" send
    const fx = G(0.3), dl = N(ac.createDelay(2)), fbf = F('lowpass', 2400), fb = G(0.32);
    dl.delayTime.value = (15 / p.bpm) * 3;
    fx.connect(dl); dl.connect(fbf).connect(fb).connect(dl); fbf.connect(G(0.6)).connect(pr);
    return { ac, bus, pl, pr, drive, fx, out, all, live: new Set(), noise: noiseBuf(ac) };
  }
  const dst = (X, e) => e.drive ? X.drive : e.pan < 0 ? X.pl : e.pan > 0 ? X.pr : X.bus;
  function reg(X, srcs, t, end, nodes, off) { // start/stop sources, auto-disconnect when done
    srcs.forEach(s => { off == null ? s.start(t) : s.start(t, off); s.stop(end); X.live.add(s); });
    if (X.offline) return; // offline: keep graph static (deterministic), context is discarded anyway
    srcs[srcs.length - 1].onended = () => { nodes.forEach(n => n.disconnect()); srcs.forEach(s => X.live.delete(s)); };
  }
  function env(p, t, a, d, r, peak, sus, dec) {
    p.setValueAtTime(0, t); p.linearRampToValueAtTime(peak, t + a);
    if (dec) p.setTargetAtTime(peak * sus, t + a, dec / 3);
    p.setTargetAtTime(0, t + Math.max(d, a + 0.001), r / 6); // ~0.25% left at stop
  }

  // ---------- voices ----------
  const V = {
    kick(X, e, t) { // sine pitch drop (+ optional click)
      const ac = X.ac, o = ac.createOscillator(), g = ac.createGain(), dec = e.dec || 0.32;
      o.frequency.setValueAtTime(e.f0 || 140, t); o.frequency.exponentialRampToValueAtTime(e.f1 || 48, t + (e.pd || 0.07));
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(e.g, t + 0.002); g.gain.exponentialRampToValueAtTime(0.001, t + dec);
      o.connect(g).connect(dst(X, e)); reg(X, [o], t, t + dec + 0.02, [o, g]);
      if (e.click) noise(X, { ft: 'bandpass', f: 3200, q: 0.8, dec: 0.012, g: e.g * e.click, o: e.o }, t);
    },
    tone(X, e, t) { // oscillators -> lowpass -> envelope (keys, pads, bass, 808, plucks)
      const ac = X.ac, f = ac.createBiquadFilter(), g = ac.createGain(), a = e.a || 0.005, r = e.r || 0.1;
      f.type = 'lowpass'; f.Q.value = e.q || 0.7; f.frequency.setValueAtTime(e.cut || 2000, t);
      if (e.cut1) f.frequency.exponentialRampToValueAtTime(e.cut1, t + (e.cdec || e.d));
      const end = t + Math.max(e.d, a) + r, oscs = [];
      for (const n of (e.ns || [e.n])) for (const dt of (e.det ? [-e.det, e.det] : [0])) {
        const o = ac.createOscillator(); o.type = e.w || 'sine'; o.detune.value = dt;
        o.frequency.setValueAtTime(mtof(n), t);
        if (e.sl) { o.frequency.setValueAtTime(mtof(n), t + e.slt); o.frequency.exponentialRampToValueAtTime(mtof(n + e.sl), t + e.slt + e.sld); }
        o.connect(f); oscs.push(o);
      }
      env(g.gain, t, a, e.d, r, e.g, e.sus ?? 1, e.dec);
      f.connect(g).connect(dst(X, e)); if (e.fx) g.connect(X.fx);
      reg(X, oscs, t, end, oscs.concat([f, g]));
    },
    bell(X, e, t) { // 2-op FM: ratio 1 = e-piano, 3.5 = bell
      const ac = X.ac, fr = mtof(e.n), c = ac.createOscillator(), m = ac.createOscillator(), mg = ac.createGain(), g = ac.createGain();
      const dec = e.dec || 1; c.frequency.value = fr; m.frequency.value = fr * (e.ratio || 3.5);
      mg.gain.setValueAtTime(fr * (e.idx || 1.5), t); mg.gain.exponentialRampToValueAtTime(fr * 0.02 + 1, t + dec * 0.7);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(e.g, t + 0.003); g.gain.setTargetAtTime(0, t + 0.003, dec / 6);
      m.connect(mg).connect(c.frequency); c.connect(g).connect(dst(X, e)); if (e.fx) g.connect(X.fx);
      reg(X, [c, m], t, t + dec + 0.05, [c, m, mg, g]);
    },
    cow(X, e, t) { // pitched cowbell: two detuned squares through a bandpass
      const ac = X.ac, fr = mtof(e.n), a = ac.createOscillator(), b = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
      a.type = b.type = 'square'; a.frequency.value = fr; b.frequency.value = fr * 1.48;
      f.type = 'bandpass'; f.frequency.value = fr * 1.35; f.Q.value = 1.4;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(e.g, t + 0.002);
      g.gain.setTargetAtTime(e.g * 0.3, t + 0.002, 0.02); g.gain.setTargetAtTime(0, t + 0.05, 0.09);
      a.connect(f); b.connect(f); f.connect(g).connect(dst(X, e)); if (e.fx) g.connect(X.fx);
      reg(X, [a, b], t, t + 0.5, [a, b, f, g]);
    },
  };
  function noise(X, e, t) { // filtered noise burst or sustained noise (vinyl, riser)
    const ac = X.ac, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = X.noise; f.type = e.ft || 'highpass'; f.Q.value = e.q || 0.7; f.frequency.setValueAtTime(e.f || 7000, t);
    let end, len;
    if (e.sus) {
      s.loop = true; len = e.d;
      if (e.f1) f.frequency.exponentialRampToValueAtTime(e.f1, t + e.d);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(e.g, t + (e.rise ? e.d * 0.95 : e.a || 0.05));
      g.gain.setValueAtTime(e.g, t + e.d); g.gain.linearRampToValueAtTime(0, t + e.d + 0.06); end = t + e.d + 0.08;
    } else {
      len = e.dec || 0.05; g.gain.setValueAtTime(e.g, t); g.gain.exponentialRampToValueAtTime(0.0005, t + len); end = t + len + 0.01;
    }
    s.connect(f).connect(g).connect(dst(X, e)); if (e.fx) g.connect(X.fx);
    reg(X, [s], t, end, [s, f, g], (e.o || 0) * Math.max(0, 2.9 - (e.sus ? 0 : len)));
  }
  const NZ = { // noise-voice templates
    hat: { ft: 'highpass', f: 7500, dec: 0.04 },
    snare: { ft: 'bandpass', f: 1800, q: 0.7, dec: 0.18, body: 1 },
    clap: { ft: 'bandpass', f: 1300, q: 1.1, dec: 0.16, clap: 1 },
    crackle: { ft: 'highpass', f: 3000, dec: 0.006 },
    vinyl: { ft: 'bandpass', f: 1100, q: 0.4, sus: 1, a: 0.3 },
    riser: { ft: 'bandpass', f: 400, f1: 6000, q: 2.5, sus: 1, rise: 1 },
    crash: { ft: 'highpass', f: 5000, dec: 1.5 },
  };
  function play(X, e, t) {
    const z = NZ[e.v];
    if (!z) return V[e.v](X, e, t);
    const o = Object.assign({}, z, e);
    if (o.clap) { for (let i = 0; i < 3; i++) noise(X, Object.assign({}, o, { dec: 0.012, g: o.g * 0.8 }), t + i * 0.011); noise(X, o, t + 0.033); }
    else noise(X, o, t);
    if (o.body) V.kick(X, { g: o.g * 0.6, f0: 230, f1: 170, dec: 0.09, pd: 0.05, pan: o.pan }, t);
  }

  // ---------- synth templates ----------
  const KEYS = { v: 'tone', w: 'triangle', det: 5, cut: 1500, a: 0.015, sus: 0.45, dec: 0.9, r: 0.45 };
  const BASS = { v: 'tone', w: 'triangle', cut: 420, a: 0.008, sus: 0.75, dec: 0.4, r: 0.08 };
  const B808 = { v: 'tone', w: 'sine', drive: 1, cut: 1500, a: 0.004, sus: 0.8, dec: 1, r: 0.06 };
  const PLUCK = { v: 'tone', w: 'sawtooth', det: 8, cut: 3200, cut1: 500, cdec: 0.18, a: 0.003, sus: 0.15, dec: 0.22, r: 0.12 };
  const PAD = { v: 'tone', w: 'sawtooth', det: 10, cut: 700, a: 0.9, r: 1.4, q: 0.5 };
  const SAWB = { v: 'tone', w: 'sawtooth', cut: 300, q: 3, a: 0.005, sus: 0.5, dec: 0.15, r: 0.05 };
  const SUB = { v: 'tone', w: 'sine', cut: 400, a: 0.4, r: 1.2 };

  // ---------- presets: gen() emits events for one 16th step ----------
  // ctx: s = step in bar (0..15), lb = bar in loop, loop = loop count, R = seeded rand, E(voice, props), st = step sec, B = bar sec
  const P = [
    { id: 'lofi', name: 'Lo-fi чилл', desc: 'спокойный бит', bpm: 80, bars: 4, swing: 0.18, seed: 11, level: 0.9,
      gen({ s, lb, loop, R, E, st, B }) {
        const C = [[53, 57, 60, 64, 67], [52, 55, 59, 62, 67], [50, 53, 57, 60, 64], [48, 55, 59, 62, 64]][lb], root = [41, 40, 38, 36][lb];
        if (s === 0) { E(KEYS, { ns: C, d: st * 9, g: 0.03, hold: 1 }); E('vinyl', { d: B, g: 0.012, hold: 1 }); E(BASS, { n: root, d: st * 6, g: 0.2 }); }
        if (s === 10) { if (R() < 0.7) E(KEYS, { ns: C.slice(1), d: st * 5, g: 0.026 }); E(BASS, { n: root, d: st * 4, g: 0.17 }); }
        if (s === 14 && R() < 0.35) E(BASS, { n: root + 7, d: st * 2, g: 0.13 });
        if (s === 0 || s === 10 || (s === 7 && R() < 0.4)) E('kick', { g: s ? 0.55 : 0.7, f0: 110, f1: 45, dec: 0.3 });
        if (s === 4 || s === 12) E('snare', { g: 0.3, f: 1500, dec: 0.2 });
        if (s % 2 === 0) E('hat', { g: 0.05 + R() * 0.03, dec: 0.035, pan: s % 4 ? 1 : -1 });
        else if (R() < 0.3) E('hat', { g: 0.025, dec: 0.025, pan: 1 });
        if (R() < 0.12) E('crackle', { g: 0.03 + R() * 0.05, t: R() * st, pan: R() < 0.5 ? -1 : 1 });
        if (s % 2 === 0 && (loop % 2 || lb > 1) && R() < 0.22) E('bell', { n: [67, 69, 72, 74, 76, 79][R() * 6 | 0], g: 0.06, dec: 1.3, ratio: 1, idx: 0.9, fx: 1, pan: -1 });
      } },
    { id: 'phonk', name: 'Фонк', desc: 'тёмный хайп-бит', bpm: 130, bars: 4, seed: 23, level: 0.55,
      gen({ s, lb, loop, R, E, st, B }) {
        const r = [41, 37, 39, 36][lb], C = [[53, 56, 60], [49, 53, 56], [51, 55, 58], [48, 51, 55]][lb];
        const riff = lb % 2 ? [[0, 0], [3, 3], [6, 8], [8, 7], [10, 3], [11, 5], [13, 3], [14, 0]] : [[0, 0], [3, 3], [6, 7], [8, 5], [10, 3], [12, 0], [14, -2]];
        if (s === 0) E(PAD, { ns: C, g: 0.012, d: B, cut: 600, a: 0.3, r: 0.4, hold: 1 });
        if (s === 0 || s === 10 || (s === 7 && R() < 0.5)) E('kick', { g: 0.75, f0: 170, f1: 42, dec: 0.4, click: 0.4, drive: 1 });
        if (s === 0) E(B808, { n: r, d: st * 6, g: 0.5 });
        if (s === 10) E(B808, { n: r + 12, sl: -12, slt: st * 0.5, sld: st * 1.5, d: st * 5, g: 0.42 });
        if (s === 14 && lb === 3) E(B808, { n: r + 3, d: st * 1.5, g: 0.4 });
        if (s === 4 || s === 12) E('clap', { g: 0.34 });
        if (s % 2 === 0) E('hat', { g: 0.06, dec: 0.03, pan: 1 });
        else if (R() < 0.2 || (lb === 3 && s > 11)) E('hat', { g: 0.035, dec: 0.02, pan: 1 });
        const hit = riff.find(x => x[0] === s);
        if (hit && !(loop % 2 && R() < 0.12)) E('cow', { n: 77 + hit[1] + (loop % 2 && lb === 3 && s > 9 ? 12 : 0), g: 0.075, fx: 1, pan: -1 });
      } },
    { id: 'pop', name: 'Поп-хаус', desc: 'яркий и бодрый', bpm: 118, bars: 4, seed: 37, level: 0.8,
      gen({ s, lb, loop, R, E, st }) {
        const C = [[57, 60, 64, 69], [57, 60, 65, 69], [55, 60, 64, 67], [55, 59, 62, 67]][lb], root = [45, 41, 48, 43][lb];
        if (s % 4 === 0) E('kick', { g: 0.7, f0: 130, f1: 48, dec: 0.28 });
        if (s === 4 || s === 12) E('clap', { g: 0.3 });
        if (s % 4 === 2) E('hat', { g: 0.06, dec: 0.18, pan: 1 }); else if (s & 1) E('hat', { g: 0.028, dec: 0.03, pan: -1 });
        if ([0, 3, 6, 8, 11, 14].includes(s)) E(PLUCK, { ns: C, g: 0.02, d: st * 1.2, fx: 1 });
        if (s % 4 === 2) E(SAWB, { n: root, d: st * 1.5, g: 0.13, cut: 600 });
        if (s === 0) E(SUB, { n: root - 12 < 33 ? root : root - 12, d: st * 15, g: 0.08, a: 0.05, r: 0.2 });
        if (loop % 2 && s % 2 === 0 && R() < 0.8) E('bell', { n: C[[0, 1, 2, 3, 2, 1, 2, 3][s / 2]] + 12, g: 0.035, dec: 0.45, ratio: 2, idx: 1.2, fx: 1, pan: 1 });
        if (lb === 3 && loop % 2 && s >= 12) E('snare', { g: 0.1 + (s - 12) * 0.05, dec: 0.12 });
      } },
    { id: 'tension', name: 'Интрига', desc: 'нагнетание перед подарком', bpm: 96, bars: 4, seed: 41, level: 1.15,
      gen({ s, lb, loop, R, E, st, B }) {
        const root = [38, 34, 43, 45][lb], C = [[62, 65, 69], [62, 65, 70], [62, 67, 70], [61, 64, 69]][lb], top = [74, 77, 79, 81][lb];
        if (s % 2 === 0) E(SAWB, { n: root, g: 0.12, cut: 220 + lb * 120 + s * 10, d: st * 1.4 });
        E('hat', { g: s % 4 === 0 ? 0.05 : 0.025, dec: 0.012, f: 9000, pan: s % 2 ? 1 : -1 }); // clock tick
        if (s === 0) E('kick', { g: 0.6, f0: 90, f1: 40, dec: 0.35 });
        if (s === 3) E('kick', { g: 0.38, f0: 85, f1: 40, dec: 0.3 });
        if (s === 0) E(PAD, { ns: C.concat(top), g: 0.014, d: B + st * 2, cut: 400 + lb * 350, cut1: 900 + lb * 450, cdec: B, hold: 1 });
        if (lb === 3 && s === 0) E('riser', { d: B, g: 0.05 });
        if (lb === 3 && s >= 8) { E('snare', { g: 0.05 + (s - 8) * 0.025, dec: 0.1 }); if (s >= 12) E('snare', { t: st / 2, g: 0.06 + (s - 8) * 0.025, dec: 0.1 }); }
        if (lb === 0 && s === 0 && loop > 0) E('crash', { g: 0.08 });
        if (lb === 2 && s % 4 === 2 && R() < 0.5) E('bell', { n: top + 12, g: 0.025, dec: 0.8, ratio: 3.5, fx: 1, pan: 1 });
      } },
    { id: 'dream', name: 'Мечта', desc: 'нежный эмбиент', bpm: 70, bars: 4, seed: 53, level: 1,
      gen({ s, lb, loop, R, E, st, B }) {
        const C = [[60, 64, 67, 71, 74], [57, 60, 64, 67, 71], [53, 57, 60, 64, 71], [55, 60, 62, 67, 74]][lb], root = [36, 45, 41, 43][lb];
        if (s === 0) { E(PAD, { ns: C, g: 0.011, d: B + st * 3, cut: 1100, a: 1.2, r: 2, hold: 1, fx: 1 }); E(SUB, { n: root, g: 0.13, d: B, hold: 1 }); }
        if (s % 2 === 0 && R() < (loop % 2 ? 0.42 : 0.3)) E('bell', { n: [72, 74, 76, 79, 81, 84][R() * 6 | 0], g: 0.045, dec: 2, ratio: 3.5, idx: 1.5, fx: 1, pan: R() < 0.5 ? -1 : 1 });
        if (s % 4 === 2) E('hat', { g: 0.015, dec: 0.06, f: 6000, pan: 1 });
        if (s === 0 && loop > 0) E('kick', { g: 0.3, f0: 80, f1: 40, dec: 0.4 });
      } },
    { id: 'trap', name: 'Трэп', desc: 'качающий бит с 808', bpm: 140, bars: 4, seed: 67, level: 0.55,
      gen({ s, lb, R, E, st }) {
        const r = [33, 41, 38, 40][lb], C = [[69, 72, 76], [69, 72, 77], [69, 74, 77], [68, 71, 76]][lb];
        if (s === 0 || s === 11 || (s === 6 && R() < 0.35)) E('kick', { g: 0.75, f0: 150, f1: 45, dec: 0.3, click: 0.3 });
        if (s === 0) E(B808, { n: r, d: st * 7, g: 0.45 });
        if (s === 11) E(B808, { n: r, d: st * 2.5, g: 0.42 });
        if (s === 14 && R() < 0.5) E(B808, { n: r + 12, sl: -12, slt: st * 0.3, sld: st, d: st * 1.8, g: 0.38 });
        if (s === 8) { E('clap', { g: 0.34 }); E('snare', { g: 0.18 }); }
        if (s % 2 === 0) {
          if (s && R() < 0.25) { const n = R() < 0.5 ? 3 : 4; for (let i = 0; i < n; i++) E('hat', { t: i * 2 * st / n, g: 0.035 + i * 0.008, dec: 0.025, pan: 1 }); }
          else E('hat', { g: 0.06, dec: 0.03, pan: 1 });
        } else if (R() < 0.12) E('hat', { g: 0.03, dec: 0.02, pan: 1 });
        const M = { 0: 2, 3: 1, 6: 0, 10: 1, 12: 2 }[s];
        if (M != null && !(s === 12 && R() < 0.4)) E('bell', { n: C[M], g: 0.045, dec: 0.9, ratio: 2, idx: 1, fx: 1, pan: -1 });
      } },
  ];
  const byId = Object.fromEntries(P.map(p => [p.id, p]));

  function compose(p, k) { // events of absolute 16th step k (deterministic)
    const st = 15 / p.bpm, bar = Math.floor(k / 16), s = k - bar * 16;
    const R = prng(hash(p.seed, bar, s)), out = [];
    const E = (v, o) => out.push(Object.assign({ t: 0, g: 0.1, d: st }, typeof v === 'string' ? { v } : v, o));
    p.gen({ s, lb: bar % p.bars, loop: Math.floor(bar / p.bars), bar, R, E, st, B: st * 16 });
    const sw = (s & 1) ? (p.swing || 0) * st : 0;
    for (const e of out) { e.t += sw; e.o = R(); }
    return out;
  }

  function start(ac, dest, id, offset, vol) {
    const p = byId[id] || P[0], st = 15 / p.bpm;
    offset = Math.max(0, +offset || 0);
    const offline = typeof OfflineAudioContext !== 'undefined' && ac instanceof OfflineAudioContext;
    const X = build(ac, dest, p, vol); X.offline = offline;
    const t0 = ac.currentTime + (offline ? 0 : 0.06); // ac time of song position `offset`
    const at = pos => t0 + pos - offset;
    let k = Math.ceil(offset / st - 1e-6), timer = 0, dead = false, lastVol = clamp(vol, 0, 1);
    // sustained notes (pads, vinyl) that would already be ringing at `offset`
    for (let j = Math.max(0, k - 32); j < k; j++) for (const e of compose(p, j)) {
      if (!e.hold) continue;
      const s0 = j * st + e.t, s1 = s0 + e.d;
      if (s0 < offset && s1 > offset + 0.1) play(X, Object.assign({}, e, { d: s1 - offset, a: Math.min(e.a || 0.05, 0.3) }), t0);
    }
    const pump = until => {
      for (;;) {
        const ts = at(k * st); if (ts >= until) break;
        if (ts >= ac.currentTime - 0.005) for (const e of compose(p, k)) play(X, e, ts + e.t); // drop steps we're late for
        k++;
      }
    };
    if (offline) pump(ac.length / ac.sampleRate + 0.2);
    else { pump(ac.currentTime + 0.2); timer = setInterval(() => { if (!dead) pump(ac.currentTime + 0.2); }, 25); }
    return {
      stop() {
        if (dead) return; dead = true; clearInterval(timer); timer = 0;
        const now = ac.currentTime, g = X.out.gain;
        g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(0, now + 0.03);
        setTimeout(() => {
          X.live.forEach(s => { try { s.onended = null; s.stop(); s.disconnect(); } catch (e) { } });
          X.live.clear(); X.all.forEach(n => { try { n.disconnect(); } catch (e) { } });
        }, 60);
      },
      setVolume(v) {
        v = clamp(v, 0, 1); if (dead || Math.abs(v - lastVol) < 1e-4) return; lastVol = v;
        X.out.gain.setTargetAtTime(v, ac.currentTime, 0.05);
      },
      position() { return offset + Math.max(0, ac.currentTime - t0); }, // unwrapped song position (s)
      get active() { return !dead; },
      _timer: () => timer,
    };
  }

  function renderOffline(id, offset, seconds, sampleRate) {
    const sr = sampleRate || 44100, oac = new OfflineAudioContext(2, Math.ceil((seconds || 8) * sr), sr);
    start(oac, oac.destination, id, offset, 1);
    return oac.startRendering();
  }

  window.MUSIC = {
    presets: P.map(({ id, name, desc, bpm }) => ({ id, name, desc, bpm })),
    start, renderOffline,
    loopLength: id => { const p = byId[id] || P[0]; return (15 / p.bpm) * 16 * p.bars; },
  };
})();
