/* © 2026 Cove (@covesms). Все права защищены: код и дизайн студии нельзя копировать без разрешения автора. All rights reserved, see LICENSE. */
/* sfx.js — original synthesized UI sounds (WebAudio only, no files, no network).
 * window.SFX.play(ac, dest, kind, when, vol)
 *   ac   : AudioContext or OfflineAudioContext
 *   dest : AudioNode to connect into
 *   kind : 'msg' | 'sent' | 'notify' | 'soft' | 'pop'
 *   when : start time in ac time (clamped to >= ac.currentTime)
 *   vol  : 0..1 (peak stays <= ~0.7 at vol = 1)
 * Every call builds its own small node chain and disconnects it after the
 * last source ends (onended) — no timers, no feedback loops, nothing lingers.
 */
(function () {
  'use strict';

  var EPS = 0.0001;

  // Small per-call graph helper: tracks nodes and tears them down at the end.
  function Voice(ac, dest, when, vol) {
    this.ac = ac;
    this.t = when;
    this.nodes = [];
    this.sources = [];
    this.end = when;
    // output: gain -> dest (master level for this sound)
    this.out = this.add(ac.createGain());
    this.out.gain.value = vol;
    this.out.connect(dest);
  }
  Voice.prototype.add = function (n) { this.nodes.push(n); return n; };
  Voice.prototype.filter = function (type, freq, q, into) {
    var f = this.add(this.ac.createBiquadFilter());
    f.type = type; f.frequency.value = freq; f.Q.value = q == null ? 0.707 : q;
    f.connect(into || this.out);
    return f;
  };
  // Percussive envelope: 0 -> peak (linear, `att`) -> exponential decay with
  // time constant `tau`, hard-ended at `t + len` via ramp to exact 0.
  Voice.prototype.env = function (into, t, peak, att, tau, len) {
    var g = this.add(this.ac.createGain());
    var p = g.gain;
    p.setValueAtTime(0, t);
    p.linearRampToValueAtTime(peak, t + att);
    p.setTargetAtTime(0, t + att, tau);
    p.setValueAtTime(peak * Math.exp(-(len - att - 0.012) / tau) + EPS, t + len - 0.012);
    p.linearRampToValueAtTime(0, t + len);
    g.connect(into);
    return g;
  };
  Voice.prototype.osc = function (type, freq, t, stop, into) {
    var o = this.ac.createOscillator();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    o.connect(into);
    o.start(t); o.stop(stop);
    this.sources.push(o);
    if (stop > this.end) this.end = stop;
    return o;
  };
  Voice.prototype.noise = function (t, dur, into) {
    var ac = this.ac, n = Math.max(1, Math.ceil(dur * ac.sampleRate));
    var buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
    var s = 0x9e3779b9 | 0; // deterministic xorshift -> identical renders
    for (var i = 0; i < n; i++) {
      s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
      d[i] = (s >>> 0) / 4294967296 * 2 - 1;
    }
    var src = ac.createBufferSource();
    src.buffer = buf; src.connect(into);
    src.start(t); src.stop(t + dur);
    this.sources.push(src);
    if (t + dur > this.end) this.end = t + dur;
    return src;
  };
  // Tear down once the source that ends last has finished.
  Voice.prototype.done = function () {
    var self = this;
    var left = this.sources.length;
    function onEnd() {
      if (--left > 0) return;
      for (var i = 0; i < self.sources.length; i++) { try { self.sources[i].disconnect(); } catch (e) {} }
      for (var j = 0; j < self.nodes.length; j++) { try { self.nodes[j].disconnect(); } catch (e) {} }
      self.sources.length = 0; self.nodes.length = 0;
    }
    for (var k = 0; k < this.sources.length; k++) this.sources[k].onended = onEnd;
  };

  // One struck "glass / soft mallet" note: sine fundamental + a few gently
  // inharmonic partials that die faster than the fundamental.
  function mallet(v, into, f, t, amp, tau, partials) {
    var len = Math.min(tau * 5, 1.0);
    for (var i = 0; i < partials.length; i++) {
      var p = partials[i]; // [ratio, relAmp, relTau]
      var g = v.env(into, t, amp * p[1], i === 0 ? 0.004 : 0.002, tau * p[2], len * Math.max(0.35, p[2]));
      v.osc('sine', f * p[0], t, t + len * Math.max(0.35, p[2]) + 0.005, g);
    }
  }

  var GLASS = [[1, 1, 1], [2.0, 0.16, 0.5], [2.76, 0.10, 0.32], [5.4, 0.035, 0.16]];
  var BELL  = [[1, 1, 1], [2.0, 0.22, 0.6], [3.01, 0.08, 0.4], [4.17, 0.05, 0.25], [0.5, 0.10, 0.9]];

  var builders = {
    // Incoming message: two quick glassy notes, a fifth apart (up).
    msg: function (v, t) {
      var lp = v.filter('lowpass', 6500, 0.5);
      var hp = v.filter('highpass', 180, 0.6, lp);
      mallet(v, hp, 1046.5, t, 0.40, 0.048, GLASS);          // C6
      mallet(v, hp, 1568.0, t + 0.085, 0.36, 0.062, GLASS);  // G6 (fifth)
      // tiny body thump under the first note for warmth
      var g = v.env(hp, t, 0.12, 0.002, 0.012, 0.06);
      var o = v.osc('sine', 340, t, t + 0.07, g);
      o.frequency.exponentialRampToValueAtTime(190, t + 0.05);
    },

    // Outgoing message: short airy swoosh ending in a soft tick. Quiet.
    sent: function (v, t) {
      var lp = v.filter('lowpass', 4200, 0.5);
      var bp = v.filter('bandpass', 900, 1.4, lp);
      bp.frequency.setValueAtTime(900, t);
      bp.frequency.exponentialRampToValueAtTime(3200, t + 0.09);
      var ng = v.add(v.ac.createGain());
      ng.gain.setValueAtTime(0, t);
      ng.gain.linearRampToValueAtTime(0.12, t + 0.05);
      ng.gain.linearRampToValueAtTime(0, t + 0.1);
      ng.connect(bp);
      v.noise(t, 0.11, ng);
      mallet(v, lp, 1760, t + 0.07, 0.11, 0.022, [[1, 1, 1], [2.0, 0.12, 0.5]]);
    },

    // Fuller notification chime: three bell notes + two softened echoes.
    notify: function (v, t) {
      var lp = v.filter('lowpass', 5200, 0.5);
      var hp = v.filter('highpass', 200, 0.6, lp);
      var notes = [[880, 0], [1108.7, 0.11], [1318.5, 0.22]]; // A5 C#6 E6
      var echoes = [[0, 1, hp]];
      // echoes go through progressively darker filters (cheap "room" tail)
      var e1 = v.filter('lowpass', 2800, 0.5, hp);
      var e2 = v.filter('lowpass', 1800, 0.5, hp);
      echoes.push([0.13, 0.28, e1], [0.26, 0.12, e2]);
      for (var e = 0; e < echoes.length; e++) {
        for (var n = 0; n < notes.length; n++) {
          var amp = (n === 2 ? 0.30 : 0.25) * echoes[e][1];
          mallet(v, echoes[e][2], notes[n][0], t + notes[n][1] + echoes[e][0], amp,
            n === 2 ? 0.09 : 0.06, BELL);
        }
      }
    },

    // Very subtle bubble / tap: short sine with a quick upward glide.
    soft: function (v, t) {
      var lp = v.filter('lowpass', 4000, 0.5);
      var g = v.env(lp, t, 0.22, 0.003, 0.025, 0.12);
      var o = v.osc('sine', 520, t, t + 0.125, g);
      o.frequency.exponentialRampToValueAtTime(980, t + 0.05);
      var g2 = v.env(lp, t, 0.05, 0.002, 0.012, 0.06);
      var o2 = v.osc('sine', 1560, t, t + 0.065, g2);
      o2.frequency.exponentialRampToValueAtTime(2400, t + 0.04);
    },

    // Rounded pop: pitched-down sine thump + very short filtered noise click.
    pop: function (v, t) {
      var lp = v.filter('lowpass', 3800, 0.5);
      var g = v.env(lp, t, 0.55, 0.002, 0.03, 0.16);
      var o = v.osc('sine', 420, t, t + 0.165, g);
      o.frequency.setValueAtTime(420, t);
      o.frequency.exponentialRampToValueAtTime(140, t + 0.07);
      var bp = v.filter('bandpass', 2600, 0.9, lp);
      var ng = v.env(bp, t, 0.25, 0.001, 0.004, 0.025);
      v.noise(t, 0.03, ng);
    }
  };

  window.SFX = {
    kinds: [
      { id: 'msg', name: 'Входящее сообщение' },
      { id: 'sent', name: 'Отправка' },
      { id: 'notify', name: 'Уведомление' },
      { id: 'soft', name: 'Мягкий' },
      { id: 'pop', name: 'Поп' }
    ],
    play: function (ac, dest, kind, when, vol) {
      if (!ac || !dest) return;
      var b = builders[kind] || builders.msg;
      var t = Math.max(+when || 0, ac.currentTime || 0);
      var v = new Voice(ac, dest, t, Math.max(0, Math.min(1, vol == null ? 1 : +vol)));
      try { b(v, t); v.done(); }
      catch (e) { try { v.out.disconnect(); } catch (_) {} if (window.console) console.warn('SFX', e); }
    }
  };
})();
