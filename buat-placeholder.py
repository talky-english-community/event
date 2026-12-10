#!/usr/bin/env python3
"""Membuat 5 gambar placeholder di images/ (bukan foto asli)."""
from PIL import Image, ImageDraw, ImageFont
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "images")
os.makedirs(OUT, exist_ok=True)

W, H = 1200, 900
BG = (24, 33, 38)
PANEL = (30, 40, 46)
LINE = (58, 74, 82)
ACCENT = (79, 184, 168)
INK = (231, 238, 241)
DIM = (163, 178, 186)

def font(size, bold=True):
    paths = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
    ]
    for p in paths:
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()

def center(draw, xy, text, f, fill):
    x, y = xy
    box = draw.textbbox((0, 0), text, font=f)
    draw.text((x - (box[2] - box[0]) / 2, y), text, font=f, fill=fill)

for i in range(1, 6):
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)
    # Bingkai dalam
    d.rectangle([40, 40, W - 40, H - 40], outline=LINE, width=3, fill=PANEL)
    # Ikon kamera sederhana
    cx, cy = W // 2, 330
    d.rounded_rectangle([cx - 110, cy - 70, cx + 110, cy + 70], radius=16, outline=ACCENT, width=6)
    d.ellipse([cx - 40, cy - 40, cx + 40, cy + 40], outline=ACCENT, width=6)
    d.rectangle([cx - 30, cy - 92, cx + 30, cy - 66], outline=ACCENT, width=6)

    center(d, (W / 2, 470), f"FOTO KEGIATAN {i:02d}", font(64), INK)
    center(d, (W / 2, 560), "Ganti file ini dengan foto asli.", font(34, False), DIM)
    center(d, (W / 2, 615), f"images/kegiatan-{i:02d}.jpg", font(30, False), ACCENT)
    center(d, (W / 2, 760), "Placeholder - bukan dokumentasi asli", font(26, False), DIM)

    path = os.path.join(OUT, f"kegiatan-{i:02d}.jpg")
    img.save(path, "JPEG", quality=82, optimize=True)
    print("tulis", path)
