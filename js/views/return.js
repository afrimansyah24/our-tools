/**
 * ============================================================================
 *  OUR TOOLS — View: Pengembalian Alat
 *  Scanner  →  Validasi Dipinjam  →  Form  →  Selesaikan (Available)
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
    foto: null,
    pengembali: null,
    bedaOrang: false,
    loans: [],
    karyawanList: [],
    busy: false
  };

  /* ======================================================================
     RENDER
     ====================================================================== */
  function render(root) {
    st.root = root;
    st.tool = null;
    st.foto = null;
    st.pengembali = null;
    st.bedaOrang = false;
    st.busy = false;

    root.innerHTML =
      '<div class="page-head">' +
        '<div class="page-head-text">' +
          '<h1 class="page-title">Pengembalian Alat</h1>' +
          '<p class="page-sub">Pindai barcode atau pilih alat berstatus Dipinjam untuk ' +
            'memproses pengembalian ke gudang.</p>' +
        '</div>' +
        '<div class="page-head-actions">' +
          '<span class="badge badge-borrowed" id="badge-hariini" style="height:32px;padding:0 0.75rem;">' +
            'Dipinjam Hari Ini: —</span>' +
          '<span class="badge badge-overdue" id="badge-terlambat" style="height:32px;padding:0 0.75rem;">' +
            'Terlambat: —</span>' +
        '</div>' +
      '</div>' +

      '<div class="two-col">' +

        /* ---------------- kiri ---------------- */
        '<div class="stack">' +
          '<div class="card">' +
            '<div class="card-head" style="padding-bottom:0.75rem;">' +
              '<span class="card-icon">' + ICON('qr-scan', 20) + '</span>' +
              '<div class="card-head-text">' +
                '<div class="card-title">Scan Barcode / Input Manual</div>' +
              '</div>' +
              '<span class="status-dot" id="cam-badge">Kamera Aktif</span>' +
            '</div>' +
            '<div class="card-pad">' +
              '<div class="scanner-viewport" id="scanner">' +
                '<div class="scanner-idle">' + ICON('camera', 34) +
                  '<div class="b-sm">Menyiapkan kamera…</div></div>' +
              '</div>' +

              '<div class="field" style="margin-top:1rem;margin-bottom:0;">' +
                '<label class="field-label" for="kode-input">Input Nomor Register Manual</label>' +
                '<div class="flex gap-sm">' +
                  '<div class="input-icon flex-1">' + ICON('barcode', 18) +
                    '<input class="input mono" id="kode-input" type="text" ' +
                      'placeholder="Contoh: OT-2025-042" autocomplete="off" ' +
                      'autocapitalize="characters" spellcheck="false">' +
                  '</div>' +
                  '<button type="button" class="btn btn-primary" data-act="cari" style="flex:none;">' +
                    '<span>Cari</span></button>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="card">' +
            '<div class="card-head">' +
              '<span class="card-icon">' + ICON('clock', 20) + '</span>' +
              '<div class="card-head-text">' +
                '<div class="card-title">Alat Sedang Dipinjam</div>' +
                '<div class="card-sub">Pilih untuk memproses pengembalian</div>' +
              '</div>' +
            '</div>' +
            '<div class="card-pad" id="loans-body">' + U.loadingBlock('Memuat transaksi…') + '</div>' +
          '</div>' +
        '</div>' +

        /* ---------------- kanan ---------------- */
        '<div class="card">' +
          '<div class="card-head">' +
            '<span class="card-icon">' + ICON('return', 20) + '</span>' +
            '<div class="card-head-text">' +
              '<div class="card-title">Form Detail Pengembalian</div>' +
            '</div>' +
            '<span class="badge badge-borrowed" id="status-form" hidden>' +
              '<span class="dot"></span>Dipinjam</span>' +
          '</div>' +
          '<div class="card-pad" id="form-body">' +
            U.emptyState({
              icon: 'return',
              title: 'Belum ada alat dipilih',
              sub: 'Pindai barcode alat yang dikembalikan, atau pilih dari daftar alat yang sedang dipinjam.'
            }) +
          '</div>' +
        '</div>' +

      '</div>';

    bind(root);
    initScanner();
    muatData();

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

  /* ======================================================================
     SCANNER
     ====================================================================== */
  function initScanner() {
    var viewport = U.$('#scanner', st.root);
    var badge = U.$('#cam-badge', st.root);
    if (!viewport) return;

    Scanner.cekDukungan().then(function (d) {
      if (!d.ok) {
        viewport.innerHTML = '<div class="scanner-idle">' + ICON('camera', 34) +
          '<div class="b-sm" style="max-width:32ch;">' + U.esc(d.alasan) + '</div></div>';
        if (badge) { badge.classList.add('is-off'); badge.textContent = 'Kamera Nonaktif'; }
        var input = U.$('#kode-input', st.root);
        if (input) input.focus();
        return;
      }

      st.scanner = Scanner.create(viewport, {
        cooldownMs: 2600,
        onScan: function (teks) {
          setTimeout(function () { prosesScan(teks); }, 220);
        },
        onError: function (pesan) {
          if (badge) { badge.classList.add('is-off'); badge.textContent = 'Kamera Gagal'; }
          U.toast.warning(pesan);
        }
      });

      st.scanner.start().then(function () {
        if (badge && st.scanner && st.scanner.isRunning()) {
          badge.classList.remove('is-off');
          badge.textContent = 'Kamera Aktif';
        }
      });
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
    if (!kode) { U.toast.warning('Masukkan nomor register alat.'); return; }

    var btn = U.$('[data-act="cari"]', st.root);
    U.setBusy(btn, true, '·');

    API.lookupTool(kode)
      .then(function (d) {
        U.setBusy(btn, false);

        if (d.multi) { pilihDariKandidat(d.candidates); return; }

        var tool = d.tool;
        if (st.scanner) st.scanner.flashSuccess(tool.kodeRegister);
        validasiAlat(tool, true);
      })
      .catch(function (err) {
        U.setBusy(btn, false);
        if (st.scanner) st.scanner.flashError('Tidak dikenali');

        if (err.code === 'UNAUTHENTICATED' || err.code === 'SESSION_EXPIRED') {
          U.toast.error('Sesi berakhir. Silakan login kembali.');
          window.App.renderLogin();
          return;
        }
        U.toast.error(err.message || 'Gagal mencari alat.');
      });
  }

  function validasiAlat(tool, tampilkanPopup) {
    if (tool.status === 'Available') {
      U.modal({
        title: 'Alat Belum Dipinjam',
        subtitle: tool.kodeRegister + ' · ' + tool.nama,
        glyph: 'warning',
        glyphTone: 'warning',
        size: 'narrow',
        bodyHtml:
          '<div class="modal-alert is-warning">' + ICON('warning', 18) +
            '<div>Alat ini berstatus <strong>Available</strong> — tidak ada transaksi peminjaman aktif ' +
            'yang bisa ditutup. Hanya alat berstatus <strong>Dipinjam</strong> atau ' +
            '<strong>Overdue</strong> yang dapat diproses.</div>' +
          '</div>',
        footerHtml: '<button type="button" class="btn btn-primary" data-act="tutup">Mengerti</button>',
        onMount: function (body, api) {
          U.$('[data-act="tutup"]', api.root).addEventListener('click', function () { api.close(); });
        }
      });
      return;
    }

    if (tampilkanPopup !== false) {
      tampilkanHasilScan(tool);
      return;
    }
    pilihAlat(tool);
  }

  /* Popup detail alat sebelum form pengembalian (mirip alur peminjaman). */
  function tampilkanHasilScan(tool) {
    if (!tool) return;

    var badge = U.badgeStatus(tool.status);
    var loan = tool.loan || {};
    var overdue = loan.overdue;
    var foto = tool.fotoUrl
      ? '<img src="' + U.esc(tool.fotoUrl) + '" alt="' + U.esc(tool.nama) + '">'
      : '<div class="tool-thumb-placeholder">' + ICON('tools', 26) + '</div>';

    var estimasiTeks = U.fmtTanggalWaktu(loan.estimasiKembali) +
      (overdue ? ' (terlambat ' + loan.hariTerlambat + ' hari)' : '');

    var isi =
      '<div class="scan-title-row">' +
        '<div class="scan-found-glyph' + (overdue ? ' is-warn' : '') + '">' +
          ICON(overdue ? 'warning' : 'check-circle', 22) + '</div>' +
        '<div>' +
          '<div class="scan-found-label">Barang berhasil ditemukan</div>' +
          '<div class="scan-found-sub">Siap diproses pengembalian</div>' +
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
          '<span class="v" style="color:' + (overdue ? 'var(--overdue-text)' : 'inherit') + '">' +
            U.esc(estimasiTeks) + '</span></div>' +
        (tool.lokasi
          ? '<div class="info-row"><span class="k">Lokasi Gudang</span>' +
              '<span class="v">' + U.esc(tool.lokasi) + '</span></div>'
          : '') +
      '</div>' +

      (overdue
        ? '<div class="modal-alert is-overdue mt-md">' + ICON('warning', 18) +
            '<div>Pengembalian <strong>terlambat</strong> dari batas waktu yang tercatat.</div></div>'
        : '');

    U.modal({
      title: 'Detail Alat Pengembalian',
      subtitle: tool.kodeRegister + ' · ' + tool.nama,
      glyph: 'return',
      glyphTone: overdue ? 'warning' : 'success',
      bodyHtml: isi,
      footerHtml:
        '<button type="button" class="btn btn-secondary" data-act="kembali">' +
          ICON('arrow-back', 17) + '<span>Kembali</span></button>' +
        '<button type="button" class="btn btn-primary" data-act="lanjut">' +
          ICON('arrowRight', 17) + '<span>Lanjutkan Pengembalian</span></button>',
      onMount: function (body, api) {
        U.$('[data-act="kembali"]', api.root).addEventListener('click', function () {
          api.close();
          var input = U.$('#kode-input', st.root);
          if (input) input.focus();
        });
        U.$('[data-act="lanjut"]', api.root).addEventListener('click', function () {
          api.close();
          pilihAlat(tool);
        });
      }
    });
  }

  function pilihDariKandidat(kandidat) {
    var hanyaDipinjam = kandidat.filter(function (t) { return t.status !== 'Available'; });
    var list = hanyaDipinjam.length ? hanyaDipinjam : kandidat;

    U.modal({
      title: 'Pilih Alat',
      subtitle: list.length + ' alat cocok dengan pencarian Anda',
      glyph: 'search',
      size: 'wide',
      bodyHtml: '<div class="loan-list">' + list.map(function (t) {
        var badge = U.badgeStatus(t.status);
        return '<button type="button" class="loan-item" data-pilih="' + U.esc(t.kodeRegister) + '">' +
          '<div class="loan-item-body">' +
            '<div class="loan-item-top">' +
              '<span class="loan-item-reg">' + U.esc(t.kodeRegister) + '</span>' +
              '<span class="badge ' + badge.cls + '"><span class="dot"></span>' +
                U.esc(badge.label) + '</span>' +
            '</div>' +
            '<div class="loan-item-name">' + U.esc(t.nama) + '</div>' +
            '<div class="loan-item-sub">' + U.esc(t.kategori || '') + '</div>' +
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
     FORM PENGEMBALIAN
     ====================================================================== */
  function pilihAlat(tool) {
    st.tool = tool;
    st.foto = null;
    st.pengembali = null;
    st.bedaOrang = false;
    renderForm();
  }

  function renderForm() {
    var body = U.$('#form-body', st.root);
    var badge = U.$('#status-form', st.root);
    if (!body) return;

    if (!st.tool) {
      body.innerHTML = U.emptyState({
        icon: 'return',
        title: 'Belum ada alat dipilih',
        sub: 'Pindai barcode alat yang dikembalikan, atau pilih dari daftar alat yang sedang dipinjam.'
      });
      if (badge) badge.hidden = true;
      return;
    }

    var t = st.tool;
    var loan = t.loan || {};
    var overdue = loan.overdue;
    var hariIni = U.isoDate();

    if (badge) {
      badge.hidden = false;
      badge.className = 'badge ' + (overdue ? 'badge-overdue' : 'badge-borrowed');
      badge.innerHTML = '<span class="dot"></span>' +
        (overdue ? 'Overdue ' + loan.hariTerlambat + ' hari' : 'Dipinjam');
    }

    body.innerHTML =
      /* --- info alat & peminjam awal (read-only) --- */
      '<div class="readonly-panel mb-md">' +
        '<div class="eyebrow">Info Alat &amp; Peminjam Awal (Read-only)</div>' +

        '<div class="flex gap-md items-start mb-md">' +
          '<div class="picked-thumb">' +
            (t.fotoUrl ? '<img src="' + U.esc(t.fotoUrl) + '" alt="' + U.esc(t.nama) + '">'
              : '<div class="tool-thumb-placeholder">' + ICON('tools', 26) + '</div>') +
          '</div>' +
          '<div class="flex-1">' +
            '<div class="picked-name">' + U.esc(t.nama) + '</div>' +
            '<div class="picked-reg" style="color:var(--primary-deep);font-weight:700;">' +
              U.esc(t.kodeRegister) + '</div>' +
            (t.parent ? '<div class="b-sm muted mt-sm">Sub-item dari ' +
              U.esc(t.parent.nama) + '</div>' : '') +
          '</div>' +
        '</div>' +

        '<div class="readonly-grid">' +
          '<div class="readonly-item"><div class="k">Nama Peminjam Awal</div>' +
            '<div class="v">' + U.esc(loan.namaPeminjam || '—') + '</div></div>' +
          '<div class="readonly-item"><div class="k">ID Badge</div>' +
            '<div class="v mono">' + U.esc(loan.badgeId || '—') + '</div></div>' +
          '<div class="readonly-item"><div class="k">Perusahaan &amp; Crew</div>' +
            '<div class="v">' + U.esc((loan.perusahaan || '—') + ' · ' + (loan.crew || '—')) + '</div></div>' +
          '<div class="readonly-item"><div class="k">Tanggal Pinjam</div>' +
            '<div class="v">' + U.esc(U.fmtTanggal(loan.tanggalPinjam)) + '</div></div>' +
          '<div class="readonly-item"><div class="k">Estimasi Kembali</div>' +
            '<div class="v" style="color:' + (overdue ? 'var(--overdue-text)' : 'inherit') + '">' +
              U.esc(U.fmtTanggalWaktu(loan.estimasiKembali)) + '</div></div>' +
          '<div class="readonly-item"><div class="k">Status</div>' +
            '<div class="v">' + U.badgeHtml(t.status) + '</div></div>' +
        '</div>' +
      '</div>' +

      /* --- peringatan terlambat --- */
      (overdue
        ? '<div class="modal-alert is-overdue mb-md">' + ICON('warning', 18) +
            '<div>Pengembalian ini <strong>terlambat ' + loan.hariTerlambat + ' hari</strong> dari ' +
            'batas waktu. Transaksi akan dicatat sebagai <strong>TERLAMBAT</strong>.</div></div>'
        : '') +

      /* --- pengembali berbeda --- */
      '<label class="check-row mb-md">' +
        '<input type="checkbox" id="beda-orang"' + (st.bedaOrang ? ' checked' : '') + '>' +
        '<div class="check-text">' +
          '<div class="check-title">Dikembalikan oleh karyawan berbeda?</div>' +
          '<div class="check-sub">Centang jika alat dititipkan atau dikembalikan oleh rekan kerja lain.</div>' +
        '</div>' +
      '</label>' +

      '<div id="pengembali-wrap"' + (st.bedaOrang ? '' : ' hidden') + '>' +
        '<div class="field field-rel" id="pg-wrap">' +
          '<label class="field-label" for="pg-search">Karyawan yang Mengembalikan <span class="req">*</span></label>' +
          '<div class="input-icon">' + ICON('person', 18) +
            '<input class="input" id="pg-search" type="text" autocomplete="off" ' +
              'placeholder="Ketik nama atau ID badge…">' +
          '</div>' +
          '<div id="pg-results"></div>' +
          '<div id="pg-detail"></div>' +
        '</div>' +
      '</div>' +

      /* --- tanggal kembali --- */
      '<div class="field">' +
        '<label class="field-label" for="tgl-kembali">Tanggal Pengembalian (Otomatis Hari Ini)</label>' +
        '<input class="input" id="tgl-kembali" type="date" value="' + hariIni + '">' +
      '</div>' +

      /* --- foto kondisi --- */
      '<div class="field">' +
        '<label class="field-label">Bukti Foto Kondisi Alat Saat Dikembalikan</label>' +
        '<div id="foto-slot"></div>' +
        '<div class="input-note">Opsional. Pastikan fisik alat terlihat jelas pada foto.</div>' +
      '</div>' +

      /* --- tombol --- */
      '<button type="button" class="btn btn-success btn-lg btn-block" data-act="selesaikan">' +
        ICON('check-circle', 20) + '<span>Selesaikan Pengembalian (Available)</span>' +
      '</button>' +

      '<button type="button" class="btn btn-ghost btn-block mt-sm" data-act="batal">' +
        '<span>Batalkan &amp; Pilih Alat Lain</span></button>';

    renderFotoSlot();
  }

  /* ======================================================================
     CARI PENGEMBALI
     ====================================================================== */
  function cariPengembali(q) {
    var hasil = U.$('#pg-results', st.root);
    if (!hasil) return;

    if (!q) { hasil.innerHTML = ''; return; }

    var lower = q.toLowerCase();
    var cocok = st.karyawanList.filter(function (k) {
      return (k.nama + ' ' + k.badgeId).toLowerCase().indexOf(lower) >= 0;
    }).slice(0, 8);

    if (!cocok.length) {
      hasil.innerHTML = '<div class="search-results"><div class="search-empty">' +
        'Karyawan tidak ditemukan.</div></div>';
      return;
    }

    hasil.innerHTML = '<div class="search-results">' + cocok.map(function (k) {
      return '<button type="button" class="search-result" data-pg="' + U.esc(k.id) + '">' +
        '<span class="avatar" style="width:30px;height:30px;font-size:10px;">' +
          U.esc(U.inisial(k.nama)) + '</span>' +
        '<span class="search-result-body">' +
          '<span class="search-result-title">' + U.esc(k.badgeId) + ' — ' + U.esc(k.nama) + '</span>' +
          '<span class="search-result-sub">' + U.esc(k.perusahaan) + ' · ' + U.esc(k.crew) + '</span>' +
        '</span>' +
      '</button>';
    }).join('') + '</div>';
  }

  function pilihPengembali(k) {
    st.pengembali = k;

    var search = U.$('#pg-search', st.root);
    if (search) search.value = k.badgeId + ' — ' + k.nama;

    var hasil = U.$('#pg-results', st.root);
    if (hasil) hasil.innerHTML = '';

    var detail = U.$('#pg-detail', st.root);
    if (!detail) return;

    detail.innerHTML =
      '<div class="autofill-card">' +
        '<div class="autofill-item"><div class="k">Perusahaan</div>' +
          '<div class="v"><span class="tag">' + U.esc(k.perusahaan) + '</span></div></div>' +
        '<div class="autofill-item"><div class="k">Crew</div><div class="v">' + U.esc(k.crew) + '</div></div>' +
        '<div class="autofill-item"><div class="k">WhatsApp</div>' +
          '<div class="v mono">' + U.esc(k.whatsapp) + '</div></div>' +
        '<div class="autofill-item"><div class="k">Email</div><div class="v">' + U.esc(k.email) + '</div></div>' +
      '</div>';
  }

  /* ======================================================================
     FOTO
     ====================================================================== */
  function renderFotoSlot() {
    var slot = U.$('#foto-slot', st.root);
    if (!slot) return;

    if (st.foto) {
      slot.innerHTML =
        '<div class="uploader-preview">' +
          '<img src="' + st.foto.dataUrl + '" alt="Pratinjau kondisi alat">' +
          '<div class="uploader-preview-bar">' +
            '<span>' + U.esc(st.foto.nama) + ' · ' + U.ukuranTeks(st.foto.ukuran) + '</span>' +
            '<button type="button" class="btn btn-secondary btn-sm" data-act="hapus-foto">Hapus</button>' +
          '</div>' +
        '</div>';
      return;
    }

    slot.innerHTML =
      '<div class="uploader">' +
        '<input type="file" accept="image/*" capture="environment" data-role="foto-input">' +
        '<div class="uploader-glyph">' + ICON('camera-plus', 22) + '</div>' +
        '<div class="uploader-title">Upload atau Ambil Foto Kondisi Alat</div>' +
        '<div class="uploader-sub">Format JPG, PNG (Maks. 5MB) · Pastikan fisik alat terlihat jelas</div>' +
      '</div>';
  }

  /* ======================================================================
     SELESAIKAN
     ====================================================================== */
  function selesaikanPengembalian() {
    if (st.busy || !st.tool) return;

    if (st.bedaOrang && !st.pengembali) {
      U.toast.warning('Pilih karyawan yang mengembalikan alat.');
      var s = U.$('#pg-search', st.root);
      if (s) s.focus();
      return;
    }

    var tglKembali = U.$('#tgl-kembali', st.root).value;
    if (!tglKembali) { U.toast.warning('Tanggal pengembalian wajib diisi.'); return; }

    var loan = st.tool.loan || {};
    var tglPinjam = loan.tanggalPinjam;
    if (tglPinjam && tglKembali < tglPinjam) {
      U.toast.warning('Tanggal pengembalian tidak boleh sebelum tanggal pinjam.');
      return;
    }

    U.confirm({
      title: 'Selesaikan pengembalian?',
      message: st.tool.nama + ' (' + st.tool.kodeRegister + ') akan ditandai kembali ke gudang dengan ' +
        'status Available. Transaksi peminjaman ' + (loan.namaPeminjam || '') + ' akan ditutup.',
      confirmText: 'Ya, selesaikan',
      cancelText: 'Batal',
      glyph: 'check-circle',
      tone: 'success'
    }).then(function (ya) {
      if (!ya) return;

      var btn = U.$('[data-act="selesaikan"]', st.root);
      st.busy = true;
      U.setBusy(btn, true, 'Memproses…');

      var payload = {
        kodeRegister: st.tool.kodeRegister,
        tanggalKembali: tglKembali,
        karyawanBerbeda: st.bedaOrang,
        pengembaliId: st.pengembali ? st.pengembali.id : ''
      };

      if (st.foto) {
        payload.foto = st.foto.dataUrl;
        payload.fotoMime = 'image/jpeg';
      }

      API.returnTool(payload)
        .then(function (d) {
          st.busy = false;
          U.setBusy(btn, false);
          tampilkanSuksesKembali(d, st.tool, tglKembali);
          resetSetelah();
        })
        .catch(function (err) {
          st.busy = false;
          U.setBusy(btn, false);

          if (err.code === 'UNAUTHENTICATED' || err.code === 'SESSION_EXPIRED') {
            U.toast.error('Sesi berakhir. Silakan login kembali.');
            window.App.renderLogin();
            return;
          }
          U.toast.error(err.message || 'Gagal memproses pengembalian.');
        });
    });
  }

  function tampilkanSuksesKembali(d, tool, tglKembali) {
    var terlambat = d.statusKetepatan === 'TERLAMBAT';
    var emailOk = d.emailStatus === 'terkirim';

    U.modal({
      title: 'Pengembalian Selesai',
      subtitle: tool.kodeRegister + ' · ' + tool.nama,
      glyph: 'check-circle',
      glyphTone: 'success',
      bodyHtml:
        '<div class="modal-alert ' + (terlambat ? 'is-warning' : 'is-info') + ' mb-md">' +
          ICON(terlambat ? 'warning' : 'check-circle', 18) +
          '<div><strong>' + U.esc(tool.nama) + '</strong> sudah kembali ke gudang dan berstatus ' +
          '<strong>Available</strong>.' +
          (terlambat ? ' Pengembalian tercatat <strong>terlambat ' + d.hariTerlambat + ' hari</strong>.' : '') +
          '</div>' +
        '</div>' +

        '<div class="info-list">' +
          '<div class="info-row"><span class="k">Nomor Register</span>' +
            '<span class="v mono">' + U.esc(tool.kodeRegister) + '</span></div>' +
          '<div class="info-row"><span class="k">Tanggal Kembali</span>' +
            '<span class="v">' + U.esc(U.fmtTanggalLengkap(tglKembali)) + '</span></div>' +
          '<div class="info-row"><span class="k">Ketepatan Waktu</span>' +
            '<span class="v" style="color:' +
              (terlambat ? 'var(--overdue-text)' : 'var(--available-text)') + '">' +
              (terlambat ? 'Terlambat ' + d.hariTerlambat + ' hari' : 'Tepat waktu') + '</span></div>' +
          '<div class="info-row"><span class="k">Unit Dikembalikan</span>' +
            '<span class="v">' + (d.jumlahUnitKembali || 1) + ' unit</span></div>' +
          '<div class="info-row"><span class="k">Diterima Oleh</span>' +
            '<span class="v">' + U.esc(st.pengembali ? st.pengembali.nama :
              ((tool.loan || {}).namaPeminjam || '—')) + '</span></div>' +
          '<div class="info-row"><span class="k">Email Notifikasi</span>' +
            '<span class="v" style="color:' + (emailOk ? 'var(--available-text)' : 'var(--borrowed-text)') + '">' +
              (emailOk ? 'Terkirim ke peminjam' : 'Tidak terkirim') + '</span></div>' +
        '</div>',
      footerHtml:
        '<button type="button" class="btn btn-secondary" data-act="tutup">Selesai</button>' +
        '<button type="button" class="btn btn-primary" data-act="lagi">' +
          ICON('scan', 17) + '<span>Proses Alat Lain</span></button>',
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

  function resetSetelah() {
    st.tool = null;
    st.foto = null;
    st.pengembali = null;
    st.bedaOrang = false;

    var input = U.$('#kode-input', st.root);
    if (input) input.value = '';

    renderForm();
    muatData();
  }

  /* ======================================================================
     DATA
     ====================================================================== */
  function muatData() {
    API.listEmployees('')
      .then(function (d) { st.karyawanList = d.employees || []; })
      .catch(function () { st.karyawanList = []; });

    API.activeLoans()
      .then(function (d) {
        st.loans = d.loans || [];
        renderLoans();

        var b1 = U.$('#badge-hariini', st.root);
        if (b1) b1.textContent = 'Dipinjam Hari Ini: ' + (d.hariIni || 0);

        var b2 = U.$('#badge-terlambat', st.root);
        if (b2) b2.textContent = 'Terlambat: ' + (d.terlambat || 0);

        if (window.App) window.App.setOverdue(d.terlambat || 0);
      })
      .catch(function () {
        var body = U.$('#loans-body', st.root);
        if (body) body.innerHTML = '<div class="b-sm muted">Gagal memuat transaksi.</div>';
      });
  }

  function renderLoans() {
    var body = U.$('#loans-body', st.root);
    if (!body) return;

    if (!st.loans.length) {
      body.innerHTML = U.emptyState({
        icon: 'check-circle',
        title: 'Tidak ada alat dipinjam',
        sub: 'Semua peralatan berada di gudang.'
      });
      return;
    }

    /* urutkan: overdue dulu, lalu tanggal pinjam terbaru */
    var list = st.loans.slice().sort(function (a, b) {
      if (a.overdue !== b.overdue) return a.overdue ? -1 : 1;
      return a.tanggalPinjam < b.tanggalPinjam ? 1 : -1;
    });

    body.innerHTML = '<div class="loan-list">' + list.map(function (l) {
      var badge = l.overdue
        ? '<span class="badge badge-overdue"><span class="dot"></span>Overdue</span>'
        : '<span class="badge badge-borrowed"><span class="dot"></span>Dipinjam</span>';

      var aktif = st.tool && st.tool.kodeRegister === l.kodeRegister;

      return '<button type="button" class="loan-item' + (aktif ? ' is-active' : '') + '" ' +
        'data-loan="' + U.esc(l.kodeRegister) + '">' +
        '<div class="loan-item-body">' +
          '<div class="loan-item-top">' +
            '<span class="loan-item-reg">' + U.esc(l.kodeRegister) + '</span>' + badge +
          '</div>' +
          '<div class="loan-item-name">' + U.esc(l.namaAlat) + '</div>' +
          '<div class="loan-item-sub">' + U.esc(l.namaPeminjam) + ' · ' +
            U.esc(l.perusahaan) + ' · ' + U.esc(l.crew) + '</div>' +
          '<div class="loan-item-sub">Kembali: ' + U.esc(U.fmtTanggalWaktu(l.estimasiKembali)) + '</div>' +
        '</div>' + ICON('chevronLeft', 18) +
      '</button>';
    }).join('') + '</div>';
  }

  /* ======================================================================
     BINDING UMUM — semua via delegasi agar tahan re-render form
     ====================================================================== */
  function bind(root) {
    U.on(root, 'click', '[data-act="cari"]', function () {
      cariAlat(U.$('#kode-input', root).value);
    });

    U.on(root, 'keydown', '#kode-input', function (e, input) {
      if (e.key === 'Enter') { e.preventDefault(); cariAlat(input.value); }
    });

    /* --- form pengembalian --- */
    U.on(root, 'change', '#beda-orang', function (e, cb) {
      st.bedaOrang = cb.checked;
      var wrap = U.$('#pengembali-wrap', root);
      if (wrap) wrap.hidden = !cb.checked;

      if (cb.checked) {
        var s = U.$('#pg-search', root);
        if (s) setTimeout(function () { s.focus(); }, 60);
      } else {
        st.pengembali = null;
        var d = U.$('#pg-detail', root);
        if (d) d.innerHTML = '';
      }
    });

    U.on(root, 'input', '#pg-search', function (e, input) {
      cariPengembali(input.value.trim());
    });

    U.on(root, 'keydown', '#pg-search', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        var first = U.$('#pg-results .search-result', root);
        if (first) first.click();
      }
      if (e.key === 'Escape') {
        var r = U.$('#pg-results', root);
        if (r) r.innerHTML = '';
      }
    });

    U.on(root, 'click', '[data-pg]', function (e, btn) {
      var k = st.karyawanList.filter(function (x) { return x.id === btn.dataset.pg; })[0];
      if (k) pilihPengembali(k);
    });

    /* --- foto --- */
    U.on(root, 'change', '[data-role="foto-input"]', function (e, input) {
      var file = input.files && input.files[0];
      if (!file) return;
      U.siapkanFoto(file)
        .then(function (hasil) { st.foto = hasil; renderFotoSlot(); })
        .catch(function (err) { U.toast.error(err.message); });
    });

    U.on(root, 'click', '[data-act="hapus-foto"]', function () {
      st.foto = null;
      renderFotoSlot();
    });

    /* --- tombol aksi --- */
    U.on(root, 'click', '[data-act="batal"]', function () {
      st.tool = null;
      st.foto = null;
      st.pengembali = null;
      st.bedaOrang = false;
      renderForm();
    });

    U.on(root, 'click', '[data-act="selesaikan"]', selesaikanPengembalian);

    /* --- pilih dari daftar pinjaman aktif --- */
    U.on(root, 'click', '[data-loan]', function (e, btn) {
      var kode = btn.dataset.loan;
      var input = U.$('#kode-input', root);
      if (input) input.value = kode;
      cariAlat(kode);
    });
  }

  window.Views = window.Views || {};
  window.Views.Return = { render: render };
})();
