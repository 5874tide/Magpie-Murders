#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Generate 20 interior plates (800x440) for town locations."""
import hashlib
import math
import os
import random
import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'assets', 'img', 'interior')
os.makedirs(OUT, exist_ok=True)
IDS = ['publisher', 'library', 'school', 'print', 'bookshop', 'teahouse', 'police', 'post',
       'market', 'station', 'clinic', 'church', 'alley', 'dock', 'bridge', 'river',
       'ruin', 'carehome', 'busstop', 'hill']


def rgb(c):
    return tuple(int(v) for v in c[:3])


def make(lid, idx):
    w, h = 800, 440
    rng = random.Random(100 + idx)
    hsh = int(hashlib.sha1(lid.encode()).hexdigest()[:6], 16)
    base = (16 + (hsh % 20), 13 + ((hsh >> 5) % 16), 10 + ((hsh >> 9) % 12))
    warm = (190 + (hsh % 30), 130 + ((hsh >> 4) % 30), 65 + ((hsh >> 8) % 20))
    arr = np.zeros((h, w, 3), np.float32)
    for y in range(h):
        t = y / h
        arr[y, :, :] = (base[0] * (1.2 - t * .5), base[1] * (1.2 - t * .5), base[2] * (1.2 - t * .5))
    yy, xx = np.mgrid[0:h, 0:w]
    d = np.sqrt((xx - w * .22) ** 2 + (yy - h * .3) ** 2)
    arr += (np.exp(-(d / (w * .28)) ** 2) * .5)[..., None] * np.array(warm, np.float32)
    arr += np.random.default_rng(300 + idx).normal(0, 5, (h, w, 1))
    img = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), 'RGB')
    ov = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    dr = ImageDraw.Draw(ov)
    ink = (10, 8, 7, 245)
    # back wall / floor
    dr.rectangle([0, h * .72, w, h], fill=(12, 10, 8, 230))
    # window
    wx, wy = w * .62, h * .18
    dr.rectangle([wx, wy, wx + 170, wy + 150], fill=(16, 22, 24, 200), outline=(170, 130, 80, 150), width=6)
    dr.line([(wx + 85, wy), (wx + 85, wy + 150)], fill=(170, 130, 80, 120), width=4)
    dr.line([(wx, wy + 75), (wx + 170, wy + 75)], fill=(170, 130, 80, 120), width=4)
    # rain
    for k in range(22):
        rx, ry = rng.uniform(wx + 6, wx + 160), rng.uniform(wy + 4, wy + 140)
        dr.line([(rx, ry), (rx - 4, ry + 13)], fill=(150, 180, 190, 55), width=1)
    # lamp
    lx = w * .2
    dr.line([(lx, 0), (lx, h * .26)], fill=(60, 45, 28, 220), width=4)
    dr.ellipse([lx - 48, h * .22, lx + 48, h * .34], fill=(240, 190, 110, 150))
    dr.ellipse([lx - 85, h * .28, lx + 85, h * .55], fill=(220, 160, 80, 24))
    # table
    dr.rectangle([w * .18, h * .55, w * .58, h * .64], fill=(36, 26, 16, 240))
    dr.rectangle([w * .2, h * .64, w * .24, h * .86], fill=(28, 20, 13, 240))
    dr.rectangle([w * .52, h * .64, w * .56, h * .86], fill=(28, 20, 13, 240))
    # papers
    for k in range(3):
        dr.polygon([(w * (.26 + k * .08), h * .52), (w * (.33 + k * .08), h * .51),
                    (w * (.34 + k * .08), h * .56), (w * (.27 + k * .08), h * .57)],
                   fill=(200, 180, 140, 45))
    # shelves
    if idx % 3 == 0:
        for r in range(3):
            sy = h * (.16 + r * .13)
            dr.rectangle([w * .03, sy, w * .44, sy + 10], fill=(40, 28, 16, 240))
            for k in range(9):
                dr.rectangle([w * (.05 + k * .04), sy - 30, w * (.075 + k * .04), sy], fill=(60 + k * 8, 44, 24, 220))
    elif idx % 3 == 1:
        # bed / bench
        dr.rectangle([w * .06, h * .62, w * .17, h * .82], fill=(44, 32, 20, 240))
        dr.rectangle([w * .07, h * .58, w * .16, h * .65], fill=(190, 170, 140, 70))
    else:
        # chairs
        for k in range(2):
            cx = w * (.62 + k * .14)
            dr.rectangle([cx, h * .6, cx + 46, h * .64], fill=(44, 30, 18, 240))
            dr.rectangle([cx, h * .64, cx + 7, h * .82], fill=(30, 22, 14, 240))
            dr.rectangle([cx + 39, h * .64, cx + 46, h * .82], fill=(30, 22, 14, 240))
    # dust
    for k in range(30):
        x, y = rng.uniform(0, w), rng.uniform(0, h)
        dr.ellipse([x, y, x + rng.uniform(1, 3), y + rng.uniform(1, 3)], fill=(240, 220, 170, 20))
    img = Image.alpha_composite(img.convert('RGBA'), ov).convert('RGB')
    arr = np.asarray(img, np.float32)
    yy, xx = np.mgrid[0:h, 0:w]
    dd = np.sqrt(((xx - w / 2) / (w * .7)) ** 2 + ((yy - h / 2) / (h * .8)) ** 2)
    arr *= np.clip(1 - (dd - .35) * .55, 0, 1)[..., None]
    img = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), 'RGB')
    img.save(os.path.join(OUT, lid + '.jpg'), quality=86, optimize=True)


if __name__ == '__main__':
    for i, lid in enumerate(IDS):
        make(lid, i)
    print('generated', len(IDS), 'interiors')
