#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Generate 20 town location cards (800x440)."""
import hashlib
import math
import os
import random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'assets', 'img', 'town')
os.makedirs(OUT, exist_ok=True)

LOCS = [
    ('publisher', 'building'), ('library', 'building'), ('school', 'building'), ('print', 'building'),
    ('bookshop', 'shop'), ('teahouse', 'shop'), ('police', 'building'), ('post', 'building'),
    ('market', 'open'), ('station', 'open'), ('clinic', 'building'), ('church', 'building'),
    ('alley', 'alley'), ('dock', 'open'), ('bridge', 'bridge'), ('river', 'open'),
    ('ruin', 'ruin'), ('carehome', 'building'), ('busstop', 'open'), ('hill', 'open')
]


def rgb(c):
    return tuple(int(v) for v in c[:3])


def palette(seed):
    h = int(hashlib.sha1(str(seed).encode()).hexdigest()[:6], 16)
    r = 40 + (h % 40)
    g = 30 + ((h >> 5) % 30)
    b = 24 + ((h >> 9) % 26)
    return (r, g, b), (r + 25, g + 22, b + 14)


def card(seed, kind):
    w, h = 800, 440
    rng = random.Random(seed)
    base, glow = palette(seed)
    arr = np.zeros((h, w, 3), np.float32)
    for y in range(h):
        t = y / h
        arr[y, :, :] = (8 + base[0] * .12 * t, 9 + base[1] * .12 * t, 11 + base[2] * .12 * t)
    yy, xx = np.mgrid[0:h, 0:w]
    d = np.sqrt((xx - w * .65) ** 2 + (yy - h * .28) ** 2)
    arr += (np.exp(-(d / (w * .35)) ** 2) * .35)[..., None] * np.array(glow, np.float32)
    arr += np.random.default_rng(abs(hash(str(seed))) % (2 ** 31)).normal(0, 5, (h, w, 1))
    img = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), 'RGB')
    ov = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    dr = ImageDraw.Draw(ov)
    # ground
    dr.rectangle([0, h * .72, w, h], fill=(8, 8, 8, 230))
    ink = (9, 8, 7, 240)
    if kind == 'building':
        x, y, ww, hh = w * .25, h * .18, w * .46, h * .55
        dr.rectangle([x, y + 40, x + ww, y + hh], fill=ink)
        dr.polygon([(x - 20, y + 40), (x + ww * .5, y - 40), (x + ww + 20, y + 40)], fill=ink)
        for i in range(3):
            for j in range(2):
                wx = x + ww * (.16 + i * .28)
                wy = y + 90 + j * 100
                dr.rectangle([wx, wy, wx + 26, wy + 38], fill=(190, 140, 70) if rng.random() < .55 else (24, 20, 16))
        dr.rectangle([x + ww * .43, y + hh - 60, x + ww * .57, y + hh], fill=(20, 15, 11))
    elif kind == 'shop':
        x, y, ww, hh = w * .22, h * .28, w * .52, h * .45
        dr.rectangle([x, y + 30, x + ww, y + hh], fill=ink)
        for i in range(7):
            dr.polygon([(x + i * ww / 7, y + 20), (x + (i + 1) * ww / 7, y + 20),
                        (x + (i + 1) * ww / 7, y + 70), (x + i * ww / 7, y + 70)],
                       fill=(120, 34, 28) if i % 2 else (170, 150, 118))
        dr.rectangle([x + 20, y + 100, x + ww - 20, y + hh - 10], fill=(190, 150, 90, 60))
    elif kind == 'bridge':
        dr.rectangle([0, h * .6, w, h * .7], fill=ink)
        for k in range(3):
            cx = w * (.18 + k * .3)
            dr.arc([cx - 120, h * .42, cx + 120, h * .82], 180, 360, fill=ink, width=16)
        for x in range(0, w, 75):
            dr.line([(x, h * .42), (x, h * .6)], fill=ink, width=5)
        dr.rectangle([0, h * .7, w, h], fill=(10, 16, 18, 160))
    elif kind == 'alley':
        for k in range(2):
            x = 0 if k == 0 else w * .62
            dr.rectangle([x, 0, x + (w * .38 if k == 0 else w * .38), h * .85], fill=ink)
        dr.rectangle([w * .38, h * .35, w * .62, h * .85], fill=(22, 16, 12, 160))
        dr.rectangle([w * .55, h * .4, w * .6, h * .55], fill=(160, 112, 50, 70))
    elif kind == 'ruin':
        dr.rectangle([w * .2, h * .3, w * .5, h * .78], fill=ink)
        for i in range(8):
            dr.rectangle([w * .5 + i * 32, h * (.3 + (i % 3) * .14), w * .5 + i * 32 + 22, h * .78], fill=ink)
        dr.line([(w * .2, h * .3), (w * .5, h * .38)], fill=ink, width=8)
    elif kind == 'open':
        if 'river' in str(seed) or 'dock' in str(seed) or 'bridge' in str(seed):
            dr.rectangle([0, h * .68, w, h], fill=(10, 18, 20, 210))
            for k in range(10):
                dr.line([(0, h * (.7 + k * .018)), (w, h * (.7 + k * .018))], fill=(100, 140, 150, 40), width=2)
        else:
            # low houses / trees
            for i in range(5):
                x = w * (.05 + i * .18)
                dr.rectangle([x, h * .55, x + w * .15, h * .8], fill=ink)
                dr.polygon([(x - 10, h * .55), (x + w * .075, h * .43), (x + w * .16, h * .55)], fill=ink)
    else:
        dr.rectangle([w * .2, h * .2, w * .75, h * .8], fill=ink)
    # tree
    tx, ty = w * .1, h * .8
    dr.line([(tx, ty), (tx + 10, ty - 140)], fill=(7, 6, 5, 240), width=10)
    for a in range(7):
        ang = a * .9
        bx = tx + math.cos(ang) * 60
        by = ty - 130 + math.sin(ang) * 42
        dr.ellipse([bx - 38, by - 26, bx + 38, by + 26], fill=(7, 6, 5, 240))
    # rain
    for k in range(70):
        x, y = rng.uniform(0, w), rng.uniform(0, h)
        dr.line([(x, y), (x - 5, y + 18)], fill=(150, 180, 190, 22), width=1)
    img = Image.alpha_composite(img.convert('RGBA'), ov).convert('RGB')
    # vignette
    arr = np.asarray(img, np.float32)
    yy, xx = np.mgrid[0:h, 0:w]
    dd = np.sqrt(((xx - w / 2) / (w * .65)) ** 2 + ((yy - h / 2) / (h * .7)) ** 2)
    arr *= np.clip(1 - (dd - .35) * .55, 0, 1)[..., None]
    img = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), 'RGB')
    return img


if __name__ == '__main__':
    for lid, kind in LOCS:
        card(lid, kind).save(os.path.join(OUT, lid + '.jpg'), quality=86, optimize=True)
    print('generated', len(LOCS), 'town cards')
