"""Рисует небо, частицы, логотип и фон лаунчера. Запуск: python3 make_art.py [sky|sprites|sounds|bg ...]"""
import json, math, subprocess, sys, tempfile
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = Path(__file__).resolve().parent
TEX = HERE.parent / 'mod/src/main/resources/assets/cove/textures'
SND = HERE.parent / 'mod/src/main/resources/assets/cove/sounds'
UI = HERE.parent / 'launcher/src/ui/img'

def hexc(s): return np.array([int(s[i:i + 2], 16) for i in (1, 3, 5)], float) / 255

def noise(x, y, seed):
    """Градиентный шум без швов на всей плоскости."""
    xi, yi = np.floor(x).astype(np.int64), np.floor(y).astype(np.int64)
    fx, fy = x - xi, y - yi
    u, v = fx**3 * (fx * (fx * 6 - 15) + 10), fy**3 * (fy * (fy * 6 - 15) + 10)
    def g(ix, iy, dx, dy):
        h = (ix * 374761393 + iy * 668265263 + seed * 1442695041) & 0xFFFFFFFF
        h = ((h ^ (h >> 13)) * 1274126177) & 0xFFFFFFFF
        a = ((h ^ (h >> 16)) & 0xFFFF) / 65536 * 2 * math.pi
        return np.cos(a) * dx + np.sin(a) * dy
    a, b = g(xi, yi, fx, fy), g(xi + 1, yi, fx - 1, fy)
    c, d = g(xi, yi + 1, fx, fy - 1), g(xi + 1, yi + 1, fx - 1, fy - 1)
    return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v

def fbm(x, y, seed, octaves=6, gain=0.5):
    out, amp, tot = 0, 1, 0
    for i in range(octaves):
        out = out + amp * noise(x + i * 17.3, y - i * 9.1, seed + i); tot += amp
        x, y, amp = x * 2.03, y * 2.03, amp * gain
    return out / tot

def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, t): return a + (b - a) * t[..., None]

SKIES = {
    # тёмное, среднее, светлое, блик, горизонт
    'night': dict(c=['#030817', '#0F2E78', '#3478E6', '#A9D2FF', '#1C4A9C'], seed=11, warp=1.5, cover=0.02, stars=0),
    'storm': dict(c=['#14181E', '#39414C', '#7C8896', '#DCE6EE', '#77828E'], seed=42, warp=1.1, cover=0.06, stars=0),
    'aurora': dict(c=['#060A1A', '#10203C', '#1E4A5C', '#7CF5C8', '#14304A'], seed=7, warp=0.9, cover=-0.08, stars=1),
    'sunset': dict(c=['#2A1440', '#7A2F63', '#F0785A', '#FFE2A6', '#F59A66'], seed=23, warp=1.2, cover=0.0, stars=0),
}

def sky_color(name, dx, dy, dz):
    """Цвет неба для направления взгляда; y вверх."""
    s = SKIES[name]
    dark, mid, light, hot, hor = map(hexc, s['c'])
    up = np.clip(dy, 0.02, 1)
    px, pz = dx / (up + 0.16), dz / (up + 0.16)  # слой облаков висит низко, поэтому лучи сходятся в зените
    k = 0.85
    wx = fbm(px * k + 5, pz * k, s['seed'], 4); wz = fbm(px * k, pz * k + 9, s['seed'] + 50, 4)
    x, z = px * k + s['warp'] * wx, pz * k * 1.25 + s['warp'] * wz
    n = fbm(x, z, s['seed'] + 100, 7, 0.52) + s['cover']
    fine = fbm(x * 3.1, z * 3.1, s['seed'] + 200, 5, 0.55)
    d = n + 0.22 * fine
    col = mix(np.broadcast_to(dark, d.shape + (3,)), mid, smooth(-0.32, 0.06, d))
    col = mix(col, light, smooth(0.0, 0.36, d))
    col = mix(col, hot, smooth(0.24, 0.62, d + 0.10 * fine) * 0.75)
    if name == 'storm':
        gap = smooth(0.30, 0.55, fbm(px * 0.5 + 3, pz * 0.5, 77, 4) + 0.18)
        col = mix(col, hexc('#F2F6F2'), gap * 0.5 * smooth(0.0, 0.3, d))
    if name == 'aurora':
        az = np.arctan2(dz, dx)
        for i, (c, e0) in enumerate((('#54F2B0', 0.34), ('#6FC7FF', 0.5), ('#B07CFF', 0.62))):
            w = 0.11 * np.sin(az * 2 + i * 2.1) + 0.07 * np.sin(az * 5 + i) + 0.05 * noise(az * 6 / math.pi + 50, px * 0, i)
            t = dy - e0 - w
            rays = 0.55 + 0.45 * np.sin(az * 46 + 9 * np.sin(az * 5 + i))
            band = np.where(t > 0, np.exp(-t * 9), np.exp(t * 42)) * (0.45 + 0.55 * rays) * smooth(-0.25, 0.8, np.sin(az * 1 + i * 1.7) + 0.4)
            col = col + band[..., None] * hexc(c) * 0.62
    if name == 'sunset':
        glow = np.exp(-((np.arctan2(dz, dx) / 0.9) ** 2)) * np.exp(-np.clip(dy, 0, 1) * 4)
        col = col + glow[..., None] * hexc('#FFB36B') * 0.45
    haze = np.exp(-np.clip(dy, 0, 1) * (6.5 if name != 'sunset' else 3.6))
    return mix(col, hor, np.clip(haze, 0, 1))

def add_stars(img, dx, dy, dz, seed, n=900):
    r = np.random.default_rng(seed); h, w, _ = img.shape
    for _ in range(n):
        x, y = r.integers(1, w - 1), r.integers(1, h - 1)
        if dy[y, x] < 0.12: continue
        b = r.random() ** 3 * 0.9 + 0.12
        img[y, x] += b
        for ox, oy in ((1, 0), (-1, 0), (0, 1), (0, -1)): img[y + oy, x + ox] += b * 0.28

def save(img, path, dither=True, seed=1, **kw):
    if dither: img = img + (np.random.default_rng(seed).random(img.shape[:2] + (1,)) - 0.5) / 255 * 1.6
    path.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray((np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8)).save(path, **kw)

SIZE = 1280
def make_sky(name):
    """Круг: центр — зенит, край — чуть ниже горизонта. Так же его раскладывает мод."""
    g = (np.arange(SIZE) + 0.5) / SIZE * 2 - 1
    x, y = np.meshgrid(g, g); r = np.sqrt(x * x + y * y)
    el = math.pi / 2 * (1 - np.clip(r, 0, 1.05) * 1.06)
    ca = np.cos(el); az = np.arctan2(y, x)
    dx, dy, dz = ca * np.cos(az), np.sin(el), ca * np.sin(az)
    img = sky_color(name, dx, dy, dz)
    if SKIES[name]['stars']: add_stars(img, dx, dy, dz, 5)
    save(img, TEX / f'sky/{name}.png', optimize=True)

def view(name, w, h, pitch=24, fov=82, yaw=0, seed=3):
    asp = w / h; t = math.tan(math.radians(fov / 2))
    u, v = np.meshgrid(((np.arange(w) + .5) / w * 2 - 1) * t, (1 - (np.arange(h) + .5) / h * 2) * t / asp)
    n = np.sqrt(1 + u * u + v * v); fx, fy, fz = 1 / n, v / n, u / n
    p = math.radians(pitch); x, y = fx * math.cos(p) - fy * math.sin(p), fx * math.sin(p) + fy * math.cos(p)
    a = math.radians(yaw); dx, dz = x * math.cos(a) - fz * math.sin(a), x * math.sin(a) + fz * math.cos(a)
    img = sky_color(name, dx, np.maximum(y, 0.0), dz)
    if SKIES[name]['stars']: add_stars(img, dx, y, dz, seed, 500)
    return img

def make_bg(name):
    save(view(name, 1600, 1000), UI / f'sky-{name}.jpg', quality=86)
    save(view(name, 480, 300), UI / f'sky-{name}-s.jpg', quality=84)

# ---------- частицы ----------
def canvas(n=64, k=8): return Image.new('L', (n * k, n * k), 0), k
def to_sprite(mask, path, glow=0.0, n=64):
    m = mask.resize((n, n), Image.LANCZOS); a = np.asarray(m, float) / 255
    if glow:
        b = np.asarray(mask.filter(ImageFilter.GaussianBlur(mask.width * 0.07)).resize((n, n), Image.LANCZOS), float) / 255
        a = np.clip(a + b * glow, 0, 1)
    rgba = np.ones((n, n, 4)); rgba[..., 3] = a
    path.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray((rgba * 255 + .5).astype(np.uint8), 'RGBA').save(path, optimize=True)

def star_pts(c, R, r, k, rot=-90):
    return [(c + (R if i % 2 == 0 else r) * math.cos(math.radians(rot + i * 180 / k)), c + (R if i % 2 == 0 else r) * math.sin(math.radians(rot + i * 180 / k))) for i in range(2 * k)]

def make_sprites():
    P = TEX / 'particle'
    im, k = canvas(); d = ImageDraw.Draw(im)
    pts = [(32 + 1.45 * 16 * math.sin(t) ** 3, 31 - 1.45 * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))) for t in np.linspace(0, 2 * math.pi, 240)]
    d.polygon([(x * k, y * k) for x, y in pts], fill=255); to_sprite(im, P / 'heart.png', 0.35)
    im, k = canvas(); ImageDraw.Draw(im).polygon([(x * k, y * k) for x, y in star_pts(32, 27, 7, 4)], fill=255); to_sprite(im, P / 'star.png', 0.6)
    im, k = canvas(); d = ImageDraw.Draw(im)
    for i in range(6):
        a = math.radians(i * 60 + 30); ux, uy = math.cos(a), math.sin(a)
        d.line([(32 * k, 32 * k), ((32 + 25 * ux) * k, (32 + 25 * uy) * k)], fill=255, width=3 * k)
        for r, l in ((11, 6), (18, 7)):
            for sgn in (-1, 1):
                b = a + sgn * math.radians(55)
                d.line([((32 + r * ux) * k, (32 + r * uy) * k), ((32 + r * ux + l * math.cos(b)) * k, (32 + r * uy + l * math.sin(b)) * k)], fill=255, width=int(2.4 * k))
    to_sprite(im, P / 'snow.png', 0.35)
    g = (np.arange(64) + .5) / 32 - 1; x, y = np.meshgrid(g, g); r = np.sqrt(x * x + y * y)
    a = np.clip(0.75 * np.exp(-(r * 3.0) ** 2) + 0.9 * np.exp(-(r * 9) ** 2), 0, 1) * smooth(1.0, 0.75, r)
    rgba = np.ones((64, 64, 4)); rgba[..., 3] = a; Image.fromarray((rgba * 255 + .5).astype(np.uint8), 'RGBA').save(P / 'glow.png', optimize=True)
    # кольцо и рябь для кругов на земле
    n = 256; g = (np.arange(n) + .5) / (n / 2) - 1; x, y = np.meshgrid(g, g); r = np.sqrt(x * x + y * y)
    def ring(c, w): return np.exp(-((r - c) / w) ** 2)
    ringa = np.clip(ring(0.86, 0.018) + 0.5 * ring(0.86, 0.07) + 0.22 * smooth(0.25, 0.86, r) * (r < 0.86), 0, 1)
    rng = np.random.default_rng(4); rip = ring(0.86, 0.026) + 0.45 * ring(0.86, 0.07) + 0.7 * ring(0.60, 0.022) + 0.2 * np.exp(-(r * 2.6) ** 2)
    for _ in range(46):
        cr, ca2 = rng.random() ** .6 * 0.72, rng.random() * 6.283; R = 0.03 + rng.random() * 0.10
        q = np.sqrt((x - cr * math.cos(ca2)) ** 2 + (y - cr * math.sin(ca2)) ** 2)
        rip += (0.55 + 0.45 * rng.random()) * np.exp(-((q - R) / 0.014) ** 2)
    cells = np.minimum(np.abs((x * 3 + .5) % 1 - .5), np.abs((y * 3 + .5) % 1 - .5)) / 3
    grid = (np.exp(-(cells / 0.010) ** 2) + 0.45 * np.exp(-(cells / 0.045) ** 2)) * smooth(1.0, 0.55, r)
    for nm, al in (('ring', ringa), ('ripple', rip * smooth(1, .93, r)), ('grid', grid)):
        rgba = np.ones((n, n, 4)); rgba[..., 3] = np.clip(al, 0, 1); (TEX / 'fx').mkdir(parents=True, exist_ok=True)
        Image.fromarray((rgba * 255 + .5).astype(np.uint8), 'RGBA').save(TEX / f'fx/{nm}.png', optimize=True)

def make_shield():
    """Щит над головой соперника."""
    n, k = 64, 8; m = Image.new('L', (n * k, n * k), 0); d = ImageDraw.Draw(m)
    def body(cx, cy, w, h):
        top = [(cx - w, cy - h * .72), (cx - w * .5, cy - h * .78), (cx, cy - h), (cx + w * .5, cy - h * .78), (cx + w, cy - h * .72)]
        side = [(cx + w * math.cos(a) ** .72, cy + h * math.sin(a)) for a in np.linspace(0, math.pi / 2, 24)]
        return [((x) * k, (y) * k) for x, y in top + side + [(2 * cx - x, y) for x, y in side[::-1]]]
    d.polygon(body(32, 32, 22, 26), fill=255); d.polygon(body(32, 32, 18, 21.5), fill=120); d.polygon(body(32, 32, 12.5, 15.5), fill=255)
    to_sprite(m, TEX / 'fx/shield.png', glow=.25)

# ---------- логотип: бухта — волна внутри открытого кольца ----------
def logo_mask(n, k=4):
    s = n * k; im = Image.new('L', (s, s), 0); d = ImageDraw.Draw(im); c = s / 2; R = s * 0.40; w = s * 0.105
    d.arc([c - R, c - R, c + R, c + R], 38, 322, fill=255, width=int(w))
    for a in (38, 322):
        q = R - w / 2; x, y = c + q * math.cos(math.radians(a)), c + q * math.sin(math.radians(a)); d.ellipse([x - w / 2, y - w / 2, x + w / 2, y + w / 2], fill=255)
    pr = s * 0.115; d.ellipse([c - pr, c - pr, c + pr, c + pr], fill=255)
    return im.resize((n, n), Image.LANCZOS)

def make_logo():
    P = TEX / 'gui'; P.mkdir(parents=True, exist_ok=True)
    m = logo_mask(64); Image.merge('RGBA', [Image.new('L', m.size, 255)] * 3 + [m]).save(P / 'logo.png', optimize=True)
    n = 512; sky = view('night', n * 2, n * 2, pitch=38, fov=70, yaw=20); bg = Image.fromarray((np.clip(sky * 1.08, 0, 1) * 255).astype(np.uint8)).resize((n, n), Image.LANCZOS)
    mask = Image.new('L', (n * 2, n * 2), 0); ImageDraw.Draw(mask).rounded_rectangle([0, 0, n * 2 - 1, n * 2 - 1], radius=int(n * 2 * .22), fill=255); mask = mask.resize((n, n), Image.LANCZOS)
    lm = Image.new('L', (n, n), 0); q = logo_mask(330); lm.paste(q, ((n - 330) // 2, (n - 330) // 2))
    bg = Image.composite(Image.new('RGB', (n, n), '#071233'), bg, lm.filter(ImageFilter.GaussianBlur(16)).point(lambda v: int(v * .55)))
    bg.paste('#F4F9FF', (0, 0), lm); bg.putalpha(mask)
    UI.mkdir(parents=True, exist_ok=True); bg.save(UI / 'icon.png', optimize=True); bg.save(UI / 'icon.ico', sizes=[(s, s) for s in (16, 24, 32, 48, 64, 128, 256)])
    bg.resize((128, 128), Image.LANCZOS).save(UI / 'icon-128.png', optimize=True); (TEX.parent).mkdir(parents=True, exist_ok=True); bg.resize((256, 256), Image.LANCZOS).save(TEX.parent / 'icon.png', optimize=True)

# ---------- заготовки для интерфейса в игре: скруглённые углы и сглаженная линия ----------
def make_shapes():
    P = TEX / 'gui'; P.mkdir(parents=True, exist_ok=True)
    for nm, n in (('round', 32), ('round_big', 64)):
        c = Image.new('L', (n * 8, n * 8), 0); ImageDraw.Draw(c).ellipse([0, 0, n * 8 - 1, n * 8 - 1], fill=255); c = c.resize((n, n), Image.BOX)
        Image.merge('RGBA', [Image.new('L', c.size, 255)] * 3 + [c]).save(P / f'{nm}.png', optimize=True)
    c = Image.new('L', (512, 512), 255); ImageDraw.Draw(c).ellipse([0, 0, 511, 511], fill=0); c = c.resize((64, 64), Image.BOX)
    Image.merge('RGBA', [Image.new('L', c.size, 255)] * 3 + [c]).save(P / 'corner.png', optimize=True)
    y = np.abs(np.arange(16) - 7.5); a = np.repeat((np.clip((6 - y) / 4, 0, 1) * 255).astype(np.uint8)[:, None], 16, 1)
    c = Image.fromarray(a, 'L'); Image.merge('RGBA', [Image.new('L', c.size, 255)] * 3 + [c]).save(P / 'line.png', optimize=True)

    # тонкая рамка со скруглением (режется на девять частей) и плавный переход прозрачности слева направо
    k = 8; c = Image.new('L', (64 * k, 64 * k), 0); ImageDraw.Draw(c).ellipse([0, 0, 64 * k - 1, 64 * k - 1], outline=255, width=4 * k); c = c.resize((64, 64), Image.BOX)
    Image.merge('RGBA', [Image.new('L', c.size, 255)] * 3 + [c]).save(P / 'outline.png', optimize=True)
    c = Image.fromarray(np.repeat(np.linspace(0, 255, 256).round().astype(np.uint8)[None, :], 4, 0), 'L')
    Image.merge('RGBA', [Image.new('L', c.size, 255)] * 3 + [c]).save(P / 'ramp.png', optimize=True)

    # большое ровное сияние внутри окна меню; шум убирает заметные ступеньки
    g = (np.arange(256) + .5) / 128 - 1; x, y = np.meshgrid(g, g); a = np.clip(1 - x * x - y * y, 0, 1) ** 2.2
    a = np.clip(a * 255 + np.random.default_rng(2).random(a.shape) - .5, 0, 255).round().astype(np.uint8); c = Image.fromarray(a, 'L')
    Image.merge('RGBA', [Image.new('L', c.size, 255)] * 3 + [c]).save(P / 'light.png', optimize=True)

    # мягкая тень под окном меню: режется на девять частей
    c = Image.new('L', (96, 96), 0); ImageDraw.Draw(c).rounded_rectangle([24, 24, 71, 71], 12, fill=255); c = c.filter(ImageFilter.GaussianBlur(10))
    Image.merge('RGBA', [Image.new('L', c.size, 255)] * 3 + [c]).save(P / 'shadow.png', optimize=True)

# ---------- значки меню: ломаные на сетке 24 на 24, кортеж ('f', точки) закрашивается целиком ----------
STAR = star_pts(12, 9.4, 4.2, 5); STAR.append(STAR[0])
SPEAKER = ('f', [(3.4, 9.8), (6.8, 9.8), (11.4, 5.8), (11.4, 18.2), (6.8, 14.2), (3.4, 14.2)])
REPEAT = [[(4, 11.5), (4, 9), (6, 7), (20, 7)], [(17, 4), (20, 7), (17, 10)], [(20, 12.5), (20, 15), (18, 17), (4, 17)], [(7, 14), (4, 17), (7, 20)]]
ICONS = {
    'combat': [[(4, 3.5), (20, 20)], [(20, 3.5), (4, 20)], [(13.3, 18.7), (18.7, 13.3)], [(10.7, 18.7), (5.3, 13.3)]],
    'player': ['c12,7.6,3.9', 'a12,21.5,7.6,190,350'],
    'world': ['c12,12,8.8', 'e12,12,3.9,8.8', [(3.4, 12), (20.6, 12)]],
    'hud': [[(3, 4.5), (21, 4.5), (21, 16.5), (3, 16.5), (3, 4.5)], [(8, 20.5), (16, 20.5)], [(12, 16.5), (12, 20.5)]],
    'perf': [[(13.5, 2.5), (5, 13.5), (11.5, 13.5), (10.5, 21.5), (19, 10.5), (12.5, 10.5), (13.5, 2.5)]],
    'looks': [[(12, 3), (14.4, 9.6), (21, 12), (14.4, 14.4), (12, 21), (9.6, 14.4), (3, 12), (9.6, 9.6), (12, 3)]],
    'layout': [[(12, 3), (12, 21)], [(3, 12), (21, 12)], [(9, 6), (12, 3), (15, 6)], [(9, 18), (12, 21), (15, 18)], [(6, 9), (3, 12), (6, 15)], [(18, 9), (21, 12), (18, 15)]],
    'clock': ['c12,12,8.8', [(12, 7), (12, 12), (15.6, 14)]],
    'search': ['c10.5,10.5,6.3', [(15.2, 15.2), (20.5, 20.5)]],
    'back': [[(14.5, 5), (7.5, 12), (14.5, 19)]],
    'home': [[(3.5, 11), (12, 3.8), (20.5, 11)], [(5.8, 9.3), (5.8, 20), (18.2, 20), (18.2, 9.3)], [(10, 20), (10, 14.4), (14, 14.4), (14, 20)]],
    'music': [[(9, 17.6), (9, 5.4), (19.4, 3.4), (19.4, 15.6)], 'c6.4,17.6,2.6', 'c16.8,15.6,2.6'],
    'play': [('f', [(7.6, 4.8), (19.4, 12), (7.6, 19.2)])],
    'pause': [('f', [(7, 5), (9.2, 5), (9.2, 19), (7, 19)]), ('f', [(14.8, 5), (17, 5), (17, 19), (14.8, 19)])],
    'prev': [('f', [(18.6, 5.6), (18.6, 18.4), (8.6, 12)]), [(5.4, 5.4), (5.4, 18.6)]],
    'next': [('f', [(5.4, 5.6), (5.4, 18.4), (15.4, 12)]), [(18.6, 5.4), (18.6, 18.6)]],
    'shuffle': [[(3, 7), (7, 7), (15.6, 17), (21, 17)], [(3, 17), (7, 17), (9.8, 13.7)], [(12.8, 10.3), (15.6, 7), (21, 7)], [(18.2, 4.2), (21, 7), (18.2, 9.8)], [(18.2, 14.2), (21, 17), (18.2, 19.8)]],
    'repeat': REPEAT,
    'one': REPEAT + [[(11, 10.6), (12.4, 9.8), (12.4, 14.2)]],
    'volume': [SPEAKER, 'a11.4,12,4.2,-48,48', 'a11.4,12,8.4,-48,48'],
    'mute': [SPEAKER, [(15.6, 9.4), (20.8, 14.6)], [(20.8, 9.4), (15.6, 14.6)]],
    'folder': [[(3.2, 19), (3.2, 5.2), (9.4, 5.2), (11.4, 7.8), (20.8, 7.8), (20.8, 19), (3.2, 19)]],
    'refresh': ['a12,12,8,-35,265', [(18.9, 3), (18.7, 7.4), (14.3, 7.2)]],
    'star': [[(x, y + .6) for x, y in STAR]],
    'starred': [('f', [(x, y + .6) for x, y in STAR])],
    'close': [[(6.5, 6.5), (17.5, 17.5)], [(17.5, 6.5), (6.5, 17.5)]],
}
def make_icons():
    P = TEX / 'gui/icon'; P.mkdir(parents=True, exist_ok=True); k = 32; w = 2.0 * k
    for nm, parts in ICONS.items():
        im = Image.new('L', (24 * k, 24 * k), 0); d = ImageDraw.Draw(im)
        for q in parts:
            if isinstance(q, tuple):
                d.polygon([(x * k, y * k) for x, y in q[1]], fill=255); q = q[1] + q[1][:1]
            if isinstance(q, str):
                v = [float(x) for x in q[1:].split(',')]
                rx = v[2]; ry = v[3] if q[0] == 'e' else rx; a = (v[3], v[4]) if q[0] == 'a' else (0, 360)
                q = [(v[0] + rx * math.cos(math.radians(t)), v[1] + ry * math.sin(math.radians(t))) for t in np.linspace(*a, 90)]
            q = [(x * k, y * k) for x, y in q]; d.line(q, fill=255, width=int(w), joint='curve')
            for x, y in q: d.ellipse([x - w / 2, y - w / 2, x + w / 2, y + w / 2], fill=255)
        m = im.resize((64, 64), Image.LANCZOS); Image.merge('RGBA', [Image.new('L', m.size, 255)] * 3 + [m]).save(P / f'{nm}.png', optimize=True)

# ---------- крыло: перья веером от передней кромки ----------
def make_wing():
    n, k = 256, 3; s = n * k; out = np.zeros((s, s)); yy, xx = np.mgrid[0:s, 0:s] / s
    edge = lambda t: ((1 - t) ** 2 * .03 + 2 * t * (1 - t) * .22 + t * t * .60, (1 - t) ** 2 * .52 + 2 * t * (1 - t) * .02 + t * t * .09)
    for layer, (cnt, ln, wd, al) in enumerate(((17, .40, .060, .62), (14, .26, .050, .75), (11, .145, .040, .9))):
        for i in range(cnt):
            t = (i + .6) / cnt; x0, y0 = edge(t * (1 - .12 * layer)); ang = math.radians(96 - 74 * t ** 1.5); L = ln * (.62 + .50 * t)
            dx, dy = xx - x0, yy - y0; u = (dx * math.cos(ang) + dy * math.sin(ang)) / L; v = -dx * math.sin(ang) + dy * math.cos(ang)
            v = v - .05 * L * np.clip(u, 0, 1) ** 2
            w = wd * np.sqrt(np.clip(u + .04, 0, 1)) * np.clip(1.02 - u, 0, 1) ** .42; ins = np.clip((w - np.abs(v)) / .004, 0, 1) * (u > -.04) * (u < 1.02)
            rim = np.exp(-((w - np.abs(v)) / .006) ** 2); quill = np.exp(-(v / .0028) ** 2) * (u < .92)
            f = ins * al * (.34 + .30 * u + .75 * rim + .45 * quill); out = np.where(ins > .02, np.maximum(out * (1 - .55 * ins), f), out)
    t = np.linspace(0, 1, 400); ex, ey = edge(t); im = Image.new('L', (s, s), 0); d = ImageDraw.Draw(im); [d.ellipse([a * s - w, b * s - w, a * s + w, b * s + w], fill=255) for a, b, w in zip(ex, ey, s * .008 * (1 - .8 * t ** 1.5))]  # к концу тоньше
    out = np.maximum(out, np.asarray(im) / 255 * .95); a = np.clip(out, 0, 1); glow = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(s * .018))) / 255
    m = Image.fromarray((np.clip(a + glow * .35, 0, 1) * 255).astype(np.uint8)).resize((n, n), Image.LANCZOS)
    Image.merge('RGBA', [Image.new('L', m.size, 255)] * 3 + [m]).save(TEX / 'fx/wing.png', optimize=True)

# ---------- звуки ----------
def make_sounds():
    sr = 44100; t = np.arange(int(sr * .45)) / sr
    snd = {
        'bell': sum(a * np.sin(2 * math.pi * f * t) * np.exp(-t * d) for f, a, d in ((1568, .5, 11), (3140, .28, 17), (4710, .12, 26))),
        'pop': np.sin(2 * math.pi * (900 * np.exp(-t * 38) + 180) * t) * np.exp(-t * 42) * .9,
        'bass': np.sin(2 * math.pi * (95 * t + 9 * (1 - np.exp(-t * 26)))) * np.exp(-t * 13) * .95,
    }
    SND.mkdir(parents=True, exist_ok=True)
    for nm, w in snd.items():
        w = w * np.minimum(1, t / .002)
        with tempfile.NamedTemporaryFile(suffix='.raw') as f:
            f.write((np.clip(w, -1, 1) * 30000).astype('<i2').tobytes()); f.flush()
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(sr), '-ac', '1', '-i', f.name, '-c:a', 'libvorbis', '-q:a', '4', str(SND / f'{nm}.ogg')], check=True)

if __name__ == '__main__':
    what = sys.argv[1:] or ['sky', 'bg', 'sprites', 'logo', 'shapes', 'icons', 'wing', 'shield', 'sounds']
    with ProcessPoolExecutor(4) as ex:
        jobs = []
        if 'sky' in what: jobs += [ex.submit(make_sky, s) for s in SKIES]
        if 'bg' in what: jobs += [ex.submit(make_bg, s) for s in SKIES]
        for k, f in (('sprites', make_sprites), ('logo', make_logo), ('shapes', make_shapes), ('icons', make_icons), ('wing', make_wing), ('shield', make_shield), ('sounds', make_sounds)):
            if k in what: jobs.append(ex.submit(f))
        for j in jobs: j.result()
