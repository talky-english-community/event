# Talky — Katalog Kegiatan

Dashboard statis untuk mendokumentasikan sesi pertemuan komunitas **Talky**,
klub berbicara bahasa Inggris di Pekanbaru: foto, tanggal, tema, jumlah peserta,
dan catatan tiap sesi.

- HTML + CSS + JavaScript biasa. Tanpa framework, tanpa CDN, tanpa build step.
- Tanpa server data dan tanpa database. Satu file JSON adalah satu-satunya sumber data.

```
index.html
css/style.css
js/app.js
data/kegiatan.json
images/kegiatan-01.jpg ... kegiatan-05.jpg
scripts/buat-placeholder.py    (membuat gambar placeholder)
scripts/pasang-foto.py         (menyalin foto asli ke images/ + isi lebar/tinggi)
scripts/cek-ukuran.py          (membaca ukuran asli foto, mengisi lebar/tinggi)
README.md
```

## Menjalankan halaman secara lokal

Halaman memuat `data/kegiatan.json` dengan `fetch`. Karena itu halaman **tidak
bisa dibuka dengan klik dua kali pada `index.html`** (protokol `file://` akan
diblokir peramban). Jalankan server lokal kecil dari folder ini:

```bash
python -m http.server 8000
```

Lalu buka <http://localhost:8000>.

Di Linux atau macOS, pakai `python3` bila perintah `python` tidak ada.

Alternatif tanpa Python:

```bash
npx serve .
```

Hentikan server dengan `Ctrl+C`.

## Menjalankan dari Visual Studio Code

Buka folder proyek ini di VS Code (`File > Open Folder`). Lalu pilih salah satu
cara di bawah.

### Cara 1: terminal Python di VS Code

1. Buka terminal: `Terminal > New Terminal`.
2. Pastikan terminal berada di folder proyek (`index.html` terlihat).
3. Jalankan:

   ```bash
   python -m http.server 8000
   ```

4. Buka <http://localhost:8000> di peramban. Klik dua kali pada `index.html`
   tidak cukup, karena `file://` memblokir `fetch`.
5. Hentikan server dengan `Ctrl+C` di terminal.

### Cara 2: ekstensi Live Server

1. Buka panel Extensions (`Ctrl+Shift+X`), cari **Live Server** (penerbit
   Ritwick Dey), lalu klik **Install**.
2. Klik kanan `index.html` di panel Explorer, pilih **Open with Live Server**.
   Peramban terbuka di alamat seperti <http://127.0.0.1:5500>.
3. Live Server memuat ulang halaman setiap kali file disimpan.
4. Hentikan dengan klik **Port: 5500** di status bar, lalu pilih **Stop**.

Kedua cara menjalankan server lokal, jadi `fetch` ke `data/kegiatan.json`
bekerja. Tidak ada instalasi paket, build step, atau koneksi internet.

## Status data saat ini

- **1 sesi**, **5 foto**. Semua foto berasal dari satu pertemuan di ruang yang
  sama, jadi data disusun sebagai satu sesi. Tidak ada sesi kedua atau ketiga
  yang meminjam foto sesi lain.
- **Tanggal, judul, jumlah peserta, lokasi, dan catatan masih contoh.**
  Kolom `"contoh": true` membuat kartu menampilkan label "Contoh".
- **File di `images/` masih placeholder**, bukan foto asli. Lihat bagian
  "Mengganti foto placeholder".

## Menambah sesi baru dengan form (tanpa edit JSON manual)

Di halaman ada panel **Tambah sesi baru**. Klik untuk membuka.

1. Isi judul, tanggal, kategori, lokasi, jumlah peserta, dan catatan.
2. ID terisi otomatis dari judul dan tanggal. Anda boleh mengubahnya.
3. Isi nama file foto, alt text, dan keterangan. Tombol **Tambah foto**
   menambah baris baru; tombol **Hapus** membuang baris.
4. Klik **Buat JSON**. Objek JSON muncul di bawah form.
5. Klik **Salin JSON**, lalu tempelkan objek itu di dalam array `"kegiatan"`
   pada `data/kegiatan.json`.
6. Simpan foto ke `images/`, lalu jalankan `scripts/pasang-foto.py` untuk
   mengisi `lebar` dan `tinggi`.

Form hanya menyusun teks JSON di peramban. Tidak ada data yang dikirim ke
server, dan tidak ada yang tersimpan otomatis. Halaman tidak berubah sampai
Anda menempelkan JSON ke file dan memuat ulang.

Form menolak entri tanpa judul, tanggal, kategori, peserta, atau alt text.
Semua kolom itu wajib agar data tetap jujur dan mudah diakses.

## Menambah sesi baru secara manual

1. Siapkan foto sesi. Simpan ke `images/` dengan nama berurutan, misalnya
   `kegiatan-06.jpg`. Pakai huruf kecil, tanpa spasi.
2. Buka `data/kegiatan.json`. Tambahkan satu objek baru di dalam array
   `"kegiatan"`. Taruh entri terbaru di posisi paling atas.
3. Jalankan `python3 scripts/cek-ukuran.py --tulis` untuk mengisi `lebar` dan
   `tinggi` setiap foto secara otomatis.
4. Muat ulang halaman.

Contoh satu entri:

```json
{
  "id": "sesi-2026-12-05",
  "contoh": false,
  "judul": "Latihan Percakapan Topik Perjalanan",
  "tanggal": "2026-12-05",
  "kategori": "Latihan Percakapan",
  "lokasi": "Nama kafe, Pekanbaru",
  "peserta": 12,
  "catatan": "Satu atau dua kalimat tentang apa yang terjadi di sesi ini.",
  "foto": [
    {
      "file": "kegiatan-06.jpg",
      "lebar": 1280,
      "tinggi": 960,
      "alt": "Deskripsi jujur isi foto: siapa/apa yang terlihat, di mana, sedang apa. Jangan sebut nama orang, cukup \"peserta\".",
      "keterangan": "Teks pendek di bawah foto di panel detail."
    }
  ]
}
```

Aturan kolom:

| Kolom | Isi |
| --- | --- |
| `id` | Unik, huruf kecil, pakai tanda hubung. |
| `judul` | Nama sesi. |
| `tanggal` | Format `YYYY-MM-DD`, misalnya `2026-12-05`. |
| `kategori` | Tema sesi. |
| `lokasi` | Nama tempat, hanya bila benar-benar diketahui. |
| `peserta` | Angka saja, tanpa tanda kutip. |
| `catatan` | Ringkasan singkat sesi. Ikut terbaca oleh kotak pencarian. |
| `foto` | Daftar foto. Foto pertama dipakai sebagai foto sampul kartu. |
| `lebar`, `tinggi` | Ukuran asli file dalam piksel. Isi lewat `scripts/cek-ukuran.py`. |
| `contoh` | Hapus baris ini, atau isi `false`, setelah memakai data asli. |

Catatan perilaku:

- Statistik header (sesi, foto, total peserta) selalu menghitung **semua** entri.
  Filter dan pencarian tidak mengubah angka itu.
- Filter kategori **disembunyikan otomatis** bila semua entri memakai satu
  kategori yang sama, karena filter seperti itu tidak berguna. Filter muncul
  lagi saat ada dua kategori atau lebih.
- Kotak pencarian mencocokkan **judul** dan **catatan**.
- Bila satu sesi punya satu foto saja, tombol panah di panel detail dimatikan.
- Tombol `Esc` menutup panel detail. Fokus keyboard kembali ke kartu tadi.

## Mengganti foto placeholder

Folder `images/` saat ini berisi **gambar placeholder abu-abu bertulisan
"FOTO KEGIATAN 01–05"**. Itu bukan foto asli.

Teks `alt` dan `keterangan` di `data/kegiatan.json` sudah ditulis sesuai isi
foto asli yang dikirim bersama permintaan ini. Teks itu baru cocok setelah foto
asli dimasukkan ke `images/`.

Langkahnya (cara cepat, satu perintah):

```bash
python3 -m venv .venv && .venv/bin/pip install Pillow
.venv/bin/python scripts/pasang-foto.py foto1.jpg foto2.jpg foto3.jpg foto4.jpg foto5.jpg
```

Jumlah file bebas, satu atau berapa pun. Urutan argumen menentukan nomor file.
Skrip memakai nomor terbesar yang sudah ada di `images/` lalu menambah satu,
jadi sesi berikutnya tidak menimpa foto sesi lama. Bila `images/` berisi
`kegiatan-01.jpg` sampai `kegiatan-05.jpg`, lima foto baru menjadi
`kegiatan-06.jpg` sampai `kegiatan-10.jpg`.

Awalan nama bisa diganti, misalnya untuk sesi dengan nama sendiri:

```bash
.venv/bin/python scripts/pasang-foto.py --prefix latihan-kerja fotoA.jpg fotoB.jpg
```

Hasilnya `images/latihan-kerja-01.jpg` dan `images/latihan-kerja-02.jpg`. Nomor
awal bisa dipaksa dengan `--mulai 20`. Skrip tidak pernah menimpa file yang sudah
ada.

Skrip menyalin file apa adanya (tanpa crop, tanpa resize), memeriksa bahwa file
adalah gambar valid, lalu mengisi `lebar` dan `tinggi` di `data/kegiatan.json`
untuk nama file yang sudah ada di JSON. Bila entri JSON-nya ditempel setelah
foto disalin, jalankan `scripts/cek-ukuran.py --tulis`.

Bila dua foto hampir sama, cek dulu mana yang lebih tajam:

```bash
.venv/bin/python scripts/pasang-foto.py --tajam fotoA.jpg fotoB.jpg
```

Pakai hanya file dengan skor lebih tinggi; jangan pakai keduanya sebagai sampul
berbeda.

Langkah manual:

1. Simpan foto asli ke `images/` dengan nama `kegiatan-01.jpg` sampai
   `kegiatan-05.jpg`. Jangan ubah ukuran dan rasio; halaman memakai
   `object-fit: cover` pada kartu dan `contain` pada panel detail.
2. Jalankan:

   ```bash
   python3 -m venv .venv && .venv/bin/pip install Pillow
   .venv/bin/python scripts/cek-ukuran.py --tulis
   ```

   Skrip ini mencetak ukuran setiap file dan mengisi `lebar` serta `tinggi` di
   `data/kegiatan.json`.
3. Periksa ulang setiap `alt` setelah foto diganti.

Untuk membuat ulang placeholder: `.venv/bin/python scripts/buat-placeholder.py`.

## Yang harus diganti pemilik

1. **File foto** di `images/` — masih placeholder.
2. **`lebar` dan `tinggi`** tiap foto — masih `null`, isi dengan
   `scripts/cek-ukuran.py --tulis`.
3. **Judul sesi** — masih "Sesi Pertemuan Talky (judul contoh)".
4. **Tanggal** — masih tanggal contoh.
5. **Jumlah peserta** — masih angka contoh.
6. **Lokasi** — masih "Kafe di Pekanbaru (nama tempat belum dicatat)".
7. **Catatan sesi** — masih catatan contoh.
8. **Label "Contoh"** pada kartu — hilang setelah `"contoh"` dihapus atau
   diubah menjadi `false`.
