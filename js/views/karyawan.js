/**
 * ============================================================================
 *  OUR TOOLS — View: Database Karyawan
 *  Menu tersendiri (tidak lagi menumpang di Dashboard Manajemen).
 * ============================================================================
 */
(function () {
  'use strict';

  var U = window.UI;
  var ICON = U.icon;

  var st = {
    root: null,
    employees: [],
    q: '',
    filterPerusahaan: 'all',
    filterCrew: 'all',
    loading: false
  };

  /* ======================================================================
     RENDER
     ====================================================================== */
  function render(root) {
    st.root = root;
    st.employees = [];
    st.q = '';
    st.filterPerusahaan = 'all';
    st.filterCrew = 'all';

    root.innerHTML =
      '<div class="page-head">' +
        '<div class="page-head-text">' +
          '<div class="eyebrow">Basis Data Personalia</div>' +
          '<h1 class="page-title">Database Karyawan</h1>' +
          '<p class="page-sub">Data karyawan dipakai untuk pengisian otomatis saat peminjaman ' +
            'dan pengiriman email notifikasi.</p>' +
        '</div>' +
        '<div class="page-head-actions">' +
          '<button type="button" class="btn btn-secondary" data-act="refresh">' +
            ICON('refresh', 18) + '<span>Perbarui</span></button>' +
          '<button type="button" class="btn btn-primary" data-act="tambah-karyawan">' +
            ICON('person', 18) + '<span>Tambah Karyawan</span></button>' +
        '</div>' +
      '</div>' +

      '<div class="stat-grid" id="kry-stat">' + skeletonStat() + '</div>' +

      '<div class="card">' +
        '<div class="card-head">' +
          '<span class="card-icon">' + ICON('people', 20) + '</span>' +
          '<div class="card-head-text">' +
            '<div class="card-title">Daftar Karyawan</div>' +
            '<div class="card-sub" id="kry-sub">Memuat data…</div>' +
          '</div>' +
        '</div>' +
        '<div class="card-pad">' +
          '<div class="toolbar-row">' +
            '<div class="input-icon flex-1" style="min-width:200px;">' + ICON('search', 18) +
              '<input class="input" id="kry-search" type="search" autocomplete="off" ' +
                'placeholder="Cari nama, ID badge, atau email…">' +
            '</div>' +
            '<select class="select w-auto" id="kry-perusahaan">' +
              '<option value="all">Semua perusahaan</option>' +
              '<option value="PT AMIN">PT AMIN</option>' +
              '<option value="PT LIP">PT LIP</option>' +
            '</select>' +
            '<select class="select w-auto" id="kry-crew">' +
              '<option value="all">Semua crew</option>' +
              '<option value="Crew A">Crew A</option>' +
              '<option value="Crew B">Crew B</option>' +
              '<option value="Crew C">Crew C</option>' +
            '</select>' +
          '</div>' +
          '<div id="kry-list">' + U.loadingBlock('Memuat karyawan…') + '</div>' +
        '</div>' +
      '</div>';

    bind(root);
    muat();

    return { destroy: function () { st.root = null; } };
  }

  function skeletonStat() {
    var out = '';
    for (var i = 0; i < 4; i++) {
      out += '<div class="stat-card"><div class="stat-top">' +
        '<div class="skeleton" style="height:14px;width:60%;"></div>' +
        '<div class="skeleton" style="height:38px;width:38px;border-radius:12px;"></div></div>' +
        '<div class="skeleton" style="height:36px;width:45%;margin-top:6px;"></div></div>';
    }
    return out;
  }

  /* ======================================================================
     MUAT DATA
     ----------------------------------------------------------------------
     Coba lewat 'dashboard' (1 request). Bila backend masih versi lama dan
     belum mengirim 'employees', otomatis fallback ke 'listEmployees'.
     ====================================================================== */
  function muat(manual) {
    st.loading = true;

    API.dashboard()
      .then(function (d) {
        if (d && Array.isArray(d.employees)) {
          st.employees = d.employees;
          st.loading = false;
          renderSemua();
          if (manual) U.toast.success('Data karyawan dimuat ulang.');
          return;
        }
        /* backend lama → ambil terpisah */
        return ambilTerpisah(manual);
      })
      .catch(function () {
        return ambilTerpisah(manual);
      });
  }

  function ambilTerpisah(manual) {
    return API.listEmployees('')
      .then(function (d) {
        st.employees = d.employees || [];
        st.loading = false;
        renderSemua();
        if (manual) U.toast.success('Data karyawan dimuat ulang.');
      })
      .catch(function (err) {
        st.loading = false;
        handleError(err);
      });
  }

  function renderSemua() {
    renderStat();
    renderList();
  }

  /* ======================================================================
     STATISTIK
     ====================================================================== */
  function renderStat() {
    var grid = U.$('#kry-stat', st.root);
    if (!grid) return;

    var total = st.employees.length;
    var amin = st.employees.filter(function (k) { return k.perusahaan === 'PT AMIN'; }).length;
    var lip = st.employees.filter(function (k) { return k.perusahaan === 'PT LIP'; }).length;
    var tanpaKontak = st.employees.filter(function (k) { return !k.email || !k.whatsapp; }).length;

    grid.innerHTML =
      kartuStat('is-total', 'Total Karyawan', 'people', U.angka(total), 'Terdaftar di sistem') +
      kartuStat('is-available', 'PT AMIN', 'person', U.angka(amin), 'Karyawan perusahaan') +
      kartuStat('is-borrowed', 'PT LIP', 'person', U.angka(lip), 'Karyawan perusahaan') +
      kartuStat('is-overdue', 'Kontak Belum Lengkap', 'warning', U.angka(tanpaKontak),
        'Tanpa email / WhatsApp');

    var sub = U.$('#kry-sub', st.root);
    if (sub) {
      sub.textContent = total + ' karyawan terdaftar' +
        (tanpaKontak > 0 ? ' · ' + tanpaKontak + ' belum lengkap kontaknya' : '');
    }
  }

  function kartuStat(tone, label, iconName, value, foot) {
    return '<div class="stat-card ' + tone + '">' +
      '<div class="stat-top">' +
        '<span class="stat-label">' + U.esc(label) + '</span>' +
        '<span class="stat-glyph">' + ICON(iconName, 20) + '</span>' +
      '</div>' +
      '<div class="stat-value">' + U.angka(value) + '</div>' +
      '<div class="stat-foot">' + U.esc(foot) + '</div>' +
    '</div>';
  }

  /* ======================================================================
     DAFTAR
     ====================================================================== */
  function tersaring() {
    var q = st.q.toLowerCase();

    return st.employees.filter(function (k) {
      if (st.filterPerusahaan !== 'all' && k.perusahaan !== st.filterPerusahaan) return false;
      if (st.filterCrew !== 'all' && k.crew !== st.filterCrew) return false;
      if (!q) return true;
      return (k.nama + ' ' + k.badgeId + ' ' + (k.email || '') + ' ' + (k.whatsapp || ''))
        .toLowerCase().indexOf(q) >= 0;
    }).sort(function (a, b) { return a.nama.localeCompare(b.nama); });
  }

  function renderList() {
    var list = U.$('#kry-list', st.root);
    if (!list) return;

    var data = tersaring();

    if (!data.length) {
      var adaFilter = st.q || st.filterPerusahaan !== 'all' || st.filterCrew !== 'all';

      list.innerHTML = U.emptyState({
        icon: adaFilter ? 'search' : 'people',
        title: adaFilter ? 'Tidak ada karyawan cocok' : 'Belum ada karyawan',
        sub: adaFilter
          ? 'Ubah kata kunci atau filter perusahaan/crew.'
          : 'Daftarkan karyawan agar data peminjam bisa terisi otomatis saat transaksi.',
        actionHtml: adaFilter ? '' :
          '<button type="button" class="btn btn-primary mt-sm" data-act="tambah-karyawan">' +
            ICON('person', 18) + '<span>Tambah Karyawan Pertama</span></button>'
      });
      return;
    }

    var baris = data.map(function (k) {
      return '<tr>' +
        '<td><div class="cell-title">' + U.esc(k.nama) + '</div>' +
          '<div class="cell-sub mono">' + U.esc(k.badgeId) + '</div></td>' +
        '<td><span class="tag">' + U.esc(k.perusahaan) + '</span></td>' +
        '<td>' + U.esc(k.crew) + '</td>' +
        '<td class="mono b-sm">' + (k.whatsapp ? U.esc(k.whatsapp) : '<span class="muted">—</span>') + '</td>' +
        '<td class="b-sm">' + (k.email ? U.esc(k.email) : '<span class="muted">—</span>') + '</td>' +
        '<td class="text-right"><div class="row-actions">' +
          '<button type="button" class="btn btn-secondary btn-sm" data-act="kry-edit" ' +
            'data-id="' + U.esc(k.id) + '" aria-label="Ubah ' + U.esc(k.nama) + '">' +
            ICON('edit', 15) + '</button>' +
          '<button type="button" class="btn btn-danger-soft btn-sm" data-act="kry-delete" ' +
            'data-id="' + U.esc(k.id) + '" data-nama="' + U.esc(k.nama) + '" ' +
            'aria-label="Hapus ' + U.esc(k.nama) + '">' + ICON('trash', 15) + '</button>' +
        '</div></td>' +
      '</tr>';
    }).join('');

    var kartu = data.map(function (k) {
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
          '<div><div class="k">WhatsApp</div><div class="v">' +
            (k.whatsapp ? U.esc(k.whatsapp) : '—') + '</div></div>' +
          '<div style="grid-column:1/-1;"><div class="k">Email</div><div class="v">' +
            (k.email ? U.esc(k.email) : '—') + '</div></div>' +
        '</div>' +
        '<div class="row-actions" style="justify-content:flex-start;">' +
          '<button type="button" class="btn btn-secondary btn-sm" data-act="kry-edit" ' +
            'data-id="' + U.esc(k.id) + '">' + ICON('edit', 15) + '<span>Ubah</span></button>' +
          '<button type="button" class="btn btn-danger-soft btn-sm" data-act="kry-delete" ' +
            'data-id="' + U.esc(k.id) + '" data-nama="' + U.esc(k.nama) + '">' +
            ICON('trash', 15) + '<span>Hapus</span></button>' +
        '</div>' +
      '</div>';
    }).join('');

    list.innerHTML =
      '<div class="table-wrap">' +
        '<div class="table-scroll"><table class="data">' +
          '<thead><tr><th>Karyawan</th><th>Perusahaan</th><th>Crew</th>' +
            '<th>WhatsApp</th><th>Email</th><th class="text-right">Aksi</th></tr></thead>' +
          '<tbody>' + baris + '</tbody>' +
        '</table></div>' +
      '</div>' +
      '<div class="emp-list">' + kartu + '</div>';
  }

  /* ======================================================================
     BINDING
     ====================================================================== */
  function bind(root) {
    U.on(root, 'click', '[data-act="refresh"]', function () { muat(true); });

    U.on(root, 'click', '[data-act="tambah-karyawan"]', function () { bukaForm(null); });

    U.on(root, 'click', '[data-act="kry-edit"]', function (e, btn) {
      var k = st.employees.filter(function (x) { return x.id === btn.dataset.id; })[0];
      bukaForm(k || null);
    });

    U.on(root, 'click', '[data-act="kry-delete"]', function (e, btn) {
      hapus(btn.dataset.id, btn.dataset.nama);
    });

    U.on(root, 'input', '#kry-search', U.debounce(function (e, input) {
      st.q = input.value.trim();
      renderList();
    }, 200));

    U.on(root, 'change', '#kry-perusahaan', function (e, sel) {
      st.filterPerusahaan = sel.value;
      renderList();
    });

    U.on(root, 'change', '#kry-crew', function (e, sel) {
      st.filterCrew = sel.value;
      renderList();
    });
  }

  /* ======================================================================
     MODAL: FORM KARYAWAN
     ====================================================================== */
  function bukaForm(k) {
    var edit = !!k;

    var h = U.modal({
      title: edit ? 'Ubah Data Karyawan' : 'Tambah Karyawan',
      subtitle: 'Data ini dipakai untuk pengisian otomatis saat transaksi',
      glyph: edit ? 'edit' : 'person',
      bodyHtml: formHtml(k),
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
      if (edit) payload.id = k.id;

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
          muat();
        })
        .catch(function (err) {
          U.setBusy(btn, false);
          U.toast.error(err.message || 'Gagal menyimpan karyawan.');
        });
    });
  }

  function formHtml(k) {
    k = k || {};
    var perusahaan = k.perusahaan || '';
    var crew = k.crew || '';

    function radioP(v, label) {
      return '<label class="radio-opt">' +
        '<input type="radio" name="kr-perusahaan" value="' + v + '"' +
          (perusahaan === v ? ' checked' : '') + '>' +
        '<span class="radio-dot"></span><span>' + label + '</span></label>';
    }
    function radioC(v) {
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
        '<div class="radio-group">' + radioP('PT AMIN', 'PT AMIN') + radioP('PT LIP', 'PT LIP') + '</div>' +
      '</div>' +
      '<div class="field">' +
        '<label class="field-label">Crew <span class="req">*</span></label>' +
        '<div class="radio-group">' + radioC('Crew A') + radioC('Crew B') + radioC('Crew C') + '</div>' +
      '</div>' +
      '<div class="input-note">Email dipakai untuk konfirmasi peminjaman dan pengingat pengembalian.</div>';
  }

  /* ======================================================================
     HAPUS — dengan konfirmasi
     ====================================================================== */
  function hapus(id, nama) {
    U.confirm({
      title: 'Hapus karyawan?',
      message: 'Data "' + (nama || '') + '" akan dihapus permanen. ' +
        'Riwayat transaksi lama tetap tersimpan.',
      confirmText: 'Ya, hapus',
      cancelText: 'Batal',
      danger: true,
      glyph: 'trash',
      tone: 'error'
    }).then(function (ya) {
      if (!ya) return;

      U.toast.info('Menghapus…', 'Mohon tunggu');

      API.deleteEmployee(id)
        .then(function () {
          U.toast.success('"' + (nama || 'karyawan') + '" berhasil dihapus.', 'Karyawan Dihapus');
          muat();
        })
        .catch(function (err) {
          if (err.code === 'KARYAWAN_PINJAM') {
            U.toast.error('Karyawan masih memiliki alat yang dipinjam. ' +
              'Proses pengembalian dulu sebelum menghapus.');
          } else {
            U.toast.error(err.message || 'Gagal menghapus karyawan.');
          }
        });
    });
  }

  /* ======================================================================
     ERROR
     ====================================================================== */
  function handleError(err) {
    var list = U.$('#kry-list', st.root);
    if (!list) return;

    if (err.code === 'UNAUTHENTICATED' || err.code === 'SESSION_EXPIRED') {
      U.toast.error('Sesi berakhir. Silakan login kembali.');
      window.App.renderLogin();
      return;
    }

    list.innerHTML = U.emptyState({
      icon: 'error',
      title: 'Gagal memuat data karyawan',
      sub: err.message || 'Terjadi kesalahan saat menghubungi server.',
      actionHtml: '<button type="button" class="btn btn-secondary mt-sm" data-act="refresh">' +
        ICON('refresh', 17) + '<span>Coba Lagi</span></button>'
    });

    U.toast.error(err.message || 'Gagal memuat data.');
  }

  window.Views = window.Views || {};
  window.Views.Karyawan = { render: render };
})();
