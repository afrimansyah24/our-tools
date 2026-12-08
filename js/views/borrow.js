/**
 * ============================================================================
 *  OUR TOOLS — View: Peminjaman Alat
 *  Scanner barcode / input manual  →  Validasi status  →  Form  →  Simpan+Email
 * ============================================================================
 */
(function () {
  'use strict';

  var U = window.UI;
  var ICON = U.icon;

  var st = {
    root: null,
    scanner: null,
    tool: null,
    karyawan: null,
    foto: null,
    mode: 'all',
    busy: false,
    aktifLoans: [],
    karyawanList: []
  };

  /* ======================================================================
     RENDER
     ====================================================================== */
  function render(root, params) {
    st.root = root;
    st.tool = null;
    st.karyawan = null;
    st.foto = null;
    st.mode = 'all';
    st.busy = false;

    root.innerHTML =
      '<div class="page-head">' +
        '<div class="page-head-text">' +
          '<h1 class="page-title">Peminjaman Alat</h1>' +
          '<p class="page-sub">Pindai barcode alat atau masukkan nomor register secara manual ' +
            'untuk mencatat transaksi peminjaman.</p>' +
        '</div>' +
        '<div class="page-head-actions">' +
          '<span class="pill-datetime">' + ICON('calendar', 17) +
            '<span id="today-label">' + U.esc(U.fmtTanggalLengkap(U.isoDate())) + '</span></span>' +
        '</div>' +
      '</div>' +

      '<div class="two-col">' +

        /* ---------------- kiri: scanner ---------------- */
        '<div class="stack">' +
          '<div class="card">' +
            '<div class="card-head">' +
              '<span class="card-icon">' + ICON('qr-scan', 20) + '</span>' +
              '<div class="card-head-text">' +
                '<div class="card-title">Scan Barcode / Input Manual</div>' +
                '<div class="card-sub">Arahkan kamera ke stiker barcode alat</div>' +
              '</div>' +
              '<span class="status-dot" id="cam-badge">Kamera Aktif</span>' +
            '</div>' +
            '<div class="card-pad">' +

              '<div class="scanner-viewport" id="scanner">' +
                '<div class="scanner-idle">' + ICON('camera', 34) +
                  '<div class="b-sm">Menyiapkan kamera…</div></div>' +
              '</div>' +

              '<div class="scanner-divider">Atau Input Manual</div>' +

              '<div class="field" style="margin-bottom:0;">' +
                '<label class="field-label" for="kode-input">Nomor Register atau Nama Alat</label>' +
                '<div class="flex gap-sm field-rel">' +
                  '<div class="input-icon flex-1">' + ICON('barcode', 18) +
                    '<input class="input mono" id="kode-input" type="text" ' +
                      'placeholder="Contoh: OT-2025-001" autocomplete="off" ' +
                      'autocapitalize="characters" spellcheck="false">' +
                  '</div>' +
                  '<button type="button" class="btn btn-primary" data-act="cari" style="flex:none;">' +
                    ICON('search', 17) + '<span>Cari</span></button>' +
                '</div>' +
                '<div class="input-note">Tekan Enter atau klik Cari untuk memuat detail alat ' +
                  'ke formulir di sebelah kanan.</div>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="card" id="loans-card">' +
            '<div class="card-head">' +
              '<span class="card-icon">' + ICON('clock', 20) + '</span>' +
              '<div class="card-head-text">' +
                '<div class="card-title">Dipinjam Hari Ini</div>' +
                '<div class="card-sub" id="loans-sub">Memuat…</div>' +
              '</div>' +
            '</div>' +
            '<div class="card-pad" id="loans-body">' + U.loadingBlock('Memuat transaksi…') + '</div>' +
          '</div>' +
        '</div>' +

        /* ---------------- kanan: form ---------------- */
        '<div class="card" id="form-card">' +
          '<div class="card-head">' +
            '<span class="card-icon">' + ICON('clipboard', 20) + '</span>' +
            '<div class="card-head-text">' +
              '<div class="card-title">Form Detail Peminjaman</div>' +
              '<div class="card-sub">Lengkapi data peminjam dan estimasi pengembalian</div>' +
            '</div>' +
          '</div>' +
          '<div class="card-pad" id="form-body">' + formKosong() + '</div>' +
        '</div>' +

      '</div>';

    bind(root);

    /* inisialisasi kamera */
    initScanner(params && params.autoScan);

    muatDataPendukung();

    return {
      destroy: function () {
        if (st.scanner) {
          try { st.scanner.destroy(); } catch (e) {}
          st.scanner = null;
        }
        st.root = null;
      }
    };
  }

  function formKosong() {
    return U.emptyState({
      icon: 'scan',
      title: 'Belum ada alat dipilih',
      sub: 'Pindai barcode alat atau masukkan nomor register manual untuk mulai mencatat peminjaman.'
    });
  }

  /* ======================================================================
     SCANNER
     ====================================================================== */
  function initScanner(autoStart) {
    var viewport = U.$('#scanner', st.root);
    var badge = U.$('#cam-badge', st.root);
    if (!viewport) return;

    Scanner.cekDukungan().then(function (dukungan) {
      if (!dukungan.ok) {
        viewport.innerHTML =
          '<div class="scanner-idle">' + ICON('camera', 34) +
            '<div class="b-sm" style="max-width:32ch;">' + U.esc(dukungan.alasan) + '</div>' +
          '</div>';
        if (badge) {
          badge.classList.add('is-off');
          badge.textContent = 'Kamera Nonaktif';
        }
        var input = U.$('#kode-input', st.root);
        if (input) input.focus();
        return;
      }

      st.scanner = Scanner.create(viewport, {
        cooldownMs: 2600,
        onScan: function (teks) {
          st.scanner.pendingCode = teks;
          /* delay kecil supaya status "terbaca" terlihat */
          setTimeout(function () { prosesScan(teks); }, 220);
        },
        onError: function (pesan) {
          if (badge) { badge.classList.add('is-off'); badge.textContent = 'Kamera Gagal'; }
          U.toast.warning(pesan);
        }
      });

      if (autoStart !== false) {
        st.scanner.start().then(function () {
          if (badge && st.scanner.isRunning()) {
            badge.classList.remove('is-off');
            badge.textContent = 'Kamera Aktif';
          }
        });
      }
    });
  }

  function prosesScan(kode) {
    if (st.busy) return;

    var input = U.$('#kode-input', st.root);
    if (input) input.value = kode;

    if (st.scanner) st.scanner.flashSuccess(kode);
    cariAlat(kode);
  }

  /* ======================================================================
     CARI ALAT
     ====================================================================== */
  function cariAlat(kode) {
    kode = String(kode || '').trim();
    if (!kode) {
      U.toast.warning('Masukkan nomor register atau nama alat.');
      return;
    }

    var btn = U.$('[data-act="cari"]', st.root);
    U.setBusy(btn, true, 'Mencari…');

    API.lookupTool(kode)
      .then(function (d) {
        U.setBusy(btn, false);

        /* banyak hasil: tampilkan pilihan */
        if (d.multi) {
          pilihDariKandidat(d.candidates);
          return;
        }

        var tool = d.tool;
        if (st.scanner) st.scanner.flashSuccess(tool.kodeRegister);

        /* Selalu tampilkan popup konfirmasi dulu — baru masuk ke form
           setelah pengguna menekan "Lanjutkan Peminjaman". */
        tampilkanHasilScan(tool);
      })
      .catch(function (err) {
        U.setBusy(btn, false);
        if (st.scanner) st.scanner.flashError('Tidak dikenali');

        if (err.code === 'TOOL_NOT_FOUND') {
          tampilkanHasilScan(null, kode);
        } else if (err.code === 'UNAUTHENTICATED' || err.code === 'SESSION_EXPIRED') {
          U.toast.error('Sesi berakhir. Silakan login kembali.');
          window.App.renderLogin();
        } else {
          U.toast.error(err.message || 'Gagal mencari alat.');
        }
      });
  }

  /* ======================================================================
     POPUP HASIL SCAN
     ----------------------------------------------------------------------
     Setelah barcode terbaca / nomor register dicari, SELALU muncul popup
     lebih dulu:
       · Available  → tombol "Lanjutkan Peminjaman" membuka form
       · Tidak ada  → tombol "Kembali" ke pemindai
       · Dipinjam   → info peminjam + tombol proses pengembalian
     ====================================================================== */
  function tampilkanHasilScan(tool, kodeDicari) {
    /* --- alat tidak ditemukan --- */
    if (!tool) {
      U.modal({
        title: 'Alat Tidak Ditemukan',
        subtitle: 'Kode: ' + (kodeDicari || '—'),
        glyph: 'search',
        glyphTone: 'error',
        size: 'narrow',
        bodyHtml:
          '<div class="modal-alert is-overdue mb-md">' + ICON('error', 18) +
            '<div>Nomor register <strong>"' + U.esc(kodeDicari || '') + '"</strong> tidak ada ' +
            'dalam database peralatan.</div>' +
          '</div>' +
          '<div class="scan-hint">' +
            '<div class="scan-hint-row">' + ICON('info', 15) +
              '<span>Periksa kembali stiker barcode — mungkin ada karakter yang salah baca.</span></div>' +
            '<div class="scan-hint-row">' + ICON('inventory', 15) +
              '<span>Alat mungkin belum didaftarkan di Database Peralatan.</span></div>' +
          '</div>',
        footerHtml:
          '<button type="button" class="btn btn-primary btn-block" data-act="kembali">' +
            ICON('arrow-back', 17) + '<span>Kembali ke Pemindai</span></button>',
        onMount: function (body, api) {
          U.$('[data-act="kembali"]', api.root).addEventListener('click', function () {
            api.close();
            fokusKode();
          });
        }
      });
      return;
    }

    var badge = U.badgeStatus(tool.status);
    var tersedia = tool.status === 'Available';
    var subs = tool.subItems || [];

    var foto = tool.fotoUrl
      ? '<img src="' + U.esc(tool.fotoUrl) + '" alt="' + U.esc(tool.nama) + '">'
      : '<div class="tool-thumb-placeholder">' + ICON('tools', 26) + '</div>';

    /* --- isi popup berbeda sesuai status --- */
    var isi;

    if (tersedia) {
      isi =
        '<div class="scan-title-row">' +
          '<div class="scan-found-glyph">' + ICON('check-circle', 22) + '</div>' +
          '<div>' +
            '<div class="scan-found-label">Barang berhasil ditemukan</div>' +
            '<div class="scan-found-sub">Siap dipinjamkan</div>' +
          '</div>' +
        '</div>' +

        '<div class="picked-tool mb-md">' +
          '<div class="picked-thumb">' + foto + '</div>' +
          '<div class="picked-body">' +
            '<div class="flex items-center gap-sm" style="margin-bottom:2px;">' +
              '<span class="badge ' + badge.cls + '"><span class="dot"></span>' +
                U.esc(badge.label) + '</span>' +
              (tool.kategori ? '<span class="b-sm muted">' + U.esc(tool.kategori) + '</span>' : '') +
            '</div>' +
            '<div class="picked-name">' + U.esc(tool.nama) + '</div>' +
            '<div class="picked-reg">Nomor Register: <strong>' +
              U.esc(tool.kodeRegister) + '</strong></div>' +
          '</div>' +
        '</div>' +

        (subs.length
          ? '<div class="modal-alert is-info">' + ICON('info', 18) +
              '<div>Alat ini berisi <strong>' + subs.length + ' sub-item</strong>: ' +
              subs.map(function (s) { return U.esc(s.nama); }).join(', ') +
              '. Anda bisa memilih meminjam seluruh paket di form berikutnya.</div></div>'
          : '') +

        (tool.lokasi
          ? '<div class="scan-meta">' + ICON('location', 14) +
              '<span>' + U.esc(tool.lokasi) + '</span></div>'
          : '');
    } else {
      /* sedang dipinjam / overdue */
      var loan = tool.loan || {};

      isi =
        '<div class="scan-title-row">' +
          '<div class="scan-found-glyph is-warn">' + ICON('error', 22) + '</div>' +
          '<div>' +
            '<div class="scan-found-label">Barang ditemukan — tidak tersedia</div>' +
            '<div class="scan-found-sub">Sedang ' +
              (tool.status === 'Overdue' ? 'terlambat' : 'dipinjam') + '</div>' +
          '</div>' +
        '</div>' +

        '<div class="picked-tool mb-md" style="background:var(--overdue-soft);' +
          'border-color:var(--overdue-border);">' +
          '<div class="picked-thumb">' + foto + '</div>' +
          '<div class="picked-body">' +
            '<div class="flex items-center gap-sm" style="margin-bottom:2px;">' +
              '<span class="badge ' + badge.cls + '"><span class="dot"></span>' +
                U.esc(badge.label) + '</span>' +
            '</div>' +
            '<div class="picked-name">' + U.esc(tool.nama) + '</div>' +
            '<div class="picked-reg">Nomor Register: <strong>' +
              U.esc(tool.kodeRegister) + '</strong></div>' +
          '</div>' +
        '</div>' +

        '<div class="info-list">' +
          '<div class="info-row"><span class="k">Nama Peminjam</span>' +
            '<span class="v">' + U.esc(loan.namaPeminjam || '—') + '</span></div>' +
          '<div class="info-row"><span class="k">ID Badge</span>' +
            '<span class="v mono">' + U.esc(loan.badgeId || '—') + '</span></div>' +
          '<div class="info-row"><span class="k">Perusahaan / Crew</span>' +
            '<span class="v">' + U.esc((loan.perusahaan || '—') + ' · ' + (loan.crew || '—')) +
            '</span></div>' +
          '<div class="info-row"><span class="k">Tanggal Pinjam</span>' +
            '<span class="v">' + U.esc(U.fmtTanggal(loan.tanggalPinjam)) + '</span></div>' +
          '<div class="info-row"><span class="k">Estimasi Kembali</span>' +
            '<span class="v" style="color:' + (loan.overdue ? 'var(--overdue-text)' : 'inherit') + '">' +
              U.esc(U.fmtTanggalWaktu(loan.estimasiKembali)) +
              (loan.overdue ? ' (terlambat ' + loan.hariTerlambat + ' hari)' : '') + '</span></div>' +
        '</div>' +

        '<div class="modal-alert is-warning mt-md">' + ICON('info', 18) +
          '<div>Alat harus dikembalikan lebih dahulu sebelum bisa dipinjam lagi.</div>' +
        '</div>';
    }

    var footer = tersedia
      ? '<button type="button" class="btn btn-secondary" data-act="kembali">' +
          ICON('arrow-back', 17) + '<span>Kembali</span></button>' +
        '<button type="button" class="btn btn-primary" data-act="lanjut">' +
          ICON('arrowRight', 17) + '<span>Lanjutkan Peminjaman</span></button>'
      : '<button type="button" class="btn btn-secondary" data-act="kembali">' +
          ICON('arrow-back', 17) + '<span>Kembali</span></button>' +
        '<button type="button" class="btn btn-primary" data-act="ke-kembali">' +
          ICON('return', 17) + '<span>Buka Pengembalian</span></button>';

    U.modal({
      title: tersedia ? 'Hasil Pindai Alat' : 'Alat Tidak Tersedia',
      subtitle: tool.kodeRegister,
      glyph: tersedia ? 'check-circle' : 'warning',
      glyphTone: tersedia ? 'success' : 'error',
      bodyHtml: isi,
      footerHtml: footer,
      onMount: function (body, api) {
        /* tombol Kembali */
        U.$('[data-act="kembali"]', api.root).addEventListener('click', function () {
          api.close();
          fokusKode();
        });

        /* lanjut ke form peminjaman */
        var lanjut = U.$('[data-act="lanjut"]', api.root);
        if (lanjut) {
          lanjut.addEventListener('click', function () {
            api.close();
            pilihAlat(tool);
            /* gulir ke form supaya terlihat langsung */
            setTimeout(function () {
              var form = U.$('#form-card', st.root);
              if (form && typeof form.scrollIntoView === 'function') {
                form.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }
            }, 120);
          });
        }

        /* atau ke menu pengembalian */
        var keKembali = U.$('[data-act="ke-kembali"]', api.root);
        if (keKembali) {
          keKembali.addEventListener('click', function () {
            api.close();
            window.App.navigate('ret');
          });
        }

        /* fokus tombol utama untuk pengguna keyboard */
        setTimeout(function () {
          var utama = U.$('.modal-foot .btn-primary', api.root);
          if (utama) utama.focus();
        }, 80);
      }
    });
  }

  /** Kembalikan fokus ke kolom kode supaya bisa langsung scan lagi. */
  function fokusKode() {
    var input = U.$('#kode-input', st.root);
    if (input) {
      input.value = '';
      input.focus();
    }
    if (st.scanner && st.scanner.isRunning && st.scanner.isRunning()) {
      st.scanner.setStatus('Memindai… arahkan ke barcode');
    }
  }

  function pilihDariKandidat(kandidat) {
    U.modal({
      title: 'Pilih Alat',
      subtitle: kandidat.length + ' alat cocok dengan pencarian Anda',
      glyph: 'search',
      size: 'wide',
      bodyHtml: '<div class="loan-list">' + kandidat.map(function (t) {
        var badge = U.badgeStatus(t.status);
        return '<button type="button" class="loan-item" data-pilih="' + U.esc(t.kodeRegister) + '" ' +
          'data-status="' + U.esc(t.status) + '">' +
          '<div class="loan-item-body">' +
            '<div class="loan-item-top">' +
              '<span class="loan-item-reg">' + U.esc(t.kodeRegister) + '</span>' +
              '<span class="badge ' + badge.cls + '"><span class="dot"></span>' +
                U.esc(badge.label) + '</span>' +
            '</div>' +
            '<div class="loan-item-name">' + U.esc(t.nama) + '</div>' +
            '<div class="loan-item-sub">' + U.esc(t.kategori || 'Tanpa kategori') +
              (t.lokasi ? ' · ' + U.esc(t.lokasi) : '') + '</div>' +
          '</div>' + ICON('arrowRight', 18) +
        '</button>';
      }).join('') + '</div>',
      onMount: function (body, api) {
        U.$$('[data-pilih]', api.root).forEach(function (btn) {
          btn.addEventListener('click', function () {
            var kode = btn.dataset.pilih;
            api.close();
            U.$('#kode-input', st.root).value = kode;
            cariAlat(kode);
          });
        });
      }
    });
  }

  /* ======================================================================
     PILIH ALAT → FORM
     ====================================================================== */
  function pilihAlat(tool) {
    st.tool = tool;
    st.mode = (tool.subItems && tool.subItems.length) ? 'all' : 'single';
    renderForm();
  }

  function renderForm() {
    var body = U.$('#form-body', st.root);
    if (!body) return;

    if (!st.tool) { body.innerHTML = formKosong(); return; }

    var t = st.tool;
    var subs = t.subItems || [];
    var hariIni = U.isoDate();
    var estimasi = U.tambahHari(hariIni, 3);
    var jamDefault = '17:00';

    body.innerHTML =
      /* --- info alat --- */
      '<div class="picked-tool mb-md">' +
        '<div class="picked-thumb">' +
          (t.fotoUrl ? '<img src="' + U.esc(t.fotoUrl) + '" alt="' + U.esc(t.nama) + '">'
            : '<div class="tool-thumb-placeholder">' + ICON('tools', 26) + '</div>') +
        '</div>' +
        '<div class="picked-body">' +
          '<div class="flex items-center gap-sm" style="margin-bottom:2px;">' +
            '<span class="badge badge-available"><span class="dot"></span>Available</span>' +
            (t.kategori ? '<span class="b-sm muted">' + U.esc(t.kategori) + '</span>' : '') +
          '</div>' +
          '<div class="picked-name">' + U.esc(t.nama) + '</div>' +
          '<div class="picked-reg">Nomor Register: <strong>' + U.esc(t.kodeRegister) + '</strong></div>' +
        '</div>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-act="ganti-alat" style="flex:none;">Ganti Alat</button>' +
      '</div>' +

      /* --- pilihan mode paket --- */
      (subs.length
        ? '<div class="field">' +
            '<label class="field-label">Cakupan Peminjaman</label>' +
            '<div class="radio-group">' +
              '<label class="radio-opt">' +
                '<input type="radio" name="mode" value="all" checked>' +
                '<span class="radio-dot"></span><span>Seluruh paket (' + (subs.length + 1) + ' unit)</span></label>' +
              '<label class="radio-opt">' +
                '<input type="radio" name="mode" value="single">' +
                '<span class="radio-dot"></span><span>Alat utama saja</span></label>' +
            '</div>' +
            '<div class="input-note">Alat ini punya ' + subs.length + ' sub-item: ' +
              subs.map(function (s) { return U.esc(s.nama); }).join(', ') + '.</div>' +
          '</div>'
        : '') +

      /* --- karyawan --- */
      '<div class="field field-rel" id="kr-wrap">' +
        '<label class="field-label" for="kr-search">Pencarian Karyawan <span class="req">*</span></label>' +
        '<div class="input-icon">' + ICON('person', 18) +
          '<input class="input" id="kr-search" type="text" autocomplete="off" ' +
            'placeholder="Ketik nama atau ID badge karyawan…">' +
        '</div>' +
        '<div id="kr-results"></div>' +
        '<div id="kr-detail"></div>' +
      '</div>' +

      /* --- tanggal --- */
      '<div class="field-row">' +
        '<div class="field">' +
          '<label class="field-label" for="tgl-pinjam">Tanggal Peminjaman</label>' +
          '<input class="input" id="tgl-pinjam" type="date" value="' + hariIni + '">' +
        '</div>' +
        '<div class="field">' +
          '<label class="field-label" for="tgl-kembali">Estimasi Tanggal Pengembalian <span class="req">*</span></label>' +
          '<input class="input" id="tgl-kembali" type="date" value="' + estimasi + '" min="' + hariIni + '">' +
        '</div>' +
        '<div class="field">' +
          '<label class="field-label" for="jam-kembali">Jam Estimasi Pengembalian <span class="req">*</span></label>' +
          '<input class="input" id="jam-kembali" type="time" value="' + jamDefault + '" step="60">' +
          '<div class="input-note">Batas waktu lengkap dipakai untuk status overdue &amp; email pengingat.</div>' +
        '</div>' +
      '</div>' +

      /* --- catatan --- */
      '<div class="field">' +
        '<label class="field-label" for="catatan">Catatan Tambahan</label>' +
        '<textarea class="textarea" id="catatan" rows="2" maxlength="300" ' +
          'placeholder="Opsional — keperluan pemakaian, lokasi kerja, dll."></textarea>' +
      '</div>' +

      /* --- foto bukti --- */
      '<div class="field">' +
        '<label class="field-label">Foto Bukti Pengambilan</label>' +
        '<div id="bukti-slot"></div>' +
        '<div class="input-note">Ambil foto karyawan bersama alat. Opsional, namun sangat disarankan.</div>' +
      '</div>' +

      /* --- tombol --- */
      '<div class="flex gap-sm" style="justify-content:flex-end;flex-wrap:wrap;">' +
        '<button type="button" class="btn btn-secondary" data-act="reset">Reset</button>' +
        '<button type="button" class="btn btn-primary" data-act="simpan">' +
          ICON('send', 17) + '<span>Simpan Peminjaman &amp; Kirim Email</span></button>' +
      '</div>';

    renderUploaderBukti();
  }

  /* Tutup dropdown karyawan saat klik di luar (dipasang sekali per view) */
  function onDocClick(e) {
    if (!st.root || !document.body.contains(st.root)) {
      document.removeEventListener('click', onDocClick);
      return;
    }
    var wrap = U.$('#kr-wrap', st.root);
    if (wrap && !wrap.contains(e.target)) tutupHasilKaryawan();
  }

  function tutupHasilKaryawan() {
    var r = U.$('#kr-results', st.root);
    if (r) r.innerHTML = '';
  }

  /* ======================================================================
     PENCARIAN KARYAWAN
     ====================================================================== */
  function cariKaryawan(q) {
    var hasil = U.$('#kr-results', st.root);
    if (!hasil) return;

    if (!q) { hasil.innerHTML = ''; return; }

    var lower = q.toLowerCase();
    var cocok = st.karyawanList.filter(function (k) {
      return (k.nama + ' ' + k.badgeId).toLowerCase().indexOf(lower) >= 0;
    }).slice(0, 8);

    if (!cocok.length) {
      hasil.innerHTML = '<div class="search-results"><div class="search-empty">' +
        'Karyawan tidak ditemukan. Daftarkan lebih dahulu di menu Manajemen.</div></div>';
      return;
    }

    hasil.innerHTML = '<div class="search-results">' + cocok.map(function (k) {
      return '<button type="button" class="search-result" data-kr="' + U.esc(k.id) + '">' +
        '<span class="avatar" style="width:30px;height:30px;font-size:10px;">' +
          U.esc(U.inisial(k.nama)) + '</span>' +
        '<span class="search-result-body">' +
          '<span class="search-result-title">' + U.esc(k.badgeId) + ' — ' + U.esc(k.nama) + '</span>' +
          '<span class="search-result-sub">' + U.esc(k.perusahaan) + ' · ' + U.esc(k.crew) + '</span>' +
        '</span>' +
      '</button>';
    }).join('') + '</div>';
  }

  function pilihKaryawan(k) {
    st.karyawan = k;

    var search = U.$('#kr-search', st.root);
    if (search) search.value = k.badgeId + ' — ' + k.nama;

    tutupHasilKaryawan();

    var detail = U.$('#kr-detail', st.root);
    if (!detail) return;

    detail.innerHTML =
      '<div class="autofill-card">' +
        '<div class="autofill-item"><div class="k">Perusahaan</div>' +
          '<div class="v"><span class="tag">' + U.esc(k.perusahaan) + '</span></div></div>' +
        '<div class="autofill-item"><div class="k">Crew</div><div class="v">' + U.esc(k.crew) + '</div></div>' +
        '<div class="autofill-item"><div class="k">No. WhatsApp</div>' +
          '<div class="v mono">' + U.esc(k.whatsapp) + '</div></div>' +
        '<div class="autofill-item"><div class="k">Email</div><div class="v">' + U.esc(k.email) + '</div></div>' +
      '</div>';
  }

  /* ======================================================================
     UPLOADER BUKTI
     ====================================================================== */
  function renderUploaderBukti() {
    var slot = U.$('#bukti-slot', st.root);
    if (!slot) return;

    if (st.foto) {
      slot.innerHTML =
        '<div class="uploader-preview">' +
          '<img src="' + st.foto.dataUrl + '" alt="Pratinjau bukti pengambilan">' +
          '<div class="uploader-preview-bar">' +
            '<span>' + U.esc(st.foto.nama) + ' · ' + U.ukuranTeks(st.foto.ukuran) + '</span>' +
            '<button type="button" class="btn btn-secondary btn-sm" data-act="hapus-bukti">Hapus</button>' +
          '</div>' +
        '</div>';
      return;
    }

    slot.innerHTML =
      '<div class="uploader">' +
        '<input type="file" accept="image/*" capture="environment" data-role="bukti-input">' +
        '<div class="uploader-glyph">' + ICON('camera-plus', 22) + '</div>' +
        '<div class="uploader-title">Klik untuk ambil foto atau unggah gambar</div>' +
        '<div class="uploader-sub">Format JPG, PNG (Maks. 5MB)</div>' +
      '</div>';
  }

  /* ======================================================================
     SIMPAN PEMINJAMAN
     ====================================================================== */
  function simpanPeminjaman() {
    if (st.busy) return;

    if (!st.tool) {
      U.toast.warning('Pilih alat terlebih dahulu.');
      return;
    }
    if (!st.karyawan) {
      U.toast.warning('Pilih karyawan peminjam.');
      var s = U.$('#kr-search', st.root);
      if (s) s.focus();
      return;
    }

    var tglPinjam = U.$('#tgl-pinjam', st.root).value;
    var tglKembali = U.$('#tgl-kembali', st.root).value;
    var jamKembali = U.$('#jam-kembali', st.root).value || '17:00';
    var estimasiKembali = U.gabungTanggalJam(tglKembali, jamKembali);
    var catatan = U.$('#catatan', st.root).value.trim();

    if (!tglPinjam) { U.toast.warning('Tanggal peminjaman wajib diisi.'); return; }
    if (!tglKembali) {
      U.toast.warning('Estimasi tanggal pengembalian wajib diisi.');
      U.$('#tgl-kembali', st.root).focus();
      return;
    }
    if (!jamKembali) {
      U.toast.warning('Jam estimasi pengembalian wajib diisi.');
      U.$('#jam-kembali', st.root).focus();
      return;
    }
    if (tglKembali < tglPinjam) {
      U.toast.warning('Estimasi pengembalian tidak boleh sebelum tanggal pinjam.');
      return;
    }
    if (tglKembali === tglPinjam) {
      var pinjamDt = new Date(tglPinjam + 'T00:00:00');
      var estDt = new Date(String(estimasiKembali).replace(' ', 'T') + ':00');
      if (!isNaN(estDt.getTime()) && estDt.getTime() < pinjamDt.getTime()) {
        U.toast.warning('Jam pengembalian tidak boleh lebih awal dari hari pinjam.');
        return;
      }
    }

    var btn = U.$('[data-act="simpan"]', st.root);

    /* ringkasan konfirmasi */
    var subs = st.tool.subItems || [];
    var jumlah = (st.mode === 'all' && subs.length) ? subs.length + 1 : 1;
    var modeRadio = U.$('input[name="mode"]:checked', st.root);
    if (modeRadio) jumlah = (modeRadio.value === 'all' && subs.length) ? subs.length + 1 : 1;

    U.confirm({
      title: 'Simpan peminjaman?',
      message: st.karyawan.nama + ' (' + st.karyawan.badgeId + ') akan meminjam ' +
        st.tool.nama + ' — ' + jumlah + ' unit, dengan estimasi kembali ' +
        U.fmtTanggalWaktu(estimasiKembali) + '. Email konfirmasi akan dikirim ke ' + st.karyawan.email + '.',
      confirmText: 'Ya, simpan',
      cancelText: 'Periksa lagi',
      glyph: 'send',
      tone: 'warning'
    }).then(function (ya) {
      if (!ya) return;

      st.busy = true;
      U.setBusy(btn, true, 'Menyimpan…');

      var payload = {
        kodeRegister: st.tool.kodeRegister,
        karyawanId: st.karyawan.id,
        tanggalPinjam: tglPinjam,
        estimasiKembali: estimasiKembali,
        catatan: catatan,
        mode: modeRadio ? modeRadio.value : 'all'
      };

      if (st.foto) {
        payload.foto = st.foto.dataUrl;
        payload.fotoMime = 'image/jpeg';
      }

      API.createLoan(payload)
        .then(function (d) {
          st.busy = false;
          U.setBusy(btn, false);
          tampilkanSukses(d, st.tool, st.karyawan, estimasiKembali);
          resetSetelahSimpan();
        })
        .catch(function (err) {
          st.busy = false;
          U.setBusy(btn, false);

          if (err.code === 'ALREADY_BORROWED') {
            /* muat ulang detail alat untuk menampilkan peminjam aktif */
            API.lookupTool(st.tool.kodeRegister)
              .then(function (d) {
                if (d.tool) {
                  st.tool = null;
                  renderForm();
                  tampilkanHasilScan(d.tool);
                }
              })
              .catch(function () { U.toast.error(err.message); });
            return;
          }

          if (err.code === 'UNAUTHENTICATED' || err.code === 'SESSION_EXPIRED') {
            U.toast.error('Sesi berakhir. Silakan login kembali.');
            window.App.renderLogin();
            return;
          }

          U.toast.error(err.message || 'Gagal menyimpan peminjaman.');
        });
    });
  }

  function tampilkanSukses(d, tool, karyawan, estimasi) {
    var emailOk = d.emailStatus === 'terkirim';
    var jumlah = d.jumlahUnit || 1;

    U.modal({
      title: 'Peminjaman Berhasil',
      subtitle: tool.kodeRegister + ' · ' + tool.nama,
      glyph: 'check-circle',
      glyphTone: 'success',
      closable: true,
      bodyHtml:
        '<div class="modal-alert is-info mb-md">' + ICON('check-circle', 18) +
          '<div><strong>' + U.esc(karyawan.nama) + '</strong> tercatat meminjam ' +
          '<strong>' + jumlah + ' unit</strong>. Batas pengembalian ' +
          '<strong>' + U.esc(U.fmtTanggalWaktu(estimasi)) + '</strong>.</div>' +
        '</div>' +

        '<div class="info-list">' +
          '<div class="info-row"><span class="k">Nomor Register</span>' +
            '<span class="v mono">' + U.esc(tool.kodeRegister) + '</span></div>' +
          '<div class="info-row"><span class="k">Peminjam</span>' +
            '<span class="v">' + U.esc(karyawan.nama) + ' (' + U.esc(karyawan.badgeId) + ')</span></div>' +
          '<div class="info-row"><span class="k">Perusahaan / Crew</span>' +
            '<span class="v">' + U.esc(karyawan.perusahaan + ' · ' + karyawan.crew) + '</span></div>' +
          '<div class="info-row"><span class="k">Estimasi Kembali</span>' +
            '<span class="v">' + U.esc(U.fmtTanggalWaktu(estimasi)) + '</span></div>' +
          '<div class="info-row"><span class="k">Email Konfirmasi</span>' +
            '<span class="v" style="color:' + (emailOk ? 'var(--available-text)' : 'var(--borrowed-text)') + '">' +
              (emailOk ? 'Terkirim ke ' + U.esc(karyawan.email)
                : 'Tidak terkirim (' + U.esc(d.emailStatus || 'tidak diketahui') + ')') +
            '</span></div>' +
        '</div>',
      footerHtml:
        '<button type="button" class="btn btn-secondary" data-act="tutup">Selesai</button>' +
        '<button type="button" class="btn btn-primary" data-act="lagi">' +
          ICON('scan', 17) + '<span>Pinjam Alat Lain</span></button>',
      onMount: function (body, api) {
        U.$('[data-act="tutup"]', api.root).addEventListener('click', function () { api.close(); });
        U.$('[data-act="lagi"]', api.root).addEventListener('click', function () {
          api.close();
          var input = U.$('#kode-input', st.root);
          if (input) { input.value = ''; input.focus(); }
        });
      }
    });
  }

  function resetSetelahSimpan() {
    st.tool = null;
    st.karyawan = null;
    st.foto = null;
    st.mode = 'all';

    var input = U.$('#kode-input', st.root);
    if (input) input.value = '';

    renderForm();
    muatDataPendukung();
  }

  /* ======================================================================
     DATA PENDUKUNG
     ====================================================================== */
  function muatDataPendukung() {
    API.listEmployees('')
      .then(function (d) { st.karyawanList = d.employees || []; })
      .catch(function () { st.karyawanList = []; });

    API.activeLoans()
      .then(function (d) {
        st.aktifLoans = d.loans || [];
        renderLoans(d);
      })
      .catch(function (err) {
        var body = U.$('#loans-body', st.root);
        if (body) body.innerHTML = '<div class="b-sm muted">Gagal memuat transaksi.</div>';
      });
  }

  function renderLoans(d) {
    var body = U.$('#loans-body', st.root);
    var sub = U.$('#loans-sub', st.root);
    if (!body) return;

    var hariIni = st.aktifLoans.filter(function (l) {
      return l.tanggalPinjam === U.isoDate();
    });

    if (sub) {
      sub.textContent = hariIni.length + ' transaksi hari ini · ' +
        (d.terlambat || 0) + ' terlambat';
    }

    if (!hariIni.length) {
      body.innerHTML = '<div class="b-sm muted">Belum ada peminjaman hari ini.</div>';
      return;
    }

    body.innerHTML = '<div class="loan-list">' + hariIni.map(function (l) {
      var badge = l.overdue
        ? '<span class="badge badge-overdue"><span class="dot"></span>Overdue</span>'
        : '<span class="badge badge-borrowed"><span class="dot"></span>Dipinjam</span>';

      return '<div class="loan-item" style="cursor:default;">' +
        '<div class="loan-item-body">' +
          '<div class="loan-item-top">' +
            '<span class="loan-item-reg">' + U.esc(l.kodeRegister) + '</span>' + badge +
          '</div>' +
          '<div class="loan-item-name">' + U.esc(l.namaAlat) + '</div>' +
          '<div class="loan-item-sub">' + U.esc(l.namaPeminjam) + ' · ' +
            U.esc(l.perusahaan) + ' · ' + U.esc(l.crew) + '</div>' +
          '<div class="loan-item-sub">Kembali: ' + U.esc(U.fmtTanggalWaktu(l.estimasiKembali)) + '</div>' +
        '</div>' +
      '</div>';
    }).join('') + '</div>';
  }

  /* ======================================================================
     BINDING UMUM
     ====================================================================== */
  function bind(root) {
    /* --- aksi input kode --- */
    U.on(root, 'click', '[data-act="cari"]', function () {
      cariAlat(U.$('#kode-input', root).value);
    });

    var kodeInput = U.$('#kode-input', root);
    if (kodeInput) {
      kodeInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          cariAlat(kodeInput.value);
        }
      });
    }

    /* --- aksi di dalam form (delegasi: tahan terhadap re-render) --- */
    U.on(root, 'click', '[data-act="ganti-alat"]', function () {
      st.tool = null;
      st.karyawan = null;
      st.foto = null;
      renderForm();
      if (kodeInput) { kodeInput.value = ''; kodeInput.focus(); }
    });

    U.on(root, 'click', '[data-act="reset"]', function () {
      st.karyawan = null;
      st.foto = null;
      renderForm();
    });

    U.on(root, 'click', '[data-act="simpan"]', simpanPeminjaman);

    /* --- pencarian karyawan (delegasi) --- */
    U.on(root, 'input', '#kr-search', function (e, input) {
      cariKaryawan(input.value.trim());
    });

    U.on(root, 'focusin', '#kr-search', function (e, input) {
      if (input.value.trim()) cariKaryawan(input.value.trim());
    });

    U.on(root, 'keydown', '#kr-search', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        var first = U.$('#kr-results .search-result', root);
        if (first) first.click();
      }
      if (e.key === 'Escape') tutupHasilKaryawan();
    });

    /* --- pilih karyawan dari hasil --- */
    U.on(root, 'click', '[data-kr]', function (e, btn) {
      var k = st.karyawanList.filter(function (x) { return x.id === btn.dataset.kr; })[0];
      if (k) pilihKaryawan(k);
    });

    /* --- mode paket --- */
    U.on(root, 'change', 'input[name="mode"]', function (e, r) {
      st.mode = r.value;
    });

    /* --- validasi tanggal pinjam --- */
    U.on(root, 'change', '#tgl-pinjam', function (e, input) {
      if (!input.value) return;
      var kembali = U.$('#tgl-kembali', root);
      if (!kembali) return;
      kembali.min = input.value;
      if (kembali.value && kembali.value < input.value) {
        kembali.value = U.tambahHari(input.value, 3);
      }
    });

    /* --- foto bukti --- */
    U.on(root, 'change', '[data-role="bukti-input"]', function (e, input) {
      var file = input.files && input.files[0];
      if (!file) return;
      U.siapkanFoto(file)
        .then(function (hasil) { st.foto = hasil; renderUploaderBukti(); })
        .catch(function (err) { U.toast.error(err.message); });
    });

    U.on(root, 'click', '[data-act="hapus-bukti"]', function () {
      st.foto = null;
      renderUploaderBukti();
    });

    /* --- klik di luar menutup dropdown karyawan (sekali per view) --- */
    document.addEventListener('click', onDocClick);

    var todayLabel = U.$('#today-label', root);
    if (todayLabel) todayLabel.textContent = U.fmtTanggalLengkap(U.isoDate());
  }

  window.Views = window.Views || {};
  window.Views.Borrow = { render: render };
})();
