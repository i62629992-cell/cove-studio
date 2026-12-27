/* © 2026 Cove (@covesms). Все права защищены: код и дизайн студии нельзя копировать без разрешения автора. All rights reserved, see LICENSE. */
/* Cove chat studio — сборка файла MP4 / MOV из готовых кусков WebCodecs.
   Видео: H.264 (avcC из VideoEncoder). Звук: AAC или Opus (из AudioEncoder) либо несжатый PCM 16 бит (MOV, 'sowt').
   moov пишется перед mdat («быстрый старт»), каждый кадр — отдельный кусок, поэтому смещения считаются просто.
   window.MUX.create({ width, height, fps, container: 'mp4'|'mov', audio: { kind: 'aac'|'opus'|'pcm', sampleRate, channels } })
     .video(chunk, meta)  .audio(chunk, meta)  .pcm(Int16Array чередующиеся каналы)  .blob() → Blob */
(function () {
  'use strict';
  const enc = new TextEncoder();
  // коробка: [размер][тип][содержимое…]; содержимое — массивы байтов или вложенные коробки
  function box(type, ...parts) {
    const flat = parts.flat(Infinity).filter(Boolean);
    let n = 8; for (const p of flat) n += p.byteLength;
    const head = new Uint8Array(8); new DataView(head.buffer).setUint32(0, n); head.set(enc.encode(type), 4);
    const out = new Uint8Array(n); out.set(head, 0); let o = 8;
    for (const p of flat) { out.set(p, o); o += p.byteLength; }
    return out;
  }
  // запись чисел big-endian
  function B(len, fill) { const a = new Uint8Array(len); const v = new DataView(a.buffer); fill(v); return a; }
  const u8 = x => Uint8Array.of(x & 255);
  const u16 = x => B(2, v => v.setUint16(0, x));
  const i16 = x => B(2, v => v.setInt16(0, x));
  const u32 = x => B(4, v => v.setUint32(0, x >>> 0));
  const i32 = x => B(4, v => v.setInt32(0, x));
  const zeros = n => new Uint8Array(n);
  const str = s => enc.encode(s);
  const full = (type, version, flags, ...parts) => box(type, u8(version), B(3, v => { v.setUint8(0, flags >> 16 & 255); v.setUint16(1, flags & 65535); }), ...parts);
  const MATRIX = [0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000].map(u32);
  const toBytes = d => d instanceof Uint8Array ? d : ArrayBuffer.isView(d) ? new Uint8Array(d.buffer, d.byteOffset, d.byteLength).slice() : new Uint8Array(d.slice(0));
  const chunkBytes = c => { const a = new Uint8Array(c.byteLength); c.copyTo(a); return a; };

  // длины одинаковых подряд значений → [[кол-во, значение], …]
  function runs(arr) { const r = []; for (const x of arr) { const l = r[r.length - 1]; if (l && l[1] === x) l[0]++; else r.push([1, x]); } return r; }

  // AudioSpecificConfig для AAC-LC, если кодировщик его не отдал
  function asc(sr, ch) {
    const idx = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350].indexOf(sr);
    return Uint8Array.of((2 << 3) | (idx >> 1), ((idx & 1) << 7) | (ch << 3));
  }
  // дескриптор MPEG-4 с длиной в 4 байта (так пишет большинство муксеров)
  const desc = (tag, ...parts) => { const flat = parts.flat(Infinity); let n = 0; for (const p of flat) n += p.byteLength; return [u8(tag), Uint8Array.of(0x80 | (n >> 21 & 127), 0x80 | (n >> 14 & 127), 0x80 | (n >> 7 & 127), n & 127), ...flat]; };

  function create(opt) {
    const W = opt.width, H = opt.height, fps = opt.fps, mov = opt.container === 'mov', A = opt.audio || null;
    const V = { data: [], key: [], pts: [], cfg: null };
    const S = { data: [], dur: [], cfg: null, pcm: null };

    const api = {
      video(c, meta) {
        if (meta && meta.decoderConfig && meta.decoderConfig.description && !V.cfg) V.cfg = toBytes(meta.decoderConfig.description);
        V.data.push(chunkBytes(c)); V.key.push(c.type === 'key'); V.pts.push(Math.round(c.timestamp * fps / 1e6));
      },
      audio(c, meta) {
        if (meta && meta.decoderConfig && meta.decoderConfig.description && !S.cfg) S.cfg = toBytes(meta.decoderConfig.description);
        const sr = A.sampleRate;
        let d = c.duration ? Math.round(c.duration * sr / 1e6) : (A.kind === 'aac' ? 1024 : 960);
        if (A.kind === 'aac') d = 1024; // AAC-LC: ровно 1024 отсчёта в пакете
        S.data.push(chunkBytes(c)); S.dur.push(d);
      },
      pcm(int16) { S.pcm = int16; },
      get frames() { return V.data.length; },
      get audioPackets() { return S.data.length; },
      blob() { return build(); },
    };

    function videoTrak(mdatBase) {
      const n = V.data.length;
      // кадры без перестановки (B-кадров) — обычный случай; если есть, пишем ctts и сдвиг в elst
      let shift = 0; for (let i = 0; i < n; i++) shift = Math.max(shift, i - V.pts[i]);
      const reorder = V.pts.some((p, i) => p !== i);
      const durMedia = n, durMovie = Math.round(n * 1000 / fps);
      const avcC = box('avcC', V.cfg || zeros(0));
      const avc1 = box('avc1', zeros(6), u16(1), zeros(16), u16(W), u16(H), u32(0x480000), u32(0x480000), u32(0), u16(1), zeros(32), u16(0x18), i16(-1), avcC);
      const stts = full('stts', 0, 0, u32(1), u32(n), u32(1));
      const keys = []; V.key.forEach((k, i) => { if (k) keys.push(i + 1); });
      const stss = keys.length === n ? null : full('stss', 0, 0, u32(keys.length), keys.map(u32));
      const ctts = reorder ? full('ctts', 0, 0, ...(() => { const r = runs(V.pts.map((p, i) => p - i + shift)); return [u32(r.length), r.map(([c, v]) => [u32(c), u32(v)])]; })()) : null;
      const stsc = full('stsc', 0, 0, u32(1), u32(1), u32(1), u32(1));
      const stsz = full('stsz', 0, 0, u32(0), u32(n), V.data.map(d => u32(d.byteLength)));
      let off = mdatBase; const offs = V.data.map(d => { const o = off; off += d.byteLength; return u32(o); });
      const stco = full('stco', 0, 0, u32(n), offs);
      const stbl = box('stbl', full('stsd', 0, 0, u32(1), avc1), stts, ctts, stss, stsc, stsz, stco);
      const minf = box('minf', full('vmhd', 0, 1, zeros(8)), box('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1))), stbl);
      const hdlr = full('hdlr', 0, 0, mov ? str('mhlr') : u32(0), str('vide'), zeros(12), str('VideoHandler'), u8(0));
      const mdia = box('mdia', full('mdhd', 0, 0, u32(0), u32(0), u32(fps), u32(durMedia), u16(0x55c4), u16(0)), hdlr, minf);
      const tkhd = full('tkhd', 0, 3, u32(0), u32(0), u32(1), u32(0), u32(durMovie), zeros(8), u16(0), u16(0), u16(0), u16(0), MATRIX, u32(W << 16), u32(H << 16));
      const edts = shift ? box('edts', full('elst', 0, 0, u32(1), u32(durMovie), u32(shift), u32(0x10000))) : null;
      return { trak: box('trak', tkhd, edts, mdia), end: off, durMovie };
    }

    function audioTrak(mdatBase) {
      const sr = A.sampleRate, ch = A.channels || 2;
      let entry, sizes, durs, chunks, total;
      if (A.kind === 'pcm') {
        // MOV: «отсчёт» = один кадр PCM (2 байта × каналы); куски по 1024 кадра
        const frames = S.pcm ? S.pcm.length / ch : 0, per = 1024;
        total = frames;
        entry = box('sowt', zeros(6), u16(1), u16(0), u16(0), u32(0), u16(ch), u16(16), i16(0), u16(0), u32(sr << 16 >>> 0));
        const bytes = new Uint8Array(S.pcm.buffer, S.pcm.byteOffset, S.pcm.byteLength);
        S.data = []; for (let i = 0; i < frames; i += per) S.data.push(bytes.subarray(i * 2 * ch, Math.min(frames, i + per) * 2 * ch));
        chunks = S.data.map((d, i) => d.byteLength / (2 * ch));
        sizes = null; durs = null;
      } else {
        total = S.dur.reduce((a, b) => a + b, 0);
        const cfg = S.cfg;
        if (A.kind === 'aac') {
          const dsi = cfg && cfg.byteLength ? cfg : asc(sr, ch);
          const es = full('esds', 0, 0, desc(3, u16(2), u8(0), desc(4, u8(0x40), u8(0x15), B(3, () => { }), u32(192000), u32(192000), desc(5, dsi)), desc(6, u8(2))));
          entry = box('mp4a', zeros(6), u16(1), zeros(8), u16(ch), u16(16), u16(0), u16(0), u32(sr << 16 >>> 0), es);
        } else {
          // Opus в MP4: dOps из OpusHead (если есть) или по умолчанию
          let pre = 312, inSr = sr;
          if (cfg && cfg.byteLength >= 19) { const dv = new DataView(cfg.buffer, cfg.byteOffset, cfg.byteLength); pre = dv.getUint16(10, true); inSr = dv.getUint32(12, true); }
          const dOps = box('dOps', u8(0), u8(ch), u16(pre), u32(inSr), i16(0), u8(0));
          entry = box('Opus', zeros(6), u16(1), zeros(8), u16(ch), u16(16), u16(0), u16(0), u32(48000 << 16 >>> 0), dOps);
        }
        sizes = S.data.map(d => d.byteLength); durs = S.dur; chunks = null;
      }
      const n = S.data.length;
      const stsd = full('stsd', 0, 0, u32(1), entry);
      let stts, stsz, stsc;
      if (A.kind === 'pcm') {
        stts = full('stts', 0, 0, u32(1), u32(total), u32(1));
        stsz = full('stsz', 0, 0, u32(2 * ch), u32(total));
        const r = []; chunks.forEach((c, i) => { const l = r[r.length - 1]; if (!l || l[1] !== c) r.push([i + 1, c]); });
        stsc = full('stsc', 0, 0, u32(r.length), r.map(([first, c]) => [u32(first), u32(c), u32(1)]));
      } else {
        const r = runs(durs);
        stts = full('stts', 0, 0, u32(r.length), r.map(([c, v]) => [u32(c), u32(v)]));
        stsz = full('stsz', 0, 0, u32(0), u32(n), sizes.map(u32));
        stsc = full('stsc', 0, 0, u32(1), u32(1), u32(1), u32(1));
      }
      let off = mdatBase; const offs = S.data.map(d => { const o = off; off += d.byteLength; return u32(o); });
      const stco = full('stco', 0, 0, u32(n), offs);
      const stbl = box('stbl', stsd, stts, stsc, stsz, stco);
      const minf = box('minf', full('smhd', 0, 0, u16(0), u16(0)), box('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1))), stbl);
      const hdlr = full('hdlr', 0, 0, mov ? str('mhlr') : u32(0), str('soun'), zeros(12), str('SoundHandler'), u8(0));
      const mdia = box('mdia', full('mdhd', 0, 0, u32(0), u32(0), u32(sr), u32(total), u16(0x55c4), u16(0)), hdlr, minf);
      const durMovie = Math.round(total * 1000 / sr);
      const tkhd = full('tkhd', 0, 3, u32(0), u32(0), u32(2), u32(0), u32(durMovie), zeros(8), u16(0), u16(1), u16(0x0100), u16(0), MATRIX, u32(0), u32(0));
      return { trak: box('trak', tkhd, mdia), end: off, durMovie };
    }

    function build() {
      if (!V.data.length) throw new Error('нет кадров видео');
      if (!V.cfg) throw new Error('кодек не отдал настройки H.264');
      const hasA = !!A && (A.kind === 'pcm' ? !!(S.pcm && S.pcm.length) : S.data.length > 0);
      const ftyp = mov ? box('ftyp', str('qt  '), u32(0x200), str('qt  '))
        : box('ftyp', str('isom'), u32(0x200), str('isom'), str('iso2'), str('avc1'), str('mp41'));
      // moov строим дважды: размер не зависит от смещений, поэтому второй проход ставит верные адреса
      const make = base => {
        const v = videoTrak(base + 8);
        const a = hasA ? audioTrak(v.end) : null;
        const dur = Math.max(v.durMovie, a ? a.durMovie : 0);
        const mvhd = full('mvhd', 0, 0, u32(0), u32(0), u32(1000), u32(dur), u32(0x10000), u16(0x0100), zeros(10), MATRIX, zeros(24), u32(hasA ? 3 : 2));
        return { moov: box('moov', mvhd, v.trak, a && a.trak), end: a ? a.end : v.end };
      };
      let m = make(0);
      m = make(ftyp.byteLength + m.moov.byteLength);
      const mdatLen = m.end - (ftyp.byteLength + m.moov.byteLength);
      const mdatHead = new Uint8Array(8); new DataView(mdatHead.buffer).setUint32(0, mdatLen); mdatHead.set(str('mdat'), 4);
      const parts = [ftyp, m.moov, mdatHead, ...V.data, ...(hasA ? S.data : [])];
      V.data = []; S.data = []; S.pcm = null;
      return new Blob(parts, { type: mov ? 'video/quicktime' : 'video/mp4' });
    }
    return api;
  }
  window.MUX = { create };
})();
