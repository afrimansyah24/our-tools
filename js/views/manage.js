/**
 * ============================================================================
 *  OUR TOOLS — View: Dashboard Manajemen
 *  Tab: Database Peralatan · Monitoring Status · Database Karyawan
 * ============================================================================
 */
(function () {
  'use strict';

  var U = window.UI;
  var ICON = U.icon;

  var st = {
    tab: 'tools',
    filter: 'all',
    q: '',
    items: [],
    employees: [],
    stats: null,
    loading: false,
    root: null,
    searchTimer: null
  };

  /* ======================================================================
     RENDER KERANGKA
     ====================================================================== */
  function render(root) {
    st.root = root;
    st.tab = 'tools';
    st.filter = 'all';
    st.q = '';

    root.innerHTML =
      '<div class="page-head">' +
        '<div class="page-head-text">' +
          '<div class="eyebrow">Dashboard Manajemen Gudang</div>' +
          '<h1 class="page-title" id="greeting">Halo, PIC Gudang</h1>' +
        '</div>' +
        '<div class="page-head-actions">' +
          '<button type="button" class="btn btn-secondary" data-act="refresh">' +
            ICON('refresh', 18) + '<span>Perbarui</span>' +
          '</button>' +
          '<button type="button" class="btn btn-danger-soft" data-act="hapus-semua" id="btn-hapus-semua" ' +
            'title="Hapus seluruh data alat">' +
            ICON('trash', 18) + '<span>Hapus Semua</span>' +
          '</button>' +
          '<button type="button" class="btn btn-primary" data-act="tambah">' +
            ICON('plus', 18) + '<span>Tambah Alat</span>' +
          '</button>' +
        '</div>' +
      '</div>' +

      '<div class="stat-grid" id="stat-grid">' + skeletonStats() + '</div>' +

      '<div class="tabbar">' +
        '<button type="button" class="tab is-active" data-tab="tools">' +
          'Database Peralatan <span class="tab-count" id="count-tools">0</span>' +
        '</button>' +
        '<button type="button" class="tab" data-tab="monitor">' +
          'Monitoring Status' +
        '</button>' +
        '<button type="button" class="tab" data-tab="employees">' +
          'Database Karyawan <span class="tab-count" id="count-employees">0</span>' +
        '</button>' +
        '<div class="chip-row" id="filter-row">' + chipFilter('all', 'Semua') +
          chipFilter('Available', 'Available') + chipFilter('Dipinjam', 'Dipinjam') +
          chipFilter('Overdue', 'Overdue') +
        '</div>' +
      '</div>' +

      '<div id="tab-body">' + U.skeletonCards(8) + '</div>';

    bind(root);
    muatSemua();
    setGreeting();

    return { destroy: function () { st.root = null; } };
  }

  function setGreeting() {
    var el = U.$('#greeting');
    if (!el) return;
    var pic = API.pic();
    var jam = new Date().getHours();
    var sapaan = jam < 11 ? 'Selamat pagi' : (jam < 15 ? 'Selamat siang' : (jam < 19 ? 'Selamat sore' : 'Selamat malam'));
    el.textContent = sapaan + ', ' + ((pic && pic.nama) || 'PIC Gudang');
  }

  function skeletonStats() {
    var out = '';
    for (var i = 0; i < 4; i++) {
      out += '<div class="stat-card"><div class="stat-top">' +
        '<div class="skeleton" style="height:14px;width:60%;"></div>' +
        '<div class="skeleton" style="height:38px;width:38px;border-radius:12px;"></div></div>' +
        '<div class="skeleton" style="height:40px;width:50%;"></div>' +
        '<div class="skeleton" style="height:12px;width:70%;margin-top:8px;"></div></div>';
    }
    return out;
  }

  function chipFilter(value, label) {
    return '<button type="button" class="chip' + (value === 'all' ? ' is-active' : '') +
      '" data-filter="' + value + '">' + U.esc(label) + '</button>';
  }

  /* ======================================================================
     BINDING
     ====================================================================== */
  function bind(root) {
    /* tab */
    root.addEventListener('click', function (e) {
      var tab = e.target.closest('[data-tab]');
      if (tab) {
        gantiTab(tab.dataset.tab);
        return;
      }

      var chip = e.target.closest('[data-filter]');
      if (chip) {
        var value = chip.dataset.filter;
        if (st.tab === 'employees') return;
        st.filter = value;
        U.$$('[data-filter]', root).forEach(function (c) {
          c.classList.toggle('is-active', c.dataset.filter === value);
        });
        renderTools();
        return;
      }
    });

    /* aksi tombol utama & kartu */
    U.on(root, 'click', '[data-act="tambah"]', function () {
      if (st.tab === 'employees') bukaFormKaryawan(null);
      else bukaFormAlat(null);
    });

    U.on(root, 'click', '[data-act="refresh"]', function () {
      muatSemua(true);
      U.toast.info('Data diperbarui dari server.');
    });

    U.on(root, 'click', '[data-act="tool-detail"]', function (e, btn) {
      var id = btn.dataset.id;
      bukaDetailAlat(id);
    });

    U.on(root, 'click', '[data-act="tool-edit"]', function (e, btn) {
      bukaFormAlat(btn.dataset.id);
    });

    U.on(root, 'click', '[data-act="tool-delete"]', function (e, btn) {
      if (btn.disabled) {
        U.toast.warning('Alat ini sedang dipinjam dan tidak bisa dihapus.');
        return;
      }
      hapusAlat(btn.dataset.id, btn.dataset.nama, btn.dataset.reg);
    });

    U.on(root, 'click', '[data-act="hapus-semua"]', hapusSemuaAlat);

    U.on(root, 'click', '[data-act="ingatkan-email"]', function (e, btn) {
      kirimPengingatEmail(btn);
    });

    U.on(root, 'click', '[data-act="emp-add"]', function () {
      bukaFormKaryawan(null);
    });

    U.on(root, 'click', '[data-act="emp-edit"]', function (e, btn) {
      bukaFormKaryawan(btn.dataset.id);
    });

    U.on(root, 'click', '[data-act="emp-delete"]', function (e, btn) {
      hapusKaryawan(btn.dataset.id, btn.dataset.nama);
    });

    U.on(root, 'click', '[data-act="empty-add"]', function () {
      if (st.tab === 'employees') bukaFormKaryawan(null);
      else bukaFormAlat(null);
    });
  }

  function gantiTab(tab) {
    st.tab = tab;

    U.$$('[data-tab]', st.root).forEach(function (t) {
      t.classList.toggle('is-active', t.dataset.tab === tab);
    });

    var filterRow = U.$('#filter-row');
    if (filterRow) filterRow.hidden = tab !== 'tools';

    var tambahBtn = U.$('[data-act="tambah"]', st.root);
    if (tambahBtn) {
      tambahBtn.innerHTML = ICON(tab === 'employees' ? 'person' : 'plus', 18) +
        '<span>' + (tab === 'employees' ? 'Tambah Karyawan' : 'Tambah Alat') + '</span>';
    }

    if (tab === 'tools') renderTools();
    else if (tab === 'monitor') renderMonitoring(st.loans);
    else renderKaryawan();
  }

  /* ======================================================================
     MUAT DATA
     ----------------------------------------------------------------------
     Cukup SATU request (dashboard) untuk mengisi keempat bagian sekaligus:
     statistik, daftar alat, karyawan, dan pinjaman aktif.
     Sebelumnya ada 4 request paralel ke Apps Script — tiap request
     mengeksekusi ulang doGet/doPost sehingga terasa lambat.
     ====================================================================== */
  function muatSemua(manual) {
    st.loading = true;

    API.dashboard()
      .then(function (d) {
        st.loading = false;

        st.stats = d.stats || {};
        st.items = d.items || [];
        st.employees = d.employees || [];
        st.loans = d.loans || [];

        /* --- statistik --- */
        renderStatistik(st.stats);
        window.App.setOverdue(st.stats.overdue || 0);

        var ct = U.$('#count-tools');
        if (ct) ct.textContent = U.angka(st.stats.total || 0);

        var ce = U.$('#count-employees');
        if (ce) ce.textContent = U.angka(st.employees.length);

        /* --- isi tab yang sedang aktif --- */
        if (st.tab === 'tools') renderTools();
        else if (st.tab === 'monitor') renderMonitoring(st.loans);
        else renderKaryawan();

        if (manual) U.toast.success('Data berhasil dimuat ulang.');
      })
      .catch(function (err) {
        st.loading = false;
        handleError(err);
      });
  }

  function renderStatistik(s) {
    var grid = U.$('#stat-grid');
    if (!grid) return;

    grid.innerHTML =
      statCard('is-total', 'Total Peralatan', 'inventory', U.angka(s.total || 0), 'Unit terdaftar aktif') +
      statCard('is-available', 'Tersedia / Available', 'check-circle', U.angka(s.available || 0), 'Siap untuk dipinjam') +
      statCard('is-borrowed', 'Sedang Dipinjam', 'clock', U.angka(s.borrowed || 0), 'Berada di lapangan') +
      statCard('is-overdue', 'Overdue / Terlambat', 'warning', U.angka(s.overdue || 0), 'Melewati batas waktu');
  }

  function statCard(tone, label, iconName, value, foot) {
    return '<div class="stat-card ' + tone + '">' +
      '<div class="stat-top">' +
        '<span class="stat-label">' + U.esc(label) + '</span>' +
        '<span class="stat-glyph">' + ICON(iconName, 20) + '</span>' +
      '</div>' +
      '<div class="stat-value">' + value + '</div>' +
      '<div class="stat-foot">' + U.esc(foot) + '</div>' +
    '</div>';
  }

  /** Filter alat di sisi klien — tanpa memanggil server lagi. */
  function muatTools() {
    renderTools();
  }

  /* ======================================================================
     RENDER: DATABASE PERALATAN
     ====================================================================== */
  function renderTools() {
    var body = U.$('#tab-body');
    if (!body || st.tab !== 'tools') return;

    /* Filter & pencarian dilakukan di sisi klien — instan, tanpa request. */
    var items = st.items;

    if (st.filter !== 'all') {
      items = items.filter(function (a) { return a.status === st.filter; });
    }

    if (st.q) {
      var q = st.q.toLowerCase();
      items = items.filter(function (a) {
        var teks = (a.nama + ' ' + a.kodeRegister + ' ' + (a.kategori || '')).toLowerCase();
        if (teks.indexOf(q) >= 0) return true;
        /* ikutkan bila salah satu sub-itemnya cocok */
        return (a.subItems || []).some(function (s) {
          return (s.nama + ' ' + s.kodeRegister).toLowerCase().indexOf(q) >= 0;
        });
      });
    }

    if (!items.length) {
      var adaFilter = st.q || st.filter !== 'all';
      body.innerHTML = U.emptyState({
        icon: adaFilter ? 'search' : 'inventory',
        title: adaFilter ? 'Tidak ada alat yang cocok' : 'Belum ada alat terdaftar',
        sub: adaFilter
          ? 'Coba ubah kata kunci pencarian atau filter status.'
          : 'Mulai dengan mendaftarkan peralatan pertama Anda, lalu cetak label barcode-nya.',
        actionHtml: adaFilter ? '' :
          '<button type="button" class="btn btn-primary mt-sm" data-act="empty-add">' +
            ICON('plus', 18) + '<span>Tambah Alat Pertama</span></button>'
      });
      return;
    }

    body.innerHTML = '<div class="tool-grid">' + items.map(kartuAlat).join('') + '</div>';
  }

  function kartuAlat(item) {
    var badge = U.badgeStatus(item.status);
    var subInfo = '';

    if (item.isSubItem && item.parent) {
      subInfo = 'Sub-item dari ' + U.esc(item.parent.nama);
    } else if (item.subItems && item.subItems.length) {
      var namaSub = item.subItems.map(function (s) { return U.esc(s.nama); });
      var tampil = namaSub.slice(0, 3);
      var sisa = namaSub.length - tampil.length;
      subInfo = '<div class="tool-tags">' +
        tampil.map(function (n) { return '<span class="tag">' + n + '</span>'; }).join('') +
        (sisa > 0 ? '<span class="tag">+' + sisa + ' lagi</span>' : '') +
      '</div>';
    }

    var meta = '';
    if (item.status === 'Available') {
      meta = item.lokasi ? U.esc(item.lokasi) + ' · Siap pakai' : 'Siap untuk dipinjam';
    } else if (item.loan) {
      meta = 'Peminjam: ' + U.esc(item.loan.namaPeminjam);
    } else {
      meta = item.kategori ? U.esc(item.kategori) : 'Sedang di lapangan';
    }

    var foto = item.fotoUrl
      ? '<img src="' + U.esc(item.fotoUrl) + '" alt="' + U.esc(item.nama) + '" loading="lazy" ' +
        'onerror="this.parentNode.innerHTML=\'<div class=&quot;tool-thumb-placeholder&quot;>' +
        ICON('tools', 34).replace(/"/g, '&quot;') + '</div>\'">'
      : '<div class="tool-thumb-placeholder">' + ICON('tools', 34) + '</div>';

    /* Alat yang sedang dipinjam tidak boleh dihapus */
    var bolehHapus = !item.transaksiAktifId;

    return '<article class="tool-card" data-id="' + U.esc(item.id) + '">' +
      '<div class="tool-thumb">' + foto +
        '<span class="tool-thumb-badge"><span class="badge ' + badge.cls + '">' +
          '<span class="dot"></span>' + U.esc(badge.label) + '</span></span>' +
      '</div>' +
      '<div class="tool-body">' +
        '<div class="tool-reg">' + U.esc(item.kodeRegister) + '</div>' +
        '<h3 class="tool-name">' + U.esc(item.nama) + '</h3>' +
        (meta ? '<div class="tool-meta">' + meta + '</div>' : '') +
        subInfo +
      '</div>' +
      '<div class="tool-foot">' +
        '<div class="tool-actions">' +
          '<button type="button" class="btn btn-secondary btn-sm flex-1" data-act="tool-detail" ' +
            'data-id="' + U.esc(item.id) + '" title="Detail & barcode">' +
            ICON('barcode', 16) + '<span>Detail</span>' +
          '</button>' +
          '<button type="button" class="btn btn-secondary btn-sm" data-act="tool-edit" ' +
            'data-id="' + U.esc(item.id) + '" title="Ubah data alat" ' +
            'aria-label="Ubah ' + U.esc(item.nama) + '">' + ICON('edit', 16) + '</button>' +
          '<button type="button" class="btn btn-danger-soft btn-sm" data-act="tool-delete" ' +
            'data-id="' + U.esc(item.id) + '" data-nama="' + U.esc(item.nama) + '" ' +
            'data-reg="' + U.esc(item.kodeRegister) + '" ' +
            (bolehHapus ? '' : 'disabled ') +
            'title="' + (bolehHapus ? 'Hapus alat' : 'Sedang dipinjam — tidak bisa dihapus') + '" ' +
            'aria-label="Hapus ' + U.esc(item.nama) + '">' + ICON('trash', 16) + '</button>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  /* ======================================================================
     RENDER: MONITORING
     ====================================================================== */
  function renderMonitoring(loans) {
    var body = U.$('#tab-body');
    if (!body) return;

    var s = st.stats || {};
    var dipinjam = st.items.filter(function (i) { return i.status !== 'Available'; });
    var tersedia = st.items.filter(function (i) { return i.status === 'Available'; });

    var html =
      '<div class="stack">' +

        '<div class="card">' +
          '<div class="card-head">' +
            '<span class="card-icon">' + ICON('clock', 20) + '</span>' +
            '<div class="card-head-text">' +
              '<div class="card-title">Sedang Dipinjam</div>' +
              '<div class="card-sub">' + U.angka(s.borrowed || 0) + ' unit berada di lapangan</div>' +
            '</div>' +
          '</div>' +
          '<div class="card-pad">' +
            (loans.length ? '<div class="loan-list">' + loans.map(kartuPinjaman).join('') + '</div>'
              : U.emptyState({ icon: 'check-circle', title: 'Semua alat di gudang',
                  sub: 'Tidak ada peminjaman aktif saat ini.' })) +
          '</div>' +
        '</div>' +

        '<div class="card">' +
          '<div class="card-head">' +
            '<span class="card-icon" style="background:var(--available-soft);color:var(--available-text);">' +
              ICON('check-circle', 20) + '</span>' +
            '<div class="card-head-text">' +
              '<div class="card-title">Tersedia di Gudang</div>' +
              '<div class="card-sub">' + U.angka(s.available || 0) + ' unit siap dipinjam</div>' +
            '</div>' +
          '</div>' +
          '<div class="card-pad">' +
            (tersedia.length
              ? '<div class="table-wrap"><div class="table-scroll"><table class="data">' +
                  '<thead><tr><th>Nomor Register</th><th>Nama Alat</th><th>Kategori</th>' +
                  '<th>Lokasi</th><th>Status</th></tr></thead><tbody>' +
                  tersedia.slice(0, 30).map(function (t) {
                    return '<tr><td class="mono">' + U.esc(t.kodeRegister) + '</td>' +
                      '<td class="cell-title">' + U.esc(t.nama) + '</td>' +
                      '<td>' + U.esc(t.kategori || '—') + '</td>' +
                      '<td>' + U.esc(t.lokasi || '—') + '</td>' +
                      '<td>' + U.badgeHtml(t.status) + '</td></tr>';
                  }).join('') +
                  '</tbody></table></div></div>'
              : U.emptyState({ icon: 'inventory', title: 'Tidak ada alat tersedia',
                  sub: 'Semua alat sedang dipinjam.' })) +
          '</div>' +
        '</div>' +

        '<div class="card">' +
          '<div class="card-head">' +
            '<span class="card-icon">' + ICON('list', 20) + '</span>' +
            '<div class="card-head-text">' +
              '<div class="card-title">Ringkasan Semua Unit</div>' +
              '<div class="card-sub">Termasuk sub-item paket</div>' +
            '</div>' +
            '<button type="button" class="btn btn-secondary btn-sm" data-act="tool-detail" ' +
              'data-id="' + U.esc((st.items[0] || {}).id || '') + '" hidden>Detail</button>' +
          '</div>' +
          '<div class="card-pad">' +
            (dipinjam.length
              ? '<div class="b-sm muted mb-md">Menampilkan ' + dipinjam.length + ' unit yang sedang keluar.</div>'
              : '') +
          '</div>' +
        '</div>' +

      '</div>';

    body.innerHTML = html;
  }

  function kartuPinjaman(l) {
    var badge = l.overdue
      ? '<span class="badge badge-overdue"><span class="dot"></span>Terlambat ' + l.hariTerlambat + ' hari</span>'
      : '<span class="badge badge-borrowed"><span class="dot"></span>Dipinjam</span>';

    /* Nomor WA dinormalkan ke format internasional tanpa tanda baca */
    var wa = String(l.whatsapp || '').replace(/[^0-9]/g, '');
    if (wa.indexOf('0') === 0) wa = '62' + wa.substring(1);

    var pesanWa = encodeURIComponent(
      'Halo ' + (l.namaPeminjam || '') + ', ' +
      'pengingat peminjaman *' + (l.namaAlat || '') + '* (' + (l.kodeRegister || '') + ') ' +
      'dengan estimasi pengembalian ' + U.fmtTanggal(l.estimasiKembali) + '. ' +
      (l.overdue
        ? 'Alat ini sudah TERLAMBAT ' + l.hariTerlambat + ' hari. Mohon segera dikembalikan ke gudang. '
        : 'Mohon disiapkan pengembaliannya. ') +
      'Terima kasih.'
    );

    var adaWa = wa.length >= 8;
    var adaEmail = !!l.email;

    return '<div class="loan-item" style="cursor:default;align-items:flex-start;">' +
      '<div class="loan-item-body">' +
        '<div class="loan-item-top">' +
          '<span class="loan-item-reg">' + U.esc(l.kodeRegister) + '</span>' + badge +
        '</div>' +
        '<div class="loan-item-name">' + U.esc(l.namaAlat) + '</div>' +
        '<div class="loan-item-sub">' + U.esc(l.namaPeminjam) + ' (' + U.esc(l.badgeId || '—') + ') · ' +
          U.esc(l.perusahaan) + ' · ' + U.esc(l.crew) + '</div>' +
        '<div class="loan-item-sub">Pinjam ' + U.esc(U.fmtTanggal(l.tanggalPinjam)) +
          ' · Kembali ' + U.esc(U.fmtTanggal(l.estimasiKembali)) + '</div>' +
        '<div class="loan-item-contact">' +
          '<span class="loan-item-contact-item">' + ICON('whatsapp', 13) +
            U.esc(l.whatsapp || '—') + '</span>' +
          '<span class="loan-item-contact-item">' + ICON('email', 13) +
            U.esc(l.email || '—') + '</span>' +
        '</div>' +
      '</div>' +

      '<div class="loan-item-actions">' +
        (adaWa
          ? '<a class="contact-btn is-wa" href="https://wa.me/' + wa + '?text=' + pesanWa + '" ' +
              'target="_blank" rel="noopener noreferrer" ' +
              'title="Chat WhatsApp ' + U.esc(l.namaPeminjam) + '" ' +
              'aria-label="Chat WhatsApp ' + U.esc(l.namaPeminjam) + '">' +
              ICON('whatsapp', 18) +
            '</a>'
          : '<span class="contact-btn is-wa is-off" title="Nomor WhatsApp belum diisi">' +
              ICON('whatsapp', 18) + '</span>') +

        (adaEmail
          ? '<button type="button" class="contact-btn is-email" data-act="ingatkan-email" ' +
              'data-id="' + U.esc(l.id) + '" data-nama="' + U.esc(l.namaPeminjam) + '" ' +
              'data-email="' + U.esc(l.email) + '" ' +
              'title="Kirim email pengingat ke ' + U.esc(l.email) + '" ' +
              'aria-label="Kirim email pengingat ke ' + U.esc(l.namaPeminjam) + '">' +
              ICON('email', 18) +
            '</button>'
          : '<span class="contact-btn is-email is-off" title="Email belum diisi">' +
              ICON('email', 18) + '</span>') +
      '</div>' +
    '</div>';
  }

  /* ======================================================================
     RENDER: DATABASE KARYAWAN
     ====================================================================== */
  function renderKaryawan() {
    var body = U.$('#tab-body');
    if (!body || st.tab !== 'employees') return;

    if (!st.employees.length) {
      body.innerHTML = U.emptyState({
        icon: 'people',
        title: st.q ? 'Karyawan tidak ditemukan' : 'Belum ada karyawan terdaftar',
        sub: st.q ? 'Coba kata kunci lain.' : 'Daftarkan karyawan agar data peminjam bisa terisi otomatis saat transaksi.',
        actionHtml: st.q ? '' :
          '<button type="button" class="btn btn-primary mt-sm" data-act="empty-add">' +
            ICON('person', 18) + '<span>Tambah Karyawan</span></button>'
      });
      return;
    }

    var rows = st.employees.map(function (k) {
      return '<tr>' +
        '<td><div class="cell-title">' + U.esc(k.nama) + '</div>' +
          '<div class="cell-sub mono">' + U.esc(k.badgeId) + '</div></td>' +
        '<td><span class="tag">' + U.esc(k.perusahaan) + '</span></td>' +
        '<td>' + U.esc(k.crew) + '</td>' +
        '<td class="mono b-sm">' + U.esc(k.whatsapp) + '</td>' +
        '<td class="b-sm">' + U.esc(k.email) + '</td>' +
        '<td class="text-right"><div class="row-actions">' +
          '<button type="button" class="btn btn-secondary btn-sm" data-act="emp-edit" ' +
            'data-id="' + U.esc(k.id) + '" aria-label="Ubah ' + U.esc(k.nama) + '">' + ICON('edit', 15) + '</button>' +
          '<button type="button" class="btn btn-danger-soft btn-sm" data-act="emp-delete" ' +
            'data-id="' + U.esc(k.id) + '" data-nama="' + U.esc(k.nama) + '" ' +
            'aria-label="Hapus ' + U.esc(k.nama) + '">' + ICON('trash', 15) + '</button>' +
        '</div></td>' +
      '</tr>';
    }).join('');

    var cards = st.employees.map(function (k) {
      return '<div class="emp-card">' +
        '<div class="emp-card-top">' +
          '<div class="avatar">' + U.esc(U.inisial(k.nama)) + '</div>' +
          '<div class="flex-1">' +
            '<div class="emp-card-name">' + U.esc(k.nama) + '</div>' +
            '<div class="emp-card-badge">' + U.esc(k.badgeId) + '</div>' +
          '</div>' +
          '<span class="tag">' + U.esc(k.perusahaan) + '</span>' +
        '</div>' +
        '<div class="emp-card-grid">' +
          '<div><div class="k">Crew</div><div class="v">' + U.esc(k.crew) + '</div></div>' +
          '<div><div class="k">WhatsApp</div><div class="v">' + U.esc(k.whatsapp) + '</div></div>' +
          '<div style="grid-column:1/-1;"><div class="k">Email</div><div class="v">' + U.esc(k.email) + '</div></div>' +
        '</div>' +
        '<div class="row-actions" style="justify-content:flex-start;">' +
          '<button type="button" class="btn btn-secondary btn-sm" data-act="emp-edit" ' +
            'data-id="' + U.esc(k.id) + '">' + ICON('edit', 15) + '<span>Ubah</span></button>' +
          '<button type="button" class="btn btn-danger-soft btn-sm" data-act="emp-delete" ' +
            'data-id="' + U.esc(k.id) + '" data-nama="' + U.esc(k.nama) + '">' +
            ICON('trash', 15) + '<span>Hapus</span></button>' +
        '</div>' +
      '</div>';
    }).join('');

    body.innerHTML =
      '<div class="table-wrap">' +
        '<div class="table-scroll"><table class="data">' +
          '<thead><tr><th>Karyawan</th><th>Perusahaan</th><th>Crew</th>' +
            '<th>WhatsApp</th><th>Email</th><th class="text-right">Aksi</th></tr></thead>' +
          '<tbody>' + rows + '</tbody>' +
        '</table></div>' +
      '</div>' +
      '<div class="emp-list">' + cards + '</div>';
  }

  /* ======================================================================
     MODAL: DETAIL ALAT & BARCODE
     ====================================================================== */
  function bukaDetailAlat(id) {
    if (!id) return;

    var h = U.modal({
      title: 'Detail Alat',
      subtitle: 'Informasi unit dan label barcode',
      glyph: 'barcode',
      size: 'wide',
      bodyHtml: U.loadingBlock('Memuat detail alat…')
    });

    API.getTool(id)
      .then(function (d) {
        var t = d.tool;
        renderDetailAlat(h, t);
      })
      .catch(function (err) {
        h.body.innerHTML = U.emptyState({ icon: 'error', title: 'Gagal memuat', sub: err.message });
      });
  }

  function renderDetailAlat(h, t) {
    var badge = U.badgeStatus(t.status);

    var subHtml = '';
    if (t.subItems && t.subItems.length) {
      subHtml =
        '<div class="mt-md">' +
          '<div class="eyebrow">Isi Paket / Sub-item (' + t.subItems.length + ')</div>' +
          '<div class="label-sheet">' +
            t.subItems.map(function (s) {
              return '<div class="label-item">' +
                '<div class="label-name">' + U.esc(s.nama) + '</div>' +
                '<div class="label-bc" data-kode="' + U.esc(s.kodeRegister) + '"></div>' +
                '<div class="label-code">' + U.esc(s.kodeRegister) + '</div>' +
                '<div class="mt-sm">' + U.badgeHtml(s.status) + '</div>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</div>';
    }

    var loanHtml = '';
    if (t.loan) {
      loanHtml =
        '<div class="modal-alert ' + (t.loan.overdue ? 'is-overdue' : 'is-warning') + ' mt-md">' +
          ICON(t.loan.overdue ? 'warning' : 'clock', 18) +
          '<div>' +
            '<strong>Sedang dipinjam oleh ' + U.esc(t.loan.namaPeminjam) + '</strong><br>' +
            U.esc(t.loan.perusahaan) + ' · ' + U.esc(t.loan.crew) + '<br>' +
            'Estimasi kembali: ' + U.esc(U.fmtTanggal(t.loan.estimasiKembali)) +
            (t.loan.overdue ? ' — <strong>terlambat ' + t.loan.hariTerlambat + ' hari</strong>' : '') +
          '</div>' +
        '</div>';
    }

    h.body.innerHTML =
      '<div class="picked-tool mb-md">' +
        '<div class="picked-thumb">' +
          (t.fotoUrl ? '<img src="' + U.esc(t.fotoUrl) + '" alt="' + U.esc(t.nama) + '">'
            : '<div class="tool-thumb-placeholder">' + ICON('tools', 26) + '</div>') +
        '</div>' +
        '<div class="picked-body">' +
          '<div class="picked-name">' + U.esc(t.nama) + '</div>' +
          '<div class="picked-reg">Nomor Register: <strong>' + U.esc(t.kodeRegister) + '</strong></div>' +
          '<div class="flex items-center gap-sm mt-sm">' +
            '<span class="badge ' + badge.cls + '"><span class="dot"></span>' + U.esc(badge.label) + '</span>' +
            (t.kategori ? '<span class="tag">' + U.esc(t.kategori) + '</span>' : '') +
            (t.lokasi ? '<span class="tag">' + ICON('location', 12) + ' ' + U.esc(t.lokasi) + '</span>' : '') +
          '</div>' +
        '</div>' +
      '</div>' +

      loanHtml +

      (t.deskripsi ? '<p class="b-md muted mt-md">' + U.esc(t.deskripsi) + '</p>' : '') +

      '<div class="mt-md">' +
        '<div class="eyebrow">Label Barcode</div>' +
        '<div class="barcode-box">' +
          '<div class="barcode-render" id="detail-barcode"></div>' +
          '<div class="barcode-code">' + U.esc(t.kodeRegister) + '</div>' +
        '</div>' +
      '</div>' +

      subHtml +

      '<div class="info-list mt-md">' +
        '<div class="info-row"><span class="k">Dibuat</span>' +
          '<span class="v">' + U.esc(U.fmtTanggal(t.createdAt) || '—') + '</span></div>' +
        '<div class="info-row"><span class="k">Terakhir diperbarui</span>' +
          '<span class="v">' + U.esc(U.fmtTanggal(t.updatedAt) || '—') + '</span></div>' +
      '</div>';

    /* tombol footer */
    var foot = document.createElement('div');
    foot.className = 'modal-foot';
    foot.innerHTML =
      '<button type="button" class="btn btn-secondary" data-act="unduh">' +
        ICON('download', 17) + '<span>Unduh PNG</span></button>' +
      '<button type="button" class="btn btn-secondary" data-act="cetak">' +
        ICON('print', 17) + '<span>Cetak Label</span></button>' +
      '<button type="button" class="btn btn-primary" data-act="ubah">' +
        ICON('edit', 17) + '<span>Ubah Data</span></button>';
    h.dialog.appendChild(foot);

    /* render barcode utama + sub-item */
    Barcode.render(U.$('#detail-barcode', h.root), t.kodeRegister, { height: 72, displayValue: false });
    U.$$('.label-bc', h.root).forEach(function (n) {
      Barcode.render(n, n.dataset.kode, { height: 40, displayValue: false, moduleWidth: 1.5 });
    });

    /* aksi */
    U.$('[data-act="unduh"]', foot).addEventListener('click', function () {
      Barcode.download(t.kodeRegister, 'barcode-' + t.kodeRegister).catch(function (err) {
        U.toast.error(err.message);
      });
    });

    U.$('[data-act="cetak"]', foot).addEventListener('click', function () {
      var items = [{ nama: t.nama, kode: t.kodeRegister }].concat(
        (t.subItems || []).map(function (s) { return { nama: s.nama, kode: s.kodeRegister }; })
      );
      Barcode.print(items, Barcode.loadSavedOpts());
    });

    U.$('[data-act="ubah"]', foot).addEventListener('click', function () {
      h.close();
      bukaFormAlat(t.id);
    });
  }

  /* ======================================================================
     HAPUS ALAT — selalu dengan konfirmasi
     ====================================================================== */
  function hapusAlat(id, nama, kode) {
    var tool = null;
    for (var i = 0; i < st.items.length; i++) {
      if (st.items[i].id === id) { tool = st.items[i]; break; }
    }

    var subItems = (tool && tool.subItems) ? tool.subItems : [];
    var jumlahSub = subItems.length;

    var pesan = 'Alat "' + (nama || '') + '" (' + (kode || '') + ') akan dihapus permanen.';

    if (jumlahSub > 0) {
      var namaSub = subItems.slice(0, 6).map(function (s) { return '• ' + s.nama; }).join('\n');
      pesan += '\n\nSub-item berikut ikut terhapus (' + jumlahSub + ' unit):\n' + namaSub +
        (jumlahSub > 6 ? '\n• …dan ' + (jumlahSub - 6) + ' lainnya' : '');
    }

    pesan += '\n\nRiwayat transaksi lama tetap tersimpan di spreadsheet.';

    U.confirm({
      title: 'Hapus alat ini?',
      message: pesan,
      confirmText: 'Ya, hapus',
      cancelText: 'Batal',
      danger: true,
      glyph: 'trash',
      tone: 'error'
    }).then(function (ya) {
      if (!ya) return;

      U.toast.info('Menghapus…', 'Mohon tunggu');

      API.deleteTool(id)
        .then(function () {
          U.toast.success('"' + (nama || 'alat') + '" berhasil dihapus.', 'Alat Dihapus');
          muatSemua();
        })
        .catch(function (err) {
          if (err.code === 'ALAT_DIPINJAM') {
            U.toast.error('Alat sedang dipinjam. Proses pengembalian dulu sebelum menghapus.');
          } else {
            U.toast.error(err.message || 'Gagal menghapus alat.');
          }
        });
    });
  }

  function hapusSemuaAlat() {
    if (!st.items.length) {
      U.toast.warning('Belum ada alat untuk dihapus.');
      return;
    }

    var total = st.stats && st.stats.total ? st.stats.total : st.items.length;
    var dipinjam = st.items.filter(function (a) { return a.transaksiAktifId; });

    var pesan = 'SELURUH data peralatan akan dihapus permanen — ' + total + ' unit ' +
      'termasuk semua sub-item.\n';

    if (dipinjam.length) {
      var daftar = dipinjam.slice(0, 6).map(function (a) {
        return '• ' + a.nama + ' (' + a.kodeRegister + ')';
      }).join('\n');
      pesan += '\n' + dipinjam.length + ' alat SEDANG DIPINJAM dan akan dilewati:\n' + daftar +
        (dipinjam.length > 6 ? '\n• …dan ' + (dipinjam.length - 6) + ' lainnya' : '') + '\n';
    }

    pesan += '\nTindakan ini tidak bisa dibatalkan. Riwayat transaksi lama tetap tersimpan.';

    U.confirm({
      title: 'Hapus SEMUA alat?',
      message: pesan,
      confirmText: 'Ya, hapus semua',
      cancelText: 'Batal',
      danger: true,
      glyph: 'warning',
      tone: 'error'
    }).then(function (ya) {
      if (!ya) return;

      /* konfirmasi kedua untuk tindakan paling berbahaya */
      U.confirm({
        title: 'Konfirmasi terakhir',
        message: 'Ketik "Ya" pada dialog berikut hanya jika Anda benar-benar yakin. ' +
          'Semua ' + total + ' unit alat akan hilang dari daftar.',
        confirmText: 'Ya, saya yakin',
        cancelText: 'Batalkan',
        danger: true,
        glyph: 'error',
        tone: 'error'
      }).then(function (yakin) {
        if (!yakin) return;

        U.toast.info('Menghapus semua alat…', 'Mohon tunggu');

        API.deleteAllTools()
          .then(function (r) {
            var msg = r.terhapus + ' unit berhasil dihapus.';
            if (r.dilewati > 0) {
              msg += ' ' + r.dilewati + ' unit dilewati karena sedang dipinjam.';
            }
            U.toast.success(msg, 'Hapus Semua Selesai');
            muatSemua();
          })
          .catch(function (err) {
            U.toast.error(err.message || 'Gagal menghapus semua alat.');
          });
      });
    });
  }

  /* ======================================================================
     EMAIL PENGINGAT — dari tombol email di Monitoring Status
     ====================================================================== */
  function kirimPengingatEmail(btn) {
    var id = btn.dataset.id;
    var nama = btn.dataset.nama;
    var email = btn.dataset.email;

    U.confirm({
      title: 'Kirim email pengingat?',
      message: 'Email pengingat akan dikirim ke ' + nama + ' (' + email + ') ' +
        'berisi detail peminjaman dan batas waktu pengembalian.',
      confirmText: 'Ya, kirim email',
      cancelText: 'Batal',
      glyph: 'email',
      tone: 'warning'
    }).then(function (ya) {
      if (!ya) return;

      U.setBusy(btn, true, '');

      API.kirimPengingatSatu(id)
        .then(function (r) {
          U.setBusy(btn, false);

          var detail = r.overdue
            ? 'Pengingat keterlambatan (' + r.hariTerlambat + ' hari) terkirim.'
            : 'Pengingat batas waktu terkirim.';

          U.toast.success(detail + ' Tujuan: ' + r.email, 'Email Terkirim');
          muatSemua();
        })
        .catch(function (err) {
          U.setBusy(btn, false);
          U.toast.error(err.message || 'Gagal mengirim email.');
        });
    });
  }

  /* ======================================================================
     MODAL: FORM ALAT
     ====================================================================== */
  function bukaFormAlat(id) {
    var edit = !!id;
    var fotoData = null;
    var subItems = [];
    var existing = null;

    var h = U.modal({
      title: edit ? 'Ubah Data Alat' : 'Tambah Alat Baru',
      subtitle: edit ? 'Perbarui informasi unit dan isi paket' : 'Daftarkan peralatan baru ke gudang',
      glyph: edit ? 'edit' : 'plus',
      size: 'wide',
      bodyHtml: edit ? U.loadingBlock('Memuat data alat…') : formAlatHtml(null, []),
      footerHtml:
        '<button type="button" class="btn btn-secondary" data-act="batal">Batal</button>' +
        '<button type="button" class="btn btn-primary" data-act="simpan">' +
          ICON('save', 17) + '<span>' + (edit ? 'Simpan Perubahan' : 'Simpan & Buat Barcode') + '</span></button>'
    });

    function siapkan(tool) {
      existing = tool;
      if (tool) {
        subItems = (tool.subItems || []).map(function (s) {
          return { id: s.id, nama: s.nama, kodeRegister: s.kodeRegister };
        });
        if (tool.fotoUrl) h.root.dataset.fotoLama = tool.fotoUrl;
      }
      h.body.innerHTML = formAlatHtml(tool, subItems);
      bindFormAlat(h, function () { return subItems; }, function (v) { subItems = v; },
        function (fd) { fotoData = fd; }, function () { return fotoData; });
      renderSubItems(h, subItems);
    }

    if (edit) {
      API.getTool(id).then(function (d) { siapkan(d.tool); }).catch(function (err) {
        h.body.innerHTML = U.emptyState({ icon: 'error', title: 'Gagal memuat', sub: err.message });
      });
    } else {
      siapkan(null);
    }

    /* tombol simpan */
    U.$('[data-act="batal"]', h.root).addEventListener('click', function () { h.close(); });

    U.$('[data-act="simpan"]', h.root).addEventListener('click', function () {
      simpanAlat(h, edit, existing, fotoData, subItems);
    });
  }

  function formAlatHtml(tool, subs) {
    return '' +
      '<div class="field">' +
        '<label class="field-label" for="alat-nama">Nama Barang <span class="req">*</span></label>' +
        '<input class="input" id="alat-nama" type="text" placeholder="Contoh: Bor Listrik Cordless Bosch" ' +
          'value="' + U.esc(tool ? tool.nama : '') + '" maxlength="120" required>' +
      '</div>' +

      '<div class="field">' +
        '<label class="field-label" for="alat-deskripsi">Deskripsi Barang</label>' +
        '<textarea class="textarea" id="alat-deskripsi" rows="2" maxlength="400" ' +
          'placeholder="Opsional — catatan singkat tentang alat ini">' +
          U.esc(tool ? tool.deskripsi : '') + '</textarea>' +
      '</div>' +

      '<div class="field-row">' +
        '<div class="field">' +
          '<label class="field-label" for="alat-kategori">Kategori</label>' +
          '<input class="input" id="alat-kategori" type="text" list="kategori-list" ' +
            'placeholder="Contoh: Power Tools" value="' + U.esc(tool ? tool.kategori : '') + '" maxlength="60">' +
          '<datalist id="kategori-list">' +
            '<option value="Power Tools"></option><option value="Hand Tools"></option>' +
            '<option value="Measuring"></option><option value="Safety"></option>' +
            '<option value="Lifting"></option><option value="Lainnya"></option>' +
          '</datalist>' +
        '</div>' +
        '<div class="field">' +
          '<label class="field-label" for="alat-lokasi">Lokasi Penyimpanan</label>' +
          '<input class="input" id="alat-lokasi" type="text" placeholder="Contoh: Rak A-01" ' +
            'value="' + U.esc(tool ? tool.lokasi : '') + '" maxlength="60">' +
        '</div>' +
      '</div>' +

      '<div class="field">' +
        '<label class="field-label" for="alat-foto">Foto Alat ' +
          (tool ? '' : '<span class="req">*</span>') + '</label>' +
        '<div id="foto-slot"></div>' +
        (tool && tool.fotoUrl
          ? '<div class="input-note">Biarkan kosong bila foto tidak ingin diganti.</div>'
          : '<div class="input-note">Foto wajib untuk alat baru. Ambil langsung dari kamera atau unggah file JPG/PNG.</div>') +
      '</div>' +

      '<div class="field">' +
        '<label class="field-label">Daftar Sub-Item / Isi Paket</label>' +
        '<div class="input-note" style="margin-top:0;margin-bottom:0.5rem;">' +
          'Opsional. Isi bila alat berupa paket — setiap sub-item mendapat nomor register &amp; barcode sendiri.' +
        '</div>' +
        '<div id="sub-list"></div>' +
        '<div class="flex gap-sm mt-sm">' +
          '<input class="input" id="sub-input" type="text" placeholder="Nama sub-item, mis. Obeng Plus" maxlength="80">' +
          '<button type="button" class="btn btn-secondary" data-act="sub-add" style="flex:none;">' +
            ICON('plus', 17) + '<span>Tambah</span></button>' +
        '</div>' +
      '</div>' +

      (tool && tool.kodeRegister
        ? '<div class="modal-alert is-info">' + ICON('barcode', 18) +
            '<div>Nomor register alat ini: <strong>' + U.esc(tool.kodeRegister) + '</strong>. ' +
            'Nomor register tidak berubah saat data diubah.</div></div>'
        : '');
  }

  function bindFormAlat(h, getSubs, setSubs, setFoto, getFoto) {
    var slot = U.$('#foto-slot', h.root);
    var fotoPreview = null;

    function gambarUploader() {
      if (fotoPreview) {
        slot.innerHTML =
          '<div class="uploader-preview">' +
            '<img src="' + fotoPreview.dataUrl + '" alt="Pratinjau foto alat">' +
            '<div class="uploader-preview-bar">' +
              '<span>' + U.esc(fotoPreview.nama) + ' · ' + U.ukuranTeks(fotoPreview.ukuran) + '</span>' +
              '<button type="button" class="btn btn-secondary btn-sm" data-act="ganti-foto">Ganti</button>' +
            '</div>' +
          '</div>';
        U.$('[data-act="ganti-foto"]', slot).addEventListener('click', function () {
          fotoPreview = null;
          setFoto(null);
          gambarUploader();
        });
        return;
      }

      var existingUrl = h.root.dataset.fotoLama || '';

      slot.innerHTML =
        (existingUrl
          ? '<div class="uploader-preview mb-md" style="aspect-ratio:16/7;">' +
              '<img src="' + U.esc(existingUrl) + '" alt="Foto saat ini"></div>'
          : '') +
        '<div class="uploader">' +
          '<input type="file" accept="image/*" capture="environment" data-role="foto-input">' +
          '<div class="uploader-glyph">' + ICON('camera-plus', 22) + '</div>' +
          '<div class="uploader-title">Klik untuk ambil foto atau unggah gambar</div>' +
          '<div class="uploader-sub">Format JPG, PNG (Maks. 6 MB) · Otomatis dikompres</div>' +
        '</div>';

      var input = U.$('[data-role="foto-input"]', slot);
      input.addEventListener('change', function () {
        var file = input.files && input.files[0];
        if (file) proses(file);
      });

      var drop = U.$('.uploader', slot);
      ['dragover', 'dragenter'].forEach(function (ev) {
        drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('is-drag'); });
      });
      ['dragleave', 'drop'].forEach(function (ev) {
        drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('is-drag'); });
      });
      drop.addEventListener('drop', function (e) {
        var file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (file) proses(file);
      });
    }

    function proses(file) {
      U.siapkanFoto(file)
        .then(function (hasil) {
          fotoPreview = hasil;
          setFoto(hasil);
          gambarUploader();
        })
        .catch(function (err) { U.toast.error(err.message); });
    }

    gambarUploader();

    /* --- sub-item --- */
    U.$('[data-act="sub-add"]', h.root).addEventListener('click', function () {
      tambahSub(h, getSubs, setSubs);
    });

    var subInput = U.$('#sub-input', h.root);
    if (subInput) {
      subInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); tambahSub(h, getSubs, setSubs); }
      });
    }

    U.$('#sub-list', h.root).addEventListener('click', function (e) {
      var btn = e.target.closest('[data-sub-del]');
      if (!btn) return;
      var subs = getSubs().slice();
      subs.splice(Number(btn.dataset.subDel), 1);
      setSubs(subs);
      renderSubItems(h, subs);
    });
  }

  function tambahSub(h, getSubs, setSubs) {
    var input = U.$('#sub-input', h.root);
    var nama = input.value.trim();
    if (!nama) { input.focus(); return; }

    var subs = getSubs().slice();
    if (subs.some(function (s) { return s.nama.toLowerCase() === nama.toLowerCase(); })) {
      U.toast.warning('Sub-item dengan nama itu sudah ada.');
      input.select();
      return;
    }

    subs.push({ id: '', nama: nama });
    setSubs(subs);
    input.value = '';
    input.focus();
    renderSubItems(h, subs);
  }

  function renderSubItems(h, subs) {
    var list = U.$('#sub-list', h.root);
    if (!list) return;

    if (!subs.length) {
      list.innerHTML = '<div class="b-sm muted" style="padding:0.5rem 0;">Belum ada sub-item.</div>';
      return;
    }

    list.innerHTML = subs.map(function (s, i) {
      return '<div class="flex items-center gap-sm" style="padding:0.5rem 0.75rem;' +
        'border:1px solid var(--border);border-radius:8px;margin-bottom:0.375rem;background:#fff;">' +
        '<span class="b-md mono" style="color:var(--muted);min-width:22px;">' + (i + 1) + '.</span>' +
        '<span class="b-md flex-1">' + U.esc(s.nama) + '</span>' +
        (s.kodeRegister ? '<span class="tag mono">' + U.esc(s.kodeRegister) + '</span>' : '') +
        '<button type="button" class="btn btn-ghost btn-sm" data-sub-del="' + i + '" ' +
          'aria-label="Hapus sub-item">' + ICON('close', 15) + '</button>' +
      '</div>';
    }).join('');
  }

  function simpanAlat(h, edit, existing, fotoData, subItems) {
    var nama = U.$('#alat-nama', h.root).value.trim();
    var deskripsi = U.$('#alat-deskripsi', h.root).value.trim();
    var kategori = U.$('#alat-kategori', h.root).value.trim();
    var lokasi = U.$('#alat-lokasi', h.root).value.trim();

    if (!nama) {
      U.toast.warning('Nama barang wajib diisi.');
      U.$('#alat-nama', h.root).focus();
      return;
    }

    if (!edit && !fotoData) {
      U.toast.warning('Foto alat wajib diunggah untuk alat baru.');
      var slot = U.$('#foto-slot', h.root);
      if (slot && typeof slot.scrollIntoView === 'function') {
        slot.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    var payload = {
      nama: nama,
      deskripsi: deskripsi,
      kategori: kategori,
      lokasi: lokasi,
      subItems: subItems.map(function (s) { return { id: s.id || '', nama: s.nama }; })
    };

    if (edit && existing) payload.id = existing.id;
    if (fotoData) { payload.foto = fotoData.dataUrl; payload.fotoMime = 'image/jpeg'; }

    var btn = U.$('[data-act="simpan"]', h.root);
    U.setBusy(btn, true, 'Menyimpan…');

    API.saveTool(payload)
      .then(function (d) {
        U.setBusy(btn, false);
        h.close();
        U.toast.success(
          edit ? 'Data alat berhasil diperbarui.' :
            'Alat baru tersimpan dengan nomor register ' + (d.tool ? d.tool.kodeRegister : '') + '.',
          edit ? 'Tersimpan' : 'Alat Ditambahkan'
        );
        muatSemua();
        if (window.App) window.App.setOverdue(0);

        /* setelah tambah baru, tawarkan cetak barcode */
        if (!edit && d.tool) {
          setTimeout(function () { tawarkanCetak(d.tool); }, 400);
        }
      })
      .catch(function (err) {
        U.setBusy(btn, false);
        U.toast.error(err.message || 'Gagal menyimpan alat.');
      });
  }

  function tawarkanCetak(tool) {
    var subs = tool.subItems || [];
    U.modal({
      title: 'Cetak Label Barcode?',
      subtitle: tool.kodeRegister + ' · ' + tool.nama,
      glyph: 'barcode',
      glyphTone: 'success',
      bodyHtml:
        '<div class="barcode-box mb-md">' +
          '<div id="baru-barcode"></div>' +
          '<div class="barcode-code">' + U.esc(tool.kodeRegister) + '</div>' +
        '</div>' +
        (subs.length
          ? '<div class="modal-alert is-info">' + ICON('info', 18) +
              '<div>Alat ini memiliki <strong>' + subs.length + ' sub-item</strong>. ' +
              'Label semua sub-item akan ikut dicetak.</div></div>'
          : ''),
      footerHtml:
        '<button type="button" class="btn btn-secondary" data-act="nanti">Nanti Saja</button>' +
        '<button type="button" class="btn btn-primary" data-act="cetak">' +
          ICON('print', 17) + '<span>Cetak Label</span></button>',
      onMount: function (body, api) {
        Barcode.render(U.$('#baru-barcode', api.root), tool.kodeRegister, { height: 72, displayValue: false });

        U.$('[data-act="nanti"]', api.root).addEventListener('click', function () { api.close(); });
        U.$('[data-act="cetak"]', api.root).addEventListener('click', function () {
          Barcode.print(
            [{ nama: tool.nama, kode: tool.kodeRegister }].concat(
              subs.map(function (s) { return { nama: s.nama, kode: s.kodeRegister }; })
            ),
            Barcode.loadSavedOpts()
          );
          api.close();
        });
      }
    });
  }

  /* ======================================================================
     MODAL: FORM KARYAWAN
     ====================================================================== */
  function bukaFormKaryawan(id) {
    var edit = !!id;
    var data = null;

    if (edit) {
      data = null;
      for (var i = 0; i < st.employees.length; i++) {
        if (st.employees[i].id === id) { data = st.employees[i]; break; }
      }
    }

    var h = U.modal({
      title: edit ? 'Ubah Data Karyawan' : 'Tambah Karyawan',
      subtitle: 'Data ini dipakai untuk pengisian otomatis saat transaksi',
      glyph: edit ? 'edit' : 'person',
      size: '',
      bodyHtml: formKaryawanHtml(data),
      footerHtml:
        '<button type="button" class="btn btn-secondary" data-act="batal">Batal</button>' +
        '<button type="button" class="btn btn-primary" data-act="simpan">' +
          ICON('save', 17) + '<span>' + (edit ? 'Simpan Perubahan' : 'Simpan Karyawan') + '</span></button>'
    });

    U.$('[data-act="batal"]', h.root).addEventListener('click', function () { h.close(); });

    U.$('[data-act="simpan"]', h.root).addEventListener('click', function () {
      var payload = {
        nama: U.$('#kr-nama', h.root).value.trim(),
        badgeId: U.$('#kr-badge', h.root).value.trim(),
        whatsapp: U.$('#kr-wa', h.root).value.trim(),
        email: U.$('#kr-email', h.root).value.trim(),
        perusahaan: (U.$('input[name="kr-perusahaan"]:checked', h.root) || {}).value || '',
        crew: (U.$('input[name="kr-crew"]:checked', h.root) || {}).value || ''
      };
      if (edit && data) payload.id = data.id;

      if (!payload.nama) { U.toast.warning('Nama karyawan wajib diisi.'); U.$('#kr-nama', h.root).focus(); return; }
      if (!payload.badgeId) { U.toast.warning('ID Badge wajib diisi.'); U.$('#kr-badge', h.root).focus(); return; }
      if (!payload.whatsapp) { U.toast.warning('Nomor WhatsApp wajib diisi.'); U.$('#kr-wa', h.root).focus(); return; }
      if (!payload.email || payload.email.indexOf('@') < 0) {
        U.toast.warning('Email tidak valid.'); U.$('#kr-email', h.root).focus(); return;
      }
      if (!payload.perusahaan) { U.toast.warning('Pilih perusahaan.'); return; }
      if (!payload.crew) { U.toast.warning('Pilih crew.'); return; }

      var btn = U.$('[data-act="simpan"]', h.root);
      U.setBusy(btn, true, 'Menyimpan…');

      API.saveEmployee(payload)
        .then(function () {
          U.setBusy(btn, false);
          h.close();
          U.toast.success(edit ? 'Data karyawan diperbarui.' : payload.nama + ' berhasil ditambahkan.',
            edit ? 'Tersimpan' : 'Karyawan Ditambahkan');
          muatSemua();
        })
        .catch(function (err) {
          U.setBusy(btn, false);
          U.toast.error(err.message || 'Gagal menyimpan karyawan.');
        });
    });
  }

  function formKaryawanHtml(k) {
    k = k || {};
    var perusahaan = k.perusahaan || '';
    var crew = k.crew || '';

    function radioPerusahaan(v, label) {
      return '<label class="radio-opt">' +
        '<input type="radio" name="kr-perusahaan" value="' + v + '"' +
          (perusahaan === v ? ' checked' : '') + '>' +
        '<span class="radio-dot"></span><span>' + label + '</span></label>';
    }

    function radioCrew(v) {
      return '<label class="radio-opt">' +
        '<input type="radio" name="kr-crew" value="' + v + '"' + (crew === v ? ' checked' : '') + '>' +
        '<span class="radio-dot"></span><span>' + v + '</span></label>';
    }

    return '' +
      '<div class="field">' +
        '<label class="field-label" for="kr-nama">Nama Karyawan <span class="req">*</span></label>' +
        '<input class="input" id="kr-nama" type="text" placeholder="Nama lengkap" ' +
          'value="' + U.esc(k.nama || '') + '" maxlength="80">' +
      '</div>' +

      '<div class="field">' +
        '<label class="field-label" for="kr-badge">ID Badge <span class="req">*</span></label>' +
        '<input class="input" id="kr-badge" type="text" placeholder="Contoh: EMP-1042" ' +
          'value="' + U.esc(k.badgeId || '') + '" maxlength="30">' +
        '<div class="input-note">Harus unik — dipakai untuk pencarian cepat saat peminjaman.</div>' +
      '</div>' +

      '<div class="field-row">' +
        '<div class="field">' +
          '<label class="field-label" for="kr-wa">Nomor WhatsApp <span class="req">*</span></label>' +
          '<input class="input" id="kr-wa" type="tel" placeholder="+62 812-3456-7890" ' +
            'value="' + U.esc(k.whatsapp || '') + '" maxlength="24">' +
        '</div>' +
        '<div class="field">' +
          '<label class="field-label" for="kr-email">Email Pribadi <span class="req">*</span></label>' +
          '<input class="input" id="kr-email" type="email" placeholder="nama@perusahaan.co.id" ' +
            'value="' + U.esc(k.email || '') + '" maxlength="80">' +
        '</div>' +
      '</div>' +

      '<div class="field">' +
        '<label class="field-label">Nama Perusahaan <span class="req">*</span></label>' +
        '<div class="radio-group">' + radioPerusahaan('PT AMIN', 'PT AMIN') +
          radioPerusahaan('PT LIP', 'PT LIP') + '</div>' +
      '</div>' +

      '<div class="field">' +
        '<label class="field-label">Crew <span class="req">*</span></label>' +
        '<div class="radio-group">' + radioCrew('Crew A') + radioCrew('Crew B') + radioCrew('Crew C') + '</div>' +
      '</div>' +

      '<div class="input-note">Email dipakai untuk mengirim konfirmasi peminjaman dan pengingat pengembalian.</div>';
  }

  function hapusKaryawan(id, nama) {
    U.confirm({
      title: 'Hapus karyawan?',
      message: 'Data "' + (nama || '') + '" akan dihapus permanen. Riwayat transaksi lama tetap tersimpan.',
      confirmText: 'Ya, hapus',
      danger: true,
      glyph: 'trash',
      tone: 'error'
    }).then(function (ya) {
      if (!ya) return;
      API.deleteEmployee(id)
        .then(function () {
          U.toast.success('Karyawan dihapus.');
          muatKaryawan();
          muatJumlahKaryawan();
        })
        .catch(function (err) { U.toast.error(err.message); });
    });
  }

  /* ======================================================================
     PENCARIAN GLOBAL (dipanggil dari topbar)
     ====================================================================== */
  function applyGlobalSearch(q) {
    st.q = q;
    if (st.tab === 'employees') { st.tab = 'tools'; }
    renderTools();
  }

  function searchNow(q) {
    st.q = q;
    if (st.tab === 'employees') { st.tab = 'tools'; }
    renderTools();
  }

  /* ======================================================================
     ERROR
     ====================================================================== */
  function handleError(err) {
    var body = U.$('#tab-body');
    if (!body) return;

    if (err.code === 'UNAUTHENTICATED' || err.code === 'SESSION_EXPIRED') {
      U.toast.error('Sesi berakhir. Silakan login kembali.');
      window.App.renderLogin();
      return;
    }

    body.innerHTML = U.emptyState({
      icon: 'error',
      title: 'Gagal memuat data',
      sub: err.message || 'Terjadi kesalahan saat menghubungi server.',
      actionHtml: '<button type="button" class="btn btn-secondary mt-sm" data-act="refresh">' +
        ICON('refresh', 17) + '<span>Coba Lagi</span></button>'
    });

    U.toast.error(err.message || 'Gagal memuat data.');
  }

  window.Views = window.Views || {};
  window.Views.Manage = {
    render: render,
    applyGlobalSearch: applyGlobalSearch,
    searchNow: searchNow
  };
})();
