#!/usr/bin/env python3
"""Memasang foto asli ke images/ dan memperbarui ukuran di data/kegiatan.json.

Skrip ini hanya MENYALIN file apa adanya: tidak crop, tidak resize, tidak
mengubah rasio. Setiap file diperiksa sebagai JPEG/PNG yang valid.

Pakai:
  python3 scripts/pasang-foto.py foto1.jpg foto2.jpg foto3.jpg foto4.jpg foto5.jpg

Urutan argumen menentukan nama hasil:
  argumen ke-1 -> images/kegiatan-01.jpg
  argumen ke-2 -> images/kegiatan-02.jpg
  ... sampai kegiatan-05.jpg

Setelah menyalin, skrip mengisi "lebar" dan "tinggi" tiap foto di
data/kegiatan.json sesuai ukuran asli file.

Butuh Pillow:  python3 -m venv .venv && .venv/bin/pip install Pillow

Pembanding ketajaman (untuk dua foto yang hampir sama):
  python3 scripts/pasang-foto.py --tajam fotoA.jpg fotoB.jpg
Skrip mencetak skor ketajaman kedua file; skor lebih tinggi = lebih tajam.
"""
import json
import os
import shutil
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = os.path.join(ROOT, "images")
DATA = os.path.join(ROOT, "data", "kegiatan.json")

try:
    from PIL import Image, ImageFilter
except ImportError:
    sys.exit("Pillow belum terpasang. Jalankan: pip install Pillow")


def ketajaman(path):
    """Skor kasar: rata-rata selisih tepi setelah blur. Lebih tinggi = lebih tajam."""
    with Image.open(path) as im:
        g = im.convert("L")
        tepi = g.filter(ImageFilter.FIND_EDGES)
        data = tepi.tobytes()
    return sum(data) / max(len(data), 1)


def mode_tajam(berkas):
    if len(berkas) != 2:
        sys.exit("Mode --tajam butuh tepat dua file.")
    skor = [(ketajaman(p), p) for p in berkas]
    for s, p in sorted(skor, reverse=True):
        print(f"{os.path.basename(p)}: skor ketajaman {s:.2f}")
    pemenang = max(skor)[1]
    print(f"\nLebih tajam: {os.path.basename(pemenang)}")
    a, b = sorted(s[0] for s in skor)
    if a and (b - a) / b < 0.02:
        print("Selisih skor di bawah 2 persen. Periksa kedua file dengan mata dulu.")
    print("Pakai file itu saja; jangan pakai keduanya sebagai sampul berbeda.")
    return 0


def main(berkas):
    if len(berkas) != 5:
        sys.exit("Butuh tepat 5 file foto, bukan %d." % len(berkas))

    os.makedirs(IMG, exist_ok=True)
    hasil = {}

    for i, src in enumerate(berkas, start=1):
        if not os.path.exists(src):
            sys.exit("File tidak ditemukan: " + src)
        with Image.open(src) as im:
            im.verify()
        with Image.open(src) as im:
            lebar, tinggi = im.size
            fmt = im.format
        if fmt not in ("JPEG", "PNG", "WEBP"):
            sys.exit(f"{src}: format {fmt} tidak didukung. Pakai JPEG.")

        nama = f"kegiatan-{i:02d}.jpg"
        tujuan = os.path.join(IMG, nama)
        # Salin byte apa adanya. Kalau perlu, konversi hanya PNG/WEBP ke JPEG
        # tanpa mengubah ukuran piksel.
        if fmt == "JPEG":
            shutil.copyfile(src, tujuan)
        else:
            with Image.open(src) as im:
                im.convert("RGB").save(tujuan, "JPEG", quality=90, subsampling=0)
        ukuran = os.path.getsize(tujuan)
        hasil[nama] = (lebar, tinggi)
        print(f"{nama} <- {os.path.basename(src)}  {lebar}x{tinggi} px  {ukuran // 1024} KB")

    if not os.path.exists(DATA):
        print("\ndata/kegiatan.json tidak ada, ukuran tidak ditulis.")
        return 0

    with open(DATA, encoding="utf-8") as f:
        data = json.load(f)

    terpakai = set()
    for entri in data.get("kegiatan", []):
        for foto in entri.get("foto", []):
            nama = foto.get("file")
            if nama in hasil:
                foto["lebar"], foto["tinggi"] = hasil[nama]
                terpakai.add(nama)

    with open(DATA, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")

    sisa = sorted(set(hasil) - terpakai)
    print("\ndata/kegiatan.json diperbarui.")
    if sisa:
        print("Belum dipakai di JSON: " + ", ".join(sisa))
    print("Sekarang periksa ulang setiap alt dan keterangan di data/kegiatan.json.")
    return 0


if __name__ == "__main__":
    arg = sys.argv[1:]
    if not arg:
        sys.exit(__doc__)
    if arg[0] == "--tajam":
        sys.exit(mode_tajam(arg[1:]))
    sys.exit(main(arg))
