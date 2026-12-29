"""Рисует оружие трёх стилей (katana, energy, royal): текстуры 48x48, модели и описания предметов.
Запуск: python3 make_weapons.py [путь_для_листа_предпросмотра.png]"""
import json, math, sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import binary_dilation, distance_transform_edt, label

ASSETS = Path(__file__).resolve().parent.parent / 'mod/src/main/resources/assets/cove'
N = 48
STYLES = ('katana', 'energy', 'royal')
MATS = ('wooden', 'stone', 'copper', 'iron', 'golden', 'diamond', 'netherite')
ITEMS = [f'{m}_sword' for m in MATS] + [f'{m}_axe' for m in MATS] + ['mace']

# Центры пикселей; ось Y вверх, рукоять внизу слева, остриё вверху справа.
X, Yimg = np.meshgrid(np.arange(N) + .5, np.arange(N) + .5)
Y = N - Yimg


def ramp(s):
    return np.array([[int(c[i:i + 2], 16) for i in (0, 2, 4)] for c in s.split()], np.uint8)


# Палитры лезвий: от тёмного к светлому.
BLADE = {
    'wooden': ramp('3a2210 5b3a1c 7f552e a07040 c08f5a dfb985'),
    'stone': ramp('303136 4b4d53 686a70 86888d a5a7aa c9cac9'),
    'copper': ramp('4a1f14 7c3821 ae5530 d7763f f09f60 ffd0a0'),
    'iron': ramp('4a5464 7a8595 a6b0bc cbd3da e8edf1 ffffff'),
    'golden': ramp('6a3a06 a9680c de9c17 f9ca33 ffe972 fffcc8'),
    'diamond': ramp('0b4150 117488 1cadb9 4bdfdb 9cf7ed eafffb'),
    'netherite': ramp('110e17 1d1925 2d2737 453b54 6a5a80 a493bd'),
}
# Свечение: контур, край, основной, светлый, ядро.
GLOW = {
    'wooden': ramp('3a1d08 774617 ab7236 d9a963 f6dba8'),
    'stone': ramp('26272b 4c4e54 74767c 9b9da2 cfd1d3'),
    'copper': ramp('5e1a04 c9480f ff7d2b ffb671 fff1df'),
    'iron': ramp('3d4b66 8fa3c4 c6d5ea eaf2fb ffffff'),
    'golden': ramp('6b4200 d99a00 ffcc12 ffec6a fffde0'),
    'diamond': ramp('04405c 0795bd 18d3ea 86f4fb f2ffff'),
    'netherite': ramp('241040 b58cff 5c3a96 2a1b45 120b1e'),   # тёмное ядро, светлый край
    'mace': ramp('4a0538 c4148c ff4fc0 ffa3e2 fff0fb'),
}
GOLD = ramp('4d2806 8a530e c4851c f0b935 ffe06e fff8c4')
BRASS = ramp('40290f 6e4a1c 9c7230 c79a4c e6c47c fbe9b8')
DGOLD = ramp('4a1c04 8a3f08 bd6a10 e3962a f8c25c ffe9a8')
VIOLET = ramp('1a1420 3a2d4c 5f4a7e 8f73b8 c3a8ea f0e2ff')
STEEL = ramp('171a21 2a2f39 424957 626b7b 8d97a6 c3cbd5')
GUN = ramp('12141b 20242e 333947 4d5566 727c90 a9b3c4')
WOOD = ramp('24140b 3d2413 5a381f 7a5030 9a6c44 b98c60')
LEATHER = {
    'wooden': ramp('1f2d12 34491d 4d6a2c 6b8b41'), 'stone': ramp('26201c 3f352f 5b4e45 7a6b5f'),
    'copper': ramp('0e2f2a 17504a 25756b 3fa090'), 'iron': ramp('3a0a10 641420 962230 c43c46'),
    'golden': ramp('111a4a 1d2f7d 2f4db3 5276dc'), 'diamond': ramp('0f1638 1b2860 2b4090 4664c0'),
    'netherite': ramp('1c0a2c 34134f 52207a 7a38aa'), 'mace': ramp('3a0a10 641420 962230 c43c46'),
}
GEM = {
    'wooden': ramp('0c3d17 1c8a34 58d86a d6ffd8'), 'stone': ramp('4a2503 b8650d f5a933 ffeec0'),
    'copper': ramp('07403a 0f9484 45e0c8 dcfff6'), 'iron': ramp('4d0412 b5122b f7485c ffd6da'),
    'golden': ramp('0a1a5c 1f45c4 5b8dff dfeaff'), 'diamond': ramp('2e0a5a 7a26cf bb6eff f2dfff'),
    'netherite': ramp('4a0444 b3119c ff52df ffdcf9'), 'mace': ramp('4d0412 b5122b f7485c ffd6da'),
}
# Обмотка рукояти катаны: ткань и просветы.
WRAP = {
    'wooden': ('2f1d10 5a3a20 86603a', 'c9a676 e6cc9f'), 'stone': ('1f2024 3a3c42 575a61', '9a9c9f c9cac9'),
    'copper': ('0d2b28 174a45 256c64', 'd98a52 ffc48f'), 'iron': ('141b33 24305a 384a84', 'cfd8e2 ffffff'),
    'golden': ('3a0909 6b1313 9c2222', 'f5c63a fff0a0'), 'diamond': ('081f33 0f3857 18557d', '5fe6e0 dcfffb'),
    'netherite': ('0c0a11 1a1622 2b2438', '8a5bd0 d6b8ff'), 'mace': ('3a0909 6b1313 9c2222', 'd9c7a4 fff3d6'),
}


class Art:
    """Холст: детали кладутся по порядку, у каждой свой тёмный контур."""

    def __init__(self):
        self.rgb = np.zeros((N, N, 3), np.uint8)
        self.a = np.zeros((N, N), bool)

    def put(self, mask, colors, outline=None):
        if outline is not None:
            ring = binary_dilation(mask) & ~mask
            self.rgb[ring] = outline
            self.a |= ring
        self.rgb[mask] = colors[mask] if colors.ndim == 3 else colors
        self.a |= mask

    def shade(self, mask, rmp, v, outline=True):
        idx = np.clip(np.floor(np.broadcast_to(v, mask.shape)), 0, len(rmp) - 1).astype(int)
        line = None
        if outline is True:
            line = (rmp[0] * .55).astype(np.uint8)
        elif outline is not False:
            line = outline
        self.put(mask, rmp[idx], line)

    def glow(self, mask, g, core=3.0):
        """Слои света по расстоянию до края формы."""
        d = distance_transform_edt(np.pad(mask, 1))[1:-1, 1:-1]
        v = 1 + (d > 1.2) + (d > 2.1) + (d > core)
        self.shade(mask, g, v, g[0])

    def image(self):
        return np.dstack([self.rgb, np.where(self.a, 255, 0).astype(np.uint8)])


def axis(x0, y0, x1, y1, bow=0.0):
    """Координаты вдоль оси (T) и поперёк (D>0 — сторона удара, вверх-влево); bow — изгиб дугой."""
    s = np.linspace(0, 1, 1200)
    dx, dy = x1 - x0, y1 - y0
    ln = math.hypot(dx, dy)
    nx, ny = -dy / ln, dx / ln
    b = bow * 4 * s * (1 - s)
    px, py = x0 + dx * s + nx * b, y0 + dy * s + ny * b
    tx, ty = np.gradient(px), np.gradient(py)
    q = np.hypot(tx, ty); tx, ty = tx / q, ty / q
    arc = np.concatenate([[0], np.cumsum(np.hypot(np.diff(px), np.diff(py)))])
    i = ((X[..., None] - px) ** 2 + (Y[..., None] - py) ** 2).argmin(-1)
    ex, ey = X - px[i], Y - py[i]
    return arc[i] + ex * tx[i] + ey * ty[i], -ex * ty[i] + ey * tx[i], arc[-1]


def rnd(seed):
    return np.random.default_rng(seed).random((N, N))


def tri(t, p):
    return np.abs((t / p) % 1 - .5) * 2


# ---------------------------------------------------------------- катаны
def wrap_handle(c, T, D, t0, t1, w, mat):
    cloth, gap = (ramp(s) for s in WRAP[mat])
    m = (T >= t0) & (T <= t1) & (np.abs(D) <= w)
    c.shade(m, cloth, 1.2 + D * .55)
    k = np.abs(((T - t0) % 5) - 2.5)
    gem = m & (np.abs(D) + k * 1.0 <= 1.35)
    c.shade(gem, gap, .5 + (D > 0), False)
    knot = m & (k > 1.9)
    c.shade(knot, cloth, 1.9 + (D > 0), False)


def blade_shade(c, m, mat, edge, T, jag=5.66, back=3.7):
    """Лезвие: edge — расстояние до режущей кромки; рваная линия закалки, зубцы смотрят к острию."""
    r = BLADE[mat]
    h = .9 + 1.9 * ((T / jag) % 1)
    if mat == 'wooden':
        v = 2.4 + (np.sin(T * .5 + edge * 2.4) > .45) * 1.0 + (edge < 1.0) * 1.6 - (edge > back) * 1.0
    elif mat == 'stone':
        v = 2.6 + (rnd(7) > .84) - (rnd(8) > .86) + (edge < 1.0) * 1.7 - (edge > back) * 1.2
    elif mat == 'netherite':
        c.shade(m, ramp('120f1a 211930 463566'), np.where(edge > back, 2, np.where(edge > back - 1, 1, 0)), ramp('07050a')[0])
        c.shade(m & (edge < h), ramp('b9b4d0 ffffff'), edge < 1.0, False)
        return
    else:
        v = np.where(edge < 1.0, 5, np.where(edge < h, 4, np.where(edge > back, 2, 3)))
    c.shade(m, r, v)


def katana_sword(mat):
    c = Art()
    T, D, L = axis(3.6, 2.6, 46.2, 44.4, 3.3)
    w = 2.35
    k = np.clip((T - (L - 8)) / 8, 0, 1)
    front = w - (2 * w - .3) * k ** 1.8
    m = (T >= 18) & (T <= L) & (D <= front) & (D >= -w)
    if mat == 'stone':
        for t in (27, 36.5, 46):
            m &= ~((np.abs(T - t) < 1.1) & (D > w - 1.1))
    blade_shade(c, m, mat, front - D, T)
    trim = {'golden': DGOLD, 'wooden': WOOD, 'stone': STEEL, 'iron': GOLD, 'copper': BRASS,
            'diamond': GOLD, 'netherite': VIOLET}[mat]
    wrap_handle(c, T, D, 2, 16, 1.7, mat)
    c.shade((T >= 18.2) & (T <= 20.2) & (np.abs(D) <= w), trim, 3 + D * .5)          # хабаки
    c.shade((T >= 15.7) & (T <= 17.4) & (np.abs(D) <= 4.4), trim, 2.8 + D * .42)      # цуба
    c.shade((T >= .1) & (T <= 2.2) & (np.abs(D) <= 1.9), trim, 2.6 + D * .6)          # навершие
    return c


def shaft(c, T, D, t0, t1, w, r):
    c.shade((T >= t0) & (T <= t1) & (np.abs(D) <= w), r, 2.4 + D * .75)


def katana_axe(mat):
    c = Art()
    T, D, L = axis(3.5, 3.5, 41.5, 41.5)
    dark = {'wooden': WOOD, 'stone': WOOD, 'copper': ramp('1a100c 33201a 4c3127 6b4737'),
            'golden': ramp('2a0808 541010 801c1c b03030'), 'netherite': ramp('0c0a11 1a1622 2b2438 40365a')}.get(
        mat, ramp('10131f 1f2438 323a58 4a557c'))
    shaft(c, T, D, 1, L - 1, 1.5, dark)
    wrap_handle(c, T, D, 5, 20, 1.85, mat)
    trim = {'golden': DGOLD, 'wooden': BRASS, 'stone': STEEL, 'copper': BRASS,
            'netherite': VIOLET}.get(mat, GOLD)
    c.shade((T >= .2) & (T <= 3) & (np.abs(D) <= 2.2), trim, 2.6 + D * .6)
    U = T - 41
    # полумесяц: большой круг минус круг, сдвинутый к древку; низ загнут, как у камы
    ro = np.hypot(U + 1.4, D - 5.2)
    ri = np.hypot(U - .6, D + 6.4)
    m = (ro <= 12) & (ri >= 15.0) & (D > 3.7)
    neck = (np.abs(U) <= 3.1 - .1 * D) & (D >= 0) & (D <= 10)
    back = (D < -1) & (D > -9) & (np.abs(U + .3 * D + .6) <= 2.9 * (1 - (-D - 1) / 8.4))
    c.shade(back, BLADE[mat], np.where(U + .3 * D > -.4, 4, 2) - (mat == 'netherite'))
    if mat == 'stone':
        for a in (-7.5, 1.5, 7):
            m &= ~((np.abs(U - a) < 1.1) & (ro > 10.9))
    blade_shade(c, m, mat, 12 - ro, np.arctan2(U + 1.4, D - 5.2) * 12 + 60, 5, 99)
    c.shade(neck, trim, 1.7 + (U > 0) * 1.0 + (D > 8) * .8)
    c.shade((np.abs(U) <= 3.4) & (np.abs(D) <= 2.2), trim, 2.9 + D * .55 - (np.abs(U) < 1) * .8)
    c.shade((T >= L - 2) & (T <= L + 3.6) & (np.abs(D) <= 2.2 * (1 - (T - L + 2) / 6.2)), trim, 3 + D * .7)
    return c


def katana_mace(_):
    c = Art()
    T, D, L = axis(3.5, 3.5, 41.5, 41.5)
    wrap_handle(c, T, D, 3, 18, 1.9, 'mace')
    ring = np.hypot(T - 1.6, D)
    c.shade((ring <= 2.6) & (ring >= 1.0), GOLD, 3 + D * .5)
    w = np.interp(T, [18, 50, L + 1], [2.7, 5.9, 5.0])
    iron = ramp('14141b 22232c 33353f 484b58 666a7a')
    m = (T >= 19) & (T <= L + 1) & (np.abs(D) <= w)
    q2 = math.sqrt(2)                                     # заклёпки стоят ровно по сетке пикселей
    size = lambda t: float(np.interp(t, [18, 50], [2.7, 5.9]))
    for i in (22, 28, 34):                                # шипы по бокам силуэта
        t = (i - 3) * q2
        for s in (1, -1):
            e = D * s - size(t)
            c.shade((e > -2) & (e < 3.2) & (np.abs(T - t) <= 2.7 * (1 - e / 3.6)), STEEL, 4.4 + (T > t) * .6 if s > 0 else 2.6 + (T > t))
    c.shade(m, iron, 1.9 + D / w * 2.0)
    for i in range(22, 40, 3):
        t, o = (i - 3) * q2, 2 + (i > 30)
        for d in ((-o, o) if i % 2 else (0,)):
            dt, dd = T - t, D - d * q2
            c.shade((np.hypot(dt, dd) <= 1.5), STEEL, 3.6 + dd * 1.1 + dt * .5, False)
            c.shade((np.hypot(dt + .2, dd + 2.1) <= .8) & m, iron, 0, False)
    for t in (19.6, L - .2):
        ww = float(np.interp(t, [18, 50, L + 1], [2.7, 5.9, 5.0])) + .5
        c.shade((np.abs(T - t) <= 1.2) & (np.abs(D) <= ww), GOLD, 2.8 + D / ww * 2)
    return c


# ---------------------------------------------------------------- энергия
def tech_handle(c, T, D, t0, t1, g, w=2.0):
    m = (T >= t0) & (T <= t1) & (np.abs(D) <= w)
    c.shade(m, GUN, 2.4 + D * .8 - ((T - t0) % 3.6 < 1.3) * 1.3)
    c.shade((T >= t0 - 1.6) & (T <= t0 + .8) & (np.abs(D) <= w + .5), GUN, 3 + D * .7)


def energy_sword(mat):
    c = Art()
    g = GLOW[mat]
    T, D, L = axis(3.2, 3.2, 45.2, 45.2)
    w = 3.3
    k = np.clip((T - (L - 8)) / 8, 0, 1)
    front, rear = w * (1 - k ** 1.5 * .55), w * (1 - k ** 1.1 * 1.75)
    m = (T >= 18) & (T <= L) & (D <= front) & (D >= -rear)
    for s in (1, -1):                                     # вилка-излучатель под лезвием
        d = D * s
        far = 29 if s > 0 else 25.5
        p = (T >= 14.6) & (T <= far) & (d >= 0) & (d <= np.where(T < 19, 6.9 - (19 - T) * .5, 6.9 - (T - 19) * 2.6 / (far - 19)))
        c.shade(p, GUN, 2.6 + (s > 0) * 1.0 + (d > 5.6) * 1.0)
    c.glow(m, g, 2.6)
    tech_handle(c, T, D, 2, 13.5, g)
    c.shade((T >= 13.6) & (T <= 17.8) & (np.abs(D) <= 4.4 - np.abs(T - 16) * .35), GUN, 3 + D * .5)
    lit = 1 if mat == 'netherite' else 3
    c.shade((np.abs(T - 15.6) + np.abs(D) <= 1.8), g, lit, g[0])
    c.shade((np.abs(D) <= .8) & (T >= 5.4) & (T <= 11), g, np.where(T > 8, lit, 1 if mat == 'netherite' else 2), False)
    return c


def energy_axe(mat):
    c = Art()
    g = GLOW[mat]
    T, D, L = axis(3.2, 3.2, 41.5, 41.5)
    U = T - 40
    # веер: вогнутые бока (вырезаны кругами), выпуклая кромка, борода длиннее
    m = (D >= 2) & (np.hypot(U, D + 4) <= 19.5) & (np.hypot(U - 13.2, D - 3.2) >= 9.2) & (np.hypot(U + 14.6, D - 1.6) >= 10.4)
    m &= (U < 13) & (U > -14.5)
    c.glow(m, g, 3.2)
    b = (D <= -2) & (D >= -11.5) & (np.abs(U + .2 * D) <= 3.4 * (1 - (-D - 2) / 10))
    c.glow(b, g, 9)
    c.glow((T >= L - 1) & (T <= L + 6.5) & (np.abs(D) <= 2.2 * (1 - (T - L + 1) / 8.6)), g, 9)
    c.shade((T >= 2) & (T <= L) & (np.abs(D) <= 1.5), GUN, 2.6 + D * .8)
    tech_handle(c, T, D, 3, 15, g, 1.9)
    lit = 1 if mat == 'netherite' else 3
    c.shade((np.abs(D) <= .5) & (T >= 19) & (T <= 33), g, 1 if mat == 'netherite' else 2, False)
    c.shade((np.abs(T - 18) <= 1) & (np.abs(D) <= 2.2), GUN, 3.4 + D * .5)
    head = (np.abs(U) <= 5.6 - np.abs(D) * .3) & (np.abs(D) <= 4.2)
    c.shade(head, GUN, 2.9 + D * .45 + (U > 3.4) * .9 - (U < -3.4) * .8)
    c.shade((np.abs(U) + np.abs(D) <= 2.5), g, np.where(np.abs(U) + np.abs(D) < 1.3, 1 if mat == 'netherite' else 4, lit if lit == 1 else 2), g[0])
    c.shade((np.abs(T - L + .6) <= 1.1) & (np.abs(D) <= 2.2), GUN, 3.4 + D * .5)
    return c


def energy_mace(_):
    c = Art()
    g = GLOW['mace']
    T, D, L = axis(3.2, 3.2, 40, 40)
    c.shade((T >= 2) & (T <= L) & (np.abs(D) <= 1.6), GUN, 2.6 + D * .8)
    c.shade((np.abs(D) <= .5) & (T >= 19) & (T <= 30), g, 2, False)
    tech_handle(c, T, D, 3, 16, g, 2.0)
    c.shade((np.abs(T - 18.6) <= 1) & (np.abs(D) <= 2.4), GUN, 3.4 + D * .5)
    U = T - 42
    core = (np.abs(U) <= 5.6) & (np.abs(D) <= 9)
    c.glow(core, g, 3.4)
    for s in (1, -1):                                     # бойки
        d = D * s
        p = (d >= 7) & (d <= 14.2) & (np.abs(U) <= 7.6 - np.clip(d - 12, 0, 9) * 1.0 - np.clip(8.4 - d, 0, 9) * 1.2)
        c.shade(p, GUN, 2.7 + U * .22 + (s > 0) * .5 + (d > 12.6) * 1.0)
        c.shade((np.abs(d - 10.4) <= .6) & (np.abs(U) <= 5), g, np.where(np.abs(U) < 3, 3, 2), g[0])
    for s in (1, -1):                                     # рёбра обоймы
        c.shade((np.abs(U * s - 5.9) <= 1.1) & (np.abs(D) <= 7.4), GUN, 3 + (s > 0) * 1.2 + D * .1)
    c.shade((np.abs(D) <= .8) & (np.abs(U) <= 5), GUN, 3, False)
    c.shade((np.abs(U) + np.abs(D) <= 3.4), g, np.where(np.abs(U) + np.abs(D) < 2.2, 4, 3), GUN[0])
    return c


# ---------------------------------------------------------------- королевское
def gem(c, r, T, D, size, mat, t):
    """Огранённый камень."""
    v = 1.5 + (D + (T - t)) * .55 / max(size, 1) * 1.6
    c.shade(r <= size, GEM[mat], v, GEM[mat][0])


def royal_grip(c, T, D, t0, t1, w, mat, gold):
    m = (T >= t0) & (T <= t1) & (np.abs(D) <= w)
    c.shade(m, LEATHER[mat], 1.6 + D * .75)
    c.shade(m & ((T - t0 + D * .7) % 3.6 < 1.0), gold, 2.6 + D * .9, False)


def royal_sword(mat):
    c = Art()
    r = BLADE[mat]
    gold = {'wooden': BRASS, 'golden': DGOLD}.get(mat, GOLD)
    T, D, L = axis(3, 3, 45.5, 45.5)
    w = np.interp(T, [18, L - 9, L + 1], [3.6, 3.0, 0.0])
    m = (T >= 17) & (T <= L) & (np.abs(D) <= w) & (w > .75)
    e = w - np.abs(D)
    v = np.where(D > 0, 3.6, 2.4)
    v = np.where(e < .95, np.where(D > 0, 5, 3.6), v)
    v = np.where((np.abs(D) <= .8) & (T < L - 11), 1.4, v)       # дол
    if mat == 'wooden':
        v = v - .6 + (np.sin(T * .5 + D * 2.2) > .4) * .9
    if mat == 'stone':
        v = v - .3 + (rnd(3) > .86) - (rnd(4) > .88)
        for t, s in ((29, 1), (38, -1), (46, 1)):
            m &= ~((np.abs(T - t) < 1.1) & (D * s > w - 1.1))
    if mat == 'netherite':
        v = np.where(e < .95, np.where(D > 0, 5, 4), np.where(D > 0, 2.6, 1.5))
        v = np.where((np.abs(D) <= .8) & (T < L - 11), 0, v)
    c.shade(m, r, v)
    if mat not in ('wooden', 'stone'):                           # чеканка в доле
        rune = m & (np.abs(D) <= .5) & (T > 24) & (T < L - 13) & ((T - 24) % 4.3 < 1.5)
        c.shade(rune, GEM[mat] if mat == 'netherite' else gold, 2 if mat == 'netherite' else 4, False)
    royal_grip(c, T, D, 4, 14, 1.75, mat, gold)
    # гарда с загнутыми концами
    G = T - 16 - .035 * D ** 2
    c.shade((np.abs(G) <= 1.35 - np.abs(D) * .03) & (np.abs(D) <= 9.6), gold, 3 + G * .7 + D * .10)
    for s in (1, -1):
        q = np.hypot(T - 20, D - s * 9.8)
        c.shade(q <= 2.0, gold, 3.4 + (D - s * 9.8) * .5 + (T - 20) * .5)
    c.shade((T >= 17) & (T <= 23.5) & (np.abs(D) <= 2.6 * (1 - (T - 17) / 7)), gold, 3.2 + D * .8)   # язычок
    q = np.hypot(T - 16.2, D)
    c.shade(q <= 3.5, gold, 3 + D * .55 + (T - 16.2) * .25)
    gem(c, q, T, D, 1.9, mat, 16.2)
    q = np.hypot(T - 2.6, D)
    c.shade(q <= 3.1, gold, 3 + D * .6)
    gem(c, q, T, D, 1.3, mat, 2.6)
    return c


def royal_axe(mat):
    c = Art()
    r = BLADE[mat]
    gold = {'wooden': BRASS, 'golden': DGOLD}.get(mat, GOLD)
    T, D, L = axis(3, 3, 44, 44)
    U = T - 41
    c.shade((T >= 47) & (T <= 58) & (np.abs(D) <= 2.3 * (1 - (T - 47) / 10)), r, np.where(D > 0, 4, 2.4))   # пика
    shaft(c, T, D, 2, 50, 1.6, WOOD)
    for s in (1, -1):
        d = D * s
        R, cy = (20.5, -5.6) if s > 0 else (19.0, -5.6)
        ro = np.hypot(U, d - cy)
        m = (d >= 1.5) & (ro <= R) & (np.hypot(np.abs(U) - 13, d - 3) >= 9.2) & (np.abs(U) < 12)
        e = R - ro
        if mat == 'stone':
            for a in (-5, 3):
                m &= ~((np.abs(U - a) < 1.1) & (e < 1.1))
        v = np.where(e < 1.0, 5, np.where(e < 2.4, 3.9, np.where(U > 0, 2.9, 2.1)))
        if mat == 'wooden': v = v - .5 + (np.sin(ro * 2.1 + U * .3) > .4) * .8
        if mat == 'stone': v = v - .4 + (rnd(3) > .86) - (rnd(4) > .88)
        if mat == 'netherite': v = np.where(e < 1.0, 5, np.where(e < 2.0, 4, np.where(U > 0, 2.3, 1.4)))
        c.shade(m, r, v - (s < 0) * (e >= 1) * .5)
        band = m & (e >= 3.2) & (e < 4.3) & (np.hypot(np.abs(U) - 13, d - 3) >= 10.4)   # золотая кайма
        c.shade(band, gold, np.where(U > 0, 4, 3), False)
    royal_grip(c, T, D, 5, 18, 1.85, mat, gold)
    for t in (19, 32.5):
        c.shade((np.abs(T - t) <= 1.1) & (np.abs(D) <= 2.2), gold, 3 + D * .7)
    q = np.hypot(T - 3, D)
    c.shade(q <= 2.7, gold, 3 + D * .6)
    c.shade((np.abs(U) <= 5.6) & (np.abs(D) <= 2.3), gold, 2.9 + D * .5 + (np.abs(U) > 4.4) * .8)
    q = np.hypot(U, D)
    c.shade(q <= 3.6, gold, 3 + D * .5 + U * .25)
    gem(c, q, T, D, 2.2, mat, 41)
    return c


def royal_mace(_):
    c = Art()
    T, D, L = axis(3, 3, 44, 44)
    shaft(c, T, D, 2, 46, 1.6, STEEL)
    royal_grip(c, T, D, 5, 18, 1.85, 'mace', GOLD)
    for t in (19, 29.5):
        c.shade((np.abs(T - t) <= 1.1) & (np.abs(D) <= 2.3), GOLD, 3 + D * .7)
    q = np.hypot(T - 3, D)
    c.shade(q <= 2.9, GOLD, 3 + D * .6)
    gem(c, q, T, D, 1.3, 'mace', 3)
    # перья: крайние шире, средние ближе к оси, центральное ребром к нам
    prof = [31, 34, 41.5, 46, 50.5, 53]
    met = ramp('1b1f29 39414f 5d6878 8b97a6 bcc6d0 eef3f7')
    for k, side in ((1.0, 0), (.58, 1), (.17, 2)):
        w = np.interp(T, prof, [2.0, 6.0, 11.6, 8.4, 7.4, 2.2]) * k + (side == 2) * .3
        for s in ((1, -1) if side < 2 else (1,)):
            d = D * s if side < 2 else np.abs(D)
            m = (T >= 31) & (T <= 53) & (d >= 0) & (d <= w)
            e = w - d
            base = (2.6 if s > 0 else 1.6) + side * .55
            v = np.where(e < 1.1, base + 1.9, base)
            if side == 2: v = np.where(D > 0, 5, 4)
            c.shade(m, met, v)
    for t, ww in ((31.2, 3.7), (52.6, 3.3)):
        c.shade((np.abs(T - t) <= 1.3) & (np.abs(D) <= ww), GOLD, 3 + D * .6)
    q = np.hypot(T - 55.6, D)
    c.shade(q <= 2.0, GOLD, 3.4 + D * .7)
    q = np.hypot(T - 42.5, D)
    c.shade(q <= 3.2, GOLD, 3 + D * .5 + (T - 42.5) * .25)
    gem(c, q, T, D, 1.9, 'mace', 42.5)
    return c


# ---------------------------------------------------------------- модели
# Масштаб в руке (третье лицо, первое лицо); точка хвата считается автоматически.
SCALE = {
    ('katana', 'sword'): (1.30, .92), ('katana', 'axe'): (1.10, .80), ('katana', 'mace'): (1.20, .95),
    ('energy', 'sword'): (1.15, .84), ('energy', 'axe'): (1.08, .80), ('energy', 'mace'): (1.15, .92),
    ('royal', 'sword'): (1.10, .80), ('royal', 'axe'): (1.08, .80), ('royal', 'mace'): (1.12, .92),
}
GRIP = {'sword': 9.0, 'axe': 11.0, 'mace': 11.0}     # где кулак держит рукоять, пиксели по оси


def display(style, kind):
    """Сдвиг подобран так, чтобы кулак держал рукоять там же, где у обычного предмета."""
    base = {'thirdperson': (55, [0, 4.0, .5], .85), 'firstperson': (25, [1.13, 3.2, 1.13], .68)}
    if kind == 'mace':
        base = {'thirdperson': (55, [0, 4.0, 1], 1.0), 'firstperson': (25, [0, 3, .8], .9)}
    van = math.hypot(8, 8) - 5.0                      # хват обычного предмета от центра
    own = math.hypot(8, 8) - (3 * math.sqrt(2) + GRIP[kind]) * 16 / N
    out = {}
    for (view, (roll, tr, s0)), s1 in zip(base.items(), SCALE[style, kind]):
        a = math.radians(225 + roll)
        k = s0 * van - s1 * own
        t = [tr[0], round(tr[1] + k * math.sin(a), 2), round(tr[2] + k * math.cos(a), 2)]
        for hand, sg in (('righthand', 1), ('lefthand', -1)):
            out[f'{view}_{hand}'] = {'rotation': [0, -90 * sg, roll * sg], 'translation': t, 'scale': [s1] * 3}
    out['ground'] = {'rotation': [0, 0, 0], 'translation': [0, 2, 0], 'scale': [.62] * 3}
    return out


def dump(path, obj):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(obj, indent=2) + '\n', encoding='utf-8')


def build():
    arts = {}
    for st in STYLES:
        for it in ITEMS:
            mat, kind = it.rsplit('_', 1) if '_' in it else ('mace', 'mace')
            img = globals()[f'{st}_{kind}'](mat).image()
            arts[st, it] = img
            p = ASSETS / f'textures/item/weapon/{st}/{it}.png'
            p.parent.mkdir(parents=True, exist_ok=True)
            Image.fromarray(img, 'RGBA').save(p, optimize=True)
            parent = 'minecraft:item/handheld_mace' if kind == 'mace' else 'minecraft:item/handheld'
            dump(ASSETS / f'models/item/weapon/{st}/{it}.json', {
                'parent': parent, 'textures': {'layer0': f'cove:item/weapon/{st}/{it}'}, 'display': display(st, kind)})
            dump(ASSETS / f'items/weapon/{st}/{it}.json', {
                'model': {'type': 'minecraft:model', 'model': f'cove:item/weapon/{st}/{it}'}})
    return arts


def check():
    """Все JSON читаются, ссылки ведут на существующие файлы, пиксели чистые."""
    bad = []
    for st in STYLES:
        for it in ITEMS:
            m = json.loads((ASSETS / f'items/weapon/{st}/{it}.json').read_text())['model']['model']
            mp = ASSETS / f"models/{m.split(':')[1]}.json"
            t = json.loads(mp.read_text())['textures']['layer0']
            a = np.array(Image.open(ASSETS / f"textures/{t.split(':')[1]}.png").convert('RGBA'))
            if a.shape != (N, N, 4): bad.append((st, it, 'размер', a.shape))
            if not set(np.unique(a[..., 3])) <= {0, 255}: bad.append((st, it, 'полупрозрачность'))
            n = label(a[..., 3] > 0, np.ones((3, 3)))[1]
            if n != 1: bad.append((st, it, 'отдельные куски', n))
    print('Проверка:', bad or f'{len(STYLES) * len(ITEMS)} предметов в порядке')
    return not bad


def sheet(arts, path, k=6):
    """Лист предпросмотра: слева серый фон, справа зелёный."""
    cell = N * k
    rows = []
    for bg in ((128, 128, 128), (94, 140, 58)):
        for st in STYLES:
            for part in (ITEMS[:7], ITEMS[7:]):
                row = np.zeros((cell, cell * 8, 3), np.uint8); row[:] = bg
                for i, it in enumerate(part):
                    im = arts[st, it].repeat(k, 0).repeat(k, 1)
                    al = im[..., 3:] > 0
                    row[:, i * cell:(i + 1) * cell] = np.where(al, im[..., :3], row[:, i * cell:(i + 1) * cell])
                rows.append(row)
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(np.vstack(rows)).save(path)


if __name__ == '__main__':
    arts = build()
    if len(sys.argv) > 1:
        sheet(arts, sys.argv[1])
    sys.exit(0 if check() else 1)
