#!/usr/bin/env python3
"""Membaca ukuran asli foto di images/ dan mengisi lebar/tinggi di data/kegiatan.json.

Pakai:
  python3 scripts/cek-ukuran.py          # hanya cetak ukuran tiap file
  python3 scripts/cek-ukuran.py --tulis  # tulis lebar/tinggi ke data/kegiatan.json

Butuh Pillow:  python3 -m venv .venv && .venv/bin/pip install Pillow
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = os.path.join(ROOT, "images")
DATA = os.path.join(ROOT, "data", "kegiatan.json")

try:
    from PIL import Image
except ImportError:
    sys.exit("Pillow belum terpasang. Jalankan: pip install Pillow")

tulis = "--tulis" in sys.argv

with open(DATA, encoding="utf-8") as f:
    data = json.load(f)

hasil = {}
hilang = []

for entri in data.get("kegiatan", []):
    for foto in entri.get("foto", []):
        nama = foto.get("file", "")
        path = os.path.join(IMG, nama)
        if not os.path.exists(path):
            hilang.append(nama)
            continue
        with Image.open(path) as im:
            lebar, tinggi = im.size
            fmt = im.format
        hasil[nama] = (lebar, tinggi, fmt)
        print(f"{nama}: {lebar}x{tinggi} px ({fmt})")
        if tulis:
            foto["lebar"] = lebar
            foto["tinggi"] = tinggi

if hilang:
    print("\nFile tidak ditemukan: " + ", ".join(hilang))

if tulis and not hilang:
    with open(DATA, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print("\ndata/kegiatan.json diperbarui.")
