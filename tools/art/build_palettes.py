#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Build the 236-image palette/crop metadata module used by the poster studio."""
import colorsys
import json
import os
import sys
import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
IMG = os.path.join(ROOT, 'assets', 'img')


def title_for(rel, name):
    base = os.path.splitext(name)[0]
    if rel.startswith('ch/'):
        return '章节画板 ' + base.replace('ch_', '')
    if rel.startswith('clue/'):
        return '线索卡 ' + base.replace('clue_', '')
    if rel.startswith('town/'):
        return '街区 · ' + base
    if rel.startswith('interior/'):
        return '内景 · ' + base
    if rel.startswith('bg/'):
        return '背景 · ' + base
    if rel.startswith('spot/'):
        return '找不同 · ' + base.replace('spot_', '')
    if rel.startswith('p_'):
        return '肖像 · ' + base.replace('p_', '')
    return base


def group_for(rel):
    if rel.startswith('ch/'): return 'chapter'
    if rel.startswith('clue/'): return 'clue'
    if rel.startswith('town/'): return 'town'
    if rel.startswith('interior/'): return 'interior'
    if rel.startswith('bg/'): return 'background'
    if rel.startswith('spot/'): return 'spot'
    if os.path.basename(rel).startswith('p_'): return 'portrait'
    return 'illustration'


def stats(path):
    im = Image.open(path).convert('RGB')
    w, h = im.size
    small = im.resize((64, 64))
    arr = np.asarray(small, np.float32) / 255.0
    lum = arr[..., 0] * .2126 + arr[..., 1] * .7152 + arr[..., 2] * .0722
    b = float(lum.mean())
    c = float(lum.std())
    # dominant palette (24 colors, each emitted on its own line)
    q = small.quantize(colors=24, method=Image.MEDIANCUT).convert('RGB')
    counts = sorted(q.getcolors(maxcolors=128), reverse=True)
    pal = ['#%02x%02x%02x' % rgb for _, rgb in counts[:24]]
    # mean hue
    r, g, bl = float(arr[..., 0].mean()), float(arr[..., 1].mean()), float(arr[..., 2].mean())
    hue = int(colorsys.rgb_to_hsv(r, g, bl)[0] * 360)
    # 6 focal boxes: brightest coarse cells
    gray = np.asarray(im.convert('L').resize((8, 5)), np.float32)
    flat = [(gray[y, x], x, y) for y in range(5) for x in range(8)]
    flat.sort(reverse=True)
    zones = []
    for _, x, y in flat[:6]:
        zones.append([round(x / 8, 3), round(y / 5, 3), round(1 / 8, 3), round(1 / 5, 3)])
    # 8-bin luminance histogram
    hist = np.histogram(lum, bins=8, range=(0, 1))[0]
    hist = [round(float(v) / lum.size, 3) for v in hist]
    return {
        'r': round(w / h, 3), 'b': round(b, 3), 'c': round(c, 3), 'h': hue,
        'f': zones[:3], 'z': zones, 'hst': hist, 'p': pal
    }


def main():
    entries = {}
    files = []
    for dirpath, dirnames, filenames in os.walk(IMG):
        for fn in filenames:
            if fn.lower().endswith(('.jpg', '.jpeg', '.png')):
                files.append(os.path.join(dirpath, fn))
    files.sort()
    for path in files:
        rel = os.path.relpath(path, IMG).replace('\\', '/')
        name = os.path.basename(rel)
        key = os.path.splitext(rel.replace('/', '__'))[0]
        st = stats(path)
        entries[key] = {
            'src': 'assets/img/' + rel,
            't': title_for(rel, name),
            'g': group_for(rel),
            **st
        }
    lines = ['/* ============================================================',
             '   影像档案 · 236 张图的调色板 / 亮度 / 焦点',
             '   由 tools/art/build_palettes.py 从实际图片生成；供海报取色与档案检索。',
             '   ============================================================ */',
             "'use strict';", 'const IMAGE_PALETTES = {']
    for key, e in entries.items():
        lines.append('  %s: {' % json.dumps(key, ensure_ascii=False))
        lines.append('    src: %s,' % json.dumps(e['src'], ensure_ascii=False))
        lines.append('    t: %s,' % json.dumps(e['t'], ensure_ascii=False))
        lines.append('    g: %s,' % json.dumps(e['g'], ensure_ascii=False))
        lines.append('    r: %s, b: %s, c: %s, h: %s,' % (e['r'], e['b'], e['c'], e['h']))
        lines.append('    f: %s,' % json.dumps(e['f']))
        lines.append('    z: [')
        for z in e['z']:
            lines.append('      %s,' % json.dumps(z))
        lines.append('    ],')
        lines.append('    hst: %s,' % json.dumps(e['hst']))
        lines.append('    p: [')
        for c in e['p']:
            lines.append('      %s,' % json.dumps(c))
        lines.append('    ]')
        lines.append('  },')
    lines.append('};')
    out = os.path.join(ROOT, 'assets', 'js', 'data', 'image_palettes.js')
    with open(out, 'w', encoding='utf-8') as f:
        f.write('\n'.join(lines) + '\n')
    print('wrote', out, 'entries', len(entries), 'lines', len(lines))


if __name__ == '__main__':
    main()
