#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Generate 94 clue cards (360x240) with motifs keyed by clue group."""
import json
import math
import os
import random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'assets', 'img', 'clue')
os.makedirs(OUT, exist_ok=True)

META = json.load(open(os.path.join(os.path.dirname(__file__), 'clue_meta.json'), encoding='utf-8'))
PAL = {
    'book': ((20, 8, 8), (88, 26, 20), (190, 80, 56), (226, 190, 130)),
    'real': ((6, 10, 14), (22, 48, 60), (90, 150, 170), (210, 220, 210)),
    'old': ((18, 13, 8), (68, 46, 20), (155, 118, 62), (230, 210, 170)),
    'synth': ((16, 12, 8), (62, 46, 24), (180, 140, 80), (240, 220, 180)),
    'night': ((5, 10, 7), (20, 46, 30), (90, 150, 100), (200, 225, 195)),
}


def rgb(c):
    return tuple(int(v) for v in c[:3])


def paper(w, h, seed):
    rng = np.random.default_rng(seed)
    arr = np.zeros((h, w, 3), np.float32)
    arr[..., :] = (34, 28, 22)
    arr += rng.normal(0, 7, (h, w, 1))
    # fibers
    for _ in range(160):
        x0, y0 = rng.integers(0, w), rng.integers(0, h)
        ln = rng.integers(10, 80)
        x1 = min(w, x0 + ln)
        arr[y0, x0:x1] += rng.normal(0, 4, (x1 - x0, 1))
    img = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), 'RGB')
    return img


def motif(d, kind, w, h, color, accent):
    cx, cy = w * .5, h * .54
    if kind == 0:  # document
        d.rectangle([cx - 54, cy - 62, cx + 54, cy + 58], fill=(24, 19, 14), outline=color, width=2)
        for i in range(6):
            d.line([(cx - 36, cy - 40 + i * 15), (cx + 34, cy - 40 + i * 15)], fill=accent, width=2)
    elif kind == 1:  # envelope
        d.rectangle([cx - 66, cy - 42, cx + 66, cy + 42], fill=(22, 17, 13), outline=color, width=2)
        d.line([(cx - 66, cy - 42), (cx, cy + 6), (cx + 66, cy - 42)], fill=accent, width=2)
    elif kind == 2:  # photo
        d.rectangle([cx - 64, cy - 44, cx + 64, cy + 46], fill=(18, 14, 12), outline=color, width=3)
        d.rectangle([cx - 52, cy - 32, cx - 8, cy + 12], fill=(50, 40, 30))
        d.ellipse([cx - 4, cy - 32, cx + 40, cy + 12], fill=(50, 40, 30))
        d.line([(cx - 40, cy + 18), (cx + 40, cy + 5)], fill=accent, width=2)
    elif kind == 3:  # key
        d.ellipse([cx - 48, cy - 40, cx - 12, cy - 4], outline=accent, width=4)
        d.line([(cx - 14, cy - 22), (cx + 52, cy - 22)], fill=accent, width=4)
        d.line([(cx + 34, cy - 22), (cx + 34, cy - 4)], fill=accent, width=4)
        d.line([(cx + 48, cy - 22), (cx + 48, cy - 8)], fill=accent, width=4)
    elif kind == 4:  # clock
        d.ellipse([cx - 46, cy - 46, cx + 46, cy + 46], outline=accent, width=4)
        d.line([(cx, cy), (cx + 22, cy - 28)], fill=accent, width=3)
        d.line([(cx, cy), (cx - 18, cy + 22)], fill=accent, width=3)
        d.ellipse([cx - 4, cy - 4, cx + 4, cy + 4], fill=accent)
    elif kind == 5:  # staircase
        for i in range(7):
            d.rectangle([cx - 60 + i * 15, cy + 50 - i * 14, cx - 36 + i * 15, cy + 65 - i * 14], fill=accent)
        d.line([(cx - 60, cy - 45), (cx - 60, cy + 65)], fill=color, width=4)
    elif kind == 6:  # bridge
        d.rectangle([cx - 80, cy + 20, cx + 80, cy + 34], fill=color)
        d.arc([cx - 60, cy - 8, cx + 60, cy + 68], 180, 360, fill=accent, width=5)
        for x in [cx - 66, cx, cx + 66]:
            d.line([(x, cy - 30), (x, cy + 20)], fill=accent, width=3)
    elif kind == 7:  # magnifier
        d.ellipse([cx - 56, cy - 56, cx + 24, cy + 24], outline=accent, width=5)
        d.line([(cx + 12, cy + 14), (cx + 60, cy + 62)], fill=color, width=7)
        d.arc([cx - 44, cy - 44, cx + 4, cy + 4], 200, 300, fill=color, width=3)
    elif kind == 8:  # candle / lamp
        d.rectangle([cx - 10, cy - 40, cx + 10, cy + 48], fill=(55, 40, 22))
        d.ellipse([cx - 16, cy - 66, cx + 16, cy - 34], fill=(220, 160, 70))
        d.ellipse([cx - 60, cy - 20, cx + 60, cy + 60], outline=color, width=2)
    else:  # eye
        d.arc([cx - 64, cy - 28, cx + 64, cy + 44], 180, 360, fill=accent, width=4)
        d.arc([cx - 64, cy - 28, cx + 64, cy + 44], 0, 180, fill=accent, width=4)
        d.ellipse([cx - 14, cy - 14, cx + 14, cy + 14], fill=color)
        d.ellipse([cx - 5, cy - 5, cx + 5, cy + 5], fill=accent)


def make(i, meta):
    g = meta.get('g', 'book')
    dark, mid, color, accent = PAL.get(g, PAL['book'])
    seed = 5000 + i
    rng = random.Random(seed)
    w, h = 360, 240
    img = paper(w, h, seed)
    # gradient wash
    arr = np.asarray(img, np.float32)
    yy, xx = np.mgrid[0:h, 0:w]
    gr = np.clip(1 - np.sqrt(((xx - w * .5) / (w * .7)) ** 2 + ((yy - h * .5) / (h * .8)) ** 2), 0, 1)
    arr += gr[..., None] * np.array(mid, np.float32) * .35
    img = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), 'RGB')
    # card
    ov = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    d.rectangle([18, 16, w - 18, h - 16], fill=(18, 14, 11, 190), outline=color + (180,), width=2)
    # torn/card texture lines
    for k in range(5):
        y = h * (.78 + k * .025)
        d.line([(w * (.12 + rng.random() * .06), y), (w * (.9 - rng.random() * .06), y + rng.uniform(-3, 3))],
               fill=(220, 190, 140, 20), width=1)
    # red pin
    d.ellipse([w - 46, 20, w - 30, 36], fill=(180, 50, 36, 230))
    d.ellipse([w - 43, 23, w - 37, 29], fill=(240, 200, 170, 160))
    # stamp circle
    d.ellipse([22, h - 64, 74, h - 12], outline=color + (150,), width=3)
    motif(d, i % 10, w, h, color, accent)
    img = Image.alpha_composite(img.convert('RGBA'), ov).convert('RGB')
    img = ImageEnhance_contrast(img)
    img = img.filter(ImageFilter.GaussianBlur(.3))
    img.save(os.path.join(OUT, 'clue_%02d.jpg' % i), quality=86, optimize=True)


def ImageEnhance_contrast(img):
    arr = np.asarray(img, np.float32)
    arr = (arr - 110) * 1.06 + 112
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), 'RGB')


if __name__ == '__main__':
    for i, m in enumerate(META):
        make(i, m)
    print('generated', len(META), 'clue cards')
