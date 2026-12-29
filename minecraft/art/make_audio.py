#!/usr/bin/env python3
"""Генератор звука Cove: криты и три музыкальные петли.

Всё синтезируется с нуля (numpy/scipy), без сэмплов. Кодирование — ffmpeg/libvorbis.
Запуск:  python3 make_audio.py [crit] [slash] [thump] [night_drift] [katana] [cold_wind]
Без аргументов собирает всё.
"""
import json
import subprocess
import sys
from functools import lru_cache
from pathlib import Path

import numpy as np
from scipy.ndimage import maximum_filter1d, minimum_filter1d, uniform_filter1d
from scipy.signal import butter, istft, lfilter, resample_poly, sosfilt, stft

SR = 44100
ASSETS = Path(__file__).resolve().parent.parent / "mod/src/main/resources/assets/cove"
SOUNDS = ASSETS / "sounds"
TAU = 2 * np.pi


# ---------------------------------------------------------------- утилиты

def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def tt(dur, sr=SR):
    return np.arange(int(dur * sr)) / sr


def fade(x, a=0.001, r=0.01, sr=SR):
    """Короткие фронты, чтобы не щёлкало."""
    na, nr = max(1, int(a * sr)), max(1, int(r * sr))
    x[..., :na] *= np.linspace(0, 1, na)
    x[..., -nr:] *= np.linspace(1, 0, nr)
    return x


def filt(x, kind, fc, order=2, sr=SR):
    return sosfilt(butter(order, fc, kind, fs=sr, output="sos"), x)


def peak(x, db):
    return x * 10 ** (db / 20) / np.abs(x).max()


def encode(x, path, q):
    """float -> ogg; bitexact, чтобы повторная сборка давала тот же файл."""
    x = np.atleast_2d(x)
    path.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", str(x.shape[0]),
         "-i", "-", "-map_metadata", "-1", "-fflags", "+bitexact", "-flags:a", "+bitexact",
         "-c:a", "libvorbis", "-q:a", str(q), str(path)],
        input=x.T.astype("<f4").tobytes(), check=True)


# ---------------------------------------------------------------- криты

def make_crit():
    """Щелчок + тело 300->90 Гц + средние партиалы + металлический звон с биениями."""
    rng = np.random.default_rng(11)
    t = tt(0.46)
    f = 80 + 220 * np.exp(-t / 0.08)
    body = np.sin(TAU * np.cumsum(f) / SR + 0.9) * np.exp(-np.maximum(t - 0.075, 0) / 0.05) * (0.28 + 0.72 * np.minimum(t / 0.025, 1))
    body = np.tanh(1.7 * body) + 0.3 * np.sin(TAU * 62 * t) * np.exp(-((t - 0.085) / 0.05) ** 2)
    mid = sum(a * np.sin(TAU * fr * t + p) * np.exp(-t / d) for fr, a, d, p in (
        (245, .16, .09, .8), (480, .30, .16, .3), (560, .26, .14, 1.1), (670, .22, .13, 2.0), (1055, .23, .12, .7), (1915, .24, .12, 1.6)))
    ring = sum(a * np.sin(TAU * fr * t + p) * np.exp(-t / d) for fr, a, d, p in (
        (3290, .15, .09, .2), (5060, .70, .07, .0), (12144, .36, .06, .5), (12316, .36, .06, 1.4)))
    n = rng.standard_normal(len(t))
    click = filt(n, "bandpass", (2000, 6000)) * np.exp(-t / 0.0035) * 1.3
    grit = filt(n[::-1], "bandpass", (1000, 10500)) * np.exp(-t / 0.05) * 0.34
    x = np.tanh(1.1 * (0.85 * body + mid)) + 0.8 * (ring + click + grit)
    return peak(fade(x, 0.0003, 0.08), -1.5)


def make_slash():
    """Лезвие: шум с быстро растущей полосой и звон «шинг»."""
    rng = np.random.default_rng(5)
    t = tt(0.5)
    F, T, Z = stft(rng.standard_normal(len(t) + 2048), SR, nperseg=512, noverlap=448)
    fc = 1500 + 7500 * np.clip(T / 0.075, 0, 1) ** 1.3 - 3500 * np.clip((T - 0.075) / 0.2, 0, 1)
    Z *= np.exp(-(np.log2((F[:, None] + 50) / fc[None]) / 0.62) ** 2)
    w = istft(Z, SR, nperseg=512, noverlap=448)[1][:len(t)]
    w /= np.abs(w).max()
    env = (0.35 + 0.65 * np.minimum(t / 0.045, 1) ** 1.5) * np.exp(-np.maximum(t - 0.055, 0) / 0.045)
    edge = filt(rng.standard_normal(len(t)), "highpass", 5000) * np.exp(-t / 0.004) * 0.3
    s = np.maximum(t - 0.03, 0)
    on = np.clip((t - 0.03) / 0.006, 0, 1)
    shing = sum(a * np.sin(TAU * fr * (s + 0.0006 * s * np.exp(-s / 0.05)) + i) * np.exp(-s / d)
                for i, (fr, a, d) in enumerate(((2637, .20, .10), (3951, .26, .13), (3987, .22, .12),
                                                (5920, .28, .12), (7465, .20, .09), (7520, .18, .09), (10350, .12, .06)))) * on
    low = np.sin(TAU * (120 * t + 260 * 0.03 * (1 - np.exp(-t / 0.03)))) * np.exp(-t / 0.05) * 0.28
    x = np.tanh(1.3 * (0.95 * w * env + edge + 0.62 * shing + low))
    return peak(fade(x, 0.0003, 0.1), -1.5)


def make_thump():
    """Глухой сухой удар с лёгким перегрузом."""
    rng = np.random.default_rng(3)
    t = tt(0.34)
    f = 52 + 120 * np.exp(-t / 0.028) + 380 * np.exp(-t / 0.004)
    b = np.sin(TAU * np.cumsum(f) / SR) * np.exp(-t / 0.085)
    knock = np.sin(TAU * 235 * t) * np.exp(-t / 0.02) * 0.35
    n = filt(rng.standard_normal(len(t)), "lowpass", 1800) * np.exp(-t / 0.007) * 0.9
    x = np.tanh(2.4 * (b + knock + n) + 0.15) - np.tanh(0.15)
    x = filt(filt(x, "lowpass", 5200, 1), "highpass", 28, 1)
    return peak(fade(x, 0.0003, 0.07), -1.5)


# ---------------------------------------------------------------- инструменты

@lru_cache(None)
def cowbell(m, dur=0.42, decay=0.16, bright=9000, slide=0):
    """TR-808: два квадрата 540/800 Гц (отношение 1.4815), полосовой фильтр, перегруз."""
    sr = SR * 2
    t = tt(dur, sr)
    f = hz(m) * 2 ** (slide / 12 * np.exp(-t / 0.028))
    out = np.zeros(len(t))
    fc = max(1100, 2.3 * hz(m))
    for ratio, amp in ((1.0, 1.0), (800 / 540, 0.72)):
        z = np.exp(1j * TAU * np.cumsum(f * ratio) / sr)
        z2, w, k = z * z, z.copy(), 1
        while k * hz(m) * ratio < 13000:
            fr = k * hz(m) * ratio
            h = 1 / np.sqrt(1 + (0.75 * (fr / fc - fc / fr)) ** 2) / np.sqrt(1 + (fr / bright) ** 4)
            out += w.imag * amp * h / k
            w *= z2
            k += 2
    env = 0.5 * np.exp(-t / 0.016) + 0.5 * np.exp(-t / decay)
    x = np.tanh(2.6 * out * env)
    return fade(resample_poly(x, 1, 2), 0.0008, 0.03)


@lru_cache(None)
def koto(m, dur=1.1, bend=0.0, soft=False):
    """Щипок: аддитивная струна, высокие гармоники гаснут быстрее, подтяжка как на кото."""
    t = tt(dur)
    f = hz(m) * 2 ** ((0.25 * np.exp(-t / 0.012) + bend * np.clip((t - 0.05) / 0.09, 0, 1)) / 12)
    z = np.exp(1j * TAU * np.cumsum(f) / SR)
    w, out = z.copy(), np.zeros(len(t))
    pk, br = (0.31, 14.0) if soft else (0.13, 5.5)
    for k in range(1, int(min(28, 13000 / hz(m))) + 1):
        a = np.sin(np.pi * k * pk) / k ** (1.35 if soft else 0.75)
        out += a * w.imag * np.exp(-t * (2.2 + br * 0.16 * k ** 1.5))
        w *= z
    rng = np.random.default_rng(m)
    pick = filt(rng.standard_normal(len(t)), "bandpass", (1800, 6500)) * np.exp(-t / 0.004)
    out = out / np.abs(out).max() + (0.05 if soft else 0.22) * pick
    return fade(np.tanh(1.4 * out), 0.0008, 0.08)


@lru_cache(None)
def bell(m, dur=2.2):
    """Мягкий колокольчик для спокойного трека."""
    t = tt(dur)
    f = hz(m)
    x = sum(a * np.sin(TAU * f * r * t) * np.exp(-t / d) for r, a, d in (
        (1, 1, .75), (1.003, .5, .9), (2, .4, .45), (3.01, .18, .25), (5.4, .12, .09)))
    return fade(x / 1.8, 0.004, 0.3)


def bass808(notes, dur, drive=3.0, decay=1.1):
    """808 со слайдами: notes = [(сек, нота)], фаза непрерывная."""
    t = tt(dur)
    tgt = np.full(len(t), float(notes[0][1]))
    for at, m in notes[1:]:
        tgt[int(at * SR):] = m
    a = np.exp(-1 / (0.030 * SR))
    p = lfilter([1 - a], [1, -a], tgt - tgt[0]) + tgt[0]
    p = p + 9 * np.exp(-t / 0.011)
    ph = TAU * np.cumsum(hz(p)) / SR
    env = np.exp(-t / decay)
    x = np.sin(ph)
    d = np.tanh(drive * x * env ** 0.7 + 0.22) - np.tanh(0.22)
    d = 0.72 * d + 0.28 * np.clip(drive * 1.8 * x * env, -0.8, 0.8)
    return fade((0.45 * x + 0.75 * d) * env ** 0.5, 0.002, 0.03)


def kick(root=43.65, hard=2.6, dur=0.34):
    t = tt(dur)
    f = root + 175 * np.exp(-t / 0.017) + 1100 * np.exp(-t / 0.0035)
    x = np.sin(TAU * np.cumsum(f) / SR) * np.exp(-np.maximum(t - 0.03, 0) / 0.085)
    n = filt(np.random.default_rng(1).standard_normal(len(t)), "bandpass", (1500, 7000)) * np.exp(-t / 0.0025)
    x = np.clip(hard * x + 0.45 * n, -1, 1) * 0.75 + 0.25 * np.tanh(hard * x)
    return fade(filt(x, "lowpass", 7500, 1), 0.0004, 0.06)


def taiko(f0=72, dur=0.9):
    t = tt(dur)
    f = f0 + 60 * np.exp(-t / 0.03)
    x = np.sin(TAU * np.cumsum(f) / SR) * np.exp(-t / 0.22) + 0.4 * np.sin(TAU * np.cumsum(f * 1.59) / SR) * np.exp(-t / 0.1)
    n = filt(np.random.default_rng(8).standard_normal(len(t)), "bandpass", (200, 2600)) * np.exp(-t / 0.018)
    return fade(np.tanh(1.6 * (x + 0.7 * n)), 0.0005, 0.1)


def clap(rng, snare=0.5, tail=0.085):
    t = tt(0.34)
    n = filt(rng.standard_normal(len(t)), "bandpass", (900, 5200))
    env = sum(np.where(t >= o, np.exp(-(t - o) / 0.0045), 0) for o in (0, 0.010, 0.0205)) * 0.8
    env += np.where(t >= 0.029, np.exp(-(t - 0.029) / tail), 0)
    s = np.sin(TAU * (188 * t + 1.1 * (1 - np.exp(-t / 0.012)))) * np.exp(-t / 0.055)
    hiss = filt(rng.standard_normal(len(t)), "highpass", 4500) * np.exp(-t / 0.05) * 0.25
    return fade(np.tanh(1.5 * (n * env + snare * s + snare * hiss)), 0.0005, 0.05)


@lru_cache(None)
def hat(kind="c", var=0):
    """Тарелка: шесть металлических квадратов 808 + шум."""
    dur = {"c": 0.09, "o": 0.34, "x": 1.9}[kind]
    d = {"c": 0.021, "o": 0.11, "x": 0.5}[kind]
    rng = np.random.default_rng(40 + var)
    t = tt(dur)
    m = sum(np.sign(np.sin(TAU * f * (1 + 0.012 * var) * 1.7 * t + i)) for i, f in enumerate((205.3, 304.4, 369.6, 522.7, 540, 800)))
    x = 0.16 * m + 0.55 * rng.standard_normal(len(t))
    x = filt(filt(x, "highpass", 6200, 4), "lowpass", 13500, 2) * np.exp(-t / d)
    return fade(x, 0.0006, 0.02 if kind == "c" else 0.08)


VOWELS = {"a": ((680, 130, 1), (1120, 160, .6), (2600, 300, .16)), "o": ((400, 100, 1), (780, 130, .5), (2500, 300, .07)),
          "u": ((310, 90, 1), (690, 120, .25), (2300, 300, .03))}


@lru_cache(None)
def choir(notes, dur, vowel="o", seed=0, att=0.5, rel=0.7):
    """Хор: расстроенные голоса, гармоники взвешены формантами. Возвращает стерео."""
    rng = np.random.default_rng(seed)
    t = tt(dur + rel)
    out = np.zeros((2, len(t)))
    for m in notes:
        for v in range(4):
            det = rng.uniform(-9, 9) / 100
            vib = 0.10 * np.sin(TAU * rng.uniform(4.4, 5.6) * t + rng.uniform(0, 6)) * np.clip(t / 0.8, 0, 1)
            f = hz(m + det + vib)
            z = np.exp(1j * (TAU * np.cumsum(f) / SR + rng.uniform(0, 6)))
            w, s, f0 = z.copy(), np.zeros(len(t)), hz(m)
            for k in range(1, int(min(26, 4200 / f0)) + 1):
                g = 0.10 + sum(a * np.exp(-((k * f0 - fc) / bw) ** 2 / 2) for fc, bw, a in VOWELS[vowel])
                s += w.imag * g / k ** 0.6
                w *= z
            pan = (v + 0.5) / 4 * 0.9 + 0.05
            out[0] += s * np.cos(pan * np.pi / 2)
            out[1] += s * np.sin(pan * np.pi / 2)
    env = np.clip(t / att, 0, 1) ** 1.5 * np.clip((dur + rel - t) / rel, 0, 1)
    return out * env / len(notes)


def riser(dur, seed=0, lo=400, hi=9000):
    """Нарастающий шум перед дропом."""
    n = int(dur * SR)
    F, T, Z = stft(np.random.default_rng(seed).standard_normal((2, n + 2048)), SR, nperseg=1024)
    fc = lo * (hi / lo) ** np.clip(T / dur, 0, 1)
    Z *= np.exp(-(np.log2((F[:, None] + 40) / fc[None]) / 0.7) ** 2)
    x = istft(Z, SR, nperseg=1024)[1][:, :n]
    x *= (np.arange(n) / n) ** 2.2 / np.abs(x).max()
    return fade(x, 0.01, 0.012)


# ---------------------------------------------------------------- кольцевой секвенсор

class Track:
    """Все события и эффекты считаются по кругу, поэтому стык петли бесшовный."""

    def __init__(self, bpm, bars, swing, seed):
        self.bpm, self.bars, self.swing = bpm, bars, swing
        self.step = 60 / bpm / 4
        self.n = int(round(bars * 16 * self.step * SR))
        self.rng = np.random.default_rng(seed)
        self.bus = {}
        self.kicks = []

    def at(self, bar, step, human=0.0):
        s = np.floor(step)
        off = self.swing if int(s) % 2 else 0.0  # свинг на нечётных шестнадцатых
        return (bar * 16 + step + off) * self.step + self.rng.normal(0, 1) * human

    def add(self, bus, x, sec, gain=1.0, pan=0.0):
        b = self.bus.setdefault(bus, np.zeros((2, self.n)))
        p = int(round(sec * SR)) % self.n
        if x.ndim == 1:
            a = (pan + 1) * np.pi / 4
            x = np.stack([x * np.cos(a), x * np.sin(a)]) * 1.4142
        x = x * gain
        while x.shape[1]:
            m = min(x.shape[1], self.n - p)
            b[:, p:p + m] += x[:, :m]
            x, p = x[:, m:], 0

    # --- эффекты по кругу
    def eq(self, x, lo=None, hi=None, order=2, bells=()):
        """Фильтр в частотной области; bells = (частота, октавы, дБ)."""
        f = np.fft.rfftfreq(self.n, 1 / SR)
        h = np.ones(len(f))
        if lo:
            h *= 1 / np.sqrt(1 + (lo / np.maximum(f, 1e-3)) ** (2 * order))
        if hi:
            h *= 1 / np.sqrt(1 + (f / hi) ** (2 * order))
        for fc, o, db in bells:
            h *= 10 ** (db / 20 * np.exp(-(np.log2(np.maximum(f, 1) / fc) / o) ** 2))
        return np.fft.irfft(np.fft.rfft(x) * h, self.n)

    def reverb(self, x, rt=1.8, pre=0.018, lo=250, hi=6500, seed=9):
        rng = np.random.default_rng(seed)
        t = tt(rt * 1.3)
        ir = np.zeros((2, self.n))
        i0 = int(pre * SR)
        for band, k in (((lo, 900), 1.0), ((900, 3000), 0.8), ((3000, hi), 0.45)):
            nz = filt(rng.standard_normal((2, len(t))), "bandpass", band) * np.exp(-6.9 * t / (rt * k))
            ir[:, i0:i0 + len(t)] += nz * (1.0 if k == 1.0 else k)
        ir /= np.sqrt((ir ** 2).sum(1, keepdims=True))
        return np.fft.irfft(np.fft.rfft(x) * np.fft.rfft(ir), self.n)

    def delay(self, x, steps, fb=0.45, taps=5, hi=4500):
        """Пинг-понг, кратный шестнадцатым."""
        out, y = np.zeros_like(x), self.eq(x, 300, hi, 1)
        for k in range(1, taps + 1):
            y = y[::-1]
            out += fb ** k * np.roll(y, int(round(k * steps * self.step * SR)), axis=1)
        return out

    def duck(self, depth, rel):
        """Сайдчейн от бочки."""
        g = np.zeros(self.n)
        t = tt(rel * 2.2)
        c = np.exp(-(t / rel) ** 1.6 * 2.2)
        for s, v in self.kicks:
            p = int(round(s * SR)) - int(0.004 * SR)
            idx = (p + np.arange(len(t))) % self.n
            g[idx] = np.maximum(g[idx], c * v)
        g = uniform_filter1d(g, int(0.004 * SR), mode="wrap")
        return 1 - depth * np.clip(g, 0, 1)

    # --- ритм
    def kick_pat(self, bar, steps, snd, bus="kick"):
        for s, v in steps:
            sec = self.at(bar, s)
            self.add(bus, snd, sec, v)
            self.kicks.append((sec % (self.n / SR), min(1, v + 0.05)))

    def hats(self, bar, pat, gain=1.0):
        """Строка из 16 символов: цифра — сила, o — открытый."""
        for s, c in enumerate(pat):
            if c == ".":
                continue
            v = 0.85 if c == "o" else int(c) / 9
            v *= self.rng.uniform(0.86, 1.08)
            self.add("hat", hat("o" if c == "o" else "c", int(self.rng.integers(4))), self.at(bar, s, 0.0016),
                     v * gain, 0.22 * np.sin(s * 1.3 + bar))

    def roll(self, bar, step, n, length, v0=0.3, v1=0.95, bus="hat", snd=None, pan=0.3):
        """Дробь: n ударов на length шагов с нарастанием."""
        for i in range(n):
            u = i / max(1, n - 1)
            x = hat("c", i % 4) if snd is None else snd
            self.add(bus, x, self.at(bar, 0) + (step + i * length / n) * self.step, v0 + (v1 - v0) * u, pan * (2 * u - 1))

    def bass(self, bar, groups, drive=3.0, decay=1.1, gain=1.0):
        for s, d, notes in groups:
            if isinstance(notes, int):
                notes = [(0, notes)]
            self.add("bass", bass808([(o * self.step, m) for o, m in notes], d * self.step, drive, decay), self.at(bar, s), gain)

    # --- сведение
    def level(self, name, db):
        """Приводит громкие места шины к заданному RMS (окно 100 мс, 95-й перцентиль)."""
        x = self.bus[name]
        r = np.sqrt(np.maximum(uniform_filter1d((x ** 2).mean(0), int(0.1 * SR), mode="wrap")[::512], 0))
        r = r[r > r.max() * 0.03]
        self.bus[name] = x * 10 ** (db / 20) / np.percentile(r, 95)

    def master(self, lufs=-14.0, ceil=-2.0, drive=1.0):
        x = sum(self.bus.values())
        x = self.eq(x, 27, 16500, 2)
        # общий компрессор
        env = np.sqrt(np.maximum(uniform_filter1d((x ** 2).mean(0), int(0.12 * SR), mode="wrap"), 0))
        thr = np.percentile(env, 70)
        g = np.where(env > thr, (env / thr) ** -0.33, 1.0)
        x = x * uniform_filter1d(g, int(0.08 * SR), mode="wrap")
        x /= np.percentile(np.abs(x), 99.9)
        # мягкий клиппер с передискретизацией ×2 по кругу
        pad = 4096
        w = np.concatenate([x[:, -pad:], x, x[:, :pad]], 1)
        w = np.tanh(drive * resample_poly(w, 2, 1, axis=1)) / np.tanh(drive)
        x = resample_poly(w, 1, 2, axis=1)[:, pad:pad + self.n]
        x -= x.mean(1, keepdims=True)
        c = 10 ** (ceil / 20)
        g0 = 10 ** ((lufs - loudness(x)) / 20)
        for _ in range(4):
            y = x * g0
            pk = maximum_filter1d(np.abs(y).max(0), 265, mode="wrap")
            gr = np.minimum(1, c / np.maximum(pk, 1e-9))
            gr = uniform_filter1d(minimum_filter1d(gr, 265, mode="wrap"), 265, mode="wrap")
            y = y * gr
            g0 *= 10 ** ((lufs - loudness(y)) / 20)
        self.gr = 20 * np.log10(gr.min())
        return y


def loudness(x):
    """Интегральная громкость BS.1770 (два порога)."""
    y = lfilter([1.5308412300498355, -2.6509799951536985, 1.1690790799210682], [1, -1.6636551132560204, 0.7125954280732254], x)
    y = lfilter([1, -2, 1], [1, -1.9891696736297957, 0.9891990357870394], y)
    h = int(0.1 * SR)
    p = (y[:, :y.shape[1] // h * h] ** 2).reshape(2, -1, h).mean(2).sum(0)
    p = np.convolve(p, np.ones(4) / 4, "valid")
    p = p[p > 10 ** (-6.9309)]
    p = p[p > p.mean() * 0.1]
    return -0.691 + 10 * np.log10(p.mean())


# ---------------------------------------------------------------- Night Drift, фа минор, 130

def night_drift():
    T = Track(130, 40, 0.16, 130)
    K, CL = kick(43.65, 2.9), [clap(T.rng) for _ in range(4)]
    # фразы: (шаг, нота, сила, слайд)
    A = [[(0, 72, 1, 0), (3, 72, .7, 0), (6, 68, .9, 0), (10, 70, .8, 0), (12, 72, .75, -2), (14, 75, .95, 0)],
         [(0, 73, 1, 2), (3, 72, .75, 0), (6, 68, .9, 0), (10, 65, .85, 0), (12, 67, .7, 0), (14, 68, .85, 0)],
         [(0, 72, 1, 0), (3, 72, .7, 0), (6, 77, 1, -5), (10, 75, .85, 0), (12, 72, .75, 0), (14, 70, .85, 0)],
         [(0, 73, 1, 0), (3, 70, .8, 0), (6, 65, .85, 0), (10, 67, .9, 0), (12, 67, .65, 0), (13, 67, .75, 0), (14, 63, .9, 4)]]
    A2 = A[:3] + [[(0, 73, 1, 0), (3, 70, .8, 0), (6, 77, .95, -4), (8, 75, .8, 0), (10, 72, .85, 0),
                   (12, 70, .7, 0), (13.33, 67, .75, 0), (14.67, 63, .85, 0)]]
    B = [[(0, 77, 1, 0), (2, 77, .6, 0), (3, 75, .85, 0), (6, 72, .9, 0), (8, 77, .95, 0), (10, 75, .7, 0), (11, 72, .8, 0), (14, 70, .85, 0)],
         [(0, 68, 1, 0), (3, 68, .75, 0), (6, 70, .85, 0), (8, 72, .9, -2), (11, 73, .85, 0), (14, 72, .8, 0)],
         [(0, 75, 1, 0), (2, 75, .6, 0), (3, 72, .85, 0), (6, 70, .9, 0), (8, 75, .95, 0), (10, 72, .7, 0), (11, 70, .8, 0), (14, 67, .85, 0)],
         [(0, 70, 1, 0), (3, 73, .85, 0), (6, 77, .95, -4), (8, 79, 1, -2), (10, 75, .8, 0), (12, 72, .85, 0), (14, 67, .8, 5)]]
    SLOW = [[(0, 72, 1, 0), (7, 68, .7, 0), (10, 70, .6, 0)], [(0, 73, 1, -1), (10, 72, .7, 0)],
            [(0, 77, 1, -2), (8, 75, .75, 0), (14, 72, .5, 0)], [(0, 73, .95, 0), (8, 67, .8, 0), (14, 70, .5, 0)]]
    bassA = [[(0, 5.6, 29), (6, 3.6, 29), (10, 5.9, [(0, 29), (2.5, 41), (4.5, 39)])],
             [(0, 5.6, 37), (6, 3.6, 37), (10, 5.9, [(0, 37), (3, 32), (4.6, 31)])],
             [(0, 2.8, 29), (3, 2.8, 29), (6, 3.6, 29), (10, 5.9, [(0, 29), (2.5, 41)])],
             [(0, 7.4, [(0, 34), (5.5, 37)]), (10, 5.9, [(0, 36), (2.8, 43), (4.4, 31)])]]
    kickA = [[(0, 1), (6, .8), (10, .95)], [(0, 1), (3, .7), (10, .95), (13, .6)],
             [(0, 1), (3, .7), (6, .85), (10, .95)], [(0, 1), (7, .7), (10, .95), (14, .75)]]
    hA = ["8.5.7.5.8.5.7.53", "8.5.735.8.5.7.5.", "8.537.5.8.5.7.5.", "8.5.7.5.8.35...."]
    rootsB = [29, 37, 32, 34]
    chords = [(53, 60, 65, 68), (49, 56, 61, 65), (53, 60, 63, 68), (46, 53, 58, 61)]

    def mel(bar, ph, g=1.0, br=9000, dec=.16, up=0, bus="lead"):
        for s, m, v, sl in ph:
            T.add(bus, cowbell(m + up, .55 if dec > .2 else .42, dec, br, sl), T.at(bar, s, .0025),
                  g * v * T.rng.uniform(.93, 1.05), 0.12 * np.sin(m))

    for b in range(40):
        sec, i, q = b // 8, b % 8, b % 4
        drop = sec in (1, 2, 4)
        # хор на каждом такте, в дропах тише
        T.add("pad", choir(chords[q], 16 * T.step, "a" if sec == 3 else "o", b % 4, .25 if drop else .5), T.at(b, 0), .55 if drop else 1)
        if sec == 0:  # вступление: фильтр открывается
            mel(b, (A if i < 4 else A2)[q], .55 + .05 * i, 900 * 1.36 ** i, .2)
            T.hats(b, "5...4...5...4.3." if i < 4 else hA[q], .5 + .05 * i)
            if i < 4:
                T.bass(b, [(0, 14.5, [(0, (29, 37, 29, 34)[i]), (12, (29, 32, 29, 36)[i])])], 2.2, 1.0, .75)
            if i >= 4 and i < 7:
                T.kick_pat(b, [(0, .85), (10, .7)], K)
                T.add("clap", CL[q], T.at(b, 8), .7)
                T.bass(b, bassA[q][:1], 2.4, .9, .8)
            if i == 7:
                T.roll(b, 8, 12, 8, .2, .9, "clap", CL[1] * .6, .2)
                T.bass(b, [(0, 7, 34)], 2.4, .9, .8)
        elif sec in (1, 2):  # дроп A
            mel(b, (A if i < 4 else A2)[q], 1)
            T.kick_pat(b, kickA[q], K)
            T.add("clap", CL[q], T.at(b, 8), 1)
            T.bass(b, bassA[q], 3.3)
            T.hats(b, hA[q])
            if q == 1:
                T.roll(b, 14, 6, 2, .35, .9)
            if q == 3:
                T.roll(b, 11, 3, 2, .4, .7); T.roll(b, 13, 6, 3, .3, 1)
            if sec == 2:  # второй круг: подголосок и призрачные хлопки
                for s, m, v in ([(4, 77, .6), (13, 80, .5)], [(5, 77, .55), (8, 73, .5)], [(4, 80, .6), (13, 77, .5)], [(4, 77, .55), (11, 79, .5)])[q]:
                    mel(b, [(s, m, v, 0)], .75, 7000, .1, 0, "lead2")
                T.add("clap", CL[(q + 1) % 4], T.at(b, 15 if q % 2 else 5, .002), .28)
                if q % 2:
                    T.hats(b, "......o.......o.", .7)
            if i == 7 and sec == 2:
                T.roll(b, 12, 8, 4, .3, .9, "clap", CL[2] * .7, .3)
        elif sec == 3:  # брейкдаун
            mel(b, SLOW[q], .95, 3200 if i < 4 else 5200, .34)
            if i in (0, 2, 4):
                T.bass(b, [(0, 15, [(0, (29, 0, 29)[q] if q != 1 else 37)])], 1.9, 1.3, .75)
            if i >= 2:
                T.hats(b, "4...3...4...3..." if i < 4 else "6.3.5.3.6.3.5.35", .6)
            if i in (4, 5, 6):
                T.add("clap", CL[q], T.at(b, 8), .7)
                T.kick_pat(b, [(0, .7)], K)
            if i == 6:
                T.roll(b, 0, 8, 16, .25, .55, "clap", CL[0] * .7, .1)
            if i == 7:
                T.roll(b, 0, 8, 8, .5, .75, "clap", CL[0] * .7, .1); T.roll(b, 8, 12, 6, .55, 1, "clap", CL[0] * .7, .2)
        else:  # дроп B: прямая бочка, хлопок на 2 и 4
            mel(b, B[q], 1)
            r = rootsB[q]
            if q == 3:
                T.bass(b, [(2, 1.8, 34), (6, 1.8, 34), (8, 1.6, 36), (10, 5.8, [(0, 36), (2, 48), (4, 31)])], 3.6)
            else:
                T.bass(b, [(0, 1.7, r), (2, 1.8, r), (6, 1.8, r), (7.95, 1.8, r), (10, 3.2, [(0, r), (1.6, r + 12)]),
                           (14, 1.9, [(0, r + 12), (.7, (39, 32, 36)[q])])], 3.6)
            fill = i == 7
            T.kick_pat(b, [(0, 1), (4, .9), (8, 1)] + ([(10, .7)] if fill else [(12, .9), (14.96, .5)]), K)
            T.add("clap", CL[q], T.at(b, 4), .95); T.add("clap", CL[(q + 2) % 4], T.at(b, 12), 1)
            T.hats(b, "6.o36.o.6.o.6.o4" if q % 2 else "6.o.6.o36.o.6.o.", .85)
            if q == 1:
                T.roll(b, 14, 6, 2, .3, .8)
            if fill:
                T.roll(b, 12, 9, 4, .3, .95, "clap", CL[3] * .7, .3)
    for b in (0, 8, 16, 24, 32):
        T.add("fx", hat("x"), T.at(b, 0), .8, -.2); T.add("fx", taiko(48, .9), T.at(b, 0), .5)
    for b, l in ((6, 2), (15, 1), (22, 2), (30, 2), (39, 1)):
        T.add("fx", riser(l * 16 * T.step, b), T.at(b, 0), .9)
        T.add("fx", hat("x")[::-1], T.at(b + l, 0) - 1.9, .6, .3)

    dk = T.duck(.72, .17)
    B_ = T.bus
    B_["bass"] = T.eq(B_["bass"], 30, 2600, 1, ((230, 1.1, 5.5),)) * dk
    lead = T.eq(B_["lead"], 260, None, 2, ((900, .9, 2.0),))
    B_["lead"] = lead + .30 * T.delay(lead, 3) + .22 * T.reverb(lead, 1.5)
    B_["lead"] *= 1 - .3 * (1 - dk)
    l2 = T.eq(B_["lead2"], 400)
    B_["lead2"] = .7 * l2 + .5 * T.delay(l2, 3, .55) + .4 * T.reverb(l2, 1.9)
    B_["pad"] = (T.eq(B_["pad"], 170, 4200) + .6 * T.reverb(B_["pad"], 2.6)) * T.duck(.75, .24)
    B_["clap"] = T.eq(B_["clap"], 140) + .16 * T.reverb(B_["clap"], .9)
    B_["fx"] = B_["fx"] + .25 * T.reverb(B_["fx"], 2.2)
    for n, d in (("kick", -9), ("bass", -11), ("clap", -11.5), ("hat", -22.5), ("lead", -13.5), ("lead2", -22), ("pad", -22), ("fx", -21)):
        T.level(n, d)
    vinyl(T, -52)
    return T, T.master(-14, -2.4, .75)


def vinyl(T, db):
    """Лёгкий шум плёнки и треск."""
    n = T.eq(T.rng.standard_normal((2, T.n)), 500, 5000, 1)
    c = np.zeros((2, T.n))
    k = int(T.n / SR * 7)
    c[T.rng.integers(0, 2, k), T.rng.integers(0, T.n, k)] = T.rng.exponential(1, k) * T.rng.choice([-1, 1], k)
    c = T.eq(c, 900, 5500, 2)
    T.bus["vinyl"] = n / n.std() * 10 ** (db / 20) + c / np.abs(c).max() * 10 ** ((db + 26) / 20)


# ---------------------------------------------------------------- Katana, ми (E F A B C), 150

def katana():
    T = Track(150, 48, 0.08, 150)
    K, CL, TK = kick(41.2, 3.4, .28), [clap(T.rng, .7, .07) for _ in range(4)], [taiko(66), taiko(88, .7), taiko(112, .5)]
    # кото: (шаг, нота, сила, подтяжка)
    A = [[(0, 76, 1, 0), (3, 77, .8, 0), (6, 76, .85, 0), (8, 72, .9, 0), (11, 71, .8, 0), (14, 69, .85, 0)],
         [(0, 71, 1, 0), (2, 72, .7, 0), (4, 71, .8, 0), (7, 69, .85, 0), (10, 65, .9, 0), (12, 64, .9, 0)],
         [(0, 69, 1, 0), (3, 71, .8, 0), (6, 72, .85, 0), (8, 76, .95, 0), (11, 77, .85, 0), (14, 81, .95, 0)],
         [(0, 77, 1, 0), (4, 76, .85, 0), (6, 72, .75, 0), (8, 71, .95, 1), (12, 71, .7, 0), (13, 72, .75, 0), (14, 71, .7, 0), (15, 69, .8, 0)]]
    A2 = A[:3] + [[(0, 77, 1, 0), (2, 76, .7, 0), (4, 72, .8, 0), (6, 71, .85, 0), (8, 69, .8, 0), (10, 65, .9, 0), (12, 64, 1, 1), (15, 71, .6, 0)]]
    # быстрые шестнадцатые для второго дропа
    R = [[(s, m, v, 0) for s, m, v in zip(range(16), (76, 71, 72, 76, 77, 76, 72, 71, 76, 71, 72, 76, 81, 77, 76, 72), (1, .5, .6, .9, .6, .5, .85, .5, .95, .5, .6, .9, .7, .6, .85, .6))],
         [(s, m, v, 0) for s, m, v in zip((0, 1, 3, 4, 6, 7, 8, 10, 11, 12, 14), (77, 72, 69, 77, 72, 69, 76, 72, 71, 69, 65), (1, .6, .85, .6, .85, .5, .95, .6, .85, .6, .8))],
         [(s, m, v, 0) for s, m, v in zip(range(16), (69, 64, 69, 72, 71, 69, 72, 76, 69, 72, 76, 81, 77, 76, 72, 71), (1, .5, .6, .9, .6, .5, .85, .5, .95, .5, .6, .95, .7, .6, .85, .6))],
         [(0, 77, 1, 0), (3, 76, .9, 0), (6, 72, .9, 0), (8, 71, .95, 1), (11, 69, .8, 0), (12, 65, .75, 0), (13.33, 69, .8, 0), (14.67, 71, .85, 0)]]
    SLOW = [[(0, 76, 1, 1), (8, 72, .75, 0), (11, 71, .6, 0)], [(0, 69, .95, 0), (6, 71, .6, 0), (8, 65, .8, 0)],
            [(0, 72, 1, 0), (6, 76, .75, 0), (10, 81, .85, 0)], [(0, 77, .95, 0), (6, 76, .7, 0), (10, 71, .85, 1)]]
    roots = [28, 29, 33, 29]
    bell_r = [[(0, 64, 1), (3, 64, .7), (6, 65, .9), (10, 64, .8), (13, 60, .8)], [(0, 65, 1), (3, 65, .7), (6, 69, .9), (10, 65, .8), (14, 64, .7)],
              [(0, 69, 1), (3, 69, .7), (6, 71, .9), (10, 72, .85), (13, 69, .8)], [(0, 65, 1), (3, 69, .8), (6, 65, .9), (10, 64, .95), (13, 59, .8)]]
    chords = [(52, 59, 64, 71), (53, 57, 65, 72), (57, 60, 64, 69), (53, 57, 65, 69)]

    def lead(bar, ph, g=1.0, soft=False, dur=1.1, up=0):
        for s, m, v, bd in ph:
            T.add("koto", koto(m + up, dur, bd, soft), T.at(bar, s, .003), g * v * T.rng.uniform(.92, 1.05), .3 * np.sin(m * .9))

    def bells(bar, ph, g=1.0, up=0, br=9000):
        for s, m, v in ph:
            T.add("cow", cowbell(m + up, .36, .12, br), T.at(bar, s, .002), g * v * T.rng.uniform(.93, 1.05), -.15 * np.cos(m))

    def gallop(bar, q, slide):
        """Бас скачет между ударами бочки."""
        r = roots[q]
        if q == 3:
            g = [(1, .9, r), (2, 1.8, r), (5, .9, r), (6, 1.8, r), (8, 1.7, 28), (10, 1.8, 28), (12, 3.9, [(0, 28), (1.2, 40), (2.6, 35)])]
        else:
            g = [(0, .9, r), (1, .9, r), (2, 1.8, r), (5, .9, r), (6, 1.8, r), (8, .9, r), (9, .9, r), (10, 1.8, r)]
            g += [(12.9, 3, [(0, r), (.9, r + 12), (2, roots[q + 1])])] if slide else [(13, .9, r), (14, 1.8, r + (0, 0, 2)[q])]
        T.bass(bar, g, 4.2, .8)

    for b in range(48):
        sec, i, q = b // 8, b % 8, b % 4
        fill = i == 7
        drop = sec in (1, 2, 4)
        T.add("pad", choir(chords[q], 16 * T.step, "a" if sec in (3, 5) else "o", 20 + q, .2), T.at(b, 0), .55 if drop else 1)
        if sec == 0:  # вступление: кото и тайко
            lead(b, (A if i < 4 else A2)[q], .9)
            for s, k, v in ([(0, 0, 1), (6, 1, .5), (8, 0, .7), (14, 2, .5)], [(0, 0, 1), (3, 1, .5), (8, 0, .7), (12, 1, .6), (14, 2, .6)])[q % 2]:
                T.add("taiko", TK[k], T.at(b, s, .003), v, .25 * (k - 1))
            if i % 2 == 0:
                T.bass(b, [(0, 15, roots[q])], 2.0, 1.0, .7)
            if i >= 4:
                T.hats(b, "7.4.6.4.7.4.6.45", .75)
                T.kick_pat(b, [(0, .8), (8, .7)], K)
            if fill:
                T.roll(b, 8, 16, 8, .2, 1, "clap", CL[0] * .7, .2)
        elif sec in (1, 2, 4):  # дропы
            if sec == 1:
                lead(b, (A if i < 4 else A2)[q])
                bells(b, bell_r[q], .55)
            elif sec == 2:  # мелодия у ковбелла, кото отвечает
                bells(b, [(s, m, v) for s, m, v, _ in (A if i < 4 else A2)[q]], 1)
                lead(b, ([(4, 88, .6, 0), (5, 84, .5, 0), (12, 83, .6, 0)], [(9, 81, .6, 0), (14, 83, .5, 0), (15, 84, .6, 0)],
                         [(4, 88, .6, 0), (10, 84, .6, 0)], [(2, 81, .5, 0), (10, 83, .6, 1)])[q], .85)
            else:
                lead(b, R[q], .95, dur=.7)
                bells(b, bell_r[q], .7, 12 if i >= 4 else 0)
            gallop(b, q, sec != 1 or q == 1)
            T.kick_pat(b, [(0, 1), (4, .95), (8, 1)] + ([(10, .7), (11, .7)] if fill else [(12, .95)] + ([(15, .55)] if q % 2 else [])), K)
            T.add("clap", CL[q], T.at(b, 4), .95); T.add("clap", CL[(q + 1) % 4], T.at(b, 12), 1)
            if sec != 1:
                T.add("clap", CL[(q + 2) % 4], T.at(b, 7 if q % 2 else 15, .002), .25)
            T.hats(b, ("7.o46.o.7.o46.o5", "7.o.6.o47.o.6.o.")[q % 2] if sec != 1 else ("8.6.7.6.8.6.7.65", "8.6.7.638.6.7...")[q % 2], .9)
            if q % 2:
                T.roll(b, 14, 6 if q == 1 else 8, 2, .3, .95)
            if fill:
                T.roll(b, 12, 8, 4, .35, 1, "clap", CL[3] * .7, .3)
                for k, s in enumerate((12, 13, 14, 15)):
                    T.add("taiko", TK[2 - k // 2], T.at(b, s), .8, .4 - .25 * k)
        elif sec == 3:  # брейкдаун
            lead(b, SLOW[q], 1, True, 2.0)
            lead(b, [(s, m, .32 + .02 * s, 0) for s, m in zip((2, 3, 4, 5, 12, 13, 14, 15), (88, 88, 84, 83, 81, 83, 84, 83))], .55, True)
            if i % 2 == 0:
                T.add("taiko", TK[0], T.at(b, 0), 1); T.add("taiko", TK[1], T.at(b, 10, .003), .5, .3)
                T.bass(b, [(0, 14, [(0, roots[q]), (12, roots[q + 1])])], 1.9, 1.2, .7)
            if i >= 4:
                T.hats(b, "6.3.5.3.6.3.5.34", .65)
                T.add("clap", CL[q], T.at(b, 8), .6)
            if i == 6:
                T.roll(b, 0, 8, 16, .25, .5, "clap", CL[0] * .7, .1)
            if fill:
                T.roll(b, 0, 8, 8, .5, .7, "clap", CL[0] * .7, .1); T.roll(b, 8, 14, 7, .5, 1, "clap", CL[0] * .7, .2)
        else:  # финал: полутемп, длинные слайды
            lead(b, (A2 if i < 4 else R)[q], .9, dur=.9)
            bells(b, bell_r[q], .8)
            r = roots[q]
            T.bass(b, [(0, 5.6, r), (6, 3.7, [(0, r), (2.2, r + 12)]), (10, 5.8, [(0, r + 12), (1.4, r), (4, (29, 33, 29, 28)[q])])], 4.0, 1.1)
            T.kick_pat(b, ([(0, 1), (6, .85), (10, .95)], [(0, 1), (3, .7), (6, .85), (10, .95), (14, .6)])[q % 2], K)
            T.add("clap", CL[q], T.at(b, 8), 1.05); T.add("taiko", TK[1], T.at(b, 8), .5)
            T.hats(b, "8.5.7.5.8.5.7.53", .95)
            T.roll(b, 12 if q % 2 else 5, 8 if q % 2 else 6, 4 if q % 2 else 2, .3, .95)
            if fill:
                T.roll(b, 10, 12, 6, .3, 1, "clap", CL[3] * .7, .3)
    for b in range(0, 48, 8):
        T.add("fx", hat("x"), T.at(b, 0), .8, -.2); T.add("fx", taiko(46, .9), T.at(b, 0), .55)
    for b, l in ((6, 2), (15, 1), (23, 1), (30, 2), (39, 1), (46, 2)):
        T.add("fx", riser(l * 16 * T.step, 70 + b), T.at(b, 0), .8)
        T.add("fx", peak(make_slash(), -4), T.at(b + l, 0) - .06, .45, .3)

    dk = T.duck(.8, .13)
    B_ = T.bus
    B_["bass"] = T.eq(B_["bass"], 30, 3000, 1, ((230, 1.1, 5.5),)) * dk
    k = T.eq(B_["koto"], 220, None, 2, ((2600, .8, 2),))
    B_["koto"] = (k + .24 * T.delay(k, 3, .42) + .2 * T.reverb(k, 1.6)) * (1 - .25 * (1 - dk))
    c = T.eq(B_["cow"], 280)
    B_["cow"] = c + .2 * T.delay(c, 6, .4, 3) + .15 * T.reverb(c, 1.1)
    B_["pad"] = (T.eq(B_["pad"], 180, 4000) + .5 * T.reverb(B_["pad"], 2.4)) * T.duck(.8, .19)
    B_["clap"] = T.eq(B_["clap"], 150) + .13 * T.reverb(B_["clap"], .8)
    B_["taiko"] = B_["taiko"] + .25 * T.reverb(B_["taiko"], 1.8, lo=120)
    B_["fx"] = B_["fx"] + .2 * T.reverb(B_["fx"], 2.0)
    for n, d in (("kick", -8.5), ("bass", -11), ("clap", -11.5), ("hat", -22), ("koto", -13), ("cow", -15), ("pad", -23), ("taiko", -16), ("fx", -21)):
        T.level(n, d)
    return T, T.master(-14, -2.4, .95)


# ---------------------------------------------------------------- Cold Wind, ля минор, 90

def cold_wind():
    T = Track(90, 32, 0.22, 90)
    t = tt(.3)
    K = fade(np.tanh(1.3 * np.sin(TAU * np.cumsum(50 + 90 * np.exp(-t / .02)) / SR) * np.exp(-t / .1)), .001, .05)
    SN = [filt(clap(T.rng, .5, .06), "lowpass", 5200) for _ in range(4)]
    chords = [(57, 64, 67, 71, 72), (53, 60, 64, 69), (50, 57, 65, 69, 76), (52, 59, 62, 67),
              (57, 64, 67, 72), (53, 60, 67, 69), (48, 55, 64, 71), (55, 59, 62, 69)]
    roots = [33, 29, 38, 28, 33, 29, 36, 31]
    M = [[(0, 76, 1), (6, 74, .7), (8, 72, .85), (14, 71, .6)], [(0, 69, .95), (6, 72, .7), (10, 76, .8)],
         [(0, 77, 1), (6, 76, .75), (10, 72, .8)], [(0, 71, .95), (8, 67, .7), (11, 69, .55), (14, 71, .6)],
         [(0, 72, 1), (6, 74, .7), (8, 76, .85), (14, 79, .7)], [(0, 77, .9), (3, 76, .6), (8, 72, .8)],
         [(0, 76, 1), (6, 74, .7), (10, 71, .75), (14, 67, .55)], [(0, 69, .9), (8, 71, .7), (14, 74, .5)]]
    V = [[(4, 84, .5), (12, 83, .4)], [(5, 81, .45)], [(4, 81, .5), (13, 84, .4)], [(6, 79, .45), (12, 74, .4)],
         [(4, 84, .5)], [(6, 81, .45), (13, 79, .4)], [(4, 83, .5), (12, 79, .4)], [(5, 74, .45), (10, 79, .4)]]
    for b in range(32):
        sec, q = b // 8, b % 8
        beat = sec in (1, 3)
        T.add("pad", choir(chords[q], 16 * T.step, "u" if sec in (0, 1) else "o", 50 + q, 1.0, 1.4), T.at(b, 0), .8 if beat else 1)
        if sec != 2:  # тема
            for s, m, v in M[q]:
                T.add("bell", bell(m), T.at(b, s, .006), v * T.rng.uniform(.9, 1.05) * (.85 if sec == 0 else 1), .2 * np.sin(m))
        if sec in (1, 2, 3):  # перебор мягкой струны по аккорду
            c = chords[q]
            order = (0, 2, 3, 1, 2, 3, 2, 1) if q % 2 == 0 else (0, 1, 3, 2, 1, 3, 2, 3)
            for k, o in enumerate(order):
                if sec != 2 and k in (3, 6):
                    continue
                T.add("pluck", koto(c[o] + (12 if sec == 2 and k > 3 else 0), 1.6, 0, True), T.at(b, k * 2, .006),
                      (.9 if k in (0, 4) else .6) * T.rng.uniform(.85, 1.05) * (1 if sec == 2 else .7), .45 * np.sin(k * 1.9))
        if sec == 3 or (sec == 2 and q >= 4):  # далёкий ковбелл
            for s, m, v in V[q]:
                T.add("cow", cowbell(m - 12, .5, .22, 2200), T.at(b, s, .005), v, .3 * (-1) ** s)
        if beat:
            T.kick_pat(b, ([(0, 1), (7, .6), (10, .85)], [(0, 1), (10, .85), (15, .45)])[q % 2], K)
            T.add("snare", SN[q % 4], T.at(b, 4, .003) + .006, .9); T.add("snare", SN[(q + 1) % 4], T.at(b, 12, .003) + .006, 1)
            if q % 4 == 3:
                T.add("snare", SN[2], T.at(b, 15, .003), .3)
            r = roots[q]
            nx = roots[(q + 1) % 8]
            T.bass(b, [(0, 6.6, r), (7, 2.6, r), (10, 5.8, [(0, r), (4.6, nx)])] if q % 2 else [(0, 9.4, r), (10, 5.8, [(0, r), (3, r + 7 if r < 34 else r - 5)])], 1.35, 1.6)
            T.hats(b, ("6.4.5.436.4.5.4.", "6.435.4.6.4.5.34")[q % 2], .8 if sec == 1 else .9)
            if q == 7:
                T.roll(b, 13, 5, 3, .2, .5)
        else:
            T.bass(b, [(0, 15.5, roots[q])], 1.1, 2.0, .55)
            if sec == 0 and q >= 4:
                T.hats(b, "4...3...4...3.2.", .6)
            if sec == 2 and q >= 4:
                T.hats(b, "5.3.4.3.5.3.4.32", .6)
                T.kick_pat(b, [(0, .6)], K)
    for b in (8, 24):
        T.add("fx", riser(2 * 16 * T.step, b, 300, 5000), T.at(b - 2, 0), .5)
        T.add("fx", hat("x"), T.at(b, 0), .5, -.2)
    # ветер: полосы шума с периодическими LFO (целое число циклов на петлю)
    ph = np.arange(T.n) / T.n * TAU
    wind = np.zeros((2, T.n))
    for j, (lo, hi, c) in enumerate(((180, 420, 5), (380, 800, 7), (750, 1500, 9), (1400, 2900, 6))):
        nz = T.eq(T.rng.standard_normal((2, T.n)), lo, hi, 3)
        lfo = (.5 + .5 * np.sin(c * ph + j * 1.7)) ** 2 * (.6 + .4 * np.sin(3 * ph + j))
        wind += nz / nz.std() * lfo * (1, .8, .5, .3)[j]
    T.bus["wind"] = wind

    B_ = T.bus
    dk = T.duck(.5, .2)
    B_["bass"] = T.eq(B_["bass"], 30, 900, 1, ((180, .8, 2),)) * dk
    m = T.eq(B_["bell"], 220, 9000, 1, ((2600, 1.2, 4),))
    B_["bell"] = m + .3 * T.delay(m, 3, .5, 6, 3500) + .45 * T.reverb(m, 2.8)
    p = T.eq(B_["pluck"], 160, 8500, 1, ((2500, 1.2, 4),))
    B_["pluck"] = p + .2 * T.delay(p, 6, .4, 3) + .35 * T.reverb(p, 2.4)
    c = T.eq(B_["cow"], 250, 4000)
    B_["cow"] = .5 * c + .4 * T.delay(c, 3, .55) + .7 * T.reverb(c, 3.0)
    B_["pad"] = (T.eq(B_["pad"], 130, 5000) + .7 * T.reverb(B_["pad"], 3.4)) * T.duck(.35, .3)
    B_["snare"] = T.eq(B_["snare"], 150) + .25 * T.reverb(B_["snare"], 1.4)
    B_["fx"] = B_["fx"] + .5 * T.reverb(B_["fx"], 2.6)
    for n, d in (("kick", -12), ("bass", -14), ("snare", -16.5), ("hat", -25.5), ("bell", -16), ("pluck", -18.5), ("cow", -23.5), ("pad", -18), ("wind", -32), ("fx", -28)):
        T.level(n, d)
    vinyl(T, -54)
    return T, T.master(-14, -2.4, .6)


# ---------------------------------------------------------------- сборка

CRITS = {"crit": make_crit, "slash": make_slash, "thump": make_thump}
MUSIC = {"night_drift": (night_drift, "Night Drift", "Фонк", 3), "katana": (katana, "Katana", "Агрессивно", 3),
         "cold_wind": (cold_wind, "Cold Wind", "Спокойно", 2)}


def main(names):
    for n in names or [*CRITS, *MUSIC]:
        if n in CRITS:
            x = CRITS[n]()
            encode(x, SOUNDS / f"{n}.ogg", 5)
            print(f"{n}: {len(x) / SR:.2f} c")
        else:
            T, x = MUSIC[n][0]()
            encode(x, SOUNDS / "music" / f"{n}.ogg", MUSIC[n][3])
            rms = {k: round(float(10 * np.log10((v ** 2).mean() + 1e-12)), 1) for k, v in T.bus.items()}
            print(f"{n}: {T.n / SR:.2f} c, {loudness(x):.1f} LUFS, лимитер {T.gr:.1f} дБ, шины {rms}")
    lst = [{"file": f, "name": v[1], "mood": v[2]} for f, v in MUSIC.items()]
    (ASSETS / "music.json").write_text(json.dumps(lst, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main(sys.argv[1:])
