#!/usr/bin/env python3
"""Genera las ilustraciones de bonsáis del catálogo demo.

Uso:
    python3 scripts/generate_bonsai_images.py
    python3 scripts/generate_bonsai_images.py --only ficus-retusa,olmo-chino
    python3 scripts/generate_bonsai_images.py --out /tmp/opencode/bonsai-test

Cada imagen se dibuja a 2400x1600 y se reduce a 1200x800 (JPEG) con LANCZOS.
Estilo: ilustración editorial plana, fondo cálido con arco suave, maceta con
volumen, tronco continuo con corteza y ramas conectadas, masas de follaje con
hojas/agujas individuales. Es determinista (seed por producto).
"""

from __future__ import annotations

import argparse
import math
import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageOps

W, H = 1200, 800
S = 2
TAU = math.tau
ROOT = Path(__file__).resolve().parent.parent
DEFAULT_OUT = ROOT / "public" / "images" / "bonsai"


# ---------------------------------------------------------------------------
# Color y geometría
# ---------------------------------------------------------------------------

def rgb(value: str) -> tuple[int, int, int]:
    value = value.lstrip("#")
    return tuple(int(value[i : i + 2], 16) for i in (0, 2, 4))  # type: ignore[return-value]


def pal(*hexes: str) -> list[tuple[int, int, int]]:
    return [rgb(h) for h in hexes]


def shade(c: tuple[int, int, int], f: float) -> tuple[int, int, int]:
    return tuple(max(0, min(255, round(v * f))) for v in c)  # type: ignore[return-value]


def mix(a: tuple[int, int, int], b: tuple[int, int, int], t: float) -> tuple[int, int, int]:
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))  # type: ignore[return-value]


def P(x: float, y: float) -> tuple[float, float]:
    return (x * S, y * S)


def box(x1: float, y1: float, x2: float, y2: float) -> list[float]:
    return [x1 * S, y1 * S, x2 * S, y2 * S]


def lw(w: float) -> int:
    return max(1, int(round(w * S)))


def cubic(p0, c1, c2, p3, n=44):
    pts = []
    for i in range(n + 1):
        t = i / n
        u = 1 - t
        pts.append((
            u**3 * p0[0] + 3 * u**2 * t * c1[0] + 3 * u * t**2 * c2[0] + t**3 * p3[0],
            u**3 * p0[1] + 3 * u**2 * t * c1[1] + 3 * u * t**2 * c2[1] + t**3 * p3[1],
        ))
    return pts


def lerp(a, b, t):
    return a + (b - a) * t


def path_point(pts, t):
    x = max(0.0, min(1.0, t)) * (len(pts) - 1)
    i = min(int(x), len(pts) - 2)
    f = x - i
    return (lerp(pts[i][0], pts[i + 1][0], f), lerp(pts[i][1], pts[i + 1][1], f))


def resample_widths(widths, n):
    if len(widths) == n:
        return list(widths)
    if not widths:
        return [1.0] * n
    if len(widths) == 1:
        return [widths[0]] * n
    out = []
    for i in range(n):
        x = i / (n - 1) * (len(widths) - 1)
        k = min(int(x), len(widths) - 2)
        f = x - k
        out.append(lerp(widths[k], widths[k + 1], f))
    return out


def taper_polygon(pts, widths):
    left, right = [], []
    n = len(pts)
    widths = resample_widths(widths, n)
    for i, (x, y) in enumerate(pts):
        if i == 0:
            dx, dy = pts[1][0] - x, pts[1][1] - y
        elif i == n - 1:
            dx, dy = x - pts[i - 1][0], y - pts[i - 1][1]
        else:
            dx, dy = pts[i + 1][0] - pts[i - 1][0], pts[i + 1][1] - pts[i - 1][1]
        d = math.hypot(dx, dy) or 1.0
        nx, ny = -dy / d, dx / d
        w = widths[i] / 2
        left.append(P(x + nx * w, y + ny * w))
        right.append(P(x - nx * w, y - ny * w))
    return left + right[::-1]


def offset_path(pts, widths, frac):
    out = []
    n = len(pts)
    widths = resample_widths(widths, n)
    for i, (x, y) in enumerate(pts):
        if i == 0:
            dx, dy = pts[1][0] - x, pts[1][1] - y
        elif i == n - 1:
            dx, dy = x - pts[i - 1][0], y - pts[i - 1][1]
        else:
            dx, dy = pts[i + 1][0] - pts[i - 1][0], pts[i + 1][1] - pts[i - 1][1]
        d = math.hypot(dx, dy) or 1.0
        nx, ny = -dy / d, dx / d
        off = widths[i] * frac
        out.append((x + nx * off, y + ny * off))
    return out


def leaf_points(x, y, length, width, angle, n=10):
    ca, sa = math.cos(angle), math.sin(angle)
    pts = []
    for i in range(n):
        t = TAU * i / n
        lx = math.cos(t) * length / 2
        ly = math.sin(t) * width / 2 * (abs(math.sin(t)) ** 0.35)
        px = x + lx * ca - ly * sa
        py = y + lx * sa + ly * ca
        pts.append(P(px, py))
    return pts


def maple_points(x, y, size, angle):
    ca, sa = math.cos(angle), math.sin(angle)
    pts = []
    for k in range(5):
        outer = math.radians(-90 + 72 * k) + angle
        inner = math.radians(-54 + 72 * k) + angle
        for rad, r in ((outer, size * 0.5), (inner, size * 0.21)):
            pts.append(P(x + math.cos(rad) * r, y + math.sin(rad) * r))
    # el ángulo se pasó dos veces: recalcular limpio
    pts = []
    for k in range(5):
        for rad, r in ((math.radians(-90 + 72 * k) + angle, size * 0.5),
                       (math.radians(-54 + 72 * k) + angle, size * 0.2)):
            pts.append(P(x + math.cos(rad) * r, y + math.sin(rad) * r))
    return pts


# ---------------------------------------------------------------------------
# Fondo y macetas
# ---------------------------------------------------------------------------

BACKGROUNDS = {
    "warm": {"top": "#F6F1E8", "bottom": "#E4D9C8", "arch": (255, 252, 245)},
    "sage": {"top": "#EFF3EB", "bottom": "#D6E0D1", "arch": (249, 252, 244)},
    "sand": {"top": "#F7F0E4", "bottom": "#E3D2BA", "arch": (255, 250, 240)},
    "slate": {"top": "#EDF1F3", "bottom": "#D2DCE2", "arch": (249, 252, 254)},
    "blush": {"top": "#F8EFEA", "bottom": "#E6D4CB", "arch": (255, 250, 246)},
}


def make_background(tone_name: str, rng: random.Random) -> Image.Image:
    tone = BACKGROUNDS[tone_name]
    top, bottom = rgb(tone["top"]), rgb(tone["bottom"])
    im = Image.new("RGB", (W * S, H * S), top)
    d = ImageDraw.Draw(im)
    for y in range(H * S):
        d.line([(0, y), (W * S, y)], fill=mix(top, bottom, y / (H * S - 1)))
    # superficie de mesa (sombreado suave con máscara para evitar halos)
    table_mask = Image.new("L", (W * S, H * S), 0)
    td = ImageDraw.Draw(table_mask)
    td.rectangle([0, (H - 120) * S, W * S, H * S], fill=26)
    table_mask = table_mask.filter(ImageFilter.GaussianBlur(24 * S))
    im = Image.composite(Image.new("RGB", im.size, (128, 106, 84)), im, table_mask)
    # halo/arco suave de fondo, sin borde duro ni halo oscuro
    arch_mask = Image.new("L", (W * S, H * S), 0)
    gd = ImageDraw.Draw(arch_mask)
    cx, cy = W * 0.5, H * 0.45
    rx, ry = W * 0.33, H * 0.44
    gd.ellipse([P(cx - rx, cy - ry), P(cx + rx, cy + ry)], fill=150)
    arch_mask = arch_mask.filter(ImageFilter.GaussianBlur(14 * S))
    im = Image.composite(Image.new("RGB", im.size, tone["arch"]), im, arch_mask)
    # grano suave
    noise = Image.effect_noise((W * S, H * S), 12).convert("L")
    noise_rgb = Image.merge("RGB", (noise, noise, noise))
    im = Image.blend(im, noise_rgb, 0.022)
    return im


POTS = {
    "black": ("#2E3236", "#474C52"),
    "charcoal": ("#3C4046", "#5A6067"),
    "slate": ("#40586D", "#64819A"),
    "celadon": ("#7F9E8D", "#A9C5B4"),
    "cream": ("#D8CCB9", "#F0E8D9"),
    "terracotta": ("#A65F41", "#C9805F"),
    "sand": ("#B8A58C", "#D7C9B3"),
    "brown": ("#5E4A38", "#806953"),
    "ink": ("#2B3A4A", "#465C72"),
    "olive": ("#5F6F56", "#829476"),
    "gray": ("#7C7F82", "#9EA2A6"),
}


def round_box(draw, x1, y1, x2, y2, radius, fill):
    X1, Y1, X2, Y2 = (int(round(v)) for v in box(x1, y1, x2, y2))
    r = min(int(radius), max(1, min(X2 - X1, Y2 - Y1) // 2))
    draw.rounded_rectangle([X1, Y1, X2, Y2], radius=r, fill=fill)


def draw_pot(draw: ImageDraw.ImageDraw, cx: float, base_y: float, shape: str, pot_name: str,
             pw: float, ph: float, rng: random.Random) -> dict:
    main_hex, rim_hex = POTS[pot_name]
    main, rim = rgb(main_hex), rgb(rim_hex)
    dark, light = shade(main, 0.72), mix(main, (255, 255, 255), 0.22)
    soil = rgb("#463426")
    soil_dark = rgb("#35261B")
    moss = [rgb("#708F4A"), rgb("#84A359"), rgb("#5E7A3E")]

    top = base_y - ph
    if shape == "round":
        body_top = top + ph * 0.12
        body_bottom = base_y - ph * 0.10
        draw.ellipse(box(cx - pw * 0.42, body_bottom - ph * 0.16, cx + pw * 0.42, body_bottom + ph * 0.18), fill=dark)
        draw.rectangle(box(cx - pw * 0.46, body_top, cx + pw * 0.46, body_bottom + ph * 0.02), fill=main)
        draw.ellipse(box(cx - pw * 0.46, body_top - ph * 0.04, cx + pw * 0.46, body_top + ph * 0.18), fill=main)
        draw.pieslice(box(cx - pw * 0.46, body_top - ph * 0.04, cx + pw * 0.46, body_top + ph * 0.18), 0, 180, fill=shade(main, 0.9))
        # luz y sombra laterales
        draw.polygon([P(cx + pw * 0.16, body_top + 6), P(cx + pw * 0.45, body_top + 8),
                      P(cx + pw * 0.39, body_bottom + ph * 0.02), P(cx + pw * 0.16, body_bottom + ph * 0.06)],
                     fill=(*dark, 105))
        draw.polygon([P(cx - pw * 0.40, body_top + 12), P(cx - pw * 0.29, body_top + 12),
                      P(cx - pw * 0.26, body_bottom), P(cx - pw * 0.36, body_bottom)], fill=(*light, 70))
        rim_top = top
        rim_bottom = top + ph * 0.16
        draw.ellipse(box(cx - pw * 0.52, rim_bottom - ph * 0.07, cx + pw * 0.52, rim_bottom + ph * 0.10), fill=rim)
        draw.rectangle(box(cx - pw * 0.52, rim_top + ph * 0.07, cx + pw * 0.52, rim_bottom), fill=rim)
        draw.ellipse(box(cx - pw * 0.52, rim_top, cx + pw * 0.52, rim_top + ph * 0.14), fill=mix(rim, (255, 255, 255), 0.18))
        draw.ellipse(box(cx - pw * 0.46, rim_top + ph * 0.025, cx + pw * 0.46, rim_top + ph * 0.125), fill=soil)
        draw.ellipse(box(cx - pw * 0.43, rim_top + ph * 0.045, cx + pw * 0.43, rim_top + ph * 0.10), fill=soil_dark)
        soil_y = rim_top + ph * 0.075
        soil_w = pw * 0.86
    elif shape == "oval":
        rim_top = top + ph * 0.10
        rim_bottom = rim_top + ph * 0.24
        draw.ellipse(box(cx - pw * 0.42, rim_bottom - ph * 0.22, cx + pw * 0.42, base_y + ph * 0.05), fill=dark)
        draw.rectangle(box(cx - pw * 0.47, rim_bottom - ph * 0.16, cx + pw * 0.47, base_y - ph * 0.10), fill=main)
        draw.ellipse(box(cx - pw * 0.47, rim_bottom - ph * 0.30, cx + pw * 0.47, rim_bottom + ph * 0.05), fill=main)
        draw.polygon([P(cx + pw * 0.14, rim_bottom - ph * 0.14), P(cx + pw * 0.46, rim_bottom - ph * 0.16),
                      P(cx + pw * 0.43, base_y - ph * 0.08), P(cx + pw * 0.14, base_y - ph * 0.06)], fill=(*dark, 95))
        draw.ellipse(box(cx - pw * 0.54, rim_top - ph * 0.05, cx + pw * 0.54, rim_bottom + ph * 0.10), fill=rim)
        draw.ellipse(box(cx - pw * 0.50, rim_top, cx + pw * 0.50, rim_bottom - ph * 0.04), fill=mix(rim, (255, 255, 255), 0.16))
        draw.ellipse(box(cx - pw * 0.44, rim_top + ph * 0.07, cx + pw * 0.44, rim_bottom - ph * 0.13), fill=soil)
        soil_y = (rim_top + rim_bottom) / 2 - ph * 0.02
        soil_w = pw * 0.86
    elif shape in ("rect", "nanban", "tray"):
        is_tray = shape == "tray"
        is_nanban = shape == "nanban"
        body_top = top + ph * (0.22 if is_tray else 0.16)
        taper = 0.86 if not is_tray else 0.80
        if is_tray:
            draw.polygon([P(cx - pw * 0.50, body_top), P(cx + pw * 0.50, body_top),
                          P(cx + pw * 0.43, base_y - ph * 0.09), P(cx - pw * 0.43, base_y - ph * 0.09)], fill=main)
            draw.polygon([P(cx + pw * 0.12, body_top), P(cx + pw * 0.50, body_top),
                          P(cx + pw * 0.43, base_y - ph * 0.09), P(cx + pw * 0.12, base_y - ph * 0.09)], fill=(*dark, 95))
            round_box(draw, cx - pw * 0.54, top + ph * 0.12, cx + pw * 0.54, body_top + ph * 0.06, lw(4), rim)
            draw.rectangle(box(cx - pw * 0.50, top + ph * 0.12, cx + pw * 0.50, top + ph * 0.17),
                           fill=mix(rim, (255, 255, 255), 0.2))
            draw.ellipse(box(cx - pw * 0.45, top + ph * 0.08, cx + pw * 0.45, top + ph * 0.32), fill=soil)
            draw.ellipse(box(cx - pw * 0.42, top + ph * 0.11, cx + pw * 0.42, top + ph * 0.26), fill=soil_dark)
            feet_y = base_y - ph * 0.11
            for fx in (-0.30, 0.30):
                round_box(draw, cx + fx * pw - 16, feet_y, cx + fx * pw + 16, base_y + 2, lw(2), dark)
            soil_y = top + ph * 0.17
            soil_w = pw * 0.84
        else:
            radius = lw(16 if is_nanban else 7)
            draw.polygon([P(cx - pw * 0.48, body_top), P(cx + pw * 0.48, body_top),
                          P(cx + pw * 0.48 * taper, base_y - ph * 0.13), P(cx - pw * 0.48 * taper, base_y - ph * 0.13)], fill=main)
            draw.polygon([P(cx + pw * 0.12, body_top), P(cx + pw * 0.48, body_top),
                          P(cx + pw * 0.48 * taper, base_y - ph * 0.13), P(cx + pw * 0.12, base_y - ph * 0.13)], fill=(*dark, 100))
            draw.polygon([P(cx - pw * 0.44, body_top + 10), P(cx - pw * 0.33, body_top + 10),
                          P(cx - pw * 0.30, base_y - ph * 0.15), P(cx - pw * 0.39, base_y - ph * 0.15)], fill=(*light, 65))
            for fx in (-0.34, 0.34):
                round_box(draw, cx + fx * pw - 15, base_y - ph * 0.14, cx + fx * pw + 15, base_y, lw(3), dark)
            round_box(draw, cx - pw * 0.52, top + ph * 0.06, cx + pw * 0.52, top + ph * 0.27, radius, rim)
            round_box(draw, cx - pw * 0.49, top + ph * 0.08, cx + pw * 0.49, top + ph * 0.20, radius, mix(rim, (255, 255, 255), 0.15))
            round_box(draw, cx - pw * 0.44, top + ph * 0.10, cx + pw * 0.44, top + ph * 0.25, lw(5), soil)
            draw.ellipse(box(cx - pw * 0.41, top + ph * 0.115, cx + pw * 0.41, top + ph * 0.21), fill=soil_dark)
            soil_y = top + ph * 0.16
            soil_w = pw * 0.82
    else:  # tall (cascada)
        body_top = top + ph * 0.09
        draw.polygon([P(cx - pw * 0.42, body_top), P(cx + pw * 0.42, body_top),
                      P(cx + pw * 0.32, base_y - ph * 0.04), P(cx - pw * 0.32, base_y - ph * 0.04)], fill=main)
        draw.ellipse(box(cx - pw * 0.32, base_y - ph * 0.10, cx + pw * 0.32, base_y + ph * 0.01), fill=dark)
        draw.polygon([P(cx + pw * 0.11, body_top + 8), P(cx + pw * 0.41, body_top + 8),
                      P(cx + pw * 0.32, base_y - ph * 0.04), P(cx + pw * 0.11, base_y - ph * 0.02)], fill=(*dark, 95))
        draw.polygon([P(cx - pw * 0.34, body_top + 18), P(cx - pw * 0.24, body_top + 18),
                      P(cx - pw * 0.20, base_y - ph * 0.12), P(cx - pw * 0.27, base_y - ph * 0.12)], fill=(*light, 60))
        round_box(draw, cx - pw * 0.46, top, cx + pw * 0.46, top + ph * 0.17, lw(8), rim)
        draw.rectangle(box(cx - pw * 0.42, top + ph * 0.02, cx + pw * 0.42, top + ph * 0.05), fill=mix(rim, (255, 255, 255), 0.25))
        draw.ellipse(box(cx - pw * 0.41, top + ph * 0.03, cx + pw * 0.41, top + ph * 0.15), fill=soil)
        draw.ellipse(box(cx - pw * 0.38, top + ph * 0.055, cx + pw * 0.38, top + ph * 0.125), fill=soil_dark)
        soil_y = top + ph * 0.085
        soil_w = pw * 0.76

    # musgo y gravilla en la superficie
    for _ in range(rng.randint(4, 8)):
        mx = cx + rng.uniform(-soil_w * 0.38, soil_w * 0.38)
        my = soil_y + rng.uniform(4, 12)
        mr = rng.uniform(6, 13)
        draw.ellipse(box(mx - mr, my - mr * 0.45, mx + mr, my + mr * 0.45), fill=(*rng.choice(moss), 190))
    for _ in range(3):
        mx = cx + rng.uniform(-soil_w * 0.3, soil_w * 0.3)
        draw.ellipse(box(mx - 2.5, soil_y - 2, mx + 2.5, soil_y + 2.5), fill=(*rgb("#B7AC9A"), 180))

    return {"soil_y": soil_y, "top": top, "width": pw, "cx": cx, "height": ph, "shape": shape}


# ---------------------------------------------------------------------------
# Troncos y ramas
# ---------------------------------------------------------------------------

WOODS = {
    "brown": ("#6A5340", "#8B7258", "#49382A"),
    "dark": ("#4E3A2C", "#6E5441", "#36271C"),
    "gray": ("#6E6358", "#908478", "#524940"),
    "olive": ("#7A6A58", "#9F8D78", "#5C4E40"),
    "pine": ("#5C4030", "#7E5C46", "#3F2B20"),
    "birch": ("#D9D2C5", "#F0EBE1", "#B5AC9D"),
    "red": ("#6B4636", "#8C6450", "#4A2E22"),
}
DEADWOOD = ("#B7AB98", "#D6CDBD", "#8D8171")


def width_profile(w0: float, w1: float, flare: float = 0.0, n: int = 48):
    out = []
    for i in range(n):
        t = i / (n - 1)
        base = w0 + (w1 - w0) * (t ** 0.82)
        out.append(base + flare * ((1 - t) ** 4.5) * w0)
    return out


def draw_limb(draw: ImageDraw.ImageDraw, pts, w0: float, w1: float, wood: tuple, rng: random.Random,
              flare: float = 0.0, bark: bool = True, birch: bool = False, highlight: bool = True):
    base_hex, hi_hex, dark_hex = wood
    base = rgb(base_hex) if isinstance(base_hex, str) else tuple(base_hex)
    hi = rgb(hi_hex) if isinstance(hi_hex, str) else tuple(hi_hex)
    dark = rgb(dark_hex) if isinstance(dark_hex, str) else tuple(dark_hex)
    widths = width_profile(w0, w1, flare, len(pts))
    poly = taper_polygon(pts, widths)
    draw.polygon(poly, fill=base)
    if highlight:
        hi_path = offset_path(pts, widths, -0.24)
        hi_poly = taper_polygon(hi_path, [w * 0.26 for w in widths])
        draw.polygon(hi_poly, fill=(*hi, 120))
        sh_path = offset_path(pts, widths, 0.24)
        sh_poly = taper_polygon(sh_path, [w * 0.36 for w in widths])
        draw.polygon(sh_poly, fill=(*dark, 105))
    if bark:
        n = len(pts)
        if birch:
            for _ in range(max(3, int(w0 * 0.25))):
                i = rng.randint(2, max(2, n - 6))
                x, y = pts[i]
                w = widths[i]
                a = rng.uniform(-0.25, 0.25)
                half = w * rng.uniform(0.18, 0.38)
                draw.line([P(x - half, y + a * 6), P(x + half, y - a * 6)],
                          fill=(*rgb("#4C453D"), 150), width=lw(rng.uniform(1.6, 3.0)))
        else:
            for _ in range(max(4, n // 5)):
                i = rng.randint(1, n - 3)
                x, y = pts[i]
                dx = pts[i + 1][0] - pts[i - 1][0]
                dy = pts[i + 1][1] - pts[i - 1][1]
                d = math.hypot(dx, dy) or 1
                nx, ny = -dy / d, dx / d
                tx, ty = dx / d, dy / d
                w = widths[i] * rng.uniform(-0.28, 0.28)
                length = rng.uniform(7, 15) * (0.7 + min(1.3, w0 / 60))
                sx, sy = x + nx * w, y + ny * w
                draw.line([P(sx, sy), P(sx + tx * length * rng.uniform(0.6, 1), sy + ty * length)],
                          fill=(*dark, 85) if rng.random() < 0.6 else (*hi, 70), width=lw(rng.uniform(1.2, 2.2)))
    return widths


# ---------------------------------------------------------------------------
# Follaje
# ---------------------------------------------------------------------------

FLOWER_COLORS = {
    "white": (rgb("#FFFDF4"), rgb("#E9E1CC"), rgb("#F0C24B")),
    "pink": (rgb("#F4A6C0"), rgb("#D97B9C"), rgb("#F8D66B")),
    "lilac": (rgb("#B9A5DA"), rgb("#9078B8"), rgb("#E7DCF5")),
    "red": (rgb("#D24A35"), rgb("#A33222"), rgb("#F1B24A")),
}


def draw_pad_base(draw, cx, cy, rx, ry, palette, rng):
    base = palette[0]
    draw.ellipse(box(cx - rx * 0.94, cy - ry * 0.90, cx + rx * 0.94, cy + ry * 0.90), fill=base)
    for _ in range(12):
        a = rng.uniform(0, TAU)
        x = cx + math.cos(a) * rx * rng.uniform(0.55, 0.85)
        y = cy + math.sin(a) * ry * rng.uniform(0.55, 0.85)
        r = rng.uniform(0.18, 0.30) * min(rx, ry)
        draw.ellipse(box(x - r, y - r * 0.82, x + r, y + r * 0.82), fill=base)


def pad_positions(cx, cy, rx, ry, rng, count):
    out = []
    for _ in range(count):
        ang = rng.uniform(0, TAU)
        rad = math.sqrt(rng.random()) * 0.93
        dx, dy = math.cos(ang) * rx * rad, math.sin(ang) * ry * rad
        light = max(0.0, min(1.0, 0.5 - 0.36 * dx / rx - 0.46 * dy / ry + rng.uniform(-0.16, 0.16)))
        out.append((dx, dy, light, rng.uniform(0, TAU)))
    out.sort(key=lambda item: item[2])
    return out


def pick_color(palette, light):
    idx = int(round(1.0 + light * 2.7))
    idx = max(1, min(len(palette) - 1, idx))
    return palette[idx]


def draw_broadleaf(draw, cx, cy, rx, ry, palette, rng, opts):
    leaf_len = opts.get("leaf_len", 11.0)
    leaf_ratio = opts.get("leaf_ratio", 0.52)
    variegated = opts.get("variegated", False)
    density = opts.get("density", 1.0)
    area = rx * ry
    count = int(area / max(24.0, (leaf_len * leaf_len) * 0.24) * density)
    count = max(55, min(520, count))
    draw_pad_base(draw, cx, cy, rx, ry, palette, rng)
    for dx, dy, light, ang in pad_positions(cx, cy, rx, ry, rng, count):
        x, y = cx + dx, cy + dy
        ll = leaf_len * rng.uniform(0.78, 1.2)
        lwid = ll * leaf_ratio * rng.uniform(0.85, 1.15)
        col = pick_color(palette, light)
        if variegated and rng.random() < 0.78:
            draw.polygon(leaf_points(x, y, ll * 1.12, lwid * 1.25, ang), fill=palette[-1])
            draw.polygon(leaf_points(x, y, ll * 0.78, lwid * 0.62, ang), fill=col)
        else:
            draw.polygon(leaf_points(x, y, ll, lwid, ang), fill=col)
            if light > 0.72 and rng.random() < 0.35:
                draw.polygon(leaf_points(x - 0.8, y - 1.2, ll * 0.42, lwid * 0.25, ang), fill=(*palette[-1], 150))


def draw_maple(draw, cx, cy, rx, ry, palette, rng, opts):
    size = opts.get("leaf_size", 25.0)
    area = rx * ry
    count = max(42, min(240, int(area / (size * size * 0.19))))
    draw_pad_base(draw, cx, cy, rx, ry, palette, rng)
    for dx, dy, light, ang in pad_positions(cx, cy, rx, ry, rng, count):
        x, y = cx + dx, cy + dy
        s = size * rng.uniform(0.72, 1.15)
        col = pick_color(palette, light)
        poly = maple_points(x, y, s, ang)
        draw.polygon(poly, fill=col)
        if rng.random() < 0.25:
            vein = shade(col, 0.78)
            for k in range(3):
                a = -math.pi / 2 + (k - 1) * 0.75 + ang
                draw.line([P(x, y), P(x + math.cos(a) * s * 0.33, y + math.sin(a) * s * 0.33)],
                          fill=(*vein, 150), width=lw(1.1))


def draw_needle(draw, cx, cy, rx, ry, palette, rng, opts):
    nlen = opts.get("needle_len", 17.0)
    area = rx * ry
    count = max(46, min(300, int(area / 190)))
    draw_pad_base(draw, cx, cy, rx, ry, palette, rng)
    for dx, dy, light, _ in pad_positions(cx, cy, rx, ry, rng, count):
        x, y = cx + dx * 1.02, cy + dy * 1.0
        col = pick_color(palette, light)
        base_ang = -math.pi / 2 + rng.uniform(-0.75, 0.75)
        n = rng.randint(6, 10)
        L = nlen * rng.uniform(0.72, 1.15) * (0.85 + 0.3 * ry / 70)
        for j in range(n):
            a = base_ang + (j - (n - 1) / 2) * 0.19 + rng.uniform(-0.05, 0.05)
            ex = x + math.cos(a) * L
            ey = y + math.sin(a) * L
            c = col if j % 3 else mix(col, palette[-1], 0.35)
            draw.line([P(x, y), P(ex, ey)], fill=c, width=lw(rng.uniform(1.4, 2.1)))
    # toques de luz
    for _ in range(max(8, count // 12)):
        ang = rng.uniform(0, TAU)
        rad = math.sqrt(rng.random()) * 0.7
        x, y = cx + math.cos(ang) * rx * rad * 0.8, cy + math.sin(ang) * ry * rad * 0.8
        col = palette[-1]
        for j in range(4):
            a = -2.2 + j * 0.32
            draw.line([P(x, y), P(x + math.cos(a) * nlen * 0.62, y + math.sin(a) * nlen * 0.62)],
                      fill=(*col, 190), width=lw(1.6))


def draw_olive(draw, cx, cy, rx, ry, palette, rng, opts):
    leaf_len = opts.get("leaf_len", 17.0)
    area = rx * ry
    count = max(70, min(460, int(area / 26)))
    draw_pad_base(draw, cx, cy, rx, ry, palette, rng)
    for dx, dy, light, ang in pad_positions(cx, cy, rx, ry, rng, count):
        x, y = cx + dx, cy + dy
        ll = leaf_len * rng.uniform(0.75, 1.15)
        col = pick_color(palette, light)
        draw.polygon(leaf_points(x, y, ll, ll * 0.2, ang), fill=col)
        if light > 0.62 and rng.random() < 0.3:
            draw.line([P(x - math.cos(ang) * ll * 0.3, y - math.sin(ang) * ll * 0.3),
                       P(x + math.cos(ang) * ll * 0.3, y + math.sin(ang) * ll * 0.3)],
                      fill=(*palette[-1], 140), width=lw(1.0))


def draw_jade(draw, cx, cy, rx, ry, palette, rng, opts):
    leaf_len = opts.get("leaf_len", 23.0)
    area = rx * ry
    count = max(42, min(220, int(area / 110)))
    draw_pad_base(draw, cx, cy, rx, ry, palette, rng)
    for dx, dy, light, ang in pad_positions(cx, cy, rx, ry, rng, count):
        x, y = cx + dx, cy + dy
        ll = leaf_len * rng.uniform(0.72, 1.12)
        col = pick_color(palette, light)
        pts = leaf_points(x, y, ll, ll * 0.56, ang)
        draw.polygon(pts, fill=col)
        if rng.random() < 0.42:
            rim = rgb("#B9654A")
            draw.line(pts[:5], fill=(*rim, 120), width=lw(1.2))
        if light > 0.7:
            draw.polygon(leaf_points(x - 1.4, y - 1.8, ll * 0.34, ll * 0.16, ang), fill=(*palette[-1], 160))


def draw_blossoms(draw, cx, cy, rx, ry, rng, color_name="white", count=14, scale=1.0):
    petal, petal_dark, center = FLOWER_COLORS[color_name]
    for _ in range(count):
        ang = rng.uniform(0, TAU)
        rad = math.sqrt(rng.random()) * 0.82
        x = cx + math.cos(ang) * rx * rad
        y = cy + math.sin(ang) * ry * rad - ry * 0.08
        r = rng.uniform(3.6, 5.4) * scale
        rot = rng.uniform(0, TAU)
        for k in range(5):
            a = rot + k * TAU / 5
            px, py = x + math.cos(a) * r * 0.9, y + math.sin(a) * r * 0.9
            c = petal if k % 2 == 0 else mix(petal, petal_dark, 0.35)
            draw.ellipse(box(px - r * 0.72, py - r * 0.62, px + r * 0.72, py + r * 0.62), fill=c)
        draw.ellipse(box(x - r * 0.42, y - r * 0.42, x + r * 0.42, y + r * 0.42), fill=center)


def draw_berries(draw, cx, cy, rx, ry, rng, count=12):
    for _ in range(count):
        ang = rng.uniform(0, TAU)
        rad = math.sqrt(rng.random()) * 0.88
        x = cx + math.cos(ang) * rx * rad
        y = cy + math.sin(ang) * ry * rad + ry * 0.1
        r = rng.uniform(4.2, 6.2)
        draw.ellipse(box(x - r - 1, y - r - 1, x + r + 1, y + r + 1), fill=(*rgb("#7E1F18"), 150))
        draw.ellipse(box(x - r, y - r, x + r, y + r), fill=rgb("#C83A2E"))
        draw.ellipse(box(x - r * 0.55, y - r * 0.6, x - r * 0.05, y - r * 0.1), fill=(*rgb("#F08B76"), 200))


def draw_olives_fruit(draw, cx, cy, rx, ry, rng, count=8):
    for _ in range(count):
        ang = rng.uniform(0, TAU)
        rad = math.sqrt(rng.random()) * 0.76
        x = cx + math.cos(ang) * rx * rad
        y = cy + math.sin(ang) * ry * rad + ry * 0.18
        ll, lwid = rng.uniform(10, 14), rng.uniform(6, 8)
        draw.polygon(leaf_points(x, y, ll, lwid, rng.uniform(0, TAU)), fill=rgb("#3A3037"))
        draw.ellipse(box(x - 2.2, y - 3.0, x - 0.2, y - 1.0), fill=(*rgb("#7A6C74"), 170))


def draw_wisteria(draw, cx, cy, rx, ry, rng, count=5, scale=1.0):
    colors = [rgb("#6F52A3"), rgb("#8B6FC0"), rgb("#A98FD8"), rgb("#C7B3E8")]
    for _ in range(count):
        x = cx + rng.uniform(-rx * 0.66, rx * 0.66)
        y = cy + ry * rng.uniform(0.05, 0.55)
        length = rng.uniform(62, 118) * scale
        sway = rng.uniform(-18, 18)
        steps = int(length / 6.2)
        for i in range(steps):
            t = i / max(1, steps - 1)
            px = x + sway * t * t + math.sin(t * 5 + i) * 2.2
            py = y + length * t
            r = lerp(4.6, 2.0, t) * scale
            c = colors[min(len(colors) - 1, int(t * len(colors)))]
            draw.ellipse(box(px - r, py - r * 1.15, px + r, py + r * 1.15), fill=c)
            if i < steps * 0.55 and rng.random() < 0.45:
                draw.ellipse(box(px - r * 0.45, py - r * 0.7, px - r * 0.05, py - r * 0.3),
                             fill=(*rgb("#E4D6F6"), 170))


def draw_pad(draw, cx, cy, rx, ry, palette, rng, kind, opts):
    if kind == "maple":
        draw_maple(draw, cx, cy, rx, ry, palette, rng, opts)
    elif kind == "needle":
        draw_needle(draw, cx, cy, rx, ry, palette, rng, opts)
    elif kind == "olive":
        draw_olive(draw, cx, cy, rx, ry, palette, rng, opts)
    elif kind == "jade":
        draw_jade(draw, cx, cy, rx, ry, palette, rng, opts)
    else:
        draw_broadleaf(draw, cx, cy, rx, ry, palette, rng, opts)
    if opts.get("flowers"):
        draw_blossoms(draw, cx, cy, rx, ry, rng, opts.get("flower_color", "white"),
                      int(opts.get("flower_count", max(8, int(rx * ry / 900)))), opts.get("flower_scale", 1.0))
    if opts.get("berries"):
        draw_berries(draw, cx, cy, rx, ry, rng, int(opts.get("berry_count", max(6, int(rx * ry / 1100)))))
    if opts.get("olives"):
        draw_olives_fruit(draw, cx, cy, rx, ry, rng, int(opts.get("olive_count", 8)))
    if opts.get("wisteria"):
        draw_wisteria(draw, cx, cy, rx, ry, rng, int(opts.get("wisteria_count", 5)), opts.get("wisteria_scale", 1.0))


# ---------------------------------------------------------------------------
# Estructura del árbol
# ---------------------------------------------------------------------------

def wobble(pts, amp, cycles=1.6, phase=0.0):
    if not amp:
        return pts
    n = len(pts) - 1
    out = []
    for i, (x, y) in enumerate(pts):
        t = i / n
        out.append((x + math.sin(t * math.pi * 2 * cycles + phase) * amp * (t ** 0.8) * (1 - 0.1 * t), y))
    return out


def draw_roots(draw, base_x, soil_y, w0, wood):
    base, dark = rgb(wood[0]), rgb(wood[2])
    for side in (-1, 1):
        pts = [(base_x + side * 2, soil_y - 4), (base_x + side * w0 * 0.34, soil_y + 4),
               (base_x + side * w0 * 0.58, soil_y + 11)]
        widths = [w0 * 0.42, w0 * 0.26, 6]
        draw.polygon(taper_polygon(pts, widths), fill=base)
        draw.line([P(pts[1][0], pts[1][1] + 3), P(pts[2][0], pts[2][1] + 3)], fill=(*dark, 130), width=lw(2))


def draw_aerial_roots(draw, pts, soil_y, rng, wood):
    base = rgb(wood[0])
    hi = rgb(wood[1])
    dark = rgb(wood[2])
    col = mix(base, hi, 0.55)
    for t in (0.22, 0.32, 0.44):
        start = path_point(pts, t)
        for side in (-1, 1):
            if rng.random() < 0.25:
                continue
            x0 = start[0] + side * rng.uniform(8, 16)
            sway = rng.uniform(56, 96) * side
            end = (x0 + sway * 0.72, soil_y + 6)
            curve = cubic((start[0], start[1]),
                          (x0 + sway * 0.42, start[1] + (soil_y - start[1]) * 0.40),
                          (end[0] - sway * 0.22, start[1] + (soil_y - start[1]) * 0.74), end, n=18)
            widths = [lerp(5.6, 2.6, i / 17) for i in range(18)]
            draw.polygon(taper_polygon(curve, widths), fill=col)
            edge = offset_path(curve, widths, 0.42)
            draw.line([P(x, y) for x, y in edge], fill=(*dark, 135), width=lw(1.5))


def draw_deadwood(draw, pts, widths, rng):
    base, hi, dark = rgb(DEADWOOD[0]), rgb(DEADWOOD[1]), rgb(DEADWOOD[2])
    n = int(len(pts) * 0.62)
    sub = pts[:n]
    sw = [w * 0.26 for w in widths[:n]]
    strip = offset_path(sub, sw, -0.14)
    draw.polygon(taper_polygon(strip, sw), fill=(*base, 225))
    strip_hi = offset_path(sub, [w * 0.4 for w in sw], -0.55)
    draw.polygon(taper_polygon(strip_hi, [w * 0.35 for w in sw]), fill=(*hi, 130))
    for i in range(3, n - 2, max(3, n // 7)):
        x, y = strip[i]
        draw.line([P(x - 4, y), P(x + 3, y + 5)], fill=(*dark, 140), width=lw(1.2))


def draw_jin(draw, start, direction, length):
    base, hi, dark = rgb(DEADWOOD[0]), rgb(DEADWOOD[1]), rgb(DEADWOOD[2])
    dx = direction
    pts = cubic(start, (start[0] + dx * length * 0.35, start[1] - length * 0.35),
                (start[0] + dx * length * 0.9, start[1] - length * 0.55),
                (start[0] + dx * length * 1.15, start[1] - length * 0.86), n=20)
    widths = [lerp(8.5, 1.2, i / 19) for i in range(20)]
    draw.polygon(taper_polygon(pts, widths), fill=base)
    draw.polygon(taper_polygon(offset_path(pts, widths, -0.2), [w * 0.35 for w in widths]), fill=(*hi, 160))
    draw.line([P(pts[4][0] + 3, pts[4][1]), P(pts[9][0] + 2, pts[4][1] + 5)], fill=(*dark, 130), width=lw(1.2))


def pad_bounds(pad, pad_x, pad_y, lo_x=64, hi_x=185, lo_y=40, hi_y=105):
    pad["rx"] = max(lo_x, min(hi_x, pad["rx"] * pad_x))
    pad["ry"] = max(lo_y, min(hi_y, pad["ry"] * pad_y))


def expand_pads(pads, rng, flat=False):
    """Añade lóbulos satélite alrededor de cada masa de follaje para romper la silueta circular."""
    out = []
    for pad in pads:
        rx, ry = pad["rx"], pad["ry"]
        n = 3
        for i in range(n):
            ang = rng.uniform(0, TAU)
            if flat:
                ox = math.cos(ang) * rx * rng.uniform(0.52, 0.74)
                oy = math.sin(ang) * ry * rng.uniform(0.05, 0.35)
                sat_rx = rx * rng.uniform(0.40, 0.56)
                sat_ry = max(26.0, ry * rng.uniform(0.50, 0.68))
            else:
                ox = math.cos(ang) * rx * rng.uniform(0.46, 0.68)
                oy = math.sin(ang) * ry * rng.uniform(0.28, 0.52)
                sat_rx = rx * rng.uniform(0.42, 0.60)
                sat_ry = max(28.0, ry * rng.uniform(0.52, 0.72))
            out.append({"cx": pad["cx"] + ox, "cy": pad["cy"] + oy,
                        "rx": sat_rx, "ry": sat_ry})
        out.append(pad)
    return out


def draw_upright(img, draw, soil_y, cx, spec, rng, palette, opts):
    Hh = spec["height"]
    style = spec["style"]
    w0 = spec.get("base_width", 56)
    w1 = spec.get("top_width", 9)
    wood = WOODS[spec.get("wood", "brown")]
    base = (cx + spec.get("offset_x", 0), soil_y + 6)
    top_x = base[0] + spec.get("lean", 14)
    sway = spec.get("sway", 26)
    top_y = base[1] - Hh
    pts = cubic(base, (base[0] - sway, base[1] - Hh * 0.36),
                (top_x + sway * 0.75, base[1] - Hh * 0.68), (top_x, top_y), n=52)
    pts = wobble(pts, spec.get("gnarl", 0), cycles=1.35, phase=spec.get("phase", 0.4))
    draw_roots(draw, base[0], soil_y, w0, wood)
    widths = draw_limb(draw, pts, w0, w1, wood, rng, flare=spec.get("flare", 0.34),
                       birch=(spec.get("wood") == "birch"))
    if opts.get("aerial_roots"):
        draw_aerial_roots(draw, pts, soil_y, rng, wood)
    if opts.get("deadwood"):
        draw_deadwood(draw, pts, widths, rng)
        draw_jin(draw, path_point(pts, 0.72), -1 if spec.get("lean", 14) >= 0 else 1, Hh * 0.24)

    if style == "shohin":
        plan = spec.get("branch_plan", [(-1, 0.44, 0.44), (1, 0.56, 0.44), (-1, 0.70, 0.32), (1, 0.82, 0.26)])
    elif style == "broom":
        plan = spec.get("branch_plan", [(-1, 0.56, 0.34), (1, 0.66, 0.34), (-1, 0.76, 0.30), (1, 0.86, 0.24)])
    else:
        plan = spec.get("branch_plan", [(-1, 0.40, 0.44), (1, 0.52, 0.46), (-1, 0.65, 0.36), (1, 0.77, 0.30)])

    flat = opts.get("flat_pads", False)
    pads = []
    for side, t, frac in plan:
        start = path_point(pts, t)
        wt = widths[min(len(widths) - 1, int(t * (len(widths) - 1)))]
        length = Hh * frac
        end = (start[0] + side * length, start[1] - Hh * opts.get("branch_rise", 0.05) + rng.uniform(-0.025, 0.025) * Hh)
        end = (max(120, min(1080, end[0])), end[1])
        bpts = cubic(start, (start[0] + side * length * 0.32, start[1] - length * 0.05),
                     (end[0] - side * length * 0.18, end[1] + length * 0.16), end, n=26)
        draw_limb(draw, bpts, max(7.0, wt * 0.58), 3.4, wood, rng, bark=False, highlight=False)
        pad = {"cx": end[0] + side * length * 0.06, "cy": end[1] - Hh * 0.02,
               "rx": length * opts.get("pad_x", 0.80), "ry": length * opts.get("pad_y", 0.46),
               "extra": {}}
        if flat:
            pad["rx"] *= 1.14
            pad["ry"] *= 0.62
            pad["cy"] -= Hh * 0.01
        pad_bounds(pad, 1.0, 1.0)
        pads.append(pad)

    # ramita secundaria para dar densidad en la parte media-alta
    if style in ("upright", "broom") and spec.get("sub_branch", True):
        t = 0.71 if style == "upright" else 0.80
        start = path_point(pts, t)
        wt = widths[min(len(widths) - 1, int(t * (len(widths) - 1)))]
        side = 1 if plan[0][0] < 0 else -1
        length = Hh * 0.19
        end = (start[0] + side * length, start[1] - Hh * 0.045)
        bpts = cubic(start, (start[0] + side * length * 0.4, start[1] - 4),
                     (end[0] - side * length * 0.2, end[1] + 8), end, n=18)
        draw_limb(draw, bpts, max(5.0, wt * 0.44), 2.6, wood, rng, bark=False, highlight=False)
        pad = {"cx": end[0] + side * 6, "cy": end[1] - 4, "rx": length * 0.9, "ry": length * 0.58,
               "extra": {}}
        pad_bounds(pad, 1.0, 1.0, lo_x=48, hi_x=130, lo_y=34, hi_y=78)
        pads.append(pad)

    apex_rx = Hh * opts.get("apex_rx", 0.43)
    apex_ry = Hh * opts.get("apex_ry", 0.24)
    if flat:
        apex_rx *= 1.12
        apex_ry *= 0.70
    pad_top = {"cx": pts[-1][0] + spec.get("apex_dx", 0), "cy": pts[-1][1] - apex_ry * 0.12,
               "rx": apex_rx, "ry": apex_ry, "extra": {}}
    pad_bounds(pad_top, 1.0, 1.0, lo_x=48, hi_x=190, lo_y=30, hi_y=108)
    pads.append(pad_top)

    for pad in expand_pads(pads, rng, flat):
        draw_pad(draw, pad["cx"], pad["cy"], pad["rx"], pad["ry"], palette, rng, opts.get("kind", "broadleaf"), opts)


def draw_windswept(img, draw, soil_y, cx, spec, rng, palette, opts):
    Hh = spec["height"]
    w0 = spec.get("base_width", 48)
    wood = WOODS[spec.get("wood", "brown")]
    direction = spec.get("wind_dir", 1)
    base = (cx - direction * 95 + spec.get("offset_x", 0), soil_y + 6)
    top = (base[0] + direction * spec.get("lean", 195), base[1] - Hh)
    pts = cubic(base, (base[0] - direction * 6, base[1] - Hh * 0.36),
                (top[0] - direction * 30, base[1] - Hh * 0.64), top, n=52)
    pts = wobble(pts, spec.get("gnarl", 10), cycles=1.2, phase=1.1)
    draw_roots(draw, base[0], soil_y, w0, wood)
    widths = draw_limb(draw, pts, w0, 8, wood, rng, flare=0.34)
    if opts.get("deadwood"):
        draw_deadwood(draw, pts, widths, rng)
    pads = []
    plan = spec.get("branch_plan", [(0.36, 118, -16), (0.52, 150, -12), (0.68, 128, 2), (0.82, 96, -12)])
    for t, length, dy in plan:
        start = path_point(pts, t)
        wt = widths[min(len(widths) - 1, int(t * (len(widths) - 1)))]
        end = (start[0] + direction * length, start[1] + dy)
        bpts = cubic(start, (start[0] + direction * length * 0.3, start[1] + dy * 0.2),
                     (end[0] - direction * length * 0.15, end[1] - 8), end, n=22)
        draw_limb(draw, bpts, max(6.0, wt * 0.54), 3.2, wood, rng, bark=False, highlight=False)
        pads.append({"cx": end[0] + direction * length * 0.15, "cy": end[1] - 4,
                     "rx": length * 0.92, "ry": length * 0.40})
    pad_bounds(pads[-1], 1.0, 1.0, lo_x=50, hi_x=170, lo_y=34, hi_y=85)
    apex = {"cx": pts[-1][0] + direction * Hh * 0.17, "cy": pts[-1][1] - Hh * 0.015,
            "rx": Hh * 0.40, "ry": Hh * 0.20}
    pad_bounds(apex, 1.0, 1.0, lo_x=55, hi_x=175, lo_y=32, hi_y=88)
    pads.append(apex)
    for pad in expand_pads(pads, rng, flat=True):
        draw_pad(draw, pad["cx"], pad["cy"], pad["rx"], pad["ry"], palette, rng, opts.get("kind", "broadleaf"), opts)


def draw_literati(img, draw, soil_y, cx, spec, rng, palette, opts):
    Hh = spec["height"]
    w0 = spec.get("base_width", 38)
    wood = WOODS[spec.get("wood", "brown")]
    base = (cx + spec.get("offset_x", 0), soil_y + 6)
    top = (base[0] + spec.get("lean", 40), base[1] - Hh)
    sway = spec.get("sway", 72)
    pts = cubic(base, (base[0] - sway, base[1] - Hh * 0.32),
                (top[0] + sway * 0.9, base[1] - Hh * 0.66), top, n=60)
    pts = wobble(pts, spec.get("gnarl", 6), cycles=1.5, phase=0.7)
    draw_roots(draw, base[0], soil_y, w0, wood)
    widths = draw_limb(draw, pts, w0, 5.5, wood, rng, flare=0.4)
    if opts.get("deadwood"):
        draw_deadwood(draw, pts, widths, rng)
    draw_jin(draw, path_point(pts, 0.82), -1 if top[0] > base[0] else 1, Hh * 0.16)
    pads = []
    # una rama baja pequeña, otra media y el remate
    branches = [(-1 if top[0] > base[0] else 1, 0.46, 0.22), (1 if top[0] > base[0] else -1, 0.68, 0.16)]
    for side, t, frac in branches:
        start = path_point(pts, t)
        length = Hh * frac
        end = (start[0] + side * length, start[1] - Hh * 0.03)
        wt = widths[min(len(widths) - 1, int(t * (len(widths) - 1)))]
        bpts = cubic(start, (start[0] + side * length * 0.35, start[1] - 4),
                     (end[0] - side * length * 0.2, end[1] + 6), end, n=18)
        draw_limb(draw, bpts, max(5.0, wt * 0.48), 2.8, wood, rng, bark=False, highlight=False)
        pad = {"cx": end[0] + side * 4, "cy": end[1] - 4, "rx": length * 1.25, "ry": length * 0.62}
        pad_bounds(pad, 1.0, 1.0, lo_x=52, hi_x=120, lo_y=34, hi_y=72)
        pads.append(pad)
    apex = {"cx": pts[-1][0] + spec.get("apex_dx", 10), "cy": pts[-1][1] - 4,
            "rx": Hh * 0.24, "ry": Hh * 0.135}
    pad_bounds(apex, 1.0, 1.0, lo_x=54, hi_x=130, lo_y=34, hi_y=78)
    pads.append(apex)
    for pad in expand_pads(pads, rng, flat=False):
        draw_pad(draw, pad["cx"], pad["cy"], pad["rx"], pad["ry"], palette, rng, opts.get("kind", "broadleaf"), opts)


def draw_cascade(img, draw, soil_y, cx, spec, rng, palette, opts):
    pot_cx = cx
    base = (pot_cx + spec.get("base_dx", 8), soil_y + 6)
    full = spec["style"] == "cascade"
    apex = (base[0] + spec.get("arc_x", 178), soil_y - spec.get("arc_up", 158))
    end_y = soil_y + (spec.get("drop", 104) if full else spec.get("drop", 16))
    end = (base[0] + spec.get("reach", 338 if full else 296), end_y)
    seg1 = cubic(base, (base[0] - 22, soil_y - 62), (apex[0] - 118, apex[1] - 4), apex, n=34)
    seg2 = cubic(apex, (apex[0] + 106, apex[1] - 4), (end[0] + 4, apex[1] + 48), end, n=38)
    pts = seg1[:-1] + seg2
    wood = WOODS[spec.get("wood", "brown")]
    w0 = spec.get("base_width", 50)
    draw_roots(draw, base[0], soil_y, w0, wood)
    widths = draw_limb(draw, pts, w0, 7.5, wood, rng, flare=0.32)
    if opts.get("deadwood"):
        draw_deadwood(draw, pts, widths, rng)
        draw_jin(draw, apex, 1, 58)
    # puntos de ramas y pads a lo largo de la caída
    pad_plan = spec.get("pad_plan", [
        (0.24, 86, -46, 108, 66),
        (0.45, 68, 6, 116, 72),
        (0.64, 58, 16, 106, 68),
        (0.82, 34, 30, 88, 60),
        (0.97, 18, 46, 72, 52),
    ])
    for t, ox, oy, prx, pry in pad_plan:
        anchor = path_point(pts, t)
        target = (anchor[0] + ox, anchor[1] + oy)
        wt = widths[min(len(widths) - 1, int(t * (len(widths) - 1)))]
        twig_start = anchor
        twig = cubic(twig_start, (anchor[0] + ox * 0.4, anchor[1] + oy * 0.2),
                     (target[0] - ox * 0.2, target[1] - 8), target, n=16)
        draw_limb(draw, twig, max(4.6, wt * 0.42), 2.4, wood, rng, bark=False, highlight=False)
        pad = {"cx": target[0] + ox * 0.16, "cy": target[1] - 4, "rx": prx / 2 + 38, "ry": pry / 2 + 20}
        pad_bounds(pad, 1.0, 1.0, lo_x=52, hi_x=125, lo_y=38, hi_y=84)
        draw_pad(draw, pad["cx"], pad["cy"], pad["rx"], pad["ry"], palette, rng, opts.get("kind", "broadleaf"), opts)


def draw_forest(img, draw, soil_y, cx, spec, rng, palette, opts):
    max_h = spec.get("height", 335)
    wood = WOODS[spec.get("wood", "brown")]
    pw = spec.get("moss_width", 520)
    # montículo de musgo
    moss_cols = [rgb("#4F6B34"), rgb("#6A8A45"), rgb("#87A75A"), rgb("#A3BF74")]
    draw.ellipse(box(cx - pw * 0.5, soil_y - 34, cx + pw * 0.5, soil_y + 34), fill=moss_cols[0])
    for _ in range(36):
        ang = rng.uniform(0, TAU)
        rx, ry = pw * 0.47, 28
        x = cx + math.cos(ang) * rx * math.sqrt(rng.random()) * 0.96
        y = soil_y + math.sin(ang) * ry * math.sqrt(rng.random()) * 0.9
        r = rng.uniform(9, 18)
        draw.ellipse(box(x - r, y - r * 0.52, x + r, y + r * 0.52), fill=(*rng.choice(moss_cols[1:]), 200))
    # piedritas
    for _ in range(rng.randint(2, 4)):
        rx0 = cx + rng.uniform(-pw * 0.38, pw * 0.38)
        ry0 = soil_y + rng.uniform(2, 14)
        rw = rng.uniform(14, 26)
        rh = rw * rng.uniform(0.5, 0.72)
        draw.ellipse(box(rx0 - rw / 2, ry0 - rh / 2, rx0 + rw / 2, ry0 + rh / 2), fill=rgb("#8D8A82"))
        draw.ellipse(box(rx0 - rw * 0.28, ry0 - rh * 0.32, rx0 + rw * 0.05, ry0 - rh * 0.05),
                     fill=(*rgb("#B9B5AA"), 190))

    back_palette = [shade(c, 0.80) for c in palette]
    rows = spec.get("rows")
    if rows is None:
        rows = [
            ("back", [-140, 10, 150], [0.66, 0.78, 0.70]),
            ("front", [-225, -65, 85, 225], [0.78, 0.96, 0.88, 0.72]),
        ]
    kind = opts.get("kind", "broadleaf")
    for row_name, offsets, heights in rows:
        for ox, hf in zip(offsets, heights):
            is_back = row_name == "back"
            jx = rng.uniform(-14, 14)
            bx = cx + ox + jx
            by = soil_y - 16 + rng.uniform(-4, 4) if is_back else soil_y + 2 + rng.uniform(-3, 3)
            hh = max_h * hf * rng.uniform(0.94, 1.04)
            lean = rng.uniform(-18, 18) + spec.get("lean_bias", 0) * (1 if ox > 0 else -1)
            top = (bx + lean, by - hh)
            pts = cubic((bx, by), (bx - lean * 0.4, by - hh * 0.35),
                        (top[0] + lean * 0.5, by - hh * 0.66), top, n=34)
            w0 = (20 if is_back else 26) * rng.uniform(0.9, 1.12) * spec.get("trunk_scale", 1.0)
            wp = wood
            if is_back:
                wp = (shade(rgb(wood[0]), 0.78), shade(rgb(wood[1]), 0.8), shade(rgb(wood[2]), 0.75))
            widths = draw_limb(draw, pts, w0, 5.5, wp, rng, flare=0.26,
                               birch=(spec.get("wood") == "birch"))
            pal_use = back_palette if is_back else palette
            pads = []
            # ramas laterales cortas
            if hh > max_h * 0.7:
                for side, t, frac in [(-1 if ox % 2 == 0 else 1, 0.58, 0.24),
                                      (1 if ox % 2 == 0 else -1, 0.74, 0.17)]:
                    start = path_point(pts, t)
                    length = hh * frac
                    end = (start[0] + side * length, start[1] - hh * 0.03)
                    wt = widths[min(len(widths) - 1, int(t * (len(widths) - 1)))]
                    bpts = cubic(start, (start[0] + side * length * 0.35, start[1] - 2),
                                 (end[0] - side * length * 0.15, end[1] + 5), end, n=14)
                    draw_limb(draw, bpts, max(4.4, wt * 0.5), 2.4, wp, rng, bark=False, highlight=False)
                    pads.append({"cx": end[0] + side * 4, "cy": end[1] - 6,
                                 "rx": length * 0.9, "ry": length * 0.56})
            apex_rx = hh * opts.get("forest_rx", 0.31)
            apex_ry = hh * opts.get("forest_ry", 0.21)
            pads.append({"cx": top[0] + lean * 0.12, "cy": top[1] - apex_ry * 0.2,
                         "rx": apex_rx, "ry": apex_ry})
            for pad in expand_pads(pads, rng, flat=False):
                pad_bounds(pad, 1.0, 1.0, lo_x=30, hi_x=118, lo_y=22, hi_y=68)
                draw_pad(draw, pad["cx"], pad["cy"], pad["rx"], pad["ry"], pal_use, rng, kind, opts)


# ---------------------------------------------------------------------------
# Paletas y catálogo de imágenes
# ---------------------------------------------------------------------------

PALETTES = {
    "glossy": pal("#173B24", "#245733", "#327545", "#4C965E", "#7DBE84"),
    "variegated": pal("#1F4A2C", "#2F683D", "#4A8A55", "#8FBF84", "#F2EAD3"),
    "deep": pal("#142E1F", "#204331", "#2F5B40", "#47805A", "#74A77E"),
    "fresh": pal("#2A4A22", "#3D6A2F", "#54883D", "#78A957", "#A5CC7E"),
    "silver_olive": pal("#2F4038", "#4B5E50", "#6E836F", "#98AC93", "#C9D6BE"),
    "blue_juniper": pal("#173D3A", "#235650", "#337269", "#508F83", "#88B8A9"),
    "pine": pal("#123324", "#1C4A33", "#2A6444", "#43825A", "#6EA37D"),
    "maple_red": pal("#6E1E16", "#9C2E1D", "#C84926", "#E47B35", "#F3B45C"),
    "maple_orange": pal("#7A2A15", "#A8401D", "#D16228", "#E68F3C", "#F6C86B"),
    "jade": pal("#2E5A3A", "#477A4D", "#659A63", "#93BE86", "#C9DDB4"),
    "flowering": pal("#1F4226", "#2F5B35", "#447A48", "#649B66", "#97C08F"),
    "wisteria": pal("#2E4F27", "#456F34", "#639146", "#8CB563", "#BCD89A"),
    "birch_fresh": pal("#34551F", "#4F7A2D", "#71A13F", "#9BC765", "#CBE49A"),
}


def mk(slug, style, palette, kind, pot, pot_shape, bg, seed, **kw):
    return slug, {"style": style, "palette": palette, "kind": kind, "pot": pot,
                  "pot_shape": pot_shape, "bg": bg, "seed": seed, **kw}


SPECS = dict([
    # Interior
    mk("ficus-retusa", "upright", "glossy", "broadleaf", "black", "round", "warm", 101,
       height=360, base_width=62, leaf_len=11, aerial_roots=True, wood="brown", gnarl=8, sway=30),
    mk("ficus-variegado", "upright", "variegated", "broadleaf", "cream", "oval", "sage", 102,
       height=346, base_width=50, leaf_len=11, variegated=True, wood="gray", sway=22, pot_w=468, pot_ph=124),
    mk("carmona", "broom", "fresh", "broadleaf", "celadon", "rect", "sage", 103,
       height=330, base_width=44, leaf_len=8.5, flowers=True, flower_color="white",
       flower_count=8, flower_scale=0.82, wood="gray", sway=20, pot_w=452, pot_ph=120),
    mk("schefflera", "upright", "glossy", "broadleaf", "charcoal", "round", "sand", 104,
       height=364, base_width=48, leaf_len=19, leaf_ratio=0.62, density=0.85, wood="gray", sway=24),
    mk("murraya", "literati", "glossy", "broadleaf", "slate", "oval", "warm", 105,
       height=404, base_width=36, leaf_len=8, flowers=True, flower_color="white",
       flower_count=7, flower_scale=0.82, wood="gray", sway=62, flare=0.45, pot_w=452, pot_ph=120),
    mk("crassula", "broom", "jade", "jade", "terracotta", "round", "blush", 106,
       height=330, base_width=58, leaf_len=23, wood="gray", sway=22, pot_w=400, pot_ph=132),
    # Exterior
    mk("olmo-chino", "upright", "deep", "broadleaf", "slate", "rect", "warm", 201,
       height=372, base_width=50, leaf_len=8.5, wood="gray", sway=30, pot_w=470, pot_ph=124,
       branch_plan=[(-1, 0.42, 0.45), (1, 0.55, 0.44), (-1, 0.68, 0.34), (1, 0.79, 0.27)]),
    mk("arce-japones", "upright", "maple_red", "maple", "slate", "round", "warm", 202,
       height=354, base_width=46, leaf_size=25, wood="red", sway=24,
       branch_plan=[(-1, 0.42, 0.46), (1, 0.54, 0.46), (-1, 0.67, 0.34), (1, 0.79, 0.26)]),
    mk("olivo", "literati", "silver_olive", "olive", "sand", "rect", "sage", 203,
       height=390, base_width=62, leaf_len=17, olives=True, olive_count=9, wood="olive",
       sway=54, gnarl=16, phase=0.6, flare=0.5, lean=30, pot_w=452, pot_ph=120),
    mk("pino-negro", "upright", "pine", "needle", "brown", "rect", "warm", 204,
       height=354, base_width=58, needle_len=17, flat_pads=True, wood="pine", sway=30,
       gnarl=10, phase=0.3, pot_w=470, pot_ph=124, apex_rx=0.38, apex_ry=0.20,
       branch_plan=[(-1, 0.36, 0.48), (1, 0.50, 0.50), (-1, 0.64, 0.38), (1, 0.77, 0.30)]),
    mk("azalea", "broom", "flowering", "broadleaf", "cream", "oval", "blush", 205,
       height=300, base_width=44, leaf_len=9, flowers=True, flower_color="pink",
       flower_count=13, flower_scale=1.1, wood="gray", sway=22, pot_w=460, pot_ph=120),
    mk("haya", "windswept", "fresh", "broadleaf", "charcoal", "round", "slate", 206,
       height=346, base_width=46, leaf_len=10, wood="gray", wind_dir=1, lean=178, pot_w=410, pot_ph=130),
    # Shohin
    mk("enebro-shohin", "shohin", "blue_juniper", "needle", "brown", "round", "warm", 301,
       height=252, base_width=56, needle_len=15, deadwood=True, flat_pads=True, wood="brown",
       gnarl=12, phase=0.5, pot_w=300, pot_ph=98, apex_rx=0.40, apex_ry=0.22,
       branch_plan=[(-1, 0.44, 0.46), (1, 0.56, 0.46), (-1, 0.70, 0.32), (1, 0.82, 0.26)]),
    mk("pino-shohin", "shohin", "pine", "needle", "slate", "nanban", "sage", 302,
       height=246, base_width=52, needle_len=14, flat_pads=True, wood="pine", gnarl=6,
       pot_w=290, pot_ph=96, apex_rx=0.38, apex_ry=0.20),
    mk("olmo-shohin", "shohin", "deep", "broadleaf", "cream", "nanban", "warm", 303,
       height=252, base_width=44, leaf_len=7.5, wood="gray", sway=18, pot_w=290, pot_ph=94),
    mk("arce-shohin", "shohin", "maple_orange", "maple", "black", "nanban", "sand", 304,
       height=244, base_width=42, leaf_size=18, wood="red", sway=18, pot_w=288, pot_ph=94,
       branch_plan=[(-1, 0.44, 0.48), (1, 0.57, 0.46), (-1, 0.71, 0.32), (1, 0.83, 0.24)]),
    mk("carmona-shohin", "shohin", "fresh", "broadleaf", "terracotta", "nanban", "sage", 305,
       height=240, base_width=42, leaf_len=7, flowers=True, flower_color="white",
       flower_count=7, flower_scale=0.72, wood="gray", pot_w=280, pot_ph=92),
    mk("olivo-shohin", "shohin", "silver_olive", "olive", "celadon", "nanban", "warm", 306,
       height=248, base_width=50, leaf_len=12, olives=True, olive_count=6, wood="olive",
       gnarl=14, phase=0.4, pot_w=288, pot_ph=94),
    # Cascada
    mk("serissa-cascada", "semicascade", "flowering", "broadleaf", "slate", "tall", "warm", 401,
       leaf_len=8, flowers=True, flower_color="white", flower_count=8, flower_scale=0.82,
       wood="gray", base_width=48),
    mk("junipero-cascada", "cascade", "blue_juniper", "needle", "brown", "tall", "sage", 402,
       needle_len=13, deadwood=True, wood="brown", base_width=50, mirror=True),
    mk("cotoneaster-cascada", "semicascade", "fresh", "broadleaf", "terracotta", "tall", "warm", 403,
       leaf_len=7.5, berries=True, berry_count=7, wood="gray", base_width=44),
    mk("glicina-cascada", "cascade", "wisteria", "broadleaf", "ink", "tall", "blush", 404,
       leaf_len=8.5, wisteria=True, wisteria_count=4, wisteria_scale=1.0, wood="gray",
       base_width=46, mirror=True),
    mk("ficus-cascada", "cascade", "glossy", "broadleaf", "cream", "tall", "warm", 405,
       leaf_len=10, wood="brown", base_width=52),
    mk("olmo-cascada", "semicascade", "deep", "broadleaf", "celadon", "tall", "sage", 406,
       leaf_len=8, wood="gray", base_width=44),
    # Bosque
    mk("bosque-zelkova", "forest", "fresh", "broadleaf", "sand", "tray", "warm", 501,
       leaf_len=8.5, height=338, wood="gray", pot_w=640, pot_ph=105),
    mk("bosque-arces", "forest", "maple_orange", "maple", "slate", "tray", "warm", 502,
       leaf_size=17, height=326, wood="red", pot_w=620, pot_ph=102, forest_rx=0.30, forest_ry=0.20),
    mk("bosque-hayas", "forest", "deep", "broadleaf", "charcoal", "tray", "sage", 503,
       leaf_len=8.5, height=344, wood="gray", pot_w=650, pot_ph=106),
    mk("bosque-pinos", "forest", "pine", "needle", "brown", "tray", "slate", 504,
       needle_len=12, height=338, wood="pine", pot_w=620, pot_ph=104, forest_rx=0.29, forest_ry=0.18),
    mk("bosque-olmos", "forest", "fresh", "broadleaf", "cream", "tray", "warm", 505,
       leaf_len=7.5, height=330, wood="gray", pot_w=630, pot_ph=102),
    mk("bosque-abedules", "forest", "birch_fresh", "broadleaf", "sand", "tray", "slate", 506,
       leaf_len=7.5, height=336, wood="birch", pot_w=630, pot_ph=104),
])


POT_SIZES = {
    "round": (420, 138), "oval": (468, 124), "rect": (470, 124),
    "nanban": (292, 94), "tray": (640, 105), "tall": (252, 185),
}


BACKGROUND_ORDER = list(BACKGROUNDS)


def variant_spec(spec: dict, variant: int) -> dict:
    """Devuelve una variante estable de la misma planta para la galería."""
    if variant == 0:
        return spec
    variant_spec = dict(spec)
    base_index = BACKGROUND_ORDER.index(spec["bg"])
    variant_spec["bg"] = BACKGROUND_ORDER[(base_index + variant) % len(BACKGROUND_ORDER)]
    if variant == 1:
        variant_spec["mirror"] = not bool(spec.get("mirror"))
    return variant_spec


def variant_filename(slug: str, variant: int) -> str:
    return f"{slug}.jpg" if variant == 0 else f"{slug}-{variant + 1}.jpg"


def render(slug: str, spec: dict, out_dir: Path, variant: int = 0) -> Path:
    active = variant_spec(spec, variant)
    rng = random.Random(active["seed"])
    img = make_background(active["bg"], rng)
    style = active["style"]
    shape = active["pot_shape"]
    base_y = active.get("base_y", 705 if style == "forest" else (710 if style in ("cascade", "semicascade") else 700))
    pot_cx = active.get("pot_cx", 458 if style in ("cascade", "semicascade") else 600)
    pw, ph = active.get("pot_w", POT_SIZES[shape][0]), active.get("pot_ph", POT_SIZES[shape][1])

    shadow = Image.new("RGBA", (W * S, H * S), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    sd.ellipse(box(pot_cx - pw * 0.62, base_y - 22, pot_cx + pw * 0.62, base_y + 48), fill=(70, 55, 40, 92))
    shadow = shadow.filter(ImageFilter.GaussianBlur(16 * S))
    img = Image.alpha_composite(img.convert("RGBA"), shadow).convert("RGB")

    draw = ImageDraw.Draw(img, "RGBA")
    pot = draw_pot(draw, pot_cx, base_y, shape, active["pot"], pw, ph, rng)
    palette = PALETTES[active["palette"]]

    if style in ("upright", "shohin", "broom"):
        draw_upright(img, draw, pot["soil_y"], pot_cx, active, rng, palette, active)
    elif style == "windswept":
        draw_windswept(img, draw, pot["soil_y"], pot_cx, active, rng, palette, active)
    elif style == "literati":
        draw_literati(img, draw, pot["soil_y"], pot_cx, active, rng, palette, active)
    elif style in ("cascade", "semicascade"):
        draw_cascade(img, draw, pot["soil_y"], pot_cx, active, rng, palette, active)
    elif style == "forest":
        draw_forest(img, draw, pot["soil_y"], pot_cx, active, rng, palette, active)

    img = img.resize((W, H), Image.LANCZOS)
    if active.get("mirror"):
        img = ImageOps.mirror(img)
    out_dir.mkdir(parents=True, exist_ok=True)
    target = out_dir / variant_filename(slug, variant)
    img.save(target, "JPEG", quality=90, optimize=True, progressive=True)
    return target


def main() -> None:
    parser = argparse.ArgumentParser(description="Genera ilustraciones de bonsáis")
    parser.add_argument("--only", default="", help="Lista de slugs separados por coma")
    parser.add_argument("--out", default=str(DEFAULT_OUT), help="Carpeta de salida")
    parser.add_argument(
        "--variants",
        type=int,
        default=3,
        help="Cantidad de imágenes por producto (por defecto 3: principal + 2 de galería)",
    )
    args = parser.parse_args()
    if args.variants < 1 or args.variants > 4:
        raise SystemExit("--variants debe estar entre 1 y 4")
    out_dir = Path(args.out)
    selected = [s.strip() for s in args.only.split(",") if s.strip()] or list(SPECS)
    for slug in selected:
        if slug not in SPECS:
            raise SystemExit(f"Slug desconocido: {slug}")
        for variant in range(args.variants):
            target = render(slug, SPECS[slug], out_dir, variant)
            print(f"ok {slug} (variante {variant + 1}) -> {target}")


if __name__ == "__main__":
    main()
