/* Talky — katalog kegiatan.
   Satu sumber data: data/kegiatan.json. Tanpa library, tanpa server data. */
(function () {
  'use strict';

  var DATA_URL = 'data/kegiatan.json';

  var el = {
    statSesi: document.getElementById('stat-sesi'),
    statFoto: document.getElementById('stat-foto'),
    statPeserta: document.getElementById('stat-peserta'),
    cari: document.getElementById('cari'),
    chips: document.getElementById('chips'),
    grid: document.getElementById('grid'),
    empty: document.getElementById('empty'),
    resultCount: document.getElementById('result-count'),
    modal: document.getElementById('modal'),
    modalTitle: document.getElementById('modal-title'),
    modalMeta: document.getElementById('modal-meta'),
    modalCatatan: document.getElementById('modal-catatan'),
    factTanggal: document.getElementById('fact-tanggal'),
    factTema: document.getElementById('fact-tema'),
    factLokasi: document.getElementById('fact-lokasi'),
    factPeserta: document.getElementById('fact-peserta'),
    viewerImg: document.getElementById('viewer-img'),
    viewerCaption: document.getElementById('viewer-caption'),
    viewerCount: document.getElementById('viewer-count'),
    thumbs: document.getElementById('thumbs'),
    prev: document.getElementById('prev'),
    next: document.getElementById('next'),
    close: document.getElementById('modal-close')
  };

  var state = {
    kegiatan: [],
    kategori: 'Semua',
    q: '',
    aktif: null,      // entri sesi yang sedang dibuka
    fotoIndex: 0,
    pemicu: null      // kartu asal, untuk mengembalikan fokus
  };

  /* ---------- Bantuan ---------- */

  var BULAN = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  // "2026-11-07" -> "7 November 2026" tanpa pergeseran zona waktu.
  function formatTanggal(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
    if (!m) { return String(iso || 'Tanggal belum dicatat'); }
    var bulan = BULAN[parseInt(m[2], 10) - 1] || '';
    return parseInt(m[3], 10) + ' ' + bulan + ' ' + m[1];
  }

  function buat(tag, kelas, teks) {
    var node = document.createElement(tag);
    if (kelas) { node.className = kelas; }
    if (teks !== undefined && teks !== null) { node.textContent = String(teks); }
    return node;
  }

  function total(daftar, kunci) {
    return daftar.reduce(function (n, item) {
      var nilai = item[kunci];
      return n + (Number.isFinite(nilai) ? nilai : 0);
    }, 0);
  }

  function fotoDari(entri) {
    return Array.isArray(entri.foto) ? entri.foto : [];
  }

  /* ---------- Statistik (selalu total keseluruhan) ---------- */

  function renderStatistik() {
    var daftar = state.kegiatan;
    var jumlahFoto = daftar.reduce(function (n, e) { return n + fotoDari(e).length; }, 0);

    el.statSesi.textContent = String(daftar.length);
    el.statFoto.textContent = String(jumlahFoto);
    el.statPeserta.textContent = String(total(daftar, 'peserta'));
  }

  /* ---------- Filter kategori ---------- */

  function renderChips() {
    var kategori = ['Semua'];
    state.kegiatan.forEach(function (e) {
      if (e.kategori && kategori.indexOf(e.kategori) === -1) { kategori.push(e.kategori); }
    });

    // Satu kategori saja: filter tidak berguna, jadi disembunyikan.
    if (kategori.length < 3) {
      var grup = el.chips.closest('.field');
      if (grup) { grup.hidden = true; }
      var panel = document.querySelector('.controls');
      if (panel) { panel.classList.add('tanpa-filter'); }
      state.kategori = 'Semua';
      return;
    }

    el.chips.textContent = '';
    kategori.forEach(function (nama) {
      var tombol = buat('button', 'chip', nama);
      tombol.type = 'button';
      tombol.setAttribute('aria-pressed', String(nama === state.kategori));
      tombol.addEventListener('click', function () {
        state.kategori = nama;
        Array.prototype.forEach.call(el.chips.children, function (chip) {
          chip.setAttribute('aria-pressed', String(chip === tombol));
        });
        renderGrid();
      });
      el.chips.appendChild(tombol);
    });
  }

  /* ---------- Kartu + filter ---------- */

  function cocok(entri) {
    if (state.kategori !== 'Semua' && entri.kategori !== state.kategori) { return false; }
    var q = state.q.trim().toLowerCase();
    if (!q) { return true; }
    var teks = [entri.judul, entri.catatan].join(' ').toLowerCase();
    return teks.indexOf(q) !== -1;
  }

  function kartu(entri) {
    var foto = fotoDari(entri);
    var sampul = foto[0] || null;

    var card = buat('article', 'card');
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');
    card.setAttribute('aria-haspopup', 'dialog');
    card.setAttribute('aria-label', 'Buka detail sesi: ' + entri.judul);

    var media = buat('div', 'card-media');
    if (sampul) {
      var img = document.createElement('img');
      img.src = 'images/' + sampul.file;
      img.alt = sampul.alt || '';
      img.loading = 'lazy';
      img.decoding = 'async';
      // Ukuran asli hanya dipakai bila tercatat di data.
      if (Number.isFinite(sampul.lebar) && Number.isFinite(sampul.tinggi)) {
        img.width = sampul.lebar;
        img.height = sampul.tinggi;
      }
      media.appendChild(img);
    } else {
      media.appendChild(buat('div', 'card-badge', 'FOTO BELUM ADA'));
    }
    if (entri.contoh) { media.appendChild(buat('span', 'card-badge', 'Contoh')); }
    card.appendChild(media);

    var body = buat('div', 'card-body');
    body.appendChild(buat('h3', 'card-title', entri.judul));
    body.appendChild(buat('span', 'tag', entri.kategori || 'Tanpa tema'));

    var meta = buat('div', 'card-meta');
    var tgl = buat('span', null, formatTanggal(entri.tanggal));
    meta.appendChild(tgl);
    body.appendChild(meta);

    var foot = buat('div', 'card-foot');
    var peserta = buat('span');
    peserta.appendChild(document.createTextNode('Peserta '));
    peserta.appendChild(buat('b', null, entri.peserta));
    var jumlahFoto = buat('span');
    jumlahFoto.appendChild(buat('b', null, foto.length));
    jumlahFoto.appendChild(document.createTextNode(' foto'));
    foot.appendChild(peserta);
    foot.appendChild(jumlahFoto);
    body.appendChild(foot);

    card.appendChild(body);

    card.addEventListener('click', function () { bukaModal(entri, card); });
    card.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') {
        event.preventDefault();
        bukaModal(entri, card);
      }
    });

    return card;
  }

  function renderGrid() {
    var tampil = state.kegiatan.filter(cocok);
    el.grid.textContent = '';

    tampil.forEach(function (entri) {
      el.grid.appendChild(kartu(entri));
    });

    var adaFilter = state.kategori !== 'Semua' || state.q.trim() !== '';
    el.empty.hidden = tampil.length > 0;
    el.resultCount.textContent = adaFilter
      ? 'Menampilkan ' + tampil.length + ' dari ' + state.kegiatan.length + ' sesi.'
      : 'Semua ' + state.kegiatan.length + ' sesi ditampilkan.';
  }

  /* ---------- Modal detail ---------- */

  function tampilkanFoto() {
    var foto = fotoDari(state.aktif);
    if (!foto.length) { return; }

    var i = state.fotoIndex;
    var item = foto[i];

    el.viewerImg.src = 'images/' + item.file;
    el.viewerImg.alt = item.alt || '';
    el.viewerCaption.textContent = item.keterangan || '';
    el.viewerCount.textContent = 'Foto ' + (i + 1) + ' dari ' + foto.length;

    var banyak = foto.length > 1;
    el.prev.disabled = !banyak;
    el.next.disabled = !banyak;

    Array.prototype.forEach.call(el.thumbs.children, function (tombol, index) {
      tombol.setAttribute('aria-current', String(index === i));
    });
  }

  function geserFoto(langkah) {
    var foto = fotoDari(state.aktif);
    if (foto.length < 2) { return; }
    state.fotoIndex = (state.fotoIndex + langkah + foto.length) % foto.length;
    tampilkanFoto();
  }

  function bukaModal(entri, pemicu) {
    if (!el.modal || typeof el.modal.showModal !== 'function') { return; }

    state.aktif = entri;
    state.fotoIndex = 0;
    state.pemicu = pemicu || null;

    var foto = fotoDari(entri);

    el.modalTitle.textContent = entri.judul;
    el.modalMeta.textContent = formatTanggal(entri.tanggal) + ' · ' + (entri.kategori || 'Tanpa tema');
    el.modalCatatan.textContent = entri.catatan || 'Belum ada catatan.';
    el.factTanggal.textContent = formatTanggal(entri.tanggal);
    el.factTema.textContent = entri.kategori || '—';
    el.factLokasi.textContent = entri.lokasi || '—';
    el.factPeserta.textContent = String(entri.peserta) + ' orang';

    el.thumbs.textContent = '';
    foto.forEach(function (item, index) {
      var tombol = buat('button', 'thumb');
      tombol.type = 'button';
      tombol.setAttribute('aria-label', 'Lihat foto ' + (index + 1) + ' dari ' + foto.length);
      var img = document.createElement('img');
      img.src = 'images/' + item.file;
      img.alt = '';
      img.loading = 'lazy';
      tombol.appendChild(img);
      tombol.addEventListener('click', function () {
        state.fotoIndex = index;
        tampilkanFoto();
      });
      el.thumbs.appendChild(tombol);
    });

    if (foto.length) {
      tampilkanFoto();
    } else {
      el.viewerImg.removeAttribute('src');
      el.viewerImg.alt = '';
      el.viewerCaption.textContent = 'Belum ada foto untuk sesi ini.';
      el.viewerCount.textContent = '';
      el.prev.disabled = true;
      el.next.disabled = true;
    }

    el.modal.showModal();
  }

  function tutupModal() {
    if (el.modal.open) { el.modal.close(); }
  }

  /* Kembalikan fokus ke kartu asal setelah modal tertutup.
     Ditunda satu frame agar fokus bawaan peramban tidak menimpanya. */
  el.modal.addEventListener('close', function () {
    var pemicu = state.pemicu;
    state.pemicu = null;
    state.aktif = null;
    el.viewerImg.removeAttribute('src');
    if (pemicu && document.contains(pemicu)) {
      window.requestAnimationFrame(function () {
        pemicu.focus();
      });
    }
  });

  el.modal.addEventListener('cancel', function (event) {
    event.preventDefault();
    tutupModal();
  });

  el.close.addEventListener('click', tutupModal);
  el.prev.addEventListener('click', function () { geserFoto(-1); });
  el.next.addEventListener('click', function () { geserFoto(1); });

  document.addEventListener('keydown', function (event) {
    if (!el.modal.open) { return; }
    if (event.key === 'Escape') {
      event.preventDefault();
      tutupModal();
    } else if (event.key === 'ArrowLeft') {
      geserFoto(-1);
    } else if (event.key === 'ArrowRight') {
      geserFoto(1);
    }
  });

  // Klik di luar panel menutup modal.
  el.modal.addEventListener('click', function (event) {
    if (event.target === el.modal) { tutupModal(); }
  });

  /* ---------- Pencarian ---------- */

  el.cari.addEventListener('input', function () {
    state.q = el.cari.value;
    renderGrid();
  });

  /* ---------- Form tambah sesi (tanpa server) ---------- */

  var form = document.getElementById('form-sesi');
  var fJudul = document.getElementById('f-judul');
  var fTanggal = document.getElementById('f-tanggal');
  var fKategori = document.getElementById('f-kategori');
  var fLokasi = document.getElementById('f-lokasi');
  var fPeserta = document.getElementById('f-peserta');
  var fId = document.getElementById('f-id');
  var fCatatan = document.getElementById('f-catatan');
  var fotoRows = document.getElementById('foto-rows');
  var daftarKategori = document.getElementById('daftar-kategori');
  var builderError = document.getElementById('builder-error');
  var builderStatus = document.getElementById('builder-status');
  var builderOut = document.getElementById('builder-out');
  var jsonOut = document.getElementById('json-out');
  var salinBtn = document.getElementById('salin-json');
  var tambahFotoBtn = document.getElementById('tambah-foto');
  var teksJson = '';

  function slug(teks) {
    return String(teks || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48);
  }

  function perbaruiId() {
    if (fId.dataset.manual === '1') { return; }
    var dasar = slug(fJudul.value);
    var tgl = (fTanggal.value || '').replace(/-/g, '');
    fId.value = dasar ? (tgl ? dasar + '-' + tgl : dasar) : tgl;
  }

  function nomoriBaris() {
    Array.prototype.forEach.call(fotoRows.children, function (baris, index) {
      baris.querySelector('.nomor').textContent = 'Foto ' + (index + 1);
    });
  }

  function tambahBarisFoto() {
    var baris = buat('div', 'foto-row');

    var kepala = buat('div', 'foto-row-head');
    kepala.appendChild(buat('span', 'nomor', 'Foto'));
    var hapus = buat('button', 'hapus', 'Hapus');
    hapus.type = 'button';
    hapus.addEventListener('click', function () {
      baris.remove();
      nomoriBaris();
      if (!fotoRows.children.length) { tambahBarisFoto(); }
    });
    kepala.appendChild(hapus);
    baris.appendChild(kepala);

    var lFile = buat('label', 'field');
    lFile.appendChild(buat('span', 'field-label', 'Nama file'));
    var iFile = document.createElement('input');
    iFile.className = 'f-file';
    iFile.type = 'text';
    iFile.placeholder = 'kegiatan-06.jpg';
    iFile.autocomplete = 'off';
    lFile.appendChild(iFile);
    baris.appendChild(lFile);

    var lAlt = buat('label', 'field');
    lAlt.appendChild(buat('span', 'field-label', 'Alt text (jelaskan isi foto, sebut "peserta" saja)'));
    var iAlt = document.createElement('textarea');
    iAlt.className = 'f-alt';
    iAlt.rows = 2;
    lAlt.appendChild(iAlt);
    baris.appendChild(lAlt);

    var lKet = buat('label', 'field');
    lKet.appendChild(buat('span', 'field-label', 'Keterangan'));
    var iKet = document.createElement('input');
    iKet.className = 'f-ket';
    iKet.type = 'text';
    iKet.autocomplete = 'off';
    lKet.appendChild(iKet);
    baris.appendChild(lKet);

    fotoRows.appendChild(baris);
    nomoriBaris();
  }

  function tampilError(pesan) {
    builderError.textContent = pesan;
    builderError.hidden = false;
    builderOut.hidden = true;
    salinBtn.disabled = true;
  }

  function bangunEntri() {
    var judul = fJudul.value.trim();
    var tanggal = fTanggal.value.trim();
    var kategori = fKategori.value.trim();
    var pesertaRaw = fPeserta.value.trim();

    if (!judul) { return { error: 'Judul sesi masih kosong.' }; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) { return { error: 'Tanggal belum diisi dengan format YYYY-MM-DD.' }; }
    if (!kategori) { return { error: 'Kategori atau tema masih kosong.' }; }
    if (pesertaRaw === '' || !Number.isFinite(Number(pesertaRaw)) || Number(pesertaRaw) < 0) {
      return { error: 'Jumlah peserta harus angka 0 atau lebih.' };
    }

    var foto = [];
    var kurangAlt = [];
    Array.prototype.forEach.call(fotoRows.children, function (baris) {
      var file = baris.querySelector('.f-file').value.trim();
      var alt = baris.querySelector('.f-alt').value.trim();
      var ket = baris.querySelector('.f-ket').value.trim();
      if (!file) { return; }
      if (file.indexOf('.') === -1) { file += '.jpg'; }
      if (!alt) { kurangAlt.push(file); }
      foto.push({
        file: file,
        lebar: null,
        tinggi: null,
        alt: alt,
        keterangan: ket
      });
    });

    if (!foto.length) { return { error: 'Isi minimal satu nama file foto.' }; }
    if (kurangAlt.length) { return { error: 'Alt text masih kosong untuk: ' + kurangAlt.join(', ') + '.' }; }

    var id = slug(fId.value) || slug(judul);

    return {
      entri: {
        id: id,
        judul: judul,
        tanggal: tanggal,
        kategori: kategori,
        lokasi: fLokasi.value.trim(),
        peserta: Number(pesertaRaw),
        catatan: fCatatan.value.trim(),
        foto: foto
      }
    };
  }

  function salinTeks(teks) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(teks);
    }
    return new Promise(function (resolve, reject) {
      try {
        var rentang = document.createRange();
        rentang.selectNodeContents(jsonOut);
        var pilihan = window.getSelection();
        pilihan.removeAllRanges();
        pilihan.addRange(rentang);
        document.execCommand('copy');
        pilihan.removeAllRanges();
        resolve();
      } catch (err) {
        reject(err);
      }
    });
  }

  if (form) {
    tambahBarisFoto();

    tambahFotoBtn.addEventListener('click', tambahBarisFoto);

    fJudul.addEventListener('input', perbaruiId);
    fTanggal.addEventListener('change', perbaruiId);
    // ID otomatis selama pengguna tidak mengetik ID sendiri.
    fId.addEventListener('input', function () {
      fId.dataset.manual = fId.value.trim() ? '1' : '';
    });

    form.addEventListener('input', function () {
      builderStatus.textContent = '';
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      builderError.hidden = true;

      var hasil = bangunEntri();
      if (hasil.error) {
        tampilError(hasil.error);
        return;
      }

      teksJson = JSON.stringify(hasil.entri, null, 2);
      jsonOut.textContent = teksJson;
      builderOut.hidden = false;
      salinBtn.disabled = false;
      builderStatus.textContent = 'JSON siap. Periksa, lalu salin.';
      builderOut.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });

    salinBtn.addEventListener('click', function () {
      if (!teksJson) { return; }
      salinTeks(teksJson)
        .then(function () {
          builderStatus.textContent = 'JSON disalin.';
          salinBtn.textContent = 'Tersalin';
          window.setTimeout(function () { salinBtn.textContent = 'Salin JSON'; }, 1800);
        })
        .catch(function () {
          builderStatus.textContent = 'Gagal menyalin. Pilih teks JSON lalu tekan Ctrl+C.';
        });
    });
  }

  function isiDaftarKategori() {
    if (!daftarKategori) { return; }
    daftarKategori.textContent = '';
    state.kegiatan.forEach(function (e) {
      if (!e.kategori) { return; }
      var ada = Array.prototype.some.call(daftarKategori.children, function (o) {
        return o.value === e.kategori;
      });
      if (ada) { return; }
      var opsi = document.createElement('option');
      opsi.value = e.kategori;
      daftarKategori.appendChild(opsi);
    });
  }

  /* ---------- Muat data ---------- */

  function gagal(pesan) {
    el.resultCount.textContent = '';
    el.grid.textContent = '';
    var kotak = buat('p', 'empty', pesan);
    el.grid.appendChild(kotak);
  }

  fetch(DATA_URL, { cache: 'no-store' })
    .then(function (res) {
      if (!res.ok) { throw new Error('HTTP ' + res.status); }
      return res.json();
    })
    .then(function (json) {
      state.kegiatan = Array.isArray(json.kegiatan) ? json.kegiatan : [];
      renderStatistik();
      renderChips();
      renderGrid();
      isiDaftarKategori();
    })
    .catch(function (err) {
      gagal('Data kegiatan tidak dapat dimuat (' + err.message + '). ' +
        'Jalankan halaman lewat server lokal, bukan dengan membuka file langsung. ' +
        'Lihat README.md.');
    });
})();
