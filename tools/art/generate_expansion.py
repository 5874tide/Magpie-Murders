#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Generate the expansion art pack: 41 chapter plates + 13 panel backgrounds + 2 textures."""
import math
import os
import random

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'assets', 'img')
CH = os.path.join(OUT, 'ch')
BG = os.path.join(OUT, 'bg')
os.makedirs(CH, exist_ok=True)
os.makedirs(BG, exist_ok=True)


def col(c):
    if isinstance(c, str):
        c = c.lstrip('#')
        return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4))
    return tuple(int(v) for v in c[:3])


def mix(a, b, t):
    t = max(0.0, min(1.0, t))
    a, b = col(a), col(b)
    return tuple(int(a[i] * (1 - t) + b[i] * t) for i in range(3))


def gradient(w, h, stops):
    stops = sorted(stops, key=lambda x: x[0])
    out = np.zeros((h, w, 3), np.float32)
    for y in range(h):
        t = y / max(1, h - 1)
        c = col(stops[0][1])
        for i in range(1, len(stops)):
            if t <= stops[i][0]:
                p0, c0 = stops[i - 1]
                p1, c1 = stops[i]
                c = mix(c0, c1, (t - p0) / max(1e-6, p1 - p0))
                break
            c = col(stops[i][1])
        out[y, :, :] = c
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), 'RGB')


def radial(img, cx, cy, r, color, strength=0.5):
    arr = np.asarray(img, np.float32)
    h, w = arr.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    d = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2)
    g = np.exp(-(d / max(1, r)) ** 2) * strength
    arr = arr + g[..., None] * np.array(col(color), np.float32)
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), 'RGB')


def noise(img, amount=8, seed=1):
    arr = np.asarray(img, np.float32)
    rng = np.random.default_rng(seed)
    n = rng.normal(0, amount, arr.shape[:2])[..., None]
    arr = arr + n
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), 'RGB')


def vignette(img, strength=0.55):
    w, h = img.size
    arr = np.asarray(img, np.float32)
    yy, xx = np.mgrid[0:h, 0:w]
    cx, cy = w / 2, h / 2
    d = np.sqrt(((xx - cx) / max(1, w * .55)) ** 2 + ((yy - cy) / max(1, h * .6)) ** 2)
    g = np.clip(1 - (d - .35) * strength, 0, 1)[..., None]
    arr = arr * g
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), 'RGB')


def grain(img, amount=10):
    return noise(img, amount, random.randint(1, 9999))


def blur(img, radius):
    return img.filter(ImageFilter.GaussianBlur(radius))


def layer(img):
    ov = Image.new('RGBA', img.size, (0, 0, 0, 0))
    return ov, ImageDraw.Draw(ov)


def comp(img, ov):
    return Image.alpha_composite(img.convert('RGBA'), ov).convert('RGB')


def bird(d, x, y, s, color=(12, 10, 9), eye=(170, 40, 30), flip=False):
    f = -1 if flip else 1
    body = [(x - 26 * s * f, y), (x - 6 * s * f, y - 13 * s), (x + 16 * s * f, y - 8 * s),
            (x + 30 * s * f, y - 2 * s), (x + 16 * s * f, y + 10 * s), (x - 8 * s * f, y + 12 * s)]
    d.polygon(body, fill=color)
    d.polygon([(x + 14 * s * f, y - 9 * s), (x + 42 * s * f, y - 4 * s), (x + 18 * s * f, y - 1 * s)], fill=color)
    tail = [(x - 24 * s * f, y - 2 * s), (x - 54 * s * f, y - 22 * s), (x - 50 * s * f, y - 6 * s),
            (x - 60 * s * f, y + 4 * s), (x - 22 * s * f, y + 7 * s)]
    d.polygon(tail, fill=color)
    d.ellipse([x - 12 * s * f - 2 * s, y + 10 * s, x - 6 * s * f + 2 * s, y + 20 * s], fill=color)
    d.ellipse([x + 20 * s * f - 1.5 * s, y - 7 * s, x + 23 * s * f + 1.5 * s, y - 4 * s], fill=eye)


def branch(d, w, h, y=0.45, color=(8, 7, 6)):
    pts = [(0, y * h), (w * .18, y * h - h * .06), (w * .34, y * h - h * .02),
           (w * .52, y * h - h * .1), (w * .7, y * h - h * .05), (w, y * h - h * .12)]
    d.line(pts, fill=color, width=max(4, int(h * .018)))
    for i in range(3):
        bx = w * (.2 + i * .22)
        by = y * h - h * (.02 + i * .02)
        d.line([(bx, by), (bx + w * .05, by - h * .14)], fill=color, width=max(2, int(h * .009)))


def manor(d, x, y, s, color=(8, 7, 7)):
    d.rectangle([x, y, x + 180 * s, y + 150 * s], fill=color)
    d.polygon([(x - 14 * s, y), (x + 86 * s, y - 62 * s), (x + 194 * s, y)], fill=color)
    d.rectangle([x + 150 * s, y - 42 * s, x + 182 * s, y], fill=color)
    d.polygon([(x + 146 * s, y - 42 * s), (x + 168 * s, y - 76 * s), (x + 188 * s, y - 42 * s)], fill=color)
    for i in range(4):
        for j in range(2):
            wx, wy = x + (24 + i * 36) * s, y + (26 + j * 46) * s
            d.rectangle([wx, wy, wx + 16 * s, wy + 24 * s], fill=(190, 130, 58) if (i + j) % 3 else (28, 20, 16))


def tree(d, x, y, s, color=(10, 8, 7), seed=1):
    rng = random.Random(seed)
    d.line([(x, y), (x + 8 * s, y - 150 * s)], fill=color, width=max(3, int(9 * s)))
    for i in range(7):
        a = rng.random() * 6.28
        bx = x + math.cos(a) * 44 * s
        by = y - 130 * s + math.sin(a) * 40 * s
        d.line([(x + 6 * s, y - 90 * s), (bx, by)], fill=color, width=max(2, int(4 * s)))
        d.ellipse([bx - 34 * s, by - 24 * s, bx + 34 * s, by + 24 * s], fill=color)


def house_row(d, w, h, y, color=(9, 8, 8), seed=2):
    rng = random.Random(seed)
    x = -40
    while x < w + 40:
        hh = rng.randint(38, 100)
        ww = rng.randint(60, 130)
        d.rectangle([x, y, x + ww, y + hh], fill=color)
        d.polygon([(x - 8, y), (x + ww / 2, y - 34), (x + ww + 8, y)], fill=color)
        if rng.random() < .35:
            d.rectangle([x + 18, y + 21, x + 30, y + 38], fill=(170, 112, 48))
        x += ww + rng.randint(6, 30)


def bridge(d, w, h, y, color=(10, 9, 8)):
    d.rectangle([0, y, w, y + h * .16], fill=color)
    for i in range(4):
        cx = w * (.12 + i * .25)
        d.arc([cx - 120, y - 10, cx + 120, y + h * .3], 180, 360, fill=color, width=14)
    d.line([(0, y - 18), (w, y - 18)], fill=color, width=7)
    for x in range(0, w, 90):
        d.line([(x, y - 60), (x, y - 18)], fill=color, width=4)


def stairs(d, x, y, s, color=(12, 10, 9)):
    for i in range(13):
        d.rectangle([x - i * 11 * s, y - i * 22 * s, x + 120 * s, y - i * 22 * s + 22 * s], fill=color)
    d.line([(x + 120 * s, y), (x + 120 * s, y - 13 * 22 * s)], fill=color, width=max(2, int(5 * s)))


def figures(d, x, y, s, n, color=(14, 12, 11)):
    for i in range(n):
        fx = x + i * 70 * s
        d.ellipse([fx - 12 * s, y - 44 * s, fx + 12 * s, y - 20 * s], fill=color)
        d.polygon([(fx - 20 * s, y), (fx - 12 * s, y - 22 * s), (fx + 12 * s, y - 22 * s),
                   (fx + 20 * s, y)], fill=color)


def shelves(d, w, h, y0, rows, color=(12, 9, 7), lamp=True):
    for r in range(rows):
        yy = y0 + r * (h - y0) / rows
        d.rectangle([0, yy, w, yy + 16], fill=color)
        rng = random.Random(40 + r)
        x = 10
        while x < w:
            ww = rng.randint(8, 26)
            hh = rng.randint(28, 90)
            d.rectangle([x, yy - hh, x + ww, yy], fill=mix(color, (110, 76, 40), rng.random() * .45))
            x += ww + rng.randint(2, 8)


def rain(d, w, h, n=180, alpha=28, seed=3):
    rng = random.Random(seed)
    for _ in range(n):
        x = rng.uniform(-40, w + 40)
        y = rng.uniform(-20, h)
        ln = rng.uniform(8, 28)
        d.line([(x, y), (x - ln * .24, y + ln)], fill=(150, 180, 190, alpha), width=1)


def fog(img, strength=.35, color=(120, 130, 130)):
    w, h = img.size
    ov, d = layer(img)
    for i in range(14):
        x = random.uniform(-.1, 1.1) * w
        y = random.uniform(.35, .85) * h
        rw = random.uniform(.15, .45) * w
        rh = random.uniform(.05, .16) * h
        d.ellipse([x - rw, y - rh, x + rw, y + rh], fill=color + (int(40 * strength),))
    return comp(img, blur(ov, 34))


def moon(img, x, y, r, color=(210, 178, 120), strength=.5):
    img = radial(img, x, y, r * 1.6, color, strength * .35)
    ov, d = layer(img)
    d.ellipse([x - r, y - r, x + r, y + r], fill=col(color) + (210,))
    ov = blur(ov, 8)
    return comp(img, ov)


def frame(img, w, h):
    ov, d = layer(img)
    d.rectangle([0, 0, w, 2], fill=(210, 180, 120, 35))
    d.rectangle([0, h - 2, w, h], fill=(0, 0, 0, 120))
    return comp(img, ov)


CHAPTERS = [
    ('缺页', 0), ('喜鹊坠地', 1), ('六段证词', 1), ('歪诗与真话', 1), ('雨夜时刻表', 1),
    ('第七座石像', 1), ('两份遗嘱', 1), ('中断', 1), ('书外', 1), ('雾中山庄', 2),
    ('倒着数', 2), ('花园里的第七声', 2), ('二十七年前的剪报', 2), ('第二幕终', 2),
    ('梧桐巷十三号', 3), ('楼梯上的十三级', 3), ('底片', 3), ('一九八四年的账', 3),
    ('回信', 3), ('醒', 3), ('黑页', 4), ('蜡像室', 4), ('镜室', 4), ('第七间房', 4),
    ('第七声', 5), ('二〇二四', 5), ('拆迁通知', 6), ('封墙里的书', 6), ('第七只喜鹊', 6),
    ('纸上的第四个人', 6), ('后记', 6), ('一九四七', 8), ('断桥', 8), ('阿鹊的画', 8),
    ('账上的木头', 8), ('老鲁的绳', 8), ('过桥', 8), ('二〇二五', 10), ('第七个读者', 10),
    ('锁着的阅览室', 10), ('合上书', 10)
]

PALETTES = {
    0: ((10, 5, 5), (52, 16, 14), (170, 45, 32)),
    1: ((13, 6, 5), (66, 18, 16), (205, 86, 58)),
    2: ((7, 10, 12), (22, 42, 48), (105, 160, 168)),
    3: ((20, 15, 8), (62, 44, 20), (196, 148, 78)),
    4: ((4, 9, 6), (18, 48, 32), (104, 160, 104)),
    5: ((9, 7, 5), (48, 28, 16), (192, 138, 66)),
    6: ((20, 17, 11), (80, 58, 28), (186, 148, 84)),
    7: ((20, 16, 9), (70, 50, 22), (170, 130, 64)),
    8: ((25, 20, 11), (92, 70, 30), (198, 160, 92)),
    9: ((24, 19, 10), (90, 68, 30), (196, 158, 90)),
    10: ((8, 11, 18), (28, 48, 72), (116, 160, 200))
}


def chapter_plate(i, title, act):
    w, h = 1600, 560
    dark, mid, glow = PALETTES.get(act, ((8, 6, 5), (40, 26, 16), (170, 120, 60)))
    rng = random.Random(1000 + i)
    img = gradient(w, h, [(0, mix(dark, mid, .25)), (.55, mid), (1, mix(mid, dark, .55))])
    # light source
    img = radial(img, w * (.18 + rng.random() * .64), h * (.2 + rng.random() * .2), h * .7, glow, .32)
    img = moon(img, w * (.7 + rng.random() * .2), h * .22, h * .045, glow, .55)

    ov, d = layer(img)
    kind = 'default'
    if any(k in title for k in ['桥', '过桥']):
        kind = 'bridge'
    elif any(k in title for k in ['楼梯', '级']):
        kind = 'stairs'
    elif '蜡' in title:
        kind = 'wax'
    elif '镜' in title:
        kind = 'mirror'
    elif any(k in title for k in ['书', '稿', '页', '信', '记', '报', '纸']):
        kind = 'books'
    elif any(k in title for k in ['山庄', '听鹊轩', '房', '巷', '号']):
        kind = 'manor'
    elif any(k in title for k in ['喜鹊', '树', '花园']):
        kind = 'tree'
    elif any(k in title for k in ['站', '时刻', '车']):
        kind = 'station'
    elif any(k in title for k in ['阅览', '读书', '读者']):
        kind = 'library'
    elif any(k in title for k in ['河', '水', '码头']):
        kind = 'river'
    elif any(k in title for k in ['夜', '黑', '梦', '醒', '声']):
        kind = 'night'

    if kind == 'bridge':
        bridge(d, w, h, h * .63, (8, 7, 6))
        d.rectangle([0, h * .72, w, h], fill=(8, 10, 11))
        for x in range(0, w, 70):
            d.line([(x, h * .72), (x - 12, h)], fill=(70, 100, 110, 80), width=2)
    elif kind == 'stairs':
        stairs(d, w * .48, h * .9, .95, (10, 9, 8))
        d.rectangle([w * .38, h * .08, w * .62, h * .9], fill=(16, 12, 10))
        d.rectangle([w * .48, h * .18, w * .58, h * .36], fill=(150, 114, 70, 70))
    elif kind == 'wax':
        figures(d, w * .18, h * .78, 1.25, 6, (18, 14, 11))
        figures(d, w * .66, h * .78, 1.25, 1, (28, 22, 16))
        d.rectangle([0, h * .8, w, h], fill=(9, 7, 6))
    elif kind == 'mirror':
        d.rectangle([w * .38, h * .05, w * .62, h * .92], fill=(16, 22, 22))
        d.rectangle([w * .4, h * .08, w * .6, h * .88], fill=(52, 72, 70, 120))
        d.ellipse([w * .47, h * .28, w * .53, h * .42], fill=(6, 6, 6))
        d.polygon([(w * .44, h * .9), (w * .48, h * .42), (w * .52, h * .42), (w * .56, h * .9)], fill=(8, 8, 8))
    elif kind == 'books':
        shelves(d, w, h, h * .72, 3, (8, 6, 5))
        d.rectangle([w * .36, h * .55, w * .64, h * .75], fill=(12, 9, 7, 160))
        d.rectangle([w * .4, h * .6, w * .6, h * .68], fill=(190, 166, 128, 80))
    elif kind == 'manor':
        manor(d, w * .55, h * .35, 1.45, (7, 6, 6))
        tree(d, w * .18, h * .85, 1.15, (7, 6, 6), i)
    elif kind == 'tree':
        tree(d, w * .36, h * .92, 1.55, (7, 6, 6), i)
        branch(d, w, h, .44, (7, 6, 6))
        for k in range(5):
            bird(d, w * (.2 + k * .15), h * .39 - k * 4, .55, (8, 7, 6))
    elif kind == 'station':
        d.rectangle([0, h * .66, w, h], fill=(8, 7, 6))
        d.rectangle([w * .16, h * .18, w * .84, h * .66], fill=(10, 9, 8))
        for k in range(9):
            d.rectangle([w * .2 + k * w * .07, h * .24, w * .23 + k * w * .07, h * .56], fill=(24, 20, 15))
            d.ellipse([w * .21 + k * w * .07, h * .28, w * .225 + k * w * .07, h * .4], fill=(150, 110, 50, 80))
    elif kind == 'library':
        shelves(d, w, h, h * .65, 4, (8, 6, 5))
        for k in range(7):
            d.ellipse([w * (.1 + k * .11), h * .3, w * (.13 + k * .11), h * .36], fill=(190, 150, 70, 120))
    elif kind == 'river':
        d.rectangle([0, h * .72, w, h], fill=(8, 12, 14))
        for k in range(14):
            y = h * (.74 + k * .018)
            d.line([(0, y), (w, y + rng.uniform(-8, 8))], fill=(70, 100, 110, 50), width=2)
        d.rectangle([w * .18, h * .5, w * .4, h * .72], fill=(8, 7, 6))
    elif kind == 'night':
        figures(d, w * .42, h * .86, 1.3, 1, (7, 6, 6))
        d.rectangle([0, h * .86, w, h], fill=(6, 5, 5))
        d.rectangle([w * .38, h * .3, w * .44, h * .75], fill=(10, 8, 7))
    else:
        house_row(d, w, h, h * .72, (8, 7, 6), i)
        d.rectangle([0, h * .82, w, h], fill=(7, 6, 5))

    if act in (0, 1, 2, 3, 5, 7) or '雨' in title:
        rain(d, w, h, 160, 22, i)
    img = comp(img, ov)
    img = fog(img, .28, (90, 100, 100))
    img = grain(img, 7)
    img = vignette(img, .45)
    img = frame(img, w, h)
    img.save(os.path.join(CH, 'ch_%02d.jpg' % i), quality=88, optimize=True)


def save_bg(name, img):
    img = grain(img, 6)
    img = vignette(img, .45)
    img.save(os.path.join(BG, name + '.jpg'), quality=90, optimize=True)


def bg_title():
    w, h = 1920, 1080
    img = gradient(w, h, [(0, (12, 6, 6)), (.45, (44, 12, 12)), (1, (8, 5, 5))])
    img = radial(img, w * .3, h * .28, w * .5, (190, 40, 28), .26)
    img = moon(img, w * .7, h * .28, h * .075, (220, 174, 108), .6)
    ov, d = layer(img)
    branch(d, w, h, .47, (7, 6, 5))
    for k in range(7):
        bird(d, w * (.18 + k * .14), h * .4 - k * 8, .9, (8, 6, 5))
    manor(d, w * .62, h * .43, 2.1, (7, 6, 5))
    tree(d, w * .1, h * .95, 2.0, (6, 5, 4), 2)
    house_row(d, w, h, h * .84, (7, 6, 5), 4)
    rain(d, w, h, 320, 26, 4)
    img = comp(img, ov)
    img = fog(img, .4, (90, 80, 80))
    save_bg('title_hero', img)


def bg_archive():
    w, h = 1600, 1000
    img = gradient(w, h, [(0, (10, 8, 6)), (.6, (24, 17, 11)), (1, (7, 6, 5))])
    img = radial(img, w * .72, h * .36, w * .35, (190, 140, 70), .2)
    ov, d = layer(img)
    shelves(d, w, h, h * .72, 4, (9, 7, 5))
    d.rectangle([w * .55, h * .58, w * .63, h * .75], fill=(12, 9, 7))
    d.ellipse([w * .56, h * .55, w * .64, h * .63], fill=(210, 150, 70, 80))
    d.rectangle([w * .07, h * .62, w * .3, h * .7], fill=(190, 150, 100, 30))
    img = comp(img, ov)
    save_bg('archive', img)


def bg_casewall():
    w, h = 1600, 1000
    img = gradient(w, h, [(0, (20, 14, 10)), (1, (9, 7, 5))])
    ov, d = layer(img)
    rng = random.Random(7)
    for i in range(11):
        x = rng.uniform(.05, .8) * w
        y = rng.uniform(.08, .65) * h
        ww = rng.uniform(90, 160)
        hh = ww * rng.uniform(1.05, 1.4)
        d.rectangle([x, y, x + ww, y + hh], fill=(205, 190, 160, 20))
        d.rectangle([x, y, x + ww, y + hh], outline=(170, 130, 80, 60), width=2)
        d.rectangle([x + 12, y + 30, x + ww - 12, y + hh - 18], fill=(20, 14, 10, 160))
        d.ellipse([x + ww / 2 - 5, y - 6, x + ww / 2 + 5, y + 4], fill=(190, 40, 30, 160))
    for i in range(7):
        a = (rng.uniform(.1, .8) * w, rng.uniform(.1, .6) * h)
        b = (rng.uniform(.1, .8) * w, rng.uniform(.1, .6) * h)
        d.line([a, b], fill=(170, 35, 28, 80), width=3)
    img = comp(img, ov)
    save_bg('casewall', img)


def bg_workshop():
    w, h = 1600, 1000
    img = gradient(w, h, [(0, (14, 11, 8)), (.55, (34, 25, 16)), (1, (8, 6, 5))])
    img = radial(img, w * .7, h * .25, w * .3, (200, 150, 80), .25)
    ov, d = layer(img)
    d.polygon([(0, h * .58), (w, h * .5), (w, h), (0, h)], fill=(22, 15, 10))
    d.rectangle([w * .3, h * .35, w * .62, h * .64], fill=(190, 170, 130, 28))
    for k in range(7):
        d.line([(w * .33, h * (.4 + k * .03)), (w * .59, h * (.4 + k * .03))], fill=(30, 22, 15, 120), width=2)
    d.ellipse([w * .72, h * .18, w * .82, h * .28], fill=(220, 160, 80, 70))
    d.rectangle([w * .76, h * .28, w * .78, h * .62], fill=(40, 28, 16))
    d.rectangle([w * .08, h * .55, w * .22, h * .66], fill=(50, 35, 20))
    img = comp(img, ov)
    save_bg('workshop', img)


def bg_lab():
    w, h = 1600, 1000
    img = gradient(w, h, [(0, (6, 10, 12)), (1, (7, 8, 9))])
    img = radial(img, w * .5, h * .2, w * .35, (80, 140, 150), .18)
    ov, d = layer(img)
    d.rectangle([0, h * .55, w, h], fill=(8, 10, 11))
    for k in range(5):
        d.rectangle([w * (.08 + k * .18), h * .3, w * (.18 + k * .18), h * .55], fill=(200, 190, 165, 16))
        d.rectangle([w * (.1 + k * .18), h * .34, w * (.16 + k * .18), h * .48], fill=(90, 110, 115, 40))
    d.ellipse([w * .42, h * .2, w * .58, h * .4], fill=(110, 170, 180, 30))
    img = comp(img, ov)
    save_bg('lab', img)


def bg_vault():
    w, h = 1600, 1000
    img = gradient(w, h, [(0, (12, 10, 8)), (1, (7, 6, 5))])
    ov, d = layer(img)
    for i in range(6):
        x = w * (.06 + i * .15)
        d.rectangle([x, h * .2, x + w * .12, h * .85], fill=(9, 7, 5), outline=(110, 80, 40, 60))
        for r in range(4):
            d.rectangle([x + 8, h * (.3 + r * .12), x + w * .12 - 8, h * (.35 + r * .12)], fill=(40, 28, 15, 80))
    img = comp(img, ov)
    save_bg('vault', img)


def bg_town():
    w, h = 1600, 1000
    img = gradient(w, h, [(0, (6, 8, 10)), (.5, (20, 26, 28)), (1, (8, 8, 7))])
    img = radial(img, w * .5, h * .25, w * .35, (120, 140, 140), .2)
    ov, d = layer(img)
    house_row(d, w, h, h * .55, (7, 7, 7), 11)
    house_row(d, w, h, h * .7, (5, 5, 5), 12)
    d.polygon([(w * .58, h * .55), (w * .8, h * .55), (w, h * .85), (w * .5, h * .85)], fill=(8, 14, 16))
    d.line([(w * .62, h * .58), (w * .86, h * .82)], fill=(160, 130, 80, 80), width=3)
    img = comp(img, ov)
    save_bg('town', img)


def bg_help():
    w, h = 1600, 1000
    img = gradient(w, h, [(0, (14, 11, 8)), (1, (7, 6, 5))])
    ov, d = layer(img)
    d.ellipse([w * .4, h * .35, w * .6, h * .55], outline=(170, 130, 70, 90), width=5)
    for k in range(12):
        a = k * math.pi / 6
        d.line([(w * .5 + math.cos(a) * w * .07, h * .45 + math.sin(a) * w * .07),
                (w * .5 + math.cos(a) * w * .095, h * .45 + math.sin(a) * w * .095)], fill=(190, 150, 90, 80), width=2)
    for k in range(3):
        d.ellipse([w * (.15 + k * .02), h * (.62 + k * .01), w * .28, h * (.69 + k * .01)], outline=(170, 130, 80, 60), width=4)
    img = comp(img, ov)
    save_bg('help', img)


def bg_challenge():
    w, h = 1600, 1000
    img = gradient(w, h, [(0, (14, 10, 8)), (1, (7, 6, 5))])
    img = radial(img, w * .5, h * .25, w * .35, (190, 120, 60), .22)
    ov, d = layer(img)
    d.ellipse([w * .38, h * .18, w * .62, h * .62], outline=(180, 140, 80, 100), width=10)
    for k in range(12):
        a = k * math.pi / 6
        d.line([(w * .5 + math.cos(a) * w * .09, h * .4 + math.sin(a) * w * .09),
                (w * .5 + math.cos(a) * w * .115, h * .4 + math.sin(a) * w * .115)], fill=(200, 160, 100, 90), width=3)
    d.line([(w * .5, h * .4), (w * .57, h * .3)], fill=(230, 190, 120, 160), width=5)
    d.line([(w * .5, h * .4), (w * .47, h * .5)], fill=(230, 190, 120, 140), width=3)
    img = comp(img, ov)
    save_bg('challenge', img)


def bg_mods():
    w, h = 1600, 1000
    img = gradient(w, h, [(0, (16, 12, 8)), (1, (8, 6, 5))])
    ov, d = layer(img)
    for i in range(5):
        x = w * (.06 + i * .18)
        y = h * (.42 + (i % 3) * .08)
        d.rectangle([x, y, x + w * .16, y + h * .38], fill=(40, 28, 15, 80), outline=(150, 110, 60, 60))
        d.line([(x, y + h * .06), (x + w * .16, y + h * .06)], fill=(170, 120, 60, 80), width=3)
    img = comp(img, ov)
    save_bg('mods', img)


def bg_replay():
    w, h = 1600, 1000
    img = gradient(w, h, [(0, (16, 6, 6)), (.6, (20, 10, 8)), (1, (5, 4, 4))])
    img = radial(img, w * .5, h * .4, w * .3, (220, 170, 100), .16)
    ov, d = layer(img)
    for x in range(0, w, 60):
        d.line([(x, 0), (x + 30, h * .65)], fill=(60, 14, 14, 70), width=18)
    d.rectangle([0, h * .72, w, h], fill=(8, 6, 5))
    img = comp(img, ov)
    save_bg('replay', img)


def bg_ng():
    w, h = 1600, 1000
    img = gradient(w, h, [(0, (14, 10, 8)), (1, (7, 6, 5))])
    img = radial(img, w * .5, h * .45, w * .3, (180, 130, 70), .18)
    ov, d = layer(img)
    for k in range(2):
        x = w * (.32 + k * .2)
        d.polygon([(x, h * .48), (x + w * .18, h * .43), (x + w * .18, h * .66), (x, h * .7)], fill=(40, 28, 16, 90))
        d.line([(x + w * .01, h * .5), (x + w * .17, h * .46)], fill=(180, 140, 80, 80), width=3)
    img = comp(img, ov)
    save_bg('ng', img)


def bg_mixer():
    w, h = 1600, 1000
    img = gradient(w, h, [(0, (7, 10, 13)), (1, (6, 7, 8))])
    ov, d = layer(img)
    for k in range(12):
        x = w * (.08 + k * .07)
        d.line([(x, h * .32), (x, h * .8)], fill=(120, 150, 150, 60), width=3)
        d.rectangle([x - 10, h * (.3 + (k % 5) * .09), x + 10, h * (.35 + (k % 5) * .09)], fill=(190, 150, 90, 100))
    img = comp(img, ov)
    save_bg('mixer', img)


def bg_paper():
    w, h = 1024, 1024
    img = gradient(w, h, [(0, (24, 19, 14)), (1, (15, 12, 9))])
    arr = np.asarray(img, np.float32)
    rng = np.random.default_rng(77)
    n = rng.normal(0, 5, (h, w, 1))
    arr += n
    for k in range(1800):
        x, y = rng.integers(0, w), rng.integers(0, h)
        ln = rng.integers(4, 30)
        x0, x1 = max(0, x - ln), min(w, x + ln)
        if x1 > x0:
            arr[y, x0:x1] += rng.normal(0, 5, (x1 - x0, 1))
    img = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), 'RGB')
    img = vignette(img, .35)
    img.save(os.path.join(OUT, 'texture_paper.jpg'), quality=88, optimize=True)


def bg_chapter_shade():
    # a soft wide plate for act headers
    w, h = 1600, 500
    img = gradient(w, h, [(0, (12, 8, 6)), (1, (6, 5, 4))])
    ov, d = layer(img)
    house_row(d, w, h, h * .62, (7, 6, 5), 21)
    rain(d, w, h, 120, 16, 21)
    img = comp(img, ov)
    save_bg('act_header', img)


if __name__ == '__main__':
    for i, (title, act) in enumerate(CHAPTERS):
        chapter_plate(i, title, act)
    bg_title()
    bg_archive()
    bg_casewall()
    bg_workshop()
    bg_lab()
    bg_vault()
    bg_town()
    bg_help()
    bg_challenge()
    bg_mods()
    bg_replay()
    bg_ng()
    bg_mixer()
    bg_paper()
    bg_chapter_shade()
    print('generated', len(CHAPTERS), 'chapter plates + 13 backgrounds + 1 texture')
