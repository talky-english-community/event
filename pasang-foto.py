#!/usr/bin/env python3
"""Memasang foto asli ke images/ dan memperbarui ukuran di data/kegiatan.json.

Skrip ini hanya MENYALIN file apa adanya: tidak crop, tidak resize, tidak
mengubah rasio. Setiap file diperiksa sebagai JPEG/PNG/WEBP yang valid.

Pakai:
  python3 scripts/pasang-foto.py foto1.jpg foto2.jpg foto3.jpg

Jumlah file bebas, satu atau berapa pun. Urutan argumen menentukan nomor:

  argumen ke-1 -> images/kegiatan-01.jpg   (atau nomor berikutnya yang kosong)
  argumen ke-2 -> images/kegiatan-02.jpg
  ...

Awal penomoran:
  - Tanpa opsi, skrip melanjutkan dari nomor terbesar yang sudah ada. Bila
    images/ berisi kegiatan-01..05.jpg, sesi baru mulai dari kegiatan-06.jpg.
    Foto sesi lama tidak tertimpa.
  - --mulai 10   paksa mulai dari nomor 10.
  - --prefix nama-sesi   ganti awalan nama file (bawaan: kegiatan), misalnya
    --prefix latihan-kerja menghasilkan images/latihan-kerja-06.jpg.
  Nomor yang filenya sudah ada selalu dilewati, jadi tidak ada file tertimpa.

Setelah menyalin, skrip mengisi "lebar" dan "tinggi" tiap foto di
data/kegiatan.json sesuai ukuran asli file. Nama file yang belum ada di JSON
tetap dilaporkan, supaya bisa dipakai di entri baru.

Butuh Pillow:  python3 -m venv .venv && .venv/bin/pip install Pillow

Pembanding ketajaman (untuk dua foto yang hampir sama):
  python3 scripts/pasang-foto.py --tajam fotoA.jpg fotoB.jpg
Skrip mencetak skor ketajaman kedua file; skor lebih tinggi = lebih tajam.
"""
import argparse
import json
import os
import re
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


def bersihkan_prefix(teks):
    bersih = re.sub(r"[^a-z0-9]+", "-", str(teks or "").lower()).strip("-")
    return bersih


def nomor_terpakai(prefix):
    """Nomor yang sudah dipakai file dengan awalan ini di images/."""
    pola = re.compile(r"^" + re.escape(prefix) + r"-(\d{1,4})\.[A-Za-z0-9]+$")
    terpakai = set()
    if not os.path.isdir(IMG):
        return terpakai
    for nama in os.listdir(IMG):
        cocok = pola.match(nama)
        if cocok:
            terpakai.add(int(cocok.group(1)))
    return terpakai


def cari_nomor_kosong(terpakai, mulai):
    nomor = max(mulai, 1)
    while nomor in terpakai:
        nomor += 1
    return nomor


def main(berkas, prefix, mulai):
    if not berkas:
        sys.exit("Butuh minimal satu file foto.")

    os.makedirs(IMG, exist_ok=True)
    terpakai = nomor_terpakai(prefix)
    if mulai is None:
        # Lanjutkan urutan supaya nomor sesi tidak melompat-lompat.
        mulai = max(terpakai) + 1 if terpakai else 1
    nomor = cari_nomor_kosong(terpakai, mulai)
    hasil = {}

    for src in berkas:
        if not os.path.exists(src):
            sys.exit("File tidak ditemukan: " + src)
        with Image.open(src) as im:
            im.verify()
        with Image.open(src) as im:
            lebar, tinggi = im.size
            fmt = im.format
        if fmt not in ("JPEG", "PNG", "WEBP"):
            sys.exit(f"{src}: format {fmt} tidak didukung. Pakai JPEG.")

        nomor = cari_nomor_kosong(terpakai, nomor)
        nama = f"{prefix}-{nomor:02d}.jpg"
        tujuan = os.path.join(IMG, nama)
        if os.path.exists(tujuan):
            sys.exit("File tujuan sudah ada, batal menimpa: " + tujuan)

        # Salin byte apa adanya. Kalau perlu, konversi hanya PNG/WEBP ke JPEG
        # tanpa mengubah ukuran piksel.
        if fmt == "JPEG":
            shutil.copyfile(src, tujuan)
        else:
            with Image.open(src) as im:
                im.convert("RGB").save(tujuan, "JPEG", quality=90, subsampling=0)
        ukuran = os.path.getsize(tujuan)
        hasil[nama] = (lebar, tinggi)
        terpakai.add(nomor)
        nomor += 1
        print(f"{nama} <- {os.path.basename(src)}  {lebar}x{tinggi} px  {ukuran // 1024} KB")

    if not os.path.exists(DATA):
        print("\ndata/kegiatan.json tidak ada, ukuran tidak ditulis.")
        return 0

    with open(DATA, encoding="utf-8") as f:
        data = json.load(f)

    terpakai_json = set()
    for entri in data.get("kegiatan", []):
        for foto in entri.get("foto", []):
            nama = foto.get("file")
            if nama in hasil:
                foto["lebar"], foto["tinggi"] = hasil[nama]
                terpakai_json.add(nama)

    with open(DATA, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")

    sisa = sorted(set(hasil) - terpakai_json)
    print("\ndata/kegiatan.json diperbarui.")
    if sisa:
        print("Belum dipakai di JSON (masukkan ke entri baru): " + ", ".join(sisa))
        for nama in sisa:
            print(f"  {nama}: {hasil[nama][0]}x{hasil[nama][1]} px")
    print("Sekarang periksa ulang setiap alt dan keterangan di data/kegiatan.json.")
    return 0


if __name__ == "__main__":
    arg = sys.argv[1:]
    if arg and arg[0] == "--tajam":
        sys.exit(mode_tajam(arg[1:]))

    parser = argparse.ArgumentParser(
        description="Salin foto ke images/ dan isi lebar/tinggi di data/kegiatan.json.",
    )
    parser.add_argument("foto", nargs="+", help="File foto, urut sesuai nomor.")
    parser.add_argument(
        "--prefix",
        default="kegiatan",
        help="Awalan nama file hasil (bawaan: kegiatan).",
    )
    parser.add_argument(
        "--mulai",
        type=int,
        default=None,
        help="Nomor awal. Bawaan: nomor terbesar yang sudah ada ditambah satu.",
    )
    opsi = parser.parse_args(arg)

    awalan = bersihkan_prefix(opsi.prefix)
    if not awalan:
        sys.exit("--prefix tidak boleh kosong setelah dibersihkan.")
    sys.exit(main(opsi.foto, awalan, opsi.mulai))
