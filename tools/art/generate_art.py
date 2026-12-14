#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
程序化油画生成器 v3 —— 《喜鹊谜案 · 七声秘密》

思路：先画"气氛"（渐变、雾、光、低频色斑），做画家式笔触渲染；
再把清晰的剪影与光源压在上面。油画不是把一切都糊掉，
而是让暗部呼吸、让轮廓说话。

用法:
  python tools/art/generate_art.py
"""
import math
import os
import random

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'assets', 'img')
os.makedirs(OUT, exist_ok=True)

W, H = 1600, 1067
OW, OH = 1200, 800
RW, RH = 900, 1125
ROW, ROH = 480, 600


def C(c):
    if isinstance(c, (tuple, list)):
        return tuple(int(v) for v in c[:3])
    c = c.lstrip('#')
    return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4))


def mix(a, b, t):
    t = max(0.0, min(1.0, t))
    return tuple(int(a[i] * (1 - t) + b[i] * t) for i in range(3))


def smooth(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


class Base:
    def __init__(self, w, h, seed=1):
        self.w, self.h = w, h
        self.rng = random.Random(seed)
        self.np = np.random.default_rng(seed)
        self.yy, self.xx = np.mgrid[0:h, 0:w]
        self.img = Image.new('RGB', (w, h), (8, 8, 8))

    def vgrad(self, stops):
        stops = sorted(stops, key=lambda x: x[0])
        arr = np.zeros((self.h, self.w, 3), np.float32)
        for y in range(self.h):
            t = y / max(1, self.h - 1)
            c = C(stops[0][1])
            for i in range(1, len(stops)):
                if t <= stops[i][0]:
                    p0, c0 = stops[i - 1]; p1, c1 = stops[i]
                    c = mix(C(c0), C(c1), (t - p0) / max(1e-6, p1 - p0))
                    break
                c = C(stops[i][1])
            arr[y, :, :] = c
        self.img = Image.fromarray(arr.astype(np.uint8), 'RGB')

    def radial(self, cx, cy, r, color, strength=0.5):
        d = np.sqrt((self.xx - cx) ** 2 + (self.yy - cy) ** 2)
        g = np.exp(-(d / r) ** 2) * strength
        arr = np.asarray(self.img, np.float32) + g[..., None] * np.array(C(color), np.float32)
        self.img = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), 'RGB')

    def shade(self, mask, color, alpha=1.0, blur=0):
        ov = Image.new('RGBA', (self.w, self.h), (0, 0, 0, 0))
        ImageDraw.Draw(ov).bitmap((0, 0), mask, fill=C(color) + (int(255 * alpha),))
        if blur:
            ov = ov.filter(ImageFilter.GaussianBlur(blur))
        self.img = Image.alpha_composite(self.img.convert('RGBA'), ov).convert('RGB')

    def poly(self, pts, color, alpha=1.0, blur=0):
        ov = Image.new('RGBA', (self.w, self.h), (0, 0, 0, 0))
        ImageDraw.Draw(ov).polygon(pts, fill=C(color) + (int(255 * alpha),))
        if blur:
            ov = ov.filter(ImageFilter.GaussianBlur(blur))
        self.img = Image.alpha_composite(self.img.convert('RGBA'), ov).convert('RGB')

    def ellipse(self, box, color, alpha=1.0, blur=0):
        ov = Image.new('RGBA', (self.w, self.h), (0, 0, 0, 0))
        ImageDraw.Draw(ov).ellipse(box, fill=C(color) + (int(255 * alpha),))
        if blur:
            ov = ov.filter(ImageFilter.GaussianBlur(blur))
        self.img = Image.alpha_composite(self.img.convert('RGBA'), ov).convert('RGB')

    def rect(self, box, color, alpha=1.0, blur=0):
        ov = Image.new('RGBA', (self.w, self.h), (0, 0, 0, 0))
        ImageDraw.Draw(ov).rectangle(box, fill=C(color) + (int(255 * alpha),))
        if blur:
            ov = ov.filter(ImageFilter.GaussianBlur(blur))
        self.img = Image.alpha_composite(self.img.convert('RGBA'), ov).convert('RGB')

    def line(self, pts, color, width=3, alpha=1.0, blur=0):
        ov = Image.new('RGBA', (self.w, self.h), (0, 0, 0, 0))
        ImageDraw.Draw(ov).line(pts, fill=C(color) + (int(255 * alpha),), width=width, joint='curve')
        if blur:
            ov = ov.filter(ImageFilter.GaussianBlur(blur))
        self.img = Image.alpha_composite(self.img.convert('RGBA'), ov).convert('RGB')

    def fog(self, cy, sy, color, strength=0.5, blur=28):
        a = np.exp(-(((self.yy - cy) / sy) ** 2)) * strength
        noise = self.np.normal(0, 0.4, (self.h, self.w))
        noise = np.asarray(Image.fromarray(((noise + 0.5) * 255).astype(np.uint8)).filter(
            ImageFilter.GaussianBlur(blur)), np.float32) / 255.0
        a = a * (0.6 + 0.8 * noise)
        arr = np.asarray(self.img, np.float32) * (1 - a[..., None]) + np.array(C(color), np.float32) * a[..., None]
        self.img = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), 'RGB')

    def mottle(self, amp=9, scale=42):
        small = self.np.normal(0, amp, (max(3, self.h // scale), max(3, self.w // scale), 1))
        small = np.repeat(small, 3, axis=2)
        layer = Image.fromarray(np.clip(small + 128, 0, 255).astype(np.uint8)).resize(
            (self.w, self.h), Image.BICUBIC).filter(ImageFilter.GaussianBlur(scale / 2))
        arr = np.asarray(self.img, np.float32) + (np.asarray(layer, np.float32) - 128)
        self.img = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), 'RGB')

    def texture(self, n=22, colors=((20, 14, 10), (200, 180, 150)), alpha=0.05, lmin=40, lmax=140, width=(3, 12)):
        for _ in range(n):
            x = self.rng.uniform(0, self.w)
            self.line([(x, 0), (x + self.rng.uniform(-80, 80), self.h)],
                      self.rng.choice(colors), self.rng.randint(*width), alpha)


def painterly(base, seed=1, strength=1.0, coarse=1.0):
    """沿结构方向铺笔触：底色来自原图，边缘处更密更短。"""
    rng = random.Random(seed)
    src = np.asarray(base, np.float32)
    lum = src[..., 0] * 0.299 + src[..., 1] * 0.587 + src[..., 2] * 0.114
    sw, sh = 400, 267
    small = np.asarray(Image.fromarray(lum.astype(np.uint8)).resize((sw, sh), Image.BILINEAR), np.float32)
    sy, sx = np.gradient(small)
    mag = np.sqrt(sx ** 2 + sy ** 2)
    ang = np.arctan2(sy, sx) + math.pi / 2
    mag = np.clip(mag / (np.percentile(mag, 97) + 1e-6), 0, 1)
    ang_img = Image.fromarray(((ang + math.pi) / (2 * math.pi) * 255).astype(np.uint8)).resize(
        base.size, Image.BILINEAR)
    mag_img = Image.fromarray((mag * 255).astype(np.uint8)).resize(base.size, Image.BILINEAR)
    ang_f = np.asarray(ang_img, np.float32) / 255 * 2 * math.pi - math.pi
    mag_f = np.asarray(mag_img, np.float32) / 255

    img = base.filter(ImageFilter.GaussianBlur(1.1))
    draw = ImageDraw.Draw(img)
    w, h = base.size
    layers = [
        (2600, 8, 15, 50, 120, 0.10, 1.0),
        (7000, 4, 9, 22, 58, 0.45, 1.0),
        (8000, 2, 4, 8, 24, 0.85, 1.0),
    ]
    for (count, wmin, wmax, lmin, lmax, edge_bias, _) in layers:
        count = int(count * strength)
        for _ in range(count):
            x = rng.randrange(2, w - 2); y = rng.randrange(2, h - 2)
            e = mag_f[y, x]
            if edge_bias > 0.4 and rng.random() > (0.28 + 0.72 * e):
                continue
            c0 = src[y, x]
            nx = min(w - 3, max(2, x + rng.randint(-4, 4)))
            ny = min(h - 3, max(2, y + rng.randint(-4, 4)))
            c1 = src[ny, nx]
            col = c0 * 0.7 + c1 * 0.3
            j = rng.uniform(-10, 10) * (1.0 - 0.35 * e)
            col = np.clip(col + j, 0, 255).astype(int)
            a = float(ang_f[y, x]) + rng.gauss(0, 0.32)
            L = rng.uniform(lmin, lmax) * coarse
            Wd = rng.uniform(wmin, wmax) * coarse
            dx, dy = math.cos(a) * L / 2, math.sin(a) * L / 2
            color = (int(col[0]), int(col[1]), int(col[2]))
            draw.line([(x - dx, y - dy), (x + dx, y + dy)], fill=color, width=max(1, int(Wd)))
            r = Wd / 2
            draw.ellipse([x - dx - r, y - dy - r, x - dx + r, y - dy + r], fill=color)
            draw.ellipse([x + dx - r, y + dy - r, x + dx + r, y + dy + r], fill=color)
            if rng.random() < 0.045:
                hl = tuple(min(255, int(v * 1.16 + 8)) for v in color)
                draw.line([(x - dx, y - dy - Wd * 0.42), (x + dx, y + dy - Wd * 0.42)],
                          fill=hl, width=max(1, int(Wd * 0.3)))
    return img


def finish(img, seed=1, varnish=(255, 214, 170), warm=0.05, vig=0.82, crack=100,
           emboss=0.07, out=(OW, OH)):
    nprng = np.random.default_rng(seed)
    arr = np.asarray(img, np.float32)
    yy, xx = np.mgrid[0:arr.shape[0], 0:arr.shape[1]]
    arr = arr * (1 - warm) + np.array(C(varnish), np.float32) * warm
    arr += (np.sin(xx * 2.1) * np.sin(yy * 2.1) * 2.2)[..., None]
    cx, cy = arr.shape[1] / 2, arr.shape[0] * 0.45
    d = np.sqrt(((xx - cx) / arr.shape[1]) ** 2 + ((yy - cy) / arr.shape[0]) ** 2)
    v = 1 - smooth((d - 0.25) / 0.60) * vig
    arr *= v[..., None]
    img = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), 'RGB')
    if emboss:
        g = img.convert('L').filter(ImageFilter.EMBOSS)
        relief = Image.merge('RGB', (g, g, g))
        img = Image.blend(img, ImageChops.overlay(img, relief), emboss)
    img = img.filter(ImageFilter.GaussianBlur(0.3))
    if crack:
        rng = random.Random(seed + 99)
        ov = Image.new('RGBA', img.size, (0, 0, 0, 0))
        dd = ImageDraw.Draw(ov)
        for _ in range(crack):
            x = rng.uniform(0, img.width); y = rng.uniform(0, img.height)
            ang = rng.uniform(0, math.tau)
            pts = [(x, y)]
            for _ in range(rng.randint(3, 8)):
                ang += rng.gauss(0, 0.5)
                x += math.cos(ang) * rng.uniform(4, 18)
                y += math.sin(ang) * rng.uniform(4, 18)
                pts.append((x, y))
            dd.line(pts, fill=(18, 12, 8, 22), width=1)
        img = Image.alpha_composite(img.convert('RGBA'), ov).convert('RGB')
    arr = np.asarray(img, np.float32)
    arr = np.clip(arr + nprng.normal(0, 2.4, arr.shape[:2])[..., None], 0, 255)
    img = Image.fromarray(arr.astype(np.uint8), 'RGB').resize(out, Image.LANCZOS)
    return img.filter(ImageFilter.UnsharpMask(radius=1.2, percent=42, threshold=2))


def save(img, name, q=88):
    p = os.path.join(OUT, name)
    img.save(p, 'JPEG', quality=q, optimize=True, progressive=True)
    print('%-22s %4d KB' % (name, os.path.getsize(p) // 1024))


# ============================================================
# 画笔工具
# ============================================================
def bezier(p0, p1, p2, p3, n=40):
    out = []
    for i in range(n + 1):
        t = i / n
        out.append((
            (1 - t) ** 3 * p0[0] + 3 * (1 - t) ** 2 * t * p1[0] + 3 * (1 - t) * t * t * p2[0] + t ** 3 * p3[0],
            (1 - t) ** 3 * p0[1] + 3 * (1 - t) ** 2 * t * p1[1] + 3 * (1 - t) * t * t * p2[1] + t ** 3 * p3[1]))
    return out


def taper(b, pts, c0, c1, w0, w1, alpha=1.0, blur=0.6):
    n = len(pts)
    for i in range(n - 1):
        t = i / max(1, n - 2)
        b.line([pts[i], pts[i + 1]], mix(C(c0), C(c1), t), max(1, int(w0 * (1 - t) + w1 * t)), alpha, blur)


def twig(b, x, y, ang, length, width, depth, color, rng, curl=0.0):
    if depth <= 0 or length < 5:
        return
    x2 = x + math.cos(ang) * length
    y2 = y + math.sin(ang) * length
    mx = (x + x2) / 2 + math.cos(ang + 1.57) * curl
    my = (y + y2) / 2 + math.sin(ang + 1.57) * curl
    b.line([(x, y), (mx, my), (x2, y2)], color, max(1, int(width)), 1.0, 0.5)
    for _ in range(2 if depth > 2 else 1):
        twig(b, x2, y2, ang + rng.uniform(-0.85, 0.85), length * rng.uniform(0.55, 0.78),
             width * 0.6, depth - 1, color, rng, curl * 0.5)


def magpie(b, cx, cy, s, facing=1, color=(8, 7, 9), eye=True, rim=None):
    """停栖喜鹊剪影；facing=1 朝右。"""
    def P(x, y):
        return (cx + x * s * facing, cy + y * s)

    body = [P(-0.30, 0.00), P(-0.20, -0.10), P(-0.02, -0.13), P(0.13, -0.07),
            P(0.18, 0.03), P(0.13, 0.14), P(-0.02, 0.17), P(-0.18, 0.11), P(-0.27, 0.06)]
    b.poly(body, color, 1.0, 0.5)
    # 尾
    b.poly([P(-0.26, 0.02), P(-0.30, 0.13), P(-0.64, 0.40), P(-0.69, 0.32), P(-0.40, -0.03)],
           color, 1.0, 0.5)
    # 头
    hx0 = cx + (0.16 - 0.095) * s * facing
    hx1 = cx + (0.16 + 0.095) * s * facing
    if hx0 > hx1:
        hx0, hx1 = hx1, hx0
    b.ellipse([hx0, cy + (-0.16 - 0.095) * s, hx1, cy + (-0.16 + 0.095) * s], color, 1.0, 0.5)
    # 喙（深色，带一线高光）
    b.poly([P(0.235, -0.20), P(0.38, -0.165), P(0.235, -0.125)],
           mix(C(color), (96, 82, 62), 0.45), 1.0, 0.35)
    # 翼
    b.poly([P(-0.14, -0.08), P(0.05, -0.11), P(0.13, -0.01), P(0.03, 0.10), P(-0.13, 0.04)],
           mix(C(color), (44, 42, 62), 0.45), 0.9, 0.8)
    # 羽毛笔触
    feather_n = max(24, int(s * 0.55))
    brush_inside(b, pts=body, colors=[color, mix(C(color), (40, 36, 54), 0.5),
                                      mix(C(color), (4, 4, 6), 0.5)],
                 n=feather_n, angle=1.5, lmin=5, lmax=16, wmin=1, wmax=3,
                 alpha=0.35, blur=0.5)
    # 白肩/腹的一线银灰
    brush_inside(b, pts=[P(-0.16, 0.02), P(0.10, 0.02), P(0.12, 0.12), P(-0.12, 0.14)],
                 colors=[(120, 122, 134), (86, 88, 100)],
                 n=max(12, int(s * 0.18)), angle=0.2, lmin=4, lmax=14, wmin=1, wmax=2,
                 alpha=0.25, blur=0.8)
    # 腿
    b.line([P(0.00, 0.15), P(-0.01, 0.31)], mix(C(color), (70, 58, 40), 0.5), max(2, int(s * 0.011)), 1.0, 0.3)
    b.line([P(0.10, 0.14), P(0.12, 0.30)], mix(C(color), (70, 58, 40), 0.5), max(2, int(s * 0.011)), 1.0, 0.3)
    b.line([P(-0.01, 0.31), P(0.05, 0.33)], mix(C(color), (70, 58, 40), 0.5), max(2, int(s * 0.008)), 1.0, 0.3)
    b.line([P(0.12, 0.30), P(0.18, 0.32)], mix(C(color), (70, 58, 40), 0.5), max(2, int(s * 0.008)), 1.0, 0.3)
    if eye:
        ex, ey = P(0.205, -0.175)
        b.ellipse([ex - s * 0.016, ey - s * 0.016, ex + s * 0.016, ey + s * 0.016], (110, 24, 18), 1.0, 0)
        b.ellipse([ex - s * 0.005, ey - s * 0.005, ex + s * 0.005, ey + s * 0.005], (255, 196, 166), 1.0, 0)
    if rim:
        b.line([P(-0.18, -0.09), P(-0.02, -0.13), P(0.13, -0.07), P(0.17, 0.00)],
               rim, max(2, int(s * 0.008)), 0.45, 0.5)


def candles(b, items, scale=1.0):
    for (x, y, h) in items:
        b.line([(x, y), (x, y - h * scale)], (146, 116, 62), max(2, int(4 * scale)), 1.0, 0.3)
        b.radial(x, y - h * scale - 6 * scale, 60 * scale, (150, 96, 32), 0.55)
        b.ellipse([x - 6 * scale, y - h * scale - 22 * scale, x + 6 * scale, y - h * scale - 2 * scale],
                  (255, 224, 150), 1.0, 1)
        b.ellipse([x - 2.5 * scale, y - h * scale - 17 * scale, x + 2.5 * scale, y - h * scale - 6 * scale],
                  (255, 250, 235), 1.0, 0)
        b.radial(x, y - h * scale - 12 * scale, 26 * scale, (120, 80, 30), 0.35)


def rough(pts, rng, amt=2.0):
    return [(x + rng.uniform(-amt, amt), y + rng.uniform(-amt, amt)) for (x, y) in pts]


def brush_inside(b, pts=None, box=None, colors=((20, 16, 14),), n=300,
                 angle=1.57, lmin=18, lmax=80, wmin=3, wmax=10, alpha=0.32, blur=0.7):
    """在形状内部铺一层可见笔触，避免剪影变成纯色块。"""
    mask = Image.new('L', (b.w, b.h), 0)
    md = ImageDraw.Draw(mask)
    if box is not None:
        md.ellipse(box, fill=255)
    else:
        md.polygon(pts, fill=255)
    ys, xs = np.nonzero(np.asarray(mask) > 0)
    if len(xs) == 0:
        return
    ov = Image.new('RGBA', (b.w, b.h), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    for _ in range(n):
        i = int(b.np.integers(0, len(xs)))
        x, y = int(xs[i]), int(ys[i])
        a = angle + b.rng.gauss(0, 0.35)
        L = b.rng.uniform(lmin, lmax)
        Wd = b.rng.uniform(wmin, wmax)
        dx, dy = math.cos(a) * L / 2, math.sin(a) * L / 2
        d.line([(x - dx, y - dy), (x + dx, y + dy)],
               fill=C(b.rng.choice(colors)) + (int(255 * alpha),), width=max(1, int(Wd)))
    ov = ov.filter(ImageFilter.GaussianBlur(blur))
    ov.putalpha(ImageChops.multiply(ov.split()[3], mask))
    b.img = Image.alpha_composite(b.img.convert('RGBA'), ov).convert('RGB')


def rain(b, n=420, color=(175, 200, 205), alpha=0.10, slant=8, lmin=24, lmax=80):
    for _ in range(n):
        x = b.rng.uniform(-100, b.w); y = b.rng.uniform(0, b.h)
        L = b.rng.uniform(lmin, lmax)
        b.line([(x, y), (x + slant, y + L)], color, 1, alpha)


def draw_background(b, stops, seed, glows=(), fogs=(), mottle=9, rough=1.0):
    b.vgrad(stops)
    for g in glows:
        b.radial(*g)
    for f in fogs:
        b.fog(*f)
    b.mottle(mottle)
    b.img = painterly(b.img, seed=seed, strength=0.9, coarse=rough)


# ============================================================
# 插画
# ============================================================
def scene_cover():
    b = Base(W, H, 11)
    draw_background(b, [(0, '#0b0508'), (0.38, '#2a090d'), (0.66, '#160508'), (1, '#050304')], 11,
                    glows=[(250, 820, 640, (92, 12, 12), 0.5), (1120, 900, 420, (40, 8, 18), 0.35)],
                    fogs=[(860, 220, '#1a0406', 0.18)], mottle=11)
    # 月
    mx, my, mr = 990, 245, 122
    b.radial(mx, my, 330, (90, 70, 46), 0.5)
    b.ellipse([mx - mr, my - mr, mx + mr, my + mr], (205, 189, 154), 1.0, 8)
    b.ellipse([mx - mr * 0.8, my - mr * 0.86, mx + mr * 0.8, my + mr * 0.86], (220, 206, 172), 0.75, 20)
    brush_inside(b, box=[mx - mr, my - mr, mx + mr, my + mr],
                 colors=[(226, 212, 178), (188, 172, 138), (236, 224, 192), (168, 152, 120)],
                 n=260, angle=1.2, lmin=10, lmax=34, wmin=2, wmax=6, alpha=0.22, blur=1.2)
    for (dx, dy, rr, aa) in [(-34, -18, 22, .22), (30, 26, 18, .18), (-4, 44, 15, .16), (24, -38, 12, .14)]:
        b.ellipse([mx + dx - rr, my + dy - rr, mx + dx + rr, my + dy + rr], (138, 120, 90), aa, 12)
    # 云
    for i in range(8):
        cy = 90 + i * 78 + b.rng.uniform(-20, 20)
        x0 = b.rng.uniform(-300, 1000)
        b.ellipse([x0, cy, x0 + b.rng.uniform(700, 1400), cy + b.rng.uniform(50, 120)],
                  (30, 9, 13), b.rng.uniform(0.22, 0.5), b.rng.uniform(30, 60))
    for i in range(3):
        b.ellipse([mx - 260, my - 30 + i * 24, mx + 280, my + 40 + i * 26], (64, 30, 30), 0.2, 34)
    # 远山
    b.poly([(0, 780), (260, 690), (520, 762), (820, 668), (1140, 750), (1380, 700), (1600, 744),
            (1600, H), (0, H)], (8, 5, 6), 1.0, 4)
    # 枝
    pts = bezier((1750, 700), (1180, 592), (700, 588), (70, 512), 56)
    taper(b, pts, '#18100b', '#0a0706', 20, 4, 1.0, 0.8)
    for (i, p) in enumerate(pts):
        if i % 6 == 0 and i > 5 and not (250 < p[0] < 1400):
            twig(b, p[0], p[1], -1.85 + b.rng.uniform(-0.5, 0.5), b.rng.uniform(50, 120),
                 b.rng.uniform(2, 4.5), 3, '#0b0705', b.rng, 3)
    # 七只喜鹊停在枝上
    seven = [(250, 92), (365, 106), (490, 122), (625, 146), (770, 176), (930, 210), (1105, 244)]
    for idx, (bx, bs) in enumerate(seven):
        near = min(pts, key=lambda p: abs(p[0] - bx))
        by = near[1] + 2
        magpie(b, bx, by - 0.325 * bs, bs, facing=1, color=(7, 6, 8), eye=True, rim=(120, 108, 126))
        if idx == len(seven) - 1:
            # 第七只的眼睛更红一点
            pass
    # 羽纹（最大一只）
    brush_inside(b, pts=[(1105 - 60, 560), (1105 + 40, 560), (1105 + 50, 610), (1105 - 50, 610)],
                 colors=[(18, 16, 22), (10, 8, 12), (34, 30, 44)], n=80, angle=1.5,
                 lmin=8, lmax=22, wmin=1, wmax=3, alpha=0.25, blur=0.7)
    # 远处鸟
    for (x, y, s) in [(240, 210, 0.55), (330, 170, 0.42), (1290, 330, 0.45)]:
        b.line([(x - 26 * s, y), (x, y - 12 * s), (x + 26 * s, y)], (16, 9, 11), 3, 0.8, 0.5)
    # 芦草
    for i in range(120):
        x = b.rng.uniform(0, W); y = b.rng.uniform(930, H + 30)
        b.line([(x, y), (x + b.rng.uniform(-35, 35), y - b.rng.uniform(90, 260))],
               (7, 5, 6), b.rng.choice([2, 2, 3]), 0.9, 0.6)
    rain(b, 260, (180, 120, 110), 0.08, 10)
    return b.img


def scene_manor():
    b = Base(W, H, 21)
    draw_background(b, [(0, '#061014'), (0.4, '#0d2228'), (0.68, '#0b1a1e'), (1, '#050a0b')], 21,
                    glows=[(1020, 210, 360, (44, 74, 78), 0.4), (420, 620, 400, (18, 40, 42), 0.25)],
                    fogs=[(600, 170, '#1b3438', 0.4), (820, 120, '#122427', 0.35)], mottle=8)
    # 月晕
    b.radial(1040, 200, 240, (90, 110, 108), 0.25)
    # 远树
    for i in range(34):
        x = b.rng.uniform(-40, W); y = b.rng.uniform(540, 640)
        b.line([(x, y), (x, y - b.rng.uniform(60, 170))], (6, 13, 13), b.rng.choice([4, 6]), 0.85, 1)
        for k in range(4):
            b.line([(x, y - k * 24), (x + b.rng.uniform(-40, 40), y - k * 24 - 34)], (6, 13, 13), 3, 0.7, 1)
    # 主体
    b.poly([(300, 745), (300, 505), (430, 420), (560, 505), (560, 480), (760, 480), (880, 400),
            (1000, 480), (1140, 480), (1140, 745)], (6, 9, 10), 1.0, 1)
    b.poly([(284, 510), (430, 404), (576, 510)], (4, 7, 8), 1.0, 1)
    b.poly([(744, 483), (880, 388), (1016, 483)], (4, 7, 8), 1.0, 1)
    b.poly([(1096, 488), (1210, 402), (1324, 488)], (6, 9, 10), 1.0, 1)
    b.rect([350, 392, 392, 466], (4, 7, 8), 1.0, 1)
    b.rect([1110, 414, 1152, 488], (4, 7, 8), 1.0, 1)
    # 墙面笔触
    brush_inside(b, pts=[(300, 505), (560, 505), (760, 480), (880, 400), (1000, 480), (1140, 480),
                         (1140, 745), (300, 745)],
                 colors=[(10, 16, 15), (6, 10, 11), (16, 24, 22), (12, 18, 17)],
                 n=900, angle=1.55, lmin=20, lmax=80, wmin=3, wmax=9, alpha=0.35, blur=1.0)
    brush_inside(b, pts=[(284, 510), (430, 404), (576, 510)],
                 colors=[(6, 10, 10), (12, 18, 18), (4, 7, 8)],
                 n=260, angle=0.7, lmin=16, lmax=60, wmin=3, wmax=8, alpha=0.35, blur=1.0)
    brush_inside(b, pts=[(744, 483), (880, 388), (1016, 483)],
                 colors=[(6, 10, 10), (14, 20, 20), (4, 7, 8)],
                 n=260, angle=-0.7, lmin=16, lmax=60, wmin=3, wmax=8, alpha=0.35, blur=1.0)
    # 屋顶边光
    b.line([(292, 508), (430, 400), (568, 508)], (92, 112, 108), 2, 0.35, 1)
    b.line([(752, 484), (880, 388), (1008, 484)], (88, 108, 104), 2, 0.3, 1)
    b.line([(126, 512), (300, 505), (300, 745)], (70, 92, 90), 2, 0.18, 1.2)
    b.line([(1140, 480), (1140, 745)], (66, 86, 84), 2, 0.15, 1.2)
    # 窗
    wins = [(336, 540, 396, 602), (452, 540, 512, 602), (336, 636, 396, 698),
            (600, 528, 660, 590), (708, 528, 768, 590), (600, 628, 660, 690),
            (916, 540, 976, 602), (1024, 628, 1084, 690), (1180, 548, 1240, 618)]
    for i, (x0, y0, x1, y1) in enumerate(wins):
        if i == 8:
            b.rect([x0, y0, x1, y1], (8, 11, 12), 1.0, 1)
            b.line([(x0, y0), (x1, y1)], (30, 34, 32), 2, 0.4, 0)
            continue
        b.rect([x0, y0, x1, y1], (196, 132, 54), 1.0, 2)
        b.rect([x0 + 6, y0 + 6, x1 - 6, y1 - 6], (234, 178, 84), 0.55, 3)
        b.radial((x0 + x1) / 2, (y0 + y1) / 2, 92, (95, 55, 16), 0.55)
        b.rect([(x0 + x1) / 2 - 3, y0, (x0 + x1) / 2 + 3, y1], (18, 12, 8), 0.9, 0)
        b.rect([x0, (y0 + y1) / 2 - 3, x1, (y0 + y1) / 2 + 3], (18, 12, 8), 0.9, 0)
    # 门
    b.rect([786, 610, 884, 746], (10, 7, 5), 1.0, 1)
    b.rect([802, 640, 868, 746], (104, 66, 28), 0.5, 6)
    b.radial(835, 695, 70, (100, 56, 18), 0.4)
    # 地面
    b.rect([0, 726, W, H], (6, 11, 11), 0.95, 2)
    b.fog(780, 90, '#102022', 0.3)
    for (x0, y0, x1, y1) in wins[:8]:
        cx = (x0 + x1) / 2
        b.rect([cx - 22, 740, cx + 22, b.rng.uniform(830, 900)], (150, 96, 34), 0.12, 12)
    # 七座石像
    for i in range(7):
        x = 250 + i * 152; y = 806
        b.ellipse([x - 28, y - 76, x + 28, y + 4], (10, 16, 16), 1.0, 1)
        b.poly([(x + 18, y - 66), (x + 46, y - 56), (x + 18, y - 46)], (10, 16, 16), 1.0, 1)
        b.rect([x - 42, y + 2, x + 42, y + 46], (8, 13, 13), 1.0, 1)
        b.line([(x - 26, y - 66), (x - 18, y - 60)], (40, 55, 50), 2, 0.25, 0)
        if i == 6:
            b.ellipse([x + 24, y - 66, x + 31, y - 59], (160, 38, 26), 1.0, 0)
    # 雨
    rain(b, 520, (160, 190, 195), 0.09, 8)
    # 门前雾
    b.fog(760, 55, '#16292c', 0.35)
    # 前景树
    for (x, y, ang, ln, wdt) in [(-20, 900, -1.5, 300, 9), (80, 980, -1.9, 260, 7),
                                 (1520, 920, -1.6, 320, 10), (1420, 1000, -2.0, 250, 7)]:
        twig(b, x, y, ang, ln, wdt, 4, (4, 8, 9), b.rng, 5)
    # 前景草
    for i in range(100):
        x = b.rng.uniform(0, W); y = b.rng.uniform(920, H + 20)
        b.line([(x, y), (x + b.rng.uniform(-22, 22), y - b.rng.uniform(50, 160))], (4, 8, 8), 2, 0.8, 0.5)
    return b.img


def scene_villa():
    b = Base(W, H, 31)
    draw_background(b, [(0, '#122630'), (0.36, '#1d3c48'), (0.7, '#122630'), (1, '#060d11')], 31,
                    glows=[(1200, 240, 460, (46, 74, 86), 0.35), (720, 560, 380, (46, 58, 50), 0.2)],
                    fogs=[(420, 130, '#3d5e6a', 0.45), (660, 150, '#274650', 0.35)], mottle=9)
    # 松林
    for i in range(26):
        x = b.rng.uniform(-40, W); y = b.rng.uniform(500, 800)
        hh = b.rng.uniform(160, 340)
        b.line([(x, y), (x, y - hh)], (7, 14, 17), b.rng.choice([5, 7]), 0.9, 0.6)
        for k in range(5):
            yy = y - hh * (0.3 + k * 0.14)
            ww = b.rng.uniform(34, 76) * (1 - k * 0.1)
            b.poly([(x, yy - 50), (x - ww, yy), (x + ww, yy)], (6, 12, 15), 0.9, 1)
    # 别墅
    b.poly([(400, 770), (400, 430), (520, 356), (760, 356), (860, 430), (1090, 430), (1090, 770)],
           (14, 21, 25), 1.0, 1)
    b.poly([(386, 434), (520, 346), (654, 434)], (9, 16, 20), 1.0, 1)
    b.poly([(846, 434), (960, 348), (1074, 434)], (9, 16, 20), 1.0, 1)
    b.line([(392, 432), (520, 348), (648, 432)], (60, 92, 100), 2, 0.3, 1)
    # 大窗
    b.rect([574, 470, 848, 696], (196, 142, 66), 1.0, 1)
    b.rect([590, 486, 712, 680], (232, 186, 102), 0.9, 2)
    b.radial(710, 570, 240, (110, 62, 18), 0.55)
    b.line([(711, 470), (711, 696)], (20, 14, 8), 10, 1.0, 0)
    b.line([(574, 578), (848, 578)], (20, 14, 8), 8, 1.0, 0)
    b.rect([574, 470, 848, 696], (8, 7, 5), 0.0, 0)
    # 阳台
    b.rect([560, 696, 862, 722], (8, 12, 14), 1.0, 1)
    for i in range(10):
        x = 574 + i * 30
        b.line([(x, 706), (x, 768)], (6, 10, 12), 4, 0.9, 0.3)
    # 人影
    b.poly([(738, 596), (772, 596), (782, 706), (728, 706)], (4, 7, 8), 1.0, 0.8)
    b.ellipse([(737), 552, 775, 596], (4, 7, 8), 1.0, 0.8)
    b.line([(733, 606), (690, 646)], (4, 7, 8), 6, 0.9, 0.4)
    # 地面
    b.rect([0, 752, W, H], (9, 18, 20), 0.95, 1)
    b.fog(790, 80, '#1b343a', 0.35)
    b.ellipse([600, 770, 860, 920], (170, 110, 44), 0.12, 30)
    # 雨
    rain(b, 700, (190, 212, 216), 0.10, 10)
    return b.img


def scene_stairs():
    b = Base(W, H, 41)
    draw_background(b, [(0, '#2c1d0c'), (0.3, '#3c2a14'), (0.66, '#241708'), (1, '#0a0704')], 41,
                    glows=[(330, 290, 430, (128, 84, 28), 0.55), (1500, 900, 300, (40, 26, 10), 0.3)],
                    fogs=[(900, 220, '#1a1006', 0.3)], mottle=12)
    # 墙面笔触
    b.texture(50, ((96, 68, 32), (30, 20, 8), (126, 92, 44)), 0.08, 60, 200, (3, 12))
    # 楼梯
    steps = 13
    for i in range(steps):
        t = i / (steps - 1)
        y = 1010 - t * 570
        x0 = 250 - t * 130
        x1 = 1420 - t * 540
        hgt = 48 - t * 24
        b.poly([(x0, y), (x1, y), (x1, y - hgt), (x0, y - hgt)], mix((82, 60, 32), (52, 36, 16), t), 1.0, 0.8)
        b.line([(x0, y), (x1, y)], (22, 14, 7), max(2, int(10 - t * 6)), 0.95, 0.6)
        b.poly([(x0, y), (x0, y - hgt), (x0 + 16, y - hgt - 7), (x0 + 16, y + 7)], (44, 30, 14), 0.9, 1)
    # 扶手
    b.line([(168, 990), (298, 372)], (24, 15, 7), 22, 1.0, 1)
    b.line([(198, 990), (328, 372)], (52, 34, 15), 9, 0.9, 0.8)
    # 灯
    b.radial(330, 290, 130, (180, 120, 40), 0.7)
    b.ellipse([278, 246, 382, 340], (240, 180, 86), 1.0, 6)
    b.ellipse([300, 272, 360, 316], (255, 232, 170), 0.9, 10)
    # 人影 + 提灯
    b.poly([(362, 300), (432, 300), (454, 505), (340, 505)], (11, 7, 4), 1.0, 1.2)
    b.ellipse([370, 230, 426, 306], (11, 7, 4), 1.0, 1.2)
    b.line([(446, 370), (492, 432)], (11, 7, 4), 10, 1.0, 0.8)
    b.radial(504, 446, 66, (170, 116, 44), 0.65)
    b.ellipse([488, 424, 520, 458], (250, 198, 104), 1.0, 2)
    b.ellipse([498, 434, 510, 448], (255, 240, 190), 1.0, 2)
    # 绿门
    b.rect([980, 500, 1176, 946], (20, 36, 27), 1.0, 1)
    b.rect([1000, 530, 1156, 926], (16, 30, 23), 0.7, 2)
    b.line([(980, 500), (1176, 500), (1176, 946), (980, 946), (980, 500)], (46, 70, 48), 3, 0.4, 0.5)
    b.ellipse([1090, 700, 1112, 722], (190, 158, 74), 1.0, 1)
    # 信箱
    b.rect([96, 790, 228, 892], (28, 44, 30), 1.0, 1)
    b.rect([106, 800, 218, 882], (18, 30, 21), 0.7, 2)
    # 鞋
    b.ellipse([824, 906, 906, 944], (14, 9, 5), 1.0, 1.2)
    b.poly([(830, 878), (886, 878), (898, 916), (818, 916)], (14, 9, 5), 1.0, 1.2)
    # 划痕
    for k in range(6):
        b.line([(716 + k * 9, 848 - k * 13), (788 + k * 9, 832 - k * 13)], (30, 18, 8), 2, 0.45, 0.4)
    # 侧光
    b.line([(250, 840), (700, 700)], (210, 160, 90), 2, 0.12, 2)
    return b.img


def scene_hall():
    b = Base(W, H, 51)
    draw_background(b, [(0, '#1c0808'), (0.45, '#2c0d0c'), (1, '#090404')], 51,
                    glows=[(820, 640, 520, (96, 30, 14), 0.4)], mottle=10)
    # 帷
    for x0 in (20, 1250):
        b.rect([x0, 0, x0 + 240, 800], (72, 16, 14), 0.8, 8)
        for k in range(9):
            b.line([(x0 + 16 + k * 26, 0), (x0 + 8 + k * 26, 790)], (36, 7, 7), 4, 0.45, 1)
    # 肖像
    for i in range(7):
        x = 300 + i * 146
        b.rect([x, 104, x + 104, 262], (22, 16, 11), 1.0, 1)
        b.rect([x + 5, 109, x + 99, 257], (34, 25, 15), 0.5, 2)
        b.ellipse([x + 32, 146, x + 78, 210], (12, 9, 7), 1.0, 1)
        b.rect([x + 38, 210, x + 72, 252], (12, 9, 7), 1.0, 1)
        b.line([(x + 18, 124), (x + 86, 124)], (90, 70, 30), 2, 0.25, 0)
    # 桌
    b.poly([(190, 770), (1410, 770), (1610, 1010), (-10, 1010)], (34, 19, 9), 1.0, 1)
    b.poly([(235, 790), (1365, 790), (1525, 990), (75, 990)], (88, 15, 13), 1.0, 2)
    b.line([(235, 790), (1365, 790)], (36, 18, 10), 7, 0.8, 0.5)
    for k in range(8):
        b.line([(300 + k * 130, 800), (280 + k * 140, 980)], (58, 10, 9), 2, 0.25, 1)
    # 椅子
    for i in range(3):
        for side in (0, 1):
            x = 410 + i * 350
            y = 690 if side == 0 else 740
            b.rect([x, y, x + 124, y + 140], (12, 7, 4), 0.92, 1)
            b.rect([x + 12, y + 12, x + 112, y + 66], (20, 12, 7), 0.9, 1)
            b.line([(x + 20, y + 140), (x + 20, y + 220)], (10, 6, 4), 5, 0.8, 0.6)
            b.line([(x + 104, y + 140), (x + 104, y + 220)], (10, 6, 4), 5, 0.8, 0.6)
    # 烛
    candles(b, [(340 + i * 152, 872, 120) for i in range(7)], 1.0)
    # 吊灯
    b.line([(800, 0), (800, 118)], (18, 10, 5), 5, 1.0, 0.3)
    b.poly([(694, 118), (906, 118), (866, 184), (734, 184)], (30, 21, 11), 1.0, 1)
    for i in range(9):
        x = 718 + i * 20
        b.line([(x, 180), (x, 222)], (28, 20, 10), 3, 0.8, 0.5)
        b.radial(x, 228, 28, (150, 100, 34), 0.45)
        b.ellipse([x - 3, 218, x + 3, 234], (255, 228, 174), 1.0, 0)
    # 地面
    b.poly([(0, 1010), (1600, 1010), (1600, 1067), (0, 1067)], (14, 7, 5), 1.0, 1)
    b.radial(800, 1030, 300, (90, 40, 16), 0.2)
    return b.img


def scene_corridor():
    b = Base(W, H, 61)
    draw_background(b, [(0, '#08140f'), (0.45, '#0c1e17'), (1, '#040906')], 61,
                    glows=[(800, 470, 300, (34, 54, 32), 0.4), (800, 160, 150, (90, 120, 60), 0.4)],
                    fogs=[(520, 160, '#10241a', 0.3)], mottle=8)
    vpx, vpy = 800, 470
    # 墙/地
    b.poly([(0, 0), (vpx, vpy), (vpx, H), (0, H)], (11, 22, 16), 1.0, 0.6)
    b.poly([(W, 0), (vpx, vpy), (vpx, H), (W, H)], (9, 18, 13), 1.0, 0.6)
    b.poly([(0, 0), (W, 0), (vpx, vpy)], (6, 12, 9), 1.0, 0.6)
    b.poly([(0, H), (W, H), (vpx, vpy)], (11, 20, 15), 1.0, 0.6)
    brush_inside(b, pts=[(0, 0), (vpx, vpy), (vpx, H), (0, H)],
                 colors=[(14, 28, 20), (8, 16, 12), (20, 38, 27), (6, 12, 9)],
                 n=900, angle=0.19, lmin=40, lmax=170, wmin=6, wmax=18, alpha=0.3, blur=2.2)
    brush_inside(b, pts=[(W, 0), (vpx, vpy), (vpx, H), (W, H)],
                 colors=[(12, 24, 17), (7, 14, 10), (18, 34, 24), (5, 10, 8)],
                 n=900, angle=-0.19, lmin=40, lmax=170, wmin=6, wmax=18, alpha=0.3, blur=2.2)
    brush_inside(b, pts=[(0, H), (W, H), (vpx, vpy)],
                 colors=[(14, 26, 19), (8, 15, 11), (22, 40, 28)],
                 n=700, angle=0.0, lmin=30, lmax=120, wmin=4, wmax=12, alpha=0.25, blur=2.0)
    # 棋盘
    for i in range(10):
        t0 = i / 10; t1 = (i + 1) / 10
        y0 = H - t0 * (H - vpy); y1 = H - t1 * (H - vpy)
        w0 = (1 - t0) * W; w1 = (1 - t1) * W
        for j in range(-4, 5):
            if (i + j) % 2 == 0:
                continue
            b.poly([(vpx + j * w0 / 8, y0), (vpx + (j + 1) * w0 / 8, y0),
                    (vpx + (j + 1) * w1 / 8, y1), (vpx + j * w1 / 8, y1)], (17, 30, 23), 0.5, 0.5)
    # 七扇门
    for i in range(3):
        t = 0.16 + i * 0.27
        xl = vpx * t
        y0 = vpy * t + 80 * (1 - t)
        y1 = H - (H - vpy) * t - 60 * (1 - t)
        wdt = 130 * (1 - t)
        b.rect([xl - wdt, y0, xl, y1], (6, 11, 8), 1.0, 0.5)
        b.line([(xl - wdt, y0), (xl, y0), (xl, y1), (xl - wdt, y1), (xl - wdt, y0)],
               (44, 66, 44), max(2, int(4 * (1 - t) + 1)), 0.55, 0.4)
        b.ellipse([xl - 12, (y0 + y1) / 2, xl - 5, (y0 + y1) / 2 + 8], (150, 130, 60), 1.0, 0)
        xr = W - (W - vpx) * t
        b.rect([xr, y0, xr + wdt, y1], (6, 10, 8), 1.0, 0.5)
        b.line([(xr, y0), (xr + wdt, y0), (xr + wdt, y1), (xr, y1), (xr, y0)],
               (42, 62, 42), max(2, int(4 * (1 - t) + 1)), 0.55, 0.4)
        b.ellipse([xr + 6, (y0 + y1) / 2, xr + 13, (y0 + y1) / 2 + 8], (150, 130, 60), 1.0, 0)
    # 第七扇
    b.rect([730, 348, 870, 634], (16, 16, 9), 1.0, 0.8)
    b.line([(730, 348), (870, 348), (870, 634), (730, 634), (730, 348)], (94, 76, 36), 5, 0.8, 0.4)
    b.rect([748, 372, 852, 610], (10, 10, 6), 0.6, 3)
    b.radial(800, 480, 200, (50, 70, 34), 0.5)
    # 吊灯
    b.line([(800, 0), (800, 126)], (8, 12, 8), 5, 1.0, 0.3)
    b.ellipse([754, 122, 846, 156], (22, 30, 20), 1.0, 1)
    b.ellipse([776, 136, 824, 176], (206, 224, 160), 1.0, 4)
    b.radial(800, 156, 170, (120, 155, 80), 0.5)
    # 血毯
    b.poly([(628, H), (972, H), (846, 520), (754, 520)], (58, 12, 10), 0.9, 1)
    b.poly([(668, H), (932, H), (838, 540), (762, 540)], (92, 18, 14), 0.55, 2)
    for k in range(12):
        yy = 560 + k * 40
        b.line([(790 - k * 5, yy), (810 + k * 5, yy)], (140, 40, 26), 2, 0.25, 0.6)
    # 小人影
    b.poly([(788, 520), (812, 520), (820, 612), (780, 612)], (3, 6, 4), 1.0, 0.6)
    b.ellipse([790, 492, 810, 522], (3, 6, 4), 1.0, 0.6)
    # 墙上的眼
    b.ellipse([1224, 408, 1262, 442], (64, 86, 60), 0.75, 1)
    b.ellipse([1236, 419, 1248, 431], (150, 40, 32), 1.0, 0.3)
    b.ellipse([1240, 423, 1244, 427], (10, 8, 6), 1.0, 0)
    return b.img


def scene_wax():
    b = Base(W, H, 71)
    draw_background(b, [(0, '#2a1e0e'), (0.42, '#261c0d'), (1, '#0a0704')], 71,
                    glows=[(800, 480, 600, (78, 54, 20), 0.45), (500, 300, 300, (80, 50, 16), 0.2)],
                    fogs=[(700, 260, '#1a1206', 0.3)], mottle=10)
    # 红帷
    b.rect([0, 0, 250, H], (66, 13, 11), 0.85, 8)
    for k in range(8):
        b.line([(16 + k * 30, 0), (4 + k * 30, H)], (34, 5, 5), 4, 0.5, 1)
    # 七个披布人形
    for i in range(7):
        x = 320 + i * 170
        base_y = 752
        b.rect([x - 54, base_y, x + 54, base_y + 150], (24, 18, 9), 1.0, 1)
        shroud = [(x - 62, base_y + 12), (x - 46, base_y - 310), (x, base_y - 372),
                  (x + 46, base_y - 310), (x + 62, base_y + 12)]
        b.poly(shroud, (188, 176, 150), 0.92, 3)
        brush_inside(b, pts=shroud, colors=[(204, 192, 166), (164, 152, 126), (220, 210, 186), (140, 130, 106)],
                     n=160, angle=1.58, lmin=14, lmax=56, wmin=2, wmax=7, alpha=0.28, blur=1.1)
        b.ellipse([x - 42, base_y - 436, x + 42, base_y - 338], (200, 190, 164), 0.9, 3)
        brush_inside(b, box=[x - 42, base_y - 436, x + 42, base_y - 338],
                     colors=[(214, 204, 178), (172, 160, 134), (226, 218, 196)],
                     n=90, angle=1.4, lmin=6, lmax=20, wmin=1, wmax=4, alpha=0.25, blur=1.0)
        # 布褶
        for k in range(5):
            b.line([(x - 42 + k * 21, base_y - 320), (x - 52 + k * 23, base_y + 6)],
                   (112, 100, 80), 3, 0.35, 0.8)
        # 蜡痕
        for k in range(3):
            dx = x + b.rng.uniform(-30, 30)
            b.line([(dx, base_y - 300), (dx + b.rng.uniform(-4, 4), base_y - b.rng.uniform(150, 280))],
                   (228, 218, 194), 3, 0.25, 1.4)
        # 面
        if i < 6:
            # 无五官的蜡面：只有凹陷与蜡痕
            b.ellipse([x - 26, base_y - 412, x + 26, base_y - 356], (150, 138, 112), 0.55, 8)
            b.line([(x - 12, base_y - 396), (x - 6, base_y - 380)], (120, 108, 84), 2, 0.35, 1)
            b.line([(x + 9, base_y - 398), (x + 13, base_y - 378)], (120, 108, 84), 2, 0.3, 1)
            b.line([(x - 8, base_y - 366), (x + 8, base_y - 367)], (118, 104, 78), 2, 0.3, 1)
        else:
            # 第七尊：彻底没有脸
            b.ellipse([x - 30, base_y - 420, x + 30, base_y - 348], (176, 162, 132), 0.92, 4)
            b.ellipse([x - 22, base_y - 410, x + 22, base_y - 358], (142, 128, 100), 0.5, 8)
            b.line([(x - 16, base_y - 386), (x + 16, base_y - 388)], (104, 88, 60), 2, 0.25, 1)
        candles(b, [(x + 78, base_y + 98, 92)], 1.0)
    # 空底座
    b.rect([1462, 780, 1564, 934], (26, 20, 10), 1.0, 1)
    b.rect([1478, 796, 1548, 918], (10, 7, 3), 0.85, 3)
    b.line([(1462, 780), (1564, 780)], (90, 70, 32), 2, 0.4, 0.5)
    # 落在地上的白布
    b.poly([(1400, 960), (1560, 930), (1600, 1010), (1500, 1050), (1380, 1010)],
           (176, 166, 142), 0.55, 8)
    for k in range(4):
        b.line([(1410 + k * 20, 980), (1500 + k * 18, 1040)], (120, 110, 90), 3, 0.25, 1.5)
    # 头发
    for i in range(80):
        x = b.rng.uniform(300, 1440); y = b.rng.uniform(900, 1040)
        b.line([(x, y), (x + b.rng.uniform(-40, 40), y + b.rng.uniform(-8, 26))], (18, 12, 5), 1, 0.6, 0.4)
    return b.img


def scene_mirror():
    b = Base(W, H, 81)
    draw_background(b, [(0, '#0c1a22'), (0.5, '#122832'), (1, '#050a0d')], 81,
                    glows=[(800, 420, 480, (36, 66, 78), 0.4)], mottle=9)
    # 墙笔触
    b.texture(40, ((18, 34, 40), (40, 66, 74), (8, 16, 20)), 0.08, 80, 240, (4, 16))
    cx, cy = 800, 448
    # 镜框
    b.ellipse([cx - 356, cy - 426, cx + 356, cy + 426], (50, 37, 16), 1.0, 2)
    b.ellipse([cx - 326, cy - 396, cx + 326, cy + 396], (100, 76, 34), 1.0, 2)
    for i in range(28):
        a = i / 28 * math.tau
        x = cx + math.cos(a) * 340
        y = cy + math.sin(a) * 340
        b.ellipse([x - 15, y - 15, x + 15, y + 15], (118, 90, 42), 0.9, 2)
    # 镜面
    b.ellipse([cx - 302, cy - 372, cx + 302, cy + 372], (112, 142, 152), 1.0, 1)
    b.ellipse([cx - 302, cy - 372, cx + 302, cy + 80], (146, 176, 184), 0.45, 26)
    # 镜中房间
    b.poly([(cx - 292, cy + 40), (cx + 292, cy + 40), (cx + 222, cy + 362), (cx - 222, cy + 362)],
           (26, 42, 48), 0.9, 3)
    # 无脸人
    b.poly([(cx - 128, cy + 118), (cx - 70, cy + 150), (cx + 70, cy + 150), (cx + 128, cy + 118),
            (cx + 150, cy + 362), (cx - 150, cy + 362)], (6, 9, 11), 1.0, 1)
    b.poly([(cx - 44, cy + 96), (cx + 44, cy + 96), (cx + 54, cy + 150), (cx - 54, cy + 150)],
           (6, 9, 11), 1.0, 1)
    b.ellipse([cx - 66, cy - 62, cx + 66, cy + 112], (176, 170, 154), 1.0, 1)
    b.ellipse([cx - 54, cy - 46, cx + 54, cy + 92], (200, 194, 176), 0.5, 18)
    brush_inside(b, pts=[(cx - 128, cy + 118), (cx - 70, cy + 150), (cx + 70, cy + 150), (cx + 128, cy + 118),
                         (cx + 150, cy + 362), (cx - 150, cy + 362)],
                 colors=[(12, 18, 22), (6, 9, 12), (20, 28, 34)],
                 n=220, angle=1.5, lmin=10, lmax=40, wmin=2, wmax=6, alpha=0.32, blur=1.4)
    brush_inside(b, box=[cx - 66, cy - 62, cx + 66, cy + 112],
                 colors=[(200, 194, 176), (150, 144, 126), (222, 216, 198)],
                 n=160, angle=1.4, lmin=8, lmax=24, wmin=1, wmax=4, alpha=0.22, blur=1.2)
    b.line([(cx - 18, cy + 10), (cx + 12, cy + 54)], (96, 88, 76), 2, 0.35, 2)
    # 按在玻璃内侧的手印
    hand_cx, hand_cy = cx + 172, cy + 132
    b.ellipse([hand_cx - 40, hand_cy - 30, hand_cx + 40, hand_cy + 44], (214, 206, 188), 0.30, 8)
    for k in range(4):
        fx = hand_cx - 30 + k * 20
        b.line([(fx, hand_cy - 10), (fx + (k - 1.5) * 8, hand_cy - 78 - abs(k - 1.5) * 10)],
               (214, 206, 188), 13, 0.26, 7)
        b.ellipse([fx + (k - 1.5) * 8 - 8, hand_cy - 88 - abs(k - 1.5) * 10,
                   fx + (k - 1.5) * 8 + 8, hand_cy - 70 - abs(k - 1.5) * 10],
                  (214, 206, 188), 0.26, 6)
    b.line([(hand_cx - 38, hand_cy + 16), (hand_cx - 76, hand_cy - 22)], (214, 206, 188), 14, 0.24, 7)
    # 裂
    for k in range(8):
        ang = b.rng.uniform(0, math.tau)
        x, y = cx + b.rng.uniform(-40, 40), cy + b.rng.uniform(-40, 40)
        pts = [(x, y)]
        for _ in range(b.rng.randint(4, 8)):
            ang += b.rng.gauss(0, 0.4)
            x += math.cos(ang) * b.rng.uniform(16, 44)
            y += math.sin(ang) * b.rng.uniform(16, 44)
            pts.append((x, y))
        b.line(pts, (22, 30, 34), 2, 0.55, 0.6)
    # 红布
    b.poly([(cx - 356, cy - 446), (cx + 90, cy - 506), (cx + 46, cy - 352), (cx - 356, cy - 312)],
           (92, 17, 13), 0.9, 3)
    b.line([(cx - 300, cy - 400), (cx - 220, cy - 424)], (140, 34, 24), 3, 0.5, 1)
    return b.img


def scene_classroom():
    b = Base(W, H, 141)
    draw_background(b, [(0, '#14120e'), (0.45, '#2a2418'), (0.78, '#1a1610'), (1, '#080706')], 141,
                    glows=[(860, 260, 360, (190, 150, 80), 0.4)], fogs=[(500, 240, '#4a4030', 0.3)], mottle=9)
    # 黑板
    b.rect([170, 150, 930, 500], (18, 26, 22), 1.0, 2)
    b.rect([186, 166, 914, 484], (24, 36, 30), 1.0, 6)
    for i in range(7):
        y = 220 + i * 34
        b.line([(240, y), (620, y)], (190, 200, 180), 2, 0.35, 0.7)
    b.line([(700, 250), (860, 250)], (190, 200, 180), 2, 0.3, 0.7)
    b.line([(700, 290), (820, 290)], (190, 200, 180), 2, 0.3, 0.7)
    # 课桌
    for row in range(3):
        for col in range(4):
            x = 180 + col * 220
            y = 560 + row * 78
            b.rect([x, y, x + 150, y + 10], (56, 44, 28), 1.0, 1)
            b.line([(x + 12, y + 10), (x + 12, y + 54)], (40, 34, 24), 4, 0.8, 0.8)
            b.line([(x + 138, y + 10), (x + 138, y + 54)], (40, 34, 24), 4, 0.8, 0.8)
    # 窗与雨
    b.rect([980, 120, 1140, 520], (18, 26, 30), 1.0, 2)
    for i in range(30):
        x = 990 + b.rng.uniform(0, 140); y = 130 + b.rng.uniform(0, 360)
        b.line([(x, y), (x - 3, y + 20)], (130, 160, 160), 1, 0.1, 0.7)
    # 讲台与灯
    b.rect([430, 500, 680, 560], (48, 38, 24), 1.0, 1)
    b.ellipse([520, 400, 580, 440], (210, 170, 90), 0.5, 10)
    b.fog(560, 260, '#5a4a30', 0.24)
    return b.img


def scene_press():
    b = Base(W, H, 142)
    draw_background(b, [(0, '#12100c'), (0.42, '#2a2418'), (0.72, '#18140e'), (1, '#070605')], 142,
                    glows=[(900, 340, 300, (190, 60, 40), 0.35), (300, 300, 300, (180, 150, 80), 0.25)],
                    fogs=[(600, 200, '#3a3222', 0.3)], mottle=10)
    # 印刷机
    b.rect([260, 420, 760, 760], (36, 32, 26), 1.0, 2)
    b.ellipse([300, 300, 660, 520], (52, 46, 36), 1.0, 4)
    b.ellipse([350, 340, 610, 480], (28, 26, 22), 1.0, 8)
    b.rect([280, 180, 320, 760], (30, 28, 22), 1.0, 1)
    b.rect([700, 180, 740, 760], (30, 28, 22), 1.0, 1)
    b.line([(320, 200), (700, 200)], (40, 36, 28), 8, 0.9, 1)
    # 纸堆
    for i in range(8):
        b.rect([820, 680 - i * 14, 1080, 700 - i * 14], (210, 200, 170), 0.8, 1)
    # 红灯
    b.ellipse([930, 220, 1000, 260], (200, 50, 36), 0.5, 12)
    b.fog(950, 260, '#5a1a12', 0.25)
    # 墨罐
    for x in [180, 220, 260]:
        b.rect([x, 700, x + 30, 750], (20, 20, 18), 1.0, 1)
    return b.img


def scene_childroom():
    b = Base(W, H, 143)
    draw_background(b, [(0, '#10181a'), (0.45, '#22302e'), (0.75, '#141c1a'), (1, '#070908')], 143,
                    glows=[(300, 300, 320, (180, 160, 100), 0.3)], fogs=[(700, 220, '#3a4a42', 0.3)], mottle=9)
    # 小床
    b.rect([120, 520, 520, 740], (46, 38, 30), 1.0, 1)
    b.rect([140, 500, 500, 540], (70, 60, 46), 1.0, 2)
    b.poly([(160, 500), (480, 500), (460, 430), (180, 430)], (90, 80, 60), 0.8, 2)
    # 墙上的七张画
    for i in range(7):
        x = 600 + (i % 4) * 120
        y = 150 + (i // 4) * 150
        b.rect([x, y, x + 86, y + 112], (210, 200, 170), 1.0, 1)
        b.rect([x + 8, y + 8, x + 78, y + 104], (230, 220, 190), 1.0, 1)
        if i == 6:
            b.rect([x + 8, y + 8, x + 78, y + 104], (10, 10, 10), 1.0, 1)
            b.line([(x + 20, y + 20), (x + 66, y + 90)], (120, 20, 20), 3, 0.8, 1)
            b.line([(x + 66, y + 20), (x + 20, y + 90)], (120, 20, 20), 3, 0.8, 1)
        else:
            b.line([(x + 20, y + 80), (x + 40, y + 50), (x + 60, y + 80)], (40, 60, 80), 2, 0.5, 0.8)
    # 窗
    b.rect([980, 180, 1140, 480], (18, 26, 30), 1.0, 1)
    b.fog(600, 240, '#3a4a40', 0.25)
    return b.img


def scene_room7():
    b = Base(W, H, 144)
    draw_background(b, [(0, '#0c1410'), (0.4, '#1e2e22'), (0.72, '#121c16'), (1, '#060a07')], 144,
                    glows=[(600, 300, 380, (190, 170, 90), 0.4)], fogs=[(400, 220, '#2e4a36', 0.3)], mottle=9)
    # 书桌
    b.rect([300, 540, 900, 760], (44, 34, 24), 1.0, 1)
    b.poly([(260, 540), (940, 540), (900, 520), (300, 520)], (60, 48, 32), 1.0, 1)
    # 台灯
    b.line([(600, 380), (600, 520)], (30, 28, 22), 5, 0.9, 1)
    b.poly([(520, 330), (680, 330), (640, 390), (560, 390)], (60, 48, 30), 1.0, 1)
    b.ellipse([540, 380, 660, 410], (240, 200, 110), 0.5, 12)
    # 稿纸
    for i in range(5):
        b.rect([420 + i * 8, 570 + i * 3, 700 + i * 8, 640 + i * 3], (210, 200, 170), 0.7, 1)
    # 门
    b.rect([980, 120, 1160, 760], (14, 16, 12), 1.0, 2)
    b.rect([1000, 140, 1140, 740], (24, 26, 20), 0.8, 2)
    b.ellipse([1040, 420, 1060, 440], (150, 110, 50), 1.0, 2)
    # 七道刻痕
    for i in range(7):
        b.line([(880, 200 + i * 22), (930, 200 + i * 22)], (150, 130, 90), 2, 0.4, 0.8)
    b.fog(620, 240, '#3a4a30', 0.26)
    return b.img


def scene_reading():
    b = Base(W, H, 145)
    draw_background(b, [(0, '#0c1216'), (0.42, '#1c2a2e'), (0.72, '#121a1c'), (1, '#060809')], 145,
                    glows=[(600, 320, 440, (190, 160, 90), 0.35)], fogs=[(500, 220, '#344a48', 0.3)], mottle=9)
    # 长桌前景
    b.poly([(100, 620), (1100, 620), (1200, 800), (0, 800)], (44, 36, 26), 1.0, 2)
    b.line([(100, 620), (1100, 620)], (90, 76, 50), 8, 0.9, 1)
    # 七盏灯
    for i in range(7):
        x = 220 + i * 120
        b.line([(x, 260), (x, 430)], (30, 28, 22), 3, 0.8, 0.8)
        b.ellipse([x - 36, 424, x + 36, 462], (200, 160, 80), 0.55, 8)
        b.ellipse([x - 16, 436, x + 16, 456], (245, 215, 150), 0.8, 6)
        b.fog(x, 380, '#5a4a2a', 0.14)
    # 第七把椅子与外套
    b.rect([880, 560, 980, 700], (28, 28, 24), 1.0, 1)
    b.poly([(890, 520), (970, 520), (960, 560), (900, 560)], (40, 40, 34), 1.0, 1)
    # 门与锁
    b.rect([1040, 140, 1160, 600], (18, 20, 18), 1.0, 1)
    b.rect([1060, 160, 1140, 580], (30, 32, 28), 0.8, 2)
    b.ellipse([1076, 350, 1096, 370], (160, 120, 50), 1.0, 2)
    # 运书斗
    b.rect([1000, 480, 1120, 560], (40, 38, 30), 1.0, 1)
    b.line([(1000, 480), (1120, 480)], (100, 84, 52), 3, 0.7, 1)
    b.fog(700, 200, '#3a4a46', 0.24)
    return b.img


def scene_stack():
    b = Base(W, H, 146)
    draw_background(b, [(0, '#0a0e0c'), (0.4, '#1a241e'), (0.72, '#101712'), (1, '#050706')], 146,
                    glows=[(700, 220, 300, (190, 160, 90), 0.3)], fogs=[(500, 260, '#2e3a30', 0.3)], mottle=9)
    # 两排书架
    for side in [0, 1]:
        x0 = 40 if side == 0 else 900
        for i in range(5):
            y = 120 + i * 130
            b.rect([x0, y, x0 + 260, y + 110], (30, 26, 20), 1.0, 1)
            for k in range(10):
                bx = x0 + 8 + k * 25
                b.rect([bx, y + 8, bx + 18, y + 100], (80, 60, 40), 0.8, 1)
    # 中间过道与灯
    b.line([(620, 0), (620, 760)], (40, 34, 24), 2, 0.4, 0.8)
    b.ellipse([580, 220, 660, 260], (220, 180, 100), 0.45, 12)
    # 运书斗
    b.rect([520, 520, 720, 620], (44, 40, 32), 1.0, 1)
    b.line([(520, 520), (720, 520)], (110, 92, 56), 4, 0.8, 1)
    # 地上的纸
    b.rect([430, 720, 580, 760], (210, 200, 170), 0.8, 1)
    b.fog(600, 300, '#3a4a3a', 0.24)
    return b.img


def scene_bookshop():
    b = Base(W, H, 147)
    draw_background(b, [(0, '#141008'), (0.45, '#2e2416'), (0.75, '#1c160e'), (1, '#080604')], 147,
                    glows=[(600, 280, 380, (200, 160, 80), 0.4)], fogs=[(400, 200, '#4a3a22', 0.3)], mottle=9)
    # 书架
    for x in [60, 220, 980, 1100]:
        b.rect([x, 120, x + 120, 760], (32, 26, 18), 1.0, 1)
        for y in range(150, 740, 60):
            b.line([(x + 6, y), (x + 114, y)], (70, 54, 34), 4, 0.7, 0.8)
    # 柜台
    b.rect([360, 560, 860, 760], (54, 40, 24), 1.0, 1)
    b.poly([(340, 560), (880, 560), (840, 530), (380, 530)], (72, 54, 32), 1.0, 1)
    # 吊灯
    for x in [420, 620, 820]:
        b.line([(x, 80), (x, 240)], (30, 26, 20), 3, 0.8, 0.8)
        b.ellipse([x - 26, 234, x + 26, 270], (220, 180, 100), 0.5, 8)
    # 书堆
    for i in range(6):
        b.rect([420, 500 - i * 14, 620, 520 - i * 14], (190, 170, 130), 0.7, 1)
    b.fog(600, 300, '#4a3a22', 0.22)
    return b.img


def scene_carehome():
    b = Base(W, H, 148)
    draw_background(b, [(0, '#0e1412'), (0.42, '#22302a'), (0.72, '#141c18'), (1, '#070908')], 148,
                    glows=[(900, 300, 320, (180, 160, 100), 0.3)], fogs=[(500, 220, '#3a4a42', 0.3)], mottle=9)
    # 走廊透视
    b.poly([(0, 0), (300, 200), (300, 600), (0, 800)], (24, 30, 26), 1.0, 2)
    b.poly([(1200, 0), (900, 200), (900, 600), (1200, 800)], (24, 30, 26), 1.0, 2)
    for i in range(5):
        y = 200 + i * 80
        b.line([(300, y), (900, y)], (40, 46, 38), 2, 0.4, 0.7)
    # 窗
    b.rect([420, 160, 780, 420], (18, 26, 30), 1.0, 1)
    b.rect([440, 180, 760, 400], (30, 44, 48), 0.5, 3)
    # 轮椅
    b.ellipse([520, 640, 600, 720], (30, 30, 28), 1.0, 3)
    b.line([(560, 620), (560, 680)], (40, 40, 36), 6, 0.9, 1)
    b.line([(560, 620), (620, 620)], (40, 40, 36), 5, 0.9, 1)
    b.poly([(540, 560), (600, 560), (610, 640), (530, 640)], (36, 36, 32), 1.0, 1)
    # 塑料花
    b.line([(980, 620), (980, 520)], (40, 60, 40), 4, 0.9, 1)
    for i in range(5):
        b.ellipse([960 + i * 10, 500 - i * 6, 990 + i * 10, 520 - i * 6], (180, 60, 50), 0.7, 2)
    b.fog(600, 240, '#3a4a40', 0.22)
    return b.img


def scene_library():
    b = Base(W, H, 131)
    draw_background(b, [(0, '#0e1418'), (0.4, '#1e2a2e'), (0.72, '#141c1e'), (1, '#07090a')], 131,
                    glows=[(600, 300, 460, (180, 150, 90), 0.35), (980, 240, 300, (90, 120, 120), 0.25)],
                    fogs=[(500, 200, '#3a4a48', 0.3)], mottle=10)
    for i in range(3):
        x = 80 + i * 330
        b.rect([x, 80, x + 220, 480], (18, 26, 30), 1.0, 2)
        b.rect([x + 14, 96, x + 206, 464], (28, 42, 48), 0.55, 3)
        for k in range(24):
            rx = x + b.rng.uniform(16, 200); ry = 100 + b.rng.uniform(0, 350)
            b.line([(rx, ry), (rx - 3, ry + 22)], (120, 150, 150), 1, 0.08, 0.8)
    for x in [0, 1000, 1120]:
        b.rect([x, 120, x + 90, 720], (24, 22, 18), 1.0, 2)
        for y in range(150, 700, 46):
            b.line([(x + 6, y), (x + 84, y)], (48, 42, 32), 3, 0.7, 0.8)
    b.poly([(180, 590), (1020, 590), (1080, 760), (120, 760)], (42, 34, 26), 1.0, 2)
    b.line([(180, 590), (1020, 590)], (86, 70, 48), 6, 0.9, 1)
    for i in range(7):
        x = 240 + i * 120
        b.line([(x, 300), (x, 420)], (30, 28, 22), 3, 0.8, 0.8)
        b.ellipse([x - 34, 414, x + 34, 452], (190, 150, 70), 0.55, 8)
        b.ellipse([x - 16, 426, x + 16, 446], (240, 210, 140), 0.8, 6)
        b.fog(x, 380, '#5a4a2a', 0.16)
    b.rect([860, 610, 960, 720], (30, 28, 24), 1.0, 1)
    b.rect([850, 590, 970, 620], (30, 28, 24), 1.0, 1)
    b.poly([(870, 600), (950, 600), (940, 700), (880, 700)], (46, 40, 34), 1.0, 1)
    b.rect([1010, 520, 1110, 600], (36, 34, 28), 1.0, 1)
    b.line([(1010, 520), (1110, 520)], (90, 76, 48), 3, 0.8, 1)
    b.line([(1060, 520), (1060, 300)], (40, 38, 30), 2, 0.6, 0.8)
    b.poly([(520, 600), (570, 600), (580, 720), (510, 720)], (18, 20, 22), 1.0, 1)
    b.ellipse([522, 550, 566, 600], (18, 20, 22), 1.0, 1)
    b.line([(566, 620), (600, 660)], (18, 20, 22), 6, 0.9, 1)
    b.fog(700, 180, '#4a5a56', 0.28)
    return b.img


def scene_bridge():
    b = Base(W, H, 121)
    draw_background(b, [(0, '#1a1c1e'), (0.38, '#3a3a34'), (0.7, '#2a2822'), (1, '#0a0a08')], 121,
                    glows=[(380, 220, 420, (150, 120, 70), 0.35), (980, 180, 360, (120, 100, 60), 0.25)],
                    fogs=[(500, 220, '#5a5a4c', 0.35), (900, 120, '#3a3a30', 0.3)], mottle=11)
    # 雨
    for i in range(160):
        x = b.rng.uniform(0, W); y = b.rng.uniform(0, H)
        b.line([(x, y), (x - 4, y + 24)], (150, 160, 150), 1, 0.06, 0.8)
    # 远山与厂房
    b.poly([(0, 460), (220, 380), (420, 430), (620, 360), (820, 420), (1040, 370), (1200, 430), (1200, 560), (0, 560)],
           (38, 38, 32), 0.8, 2)
    for x in [860, 930, 1000]:
        b.rect([x, 300, x + 26, 470], (28, 28, 24), 1.0, 1)
        b.ellipse([x - 4, 292, x + 30, 306], (20, 20, 18), 1.0, 1)
    # 河
    b.poly([(0, 560), (1200, 560), (1200, H), (0, H)], (16, 22, 22), 1.0, 2)
    for i in range(40):
        y = 580 + i * 8
        b.line([(0, y), (1200, y + b.rng.uniform(-4, 4))], (40, 52, 50), 1, 0.15, 0.6)
    # 鹊桥：七个孔，第三孔断
    b.rect([120, 500, 1080, 560], (66, 62, 50), 1.0, 1)
    for i in range(7):
        x = 180 + i * 130
        if i == 2:
            b.poly([(x - 40, 560), (x + 40, 560), (x + 10, 640), (x - 70, 620)], (30, 30, 26), 1.0, 2)
            b.line([(x - 20, 560), (x - 50, 620)], (20, 20, 18), 3, 0.8, 0.8)
        else:
            b.ellipse([x - 44, 540, x + 44, 610], (18, 18, 16), 0.95, 3)
    # 断缆
    b.line([(430, 540), (400, 620), (380, 700)], (90, 86, 64), 4, 0.8, 1)
    b.line([(470, 545), (500, 600), (520, 650)], (90, 86, 64), 4, 0.8, 1)
    # 桥头路灯与阿鹊
    b.line([(120, 520), (120, 380)], (24, 24, 20), 5, 0.9, 1)
    b.ellipse([96, 356, 144, 392], (190, 150, 70), 0.6, 8)
    b.poly([(168, 600), (210, 600), (218, 700), (160, 700)], (30, 30, 28), 1.0, 1)
    b.ellipse([170, 550, 206, 598], (30, 30, 28), 1.0, 1)
    b.line([(164, 620), (148, 660)], (30, 30, 28), 6, 0.9, 1)
    b.line([(198, 620), (216, 660)], (30, 30, 28), 6, 0.9, 1)
    b.line([(176, 630), (202, 636)], (160, 50, 40), 7, 0.9, 1)  # 红围巾
    # 七只喜鹊
    for i, x in enumerate([220, 320, 430, 540, 650, 760, 880]):
        magpie(b, x, 250 + (i % 3) * 24, 26 + (i % 3) * 6, facing=1 if i % 2 else -1,
               color=(8, 8, 8), eye=True, rim=(100, 96, 90))
    # 雨雾
    b.fog(620, 160, '#6a6650', 0.3)
    return b.img


def scene_ruin():
    b = Base(W, H, 111)
    draw_background(b, [(0, '#1a2326'), (0.36, '#3a4a48'), (0.68, '#2a332e'), (1, '#0b0e0c')], 111,
                    glows=[(1050, 220, 420, (120, 100, 60), 0.4), (300, 640, 380, (90, 70, 40), 0.3)],
                    fogs=[(420, 160, '#5a6a62', 0.4), (660, 140, '#3a4a42', 0.35)], mottle=10)
    # 塔吊
    b.line([(1280, 120), (1280, 760)], (24, 30, 28), 10, 0.9, 1.5)
    b.line([(1280, 160), (900, 210)], (24, 30, 28), 6, 0.9, 1.5)
    b.line([(1280, 160), (1580, 200)], (24, 30, 28), 6, 0.9, 1.5)
    b.line([(980, 204), (980, 340)], (30, 36, 32), 2, 0.7, 1)
    # 残墙
    wall = [(760, 760), (760, 470), (820, 440), (880, 480), (940, 430), (1010, 470),
            (1080, 420), (1160, 470), (1160, 760)]
    b.poly(wall, (34, 40, 36), 1.0, 2)
    brush_inside(b, pts=wall, colors=[(38, 46, 40), (26, 32, 28), (48, 56, 48), (18, 22, 20)],
                 n=700, angle=1.55, lmin=18, lmax=70, wmin=3, wmax=9, alpha=0.3, blur=1.4)
    # 窗洞
    for (x, y) in [(800, 520), (900, 500), (1000, 520), (1080, 500), (820, 640), (960, 630)]:
        b.rect([x, y, x + 46, y + 58], (10, 12, 10), 1.0, 1)
        b.line([(x, y), (x + 46, y + 58)], (54, 58, 50), 2, 0.3, 0.5)
    # 暴露的楼梯
    for i in range(9):
        y = 720 - i * 26
        b.line([(790, y), (880 - i * 4, y - 10)], (86, 78, 56), 5, 0.55, 1)
    # 挖掘机臂
    b.line([(420, 800), (560, 560), (760, 500)], (60, 60, 48), 20, 0.95, 1)
    b.line([(760, 500), (820, 540), (790, 580), (730, 550)], (50, 50, 40), 10, 0.9, 1)
    b.ellipse([520, 690, 700, 850], (40, 42, 34), 0.8, 3)
    # 瓦砾
    b.poly([(0, 760), (1600, 760), (1600, H), (0, H)], (44, 42, 34), 1.0, 2)
    for i in range(110):
        x = b.rng.uniform(0, W); y = b.rng.uniform(760, H)
        r = b.rng.uniform(6, 26)
        b.ellipse([x, y, x + r, y + r * 0.6], b.rng.choice([(60, 56, 44), (40, 38, 30), (80, 72, 52)]),
                  0.6, 1)
    # 电线与七只喜鹊
    b.line([(0, 380), (500, 420), (1000, 360), (1600, 400)], (18, 20, 18), 2, 0.7, 1)
    for i, x in enumerate([180, 340, 500, 670, 840, 1010, 1190]):
        y = 380 + abs(x - 700) * 0.045
        magpie(b, x, y, 34 + (i % 3) * 5, facing=1 if i % 2 else -1,
               color=(7, 7, 8), eye=True, rim=(110, 100, 110))
    # 人物（沈知夏）
    b.poly([(240, 760), (300, 760), (312, 880), (228, 880)], (26, 30, 34), 1.0, 1)
    b.ellipse([(250), 700, 296, 760], (26, 30, 34), 1.0, 1)
    b.line([(300, 720), (340, 760)], (26, 30, 34), 7, 0.9, 1)
    b.line([(250, 790), (300, 800)], (150, 40, 34), 8, 0.9, 1)  # 红围巾
    # 警戒带
    for i in range(18):
        x = -40 + i * 96
        b.line([(x, 900), (x + 48, 928)], (190, 160, 40), 10, 0.55, 1)
    # 尘
    b.fog(700, 120, '#6a7058', 0.25)
    return b.img


def scene_seven():
    b = Base(W, H, 91)
    draw_background(b, [(0, '#1b2d37'), (0.42, '#2b4854'), (0.66, '#15252c'), (1, '#080e10')], 91,
                    glows=[(420, 250, 340, (110, 108, 84), 0.4)], mottle=9)
    b.ellipse([330, 168, 500, 338], (196, 190, 156), 1.0, 4)
    b.ellipse([356, 196, 462, 306], (214, 208, 172), 0.55, 18)
    b.fog(600, 160, '#2c4652', 0.4)
    # 石墙
    b.rect([0, 700, W, H], (34, 34, 28), 1.0, 1)
    for i in range(9):
        y = 722 + i * 40
        b.line([(0, y), (W, y)], (16, 16, 12), 2, 0.5, 0.6)
        for k in range(8):
            b.line([(k * 210 + (i % 2) * 100, y - 40), (k * 210 + (i % 2) * 100, y)], (16, 16, 12), 2, 0.4, 0.6)
    # 七只石喜鹊
    for i in range(7):
        x = 200 + i * 190; y = 760
        b.ellipse([x - 48, y - 98, x + 48, y + 22], (48, 48, 40), 1.0, 1)
        b.ellipse([x + 22, y - 132, x + 60, y - 92], (48, 48, 40), 1.0, 1)
        b.poly([(x + 56, y - 118), (x + 82, y - 110), (x + 56, y - 102)], (36, 36, 30), 1.0, 0.5)
        b.poly([(x - 28, y - 62), (x - 84, y + 34), (x - 56, y + 42), (x - 10, y - 30)], (42, 42, 36), 1.0, 1)
        b.rect([x - 56, y + 20, x + 56, y + 86], (38, 38, 32), 1.0, 1)
        b.line([(x - 40, y - 88), (x - 30, y - 78)], (62, 62, 50), 2, 0.25, 0)
        if i == 6:
            b.ellipse([x + 32, y - 122, x + 44, y - 110], (150, 40, 30), 1.0, 0.3)
            b.line([(x - 50, y + 8), (x + 50, y + 34)], (96, 24, 16), 4, 0.7, 0.5)
    for i in range(110):
        x = b.rng.uniform(0, W); y = b.rng.uniform(900, H + 10)
        b.line([(x, y), (x + b.rng.uniform(-20, 20), y - b.rng.uniform(40, 140))], (12, 12, 9), 2, 0.8, 0.5)
    return b.img


# ============================================================
# 肖像
# ============================================================
def scene_portrait(skin, cloth, bg1, bg2, hair='short', hat=None, glasses=False,
                   face='shadow', rim=(240, 216, 176), eye='left', seed=1):
    b = Base(RW, RH, seed)
    draw_background(b, [(0, bg1), (1, bg2)], seed,
                    glows=[(RW * 0.42, RH * 0.34, 480, mix(C(bg1), (90, 76, 50), 0.4), 0.4)],
                    mottle=10)
    b.texture(26, (mix(C(bg1), (255, 255, 255), 0.15), mix(C(bg2), (0, 0, 0), 0.2)), 0.06, 80, 300, (3, 10))
    cx = RW // 2
    # 压暗背景，让轮廓浮出来
    b.ellipse([cx - 430, 40, cx + 430, RH], (0, 0, 0), 0.34, 90)
    # 肩与衣
    b.poly([(cx - 310, RH), (cx - 232, 810), (cx - 96, 730), (cx + 96, 730),
            (cx + 232, 810), (cx + 310, RH)], cloth, 1.0, 1.5)
    b.line([(cx - 250, 830), (cx - 290, RH)], mix(C(cloth), (0, 0, 0), 0.35), 6, 0.4, 1)
    b.line([(cx + 250, 830), (cx + 290, RH)], mix(C(cloth), (255, 255, 255), 0.1), 5, 0.25, 1)
    # 领口
    b.poly([(cx - 96, 730), (cx, 800), (cx + 96, 730), (cx + 60, 850), (cx - 60, 850)],
           mix(C(cloth), (0, 0, 0), 0.45), 0.9, 1)
    # 颈
    b.rect([cx - 44, 686, cx + 44, 790], skin, 1.0, 1)
    b.ellipse([cx - 56, 700, cx + 56, 790], mix(C(skin), (0, 0, 0), 0.22), 0.35, 16)
    # 头
    b.ellipse([cx - 116, 356, cx + 116, 736], skin, 1.0, 1)
    b.ellipse([cx - 96, 392, cx + 96, 700], mix(C(skin), (255, 240, 222), 0.12), 0.6, 22)
    # 耳
    b.ellipse([cx - 126, 540, cx - 96, 596], mix(C(skin), (0, 0, 0), 0.12), 0.9, 2)
    b.ellipse([cx + 96, 540, cx + 126, 596], mix(C(skin), (0, 0, 0), 0.12), 0.9, 2)
    # 头发
    if hair == 'long':
        b.ellipse([cx - 146, 326, cx + 146, 830], (16, 12, 10), 1.0, 3)
        b.ellipse([cx - 104, 380, cx + 104, 726], skin, 1.0, 8)
        for k in range(9):
            b.line([(cx - 120 + k * 30, 470), (cx - 138 + k * 32, 820)], (10, 8, 7), 4, 0.4, 1)
    elif hair == 'bun':
        b.ellipse([cx - 130, 326, cx + 130, 480], (20, 16, 12), 1.0, 3)
        b.ellipse([cx - 48, 274, cx + 48, 376], (20, 16, 12), 1.0, 3)
    else:
        b.ellipse([cx - 122, 336, cx + 122, 476], (18, 14, 11), 1.0, 3)
        b.rect([cx - 122, 426, cx - 88, 574], (18, 14, 11), 1.0, 3)
        b.rect([cx + 88, 426, cx + 122, 574], (18, 14, 11), 1.0, 3)
    if hat == 'cap':
        b.ellipse([cx - 134, 296, cx + 134, 386], (24, 23, 20), 1.0, 2)
        b.rect([cx - 174, 362, cx + 174, 392], (13, 13, 11), 1.0, 2)
        b.ellipse([cx - 122, 338, cx + 122, 384], (12, 12, 10), 1.0, 2)
        b.line([(cx - 140, 306), (cx + 140, 306)], (70, 66, 54), 2, 0.25, 0.5)
    elif hat == 'helmet':
        b.ellipse([cx - 152, 286, cx + 152, 392], (198, 154, 46), 1.0, 4)
        b.rect([cx - 184, 360, cx + 184, 396], (150, 112, 32), 1.0, 4)
        b.ellipse([cx - 122, 330, cx + 122, 384], (112, 82, 24), 1.0, 5)
        b.line([(cx - 120, 300), (cx + 120, 300)], (238, 206, 120), 3, 0.3, 0.6)
    elif hat == 'brim':
        b.ellipse([cx - 196, 346, cx + 196, 402], (22, 16, 12), 1.0, 3)
        b.ellipse([cx - 114, 256, cx + 114, 380], (30, 22, 15), 1.0, 3)
        b.ellipse([cx - 98, 296, cx + 98, 372], (14, 10, 7), 0.8, 4)
        b.line([(cx - 96, 286), (cx + 96, 286)], (86, 64, 34), 2, 0.3, 0.5)
    elif hat == 'scarf':
        b.ellipse([cx - 154, 296, cx + 154, 448], (42, 30, 19), 1.0, 4)
        b.poly([(cx - 154, 424), (cx - 100, 402), (cx - 96, 780), (cx - 170, 800)], (42, 30, 19), 1.0, 3)
        b.poly([(cx + 154, 424), (cx + 100, 402), (cx + 96, 780), (cx + 170, 800)], (42, 30, 19), 1.0, 3)
        b.line([(cx - 120, 330), (cx - 60, 330)], (70, 52, 32), 3, 0.3, 1)
    # 皮肤笔触
    brush_inside(b, box=[cx - 116, 356, cx + 116, 736],
                 colors=[skin, mix(C(skin), (255, 240, 220), 0.14), mix(C(skin), (0, 0, 0), 0.14)],
                 n=300, angle=1.45, lmin=10, lmax=42, wmin=2, wmax=5, alpha=0.22, blur=1.2)
    # 面部暗部：整张脸埋进阴影，只留受光侧一道边
    lit = -1 if eye == 'left' else 1
    off = -lit * 28
    b.ellipse([cx - 108 + off, 428, cx + 108 + off, 738], (7, 6, 5), 0.95, 16)
    b.ellipse([cx - 92, 596, cx + 92, 742], (7, 6, 5), 0.55, 22)
    b.line([(cx + lit * 92, 436), (cx + lit * 108, 540), (cx + lit * 94, 656)],
           mix(C(skin), (255, 242, 214), 0.78), 5, 0.45, 3)
    b.line([(cx + lit * 62, 452), (cx + lit * 78, 508)],
           mix(C(skin), (255, 242, 214), 0.4), 3, 0.22, 6)
    # 鼻影、唇影（不画五官，只留结构）
    b.line([(cx - 4, 500), (cx, 556), (cx - 18, 578)], mix(C(skin), (0, 0, 0), 0.7), 3, 0.22, 3)
    b.line([(cx - 26, 614), (cx + 26, 616)], mix(C(skin), (0, 0, 0), 0.7), 3, 0.16, 2)
    b.line([(cx - 60, 660), (cx + 60, 664)], mix(C(skin), (0, 0, 0), 0.6), 4, 0.16, 8)
    if face == 'veiled':
        b.ellipse([cx - 88, 466, cx + 88, 656], rim, 0.78, 28)
        b.ellipse([cx - 64, 496, cx + 64, 624], (255, 250, 236), 0.45, 22)
        b.line([(cx - 30, 540), (cx + 20, 600)], (255, 250, 236), 2, 0.3, 6)
    elif face == 'none':
        b.ellipse([cx - 86, 466, cx + 86, 648], mix(C(skin), (255, 255, 255), 0.16), 0.55, 24)
        b.line([(cx - 8, 528), (cx + 6, 566)], (70, 58, 48), 2, 0.2, 2)
        b.line([(cx - 18, 614), (cx + 22, 616)], mix(C(skin), (0, 0, 0), 0.3), 2, 0.15, 2)
    elif face == 'shadow':
        # 只留一点镜片/眼神的反光
        ex = cx - 46 if eye == 'left' else cx + 46
        b.ellipse([ex - 3, 528, ex + 3, 534], (236, 220, 184), 0.7, 1)
    if glasses:
        for ex in (cx - 46, cx + 46):
            b.line([(ex - 32, 508), (ex - 26, 500), (ex + 26, 500), (ex + 32, 508),
                    (ex + 32, 552), (ex + 26, 560), (ex - 26, 560), (ex - 32, 552), (ex - 32, 508)],
                   (22, 18, 14), 2, 0.9, 0.3)
            b.line([(ex - 24, 506), (ex - 8, 503)], (230, 214, 176), 2, 0.35, 0.4)
            b.line([(ex + 6, 526), (ex + 24, 544)], (230, 214, 176), 2, 0.18, 0.6)
        b.line([(cx - 14, 532), (cx + 14, 532)], (22, 18, 14), 2, 0.8, 0.3)
    # 边缘光
    b.line([(cx - 104, 420), (cx - 116, 590), (cx - 96, 690)], rim, 5, 0.22, 1.2)
    b.line([(cx + 104, 420), (cx + 116, 590), (cx + 96, 690)], rim, 4, 0.14, 1.2)
    return b.img


def main():
    jobs = [
        ('cover', scene_cover, 11, (255, 210, 174), 0.05, 0.86, 130, 0.07),
        ('manor', scene_manor, 21, (206, 224, 210), 0.05, 0.80, 110, 0.06),
        ('villa', scene_villa, 31, (204, 224, 232), 0.05, 0.82, 100, 0.06),
        ('stairs84', scene_stairs, 41, (255, 208, 146), 0.10, 0.84, 150, 0.08),
        ('hall', scene_hall, 51, (255, 198, 146), 0.10, 0.86, 130, 0.07),
        ('corridor', scene_corridor, 61, (196, 224, 188), 0.06, 0.88, 120, 0.06),
        ('wax', scene_wax, 71, (255, 212, 154), 0.10, 0.86, 140, 0.07),
        ('mirror', scene_mirror, 81, (198, 226, 236), 0.06, 0.88, 130, 0.06),
        ('seven', scene_seven, 91, (212, 222, 214), 0.05, 0.84, 110, 0.06),
        ('ruin', scene_ruin, 111, (220, 214, 188), 0.07, 0.84, 120, 0.06),
        ('bridge', scene_bridge, 121, (214, 200, 170), 0.07, 0.82, 120, 0.07),
        ('library', scene_library, 131, (196, 214, 214), 0.06, 0.84, 120, 0.05),
        ('classroom', scene_classroom, 141, (220, 196, 150), 0.08, 0.84, 120, 0.06),
        ('press', scene_press, 142, (210, 170, 130), 0.08, 0.84, 120, 0.06),
        ('childroom', scene_childroom, 143, (196, 214, 200), 0.07, 0.86, 120, 0.05),
        ('room7', scene_room7, 144, (190, 216, 190), 0.07, 0.86, 120, 0.05),
        ('reading', scene_reading, 145, (200, 216, 212), 0.06, 0.84, 120, 0.05),
        ('stack', scene_stack, 146, (196, 208, 196), 0.06, 0.86, 120, 0.05),
        ('bookshop', scene_bookshop, 147, (220, 190, 150), 0.08, 0.82, 120, 0.06),
        ('carehome', scene_carehome, 148, (200, 210, 196), 0.06, 0.84, 120, 0.05),
    ]
    print('渲染插画...')
    for (name, fn, seed, varnish, warm, vig, crack, emboss) in jobs:
        img = finish(fn(), seed=seed, varnish=varnish, warm=warm, vig=vig, crack=crack, emboss=emboss)
        save(img, name + '.jpg')

    print('渲染肖像...')
    portraits = [
        ('p_gu', dict(skin='#c9a078', cloth='#3a3428', bg1='#2a2418', bg2='#0e0c08',
                      hair='short', glasses=True, face='shadow', seed=101)),
        ('p_baixin', dict(skin='#d8b494', cloth='#243038', bg1='#22303a', bg2='#080c10',
                          hair='bun', face='shadow', rim=(200, 225, 235), eye='right', seed=102)),
        ('p_weibo', dict(skin='#b08c68', cloth='#2a2218', bg1='#2e2414', bg2='#0c0906',
                         hair='short', hat='cap', face='shadow', rim=(255, 200, 130), seed=103)),
        ('p_chaijiu', dict(skin='#a88058', cloth='#1e2a1c', bg1='#1c2a1e', bg2='#070b07',
                           hair='short', hat='brim', face='shadow', rim=(200, 220, 160), eye='right', seed=104)),
        ('p_wenjiang', dict(skin='#e0c0a4', cloth='#3a2830', bg1='#2c2028', bg2='#0c080a',
                            hair='long', face='shadow', rim=(220, 200, 220), seed=105)),
        ('p_wang', dict(skin='#b89070', cloth='#2a2018', bg1='#2a2016', bg2='#0a0806',
                        hair='bun', hat='scarf', face='shadow', rim=(230, 200, 150), seed=106)),
        ('p_zhao', dict(skin='#b89470', cloth='#2a3024', bg1='#262c1e', bg2='#090a06',
                        hair='short', hat='cap', face='shadow', rim=(220, 210, 170), seed=107)),
        ('p_baiyu', dict(skin='#d8bca0', cloth='#2a2622', bg1='#242a2e', bg2='#080a0c',
                         hair='bun', hat='brim', face='shadow', rim=(230, 230, 210), eye='right', seed=108)),
        ('p_hexiuyun', dict(skin='#e8cbb0', cloth='#3a2a24', bg1='#3a3020', bg2='#120c08',
                            hair='long', face='veiled', rim=(255, 240, 200), seed=109)),
        ('p_faceless', dict(skin='#c8bca8', cloth='#141414', bg1='#1a1a18', bg2='#050505',
                            hair='short', face='none', rim=(200, 220, 200), seed=110)),
        ('p_han', dict(skin='#c8a884', cloth='#2a2a28', bg1='#2a2a24', bg2='#0a0a08',
                       hair='short', glasses=True, face='shadow', rim=(235, 210, 170), seed=111)),
        ('p_lin', dict(skin='#d8b494', cloth='#2a3028', bg1='#2a322c', bg2='#0a0d0b',
                       hair='bun', hat='helmet', face='shadow', rim=(235, 224, 180), seed=112)),
        ('p_tang', dict(skin='#c0a080', cloth='#3a2e20', bg1='#3a2e1c', bg2='#100c08',
                        hair='bun', hat='scarf', face='shadow', rim=(235, 204, 156), seed=113)),
        ('p_shenyan', dict(skin='#c8a884', cloth='#2a2a28', bg1='#2a2a24', bg2='#0a0a08',
                           hair='short', hat='brim', face='shadow', rim=(235, 210, 170), seed=114)),
        ('p_aque', dict(skin='#d8b494', cloth='#3a2e20', bg1='#3a2e1c', bg2='#100c08',
                        hair='long', hat='scarf', face='shadow', rim=(235, 204, 156), seed=115)),
        ('p_lujingyao', dict(skin='#c0a080', cloth='#3a2a24', bg1='#2a1e18', bg2='#0a0806',
                             hair='short', hat='brim', face='shadow', rim=(235, 198, 150), seed=116)),
        ('p_zhoumu', dict(skin='#c8a884', cloth='#242a2c', bg1='#1e2628', bg2='#080a0a',
                          hair='short', glasses=True, face='shadow', rim=(210, 224, 220), seed=117)),
        ('p_jiang', dict(skin='#c8a884', cloth='#2a2a2c', bg1='#24262a', bg2='#08090a',
                         hair='short', glasses=True, face='shadow', rim=(220, 210, 190), seed=119)),
        ('p_chennian', dict(skin='#d0ae8c', cloth='#2a3034', bg1='#20282c', bg2='#080a0a',
                            hair='short', face='shadow', rim=(210, 220, 214), seed=118)),
    ]
    for (name, kw) in portraits:
        img = finish(scene_portrait(**kw), seed=kw['seed'], varnish=(255, 218, 176), warm=0.08,
                     vig=0.95, crack=70, emboss=0.05, out=(ROW, ROH))
        save(img, name + '.jpg')

    files = [f for f in os.listdir(OUT) if f.endswith('.jpg')]
    total = sum(os.path.getsize(os.path.join(OUT, f)) for f in files)
    print('共 %d 个文件，%.2f MB' % (len(files), total / 1048576))


if __name__ == '__main__':
    main()
