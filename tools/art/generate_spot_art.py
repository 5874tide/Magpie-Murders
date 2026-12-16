#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Generate 6 spot-the-difference pairs from chapter plates."""
import json
import os
import random
from PIL import Image, ImageDraw

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
CH = os.path.join(ROOT, 'assets', 'img', 'ch')
OUT = os.path.join(ROOT, 'assets', 'img', 'spot')
os.makedirs(OUT, exist_ok=True)


def bird(d, x, y, s):
    d.polygon([(x - 16 * s, y), (x - 2 * s, y - 9 * s), (x + 12 * s, y - 5 * s),
               (x + 20 * s, y), (x + 10 * s, y + 7 * s), (x - 6 * s, y + 8 * s)], fill=(7, 6, 5))
    d.polygon([(x - 14 * s, y - 2 * s), (x - 32 * s, y - 12 * s), (x - 30 * s, y - 2 * s), (x - 14 * s, y + 4 * s)], fill=(7, 6, 5))
    d.ellipse([x + 12 * s, y - 5 * s, x + 14 * s, y - 3 * s], fill=(180, 40, 30))


def make(idx, cid):
    im = Image.open(os.path.join(CH, 'ch_%02d.jpg' % cid)).convert('RGB')
    w, h = im.size
    rng = random.Random(900 + sum(ord(c) for c in str(idx)))
    d = ImageDraw.Draw(im)
    diffs = []
    used = []
    kinds = ['bird', 'lamp', 'crack']
    for k in range(3):
        for _ in range(50):
            x = rng.uniform(.12, .84) * w
            y = rng.uniform(.16, .74) * h
            if all((x - ux) ** 2 + (y - uy) ** 2 > (w * .13) ** 2 for ux, uy in used):
                break
        used.append((x, y))
        kind = kinds[k]
        if kind == 'bird':
            s = rng.uniform(1.2, 1.9)
            bird(d, x, y, s)
            box = (x - 36 * s, y - 16 * s, x + 24 * s, y + 14 * s)
        elif kind == 'lamp':
            rw, rh = rng.uniform(26, 42), rng.uniform(34, 58)
            d.rectangle([x, y, x + rw, y + rh], fill=(190, 55, 38))
            d.rectangle([x + 5, y + 6, x + rw - 5, y + rh - 6], fill=(235, 170, 70))
            box = (x, y, x + rw, y + rh)
        else:
            d.line([(x - 30, y + 20), (x - 8, y - 10), (x + 6, y + 8), (x + 28, y - 18)],
                   fill=(245, 235, 210), width=4)
            d.line([(x - 2, y + 8), (x + 24, y + 26)], fill=(245, 235, 210), width=3)
            box = (x - 36, y - 24, x + 36, y + 32)
        diffs.append({
            'x': round(max(0, box[0]) / w, 4), 'y': round(max(0, box[1]) / h, 4),
            'w': round((min(w, box[2]) - max(0, box[0])) / w, 4),
            'h': round((min(h, box[3]) - max(0, box[1])) / h, 4),
            'label': kind
        })
    im.save(os.path.join(OUT, 'spot_%s.jpg' % idx), quality=88, optimize=True)
    return {
        'id': idx, 'chapter': cid, 'src': 'assets/img/ch/ch_%02d.jpg' % cid,
        'mod': 'assets/img/spot/spot_%s.jpg' % idx, 'diffs': diffs,
        'title': '异常侦测 · ' + str(idx)
    }


if __name__ == '__main__':
    scenes = [
        ('a', 1, '喜鹊坠地'), ('b', 5, '第七座石像'), ('c', 10, '雾中山庄'),
        ('d', 16, '十三级'), ('e', 22, '镜室'), ('f', 33, '断桥')
    ]
    out = []
    for i, (idx, cid, title) in enumerate(scenes):
        sc = make(idx, cid)
        sc['title'] = title
        out.append(sc)
    json.dump(out, open(os.path.join(ROOT, 'tools', 'art', 'spot_meta.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    print('generated', len(out), 'spot scenes')
