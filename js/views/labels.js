/**
 * ============================================================================
 *  OUR TOOLS — View: Cetak Barcode
 *  Menampilkan ulang barcode setiap alat & mencetaknya sebagai stiker
 *  berukuran fisik (mm) untuk ditempel langsung di alat.
 * ============================================================================
 */
(function () {
  'use strict';

  var U = window.UI;
  var ICON = U.icon;

  function opsiKey() { return (window.Barcode && Barcode.opsiKey) || 'ourtools.labelOpts'; }

  var st = {
    root: null,
    items: [],
    dipilih: {},        // { kodeRegister: true }
    q: '',
    filter: 'all',
    opts: {
      labelSize: '50x25',
      marginMm: 8,
      gapMm: 3,
      showName: true,
      showCode: true,
      cutGuides: true
    }
  };

  /* ======================================================================
     SIMPAN / MUAT OPSI LABEL
     ====================================================================== */
  function muatOpsi() {
    try {
      var raw = localStorage.getItem(opsiKey());
      if (raw) {
        var o = JSON.parse(raw);
        Object.keys(st.opts).forEach(function (k) {
          if (o[k] !== undefined) st.opts[k] = o[k];
        });
      }
    } catch (e) { /* abaikan */ }
  }

  function simpanOpsi() {
    try { localStorage.setItem(opsiKey(), JSON.stringify(st.opts)); } catch (e) {}
  }

  /* ======================================================================
     RENDER
     ====================================================================== */
  function render(root) {
    st.root = root;
    st.items = [];
    st.dipilih = {};
    st.q = '';
    st.filter = 'all';
    muatOpsi();

    root.innerHTML =
      '<div class="page-head">' +
        '<div class="page-head-text">' +
          '<div class="eyebrow">Label Fisik Alat</div>' +
          '<h1 class="page-title">Cetak Barcode</h1>' +
          '<p class="page-sub">Tampilkan kembali barcode setiap alat dan cetak sebagai stiker ' +
            'untuk ditempel langsung di peralatan.</p>' +
        '</div>' +
        '<div class="page-head-actions">' +
          '<span class="pill-datetime">' + ICON('tag', 17) +
            '<span id="label-count">0 dipilih</span></span>' +
        '</div>' +
      '</div>' +

      '<div class="label-layout">' +

        /* ---------------- kiri: pengaturan ---------------- */
        '<div class="card label-side">' +
          '<div class="card-head">' +
            '<span class="card-icon">' + ICON('print', 20) + '</span>' +
            '<div class="card-head-text">' +
              '<div class="card-title">Pengaturan Label</div>' +
              '<div class="card-sub">Ukuran mengikuti stiker yang Anda pakai</div>' +
            '</div>' +
          '</div>' +
          '<div class="card-pad" id="opsi-body">' + opsiHtml() + '</div>' +
        '</div>' +

        /* ---------------- kanan: daftar alat ---------------- */
        '<div class="stack">' +
          '<div class="card">' +
            '<div class="card-head">' +
              '<span class="card-icon">' + ICON('barcode', 20) + '</span>' +
              '<div class="card-head-text">' +
                '<div class="card-title">Pilih Alat</div>' +
                '<div class="card-sub" id="pilih-sub">Centang alat yang stikernya ingin dicetak</div>' +
              '</div>' +
              '<div class="flex gap-sm">' +
                '<button type="button" class="btn btn-secondary btn-sm" data-act="pilih-semua">Pilih Semua</button>' +
                '<button type="button" class="btn btn-ghost btn-sm" data-act="pilih-kosong">Kosongkan</button>' +
              '</div>' +
            '</div>' +
            '<div class="card-pad">' +
              '<div class="flex gap-sm mb-md" style="flex-wrap:wrap;">' +
                '<div class="input-icon flex-1" style="min-width:200px;">' + ICON('search', 18) +
                  '<input class="input" id="label-search" type="search" autocomplete="off" ' +
                    'placeholder="Cari nama alat atau nomor register…">' +
                '</div>' +
                '<select class="select" id="label-filter" style="width:auto;min-width:150px;">' +
                  '<option value="all">Semua status</option>' +
                  '<option value="Available">Available</option>' +
                  '<option value="Dipinjam">Dipinjam</option>' +
                  '<option value="Overdue">Overdue</option>' +
                '</select>' +
              '</div>' +
              '<div id="label-list">' + U.loadingBlock('Memuat alat…') + '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

      '</div>' +

      /* tombol cetak menempel di bawah pada mobile */
      '<div class="label-printbar" id="printbar">' +
        '<div class="label-printbar-text">' +
          '<strong id="printbar-count">0 label</strong>' +
          '<span id="printbar-size">50 × 25 mm</span>' +
        '</div>' +
        '<button type="button" class="btn btn-primary" data-act="cetak">' +
          ICON('print', 18) + '<span>Cetak Label</span></button>' +
      '</div>';

    bind(root);
    muatAlat();

    return { destroy: function () { st.root = null; } };
  }

  /* ======================================================================
     PANEL PENGATURAN
     ====================================================================== */
  function opsiHtml() {
    var o = st.opts;

    var preset = Barcode.presets.map(function (p) {
      return '<label class="radio-opt" style="width:100%;justify-content:flex-start;">' +
        '<input type="radio" name="labelSize" value="' + p.id + '"' +
          (o.labelSize === p.id ? ' checked' : '') + '>' +
        '<span class="radio-dot"></span>' +
        '<span style="flex:1;min-width:0;">' +
          '<span style="display:block;">' + U.esc(p.label) + '</span>' +
          '<span class="b-sm muted" style="display:block;font-weight:400;">' +
            U.esc(p.note) + '</span>' +
        '</span>' +
      '</label>';
    }).join('');

    return '' +
      '<div class="field">' +
        '<label class="field-label">Ukuran Stiker</label>' +
        '<div class="radio-group" style="flex-direction:column;gap:0.375rem;">' + preset + '</div>' +
      '</div>' +

      '<div class="field">' +
        '<label class="field-label">Isi Label</label>' +
        '<label class="check-row" style="padding:0.75rem;margin-bottom:0.5rem;">' +
          '<input type="checkbox" id="opt-nama"' + (o.showName ? ' checked' : '') + '>' +
          '<div class="check-text"><div class="check-title">Nama alat</div></div>' +
        '</label>' +
        '<label class="check-row" style="padding:0.75rem;margin-bottom:0.5rem;">' +
          '<input type="checkbox" id="opt-kode"' + (o.showCode ? ' checked' : '') + '>' +
          '<div class="check-text"><div class="check-title">Nomor register</div></div>' +
        '</label>' +
        '<label class="check-row" style="padding:0.75rem;">' +
          '<input type="checkbox" id="opt-garis"' + (o.cutGuides ? ' checked' : '') + '>' +
          '<div class="check-text">' +
            '<div class="check-title">Garis potong</div>' +
            '<div class="check-sub">Bantu potong rapi saat tidak memakai kertas stiker.</div>' +
          '</div>' +
        '</label>' +
      '</div>' +

      '<div class="field-row">' +
        '<div class="field">' +
          '<label class="field-label" for="opt-margin">Margin cetak (mm)</label>' +
          '<input class="input" id="opt-margin" type="number" min="0" max="25" ' +
            'value="' + o.marginMm + '">' +
        '</div>' +
        '<div class="field">' +
          '<label class="field-label" for="opt-gap">Jarak antar label (mm)</label>' +
          '<input class="input" id="opt-gap" type="number" min="0" max="20" ' +
            'value="' + o.gapMm + '">' +
        '</div>' +
      '</div>' +

      '<div class="modal-alert is-info">' + ICON('info', 18) +
        '<div>Supaya ukuran presisi, di dialog cetak pilih <strong>Skala 100%</strong> ' +
        '(<em>Actual size</em>), bukan <em>Fit to page</em>.</div>' +
      '</div>' +
      '<button type="button" class="btn btn-secondary" style="width:100%;margin-top:0.75rem;" data-act="pratinjau">' +
        ICON('print', 17) + '<span>Pratinjau Label Dipilih</span></button>';
  }

  /* ======================================================================
     DAFTAR ALAT
     ====================================================================== */
  function muatAlat() {
    API.listTools('', '')
      .then(function (d) {
        st.items = d.items || [];
        /* default: pilih yang belum pernah dicetak? tidak — mulai kosong */
        renderList();
        perbaruiRingkasan();
      })
      .catch(function (err) {
        var list = U.$('#label-list', st.root);
        if (list) {
          list.innerHTML = U.emptyState({
            icon: 'error',
            title: 'Gagal memuat alat',
            sub: err.message
          });
        }
      });
  }

  /** Ratakan alat + sub-item menjadi daftar label yang bisa dicetak. */
  function unitLabel() {
    var out = [];
    st.items.forEach(function (t) {
      out.push({
        kode: t.kodeRegister,
        nama: t.nama,
        status: t.status,
        isSub: false,
        induk: ''
      });
      (t.subItems || []).forEach(function (s) {
        out.push({
          kode: s.kodeRegister,
          nama: s.nama,
          status: s.status,
          isSub: true,
          induk: t.nama
        });
      });
    });
    return out;
  }

  function unitTampil() {
    var q = st.q.toLowerCase();
    return unitLabel().filter(function (u) {
      if (st.filter !== 'all' && u.status !== st.filter) return false;
      if (!q) return true;
      return (u.nama + ' ' + u.kode).toLowerCase().indexOf(q) >= 0;
    });
  }

  function renderList() {
    var list = U.$('#label-list', st.root);
    if (!list) return;

    var unit = unitTampil();

    if (!unit.length) {
      list.innerHTML = U.emptyState({
        icon: 'inventory',
        title: st.q || st.filter !== 'all' ? 'Tidak ada alat cocok' : 'Belum ada alat terdaftar',
        sub: st.q || st.filter !== 'all'
          ? 'Ubah kata kunci atau filter status.'
          : 'Daftarkan alat di menu Manajemen terlebih dahulu.'
      });
      return;
    }

    list.innerHTML = unit.map(function (u) {
      var dipilih = !!st.dipilih[u.kode];

      return '<label class="label-pick' + (dipilih ? ' is-picked' : '') + '" ' +
        'data-kode="' + U.esc(u.kode) + '">' +
        '<input type="checkbox" class="label-pick-cb" data-kode="' + U.esc(u.kode) + '"' +
          (dipilih ? ' checked' : '') + '>' +
        '<div class="label-pick-body">' +
          '<div class="label-pick-top">' +
            '<span class="label-pick-reg">' + U.esc(u.kode) + '</span>' +
            U.badgeHtml(u.status) +
            (u.isSub ? '<span class="tag">Sub-item</span>' : '') +
          '</div>' +
          '<div class="label-pick-name">' + U.esc(u.nama) + '</div>' +
          (u.induk ? '<div class="label-pick-sub">dari ' + U.esc(u.induk) + '</div>' : '') +
        '</div>' +
        '<button type="button" class="btn btn-ghost btn-sm label-pick-print" title="Cetak label ini" ' +
          'data-act="cetak-cepat" data-kode="' + U.esc(u.kode) + '">' +
          ICON('print', 16) +
        '</button>' +
        '<div class="label-pick-bc" data-kode="' + U.esc(u.kode) + '"></div>' +
      '</label>';
    }).join('');

    /* gambar barcode tiap baris supaya terlihat & bisa dicek langsung */
    var o = Barcode.normalOpsi(st.opts);
    var m = Barcode.metrik(o);
    U.$$('.label-pick-bc', list).forEach(function (n) {
      Barcode.render(n, n.dataset.kode, {
        height: 34,
        displayValue: false,
        moduleWidth: 1.4,
        margin: 4
      });
    });
  }

  /* ======================================================================
     RINGKASAN & TOMBOL CETAK
     ====================================================================== */
  function jumlahDipilih() {
    return Object.keys(st.dipilih).filter(function (k) { return st.dipilih[k]; }).length;
  }

  function perbaruiRingkasan() {
    var n = jumlahDipilih();
    var preset = Barcode.presets.filter(function (p) { return p.id === st.opts.labelSize; })[0];
    var ukuran = preset ? preset.label : st.opts.labelSize;

    var c = U.$('#label-count', st.root);
    if (c) c.textContent = n + ' dipilih';

    var pc = U.$('#printbar-count', st.root);
    if (pc) pc.textContent = n + ' label';

    var ps = U.$('#printbar-size', st.root);
    if (ps) ps.textContent = ukuran;

    var btn = U.$('[data-act="cetak"]', st.root);
    if (btn) {
      btn.disabled = n === 0;
      btn.classList.toggle('btn-primary', n > 0);
      btn.classList.toggle('btn-secondary', n === 0);
    }

    var sub = U.$('#pilih-sub', st.root);
    if (sub) {
      sub.textContent = n > 0
        ? n + ' alat dipilih untuk dicetak'
        : 'Centang alat yang stikernya ingin dicetak';
    }
  }

  /* ======================================================================
     BINDING
     ====================================================================== */
  function bind(root) {
    /* --- pilih satuan --- */
    U.on(root, 'change', '.label-pick-cb', function (e, cb) {
      st.dipilih[cb.dataset.kode] = cb.checked;
      var wrap = cb.closest('.label-pick');
      if (wrap) wrap.classList.toggle('is-picked', cb.checked);
      perbaruiRingkasan();
    });

    /* --- pilih semua / kosongkan (hanya yang terlihat) --- */
    U.on(root, 'click', '[data-act="pilih-semua"]', function () {
      var unit = unitTampil();
      var semuaSudah = unit.every(function (u) { return st.dipilih[u.kode]; });

      unit.forEach(function (u) {
        st.dipilih[u.kode] = !semuaSudah;
      });

      renderList();
      perbaruiRingkasan();

      if (!semuaSudah) U.toast.success(unit.length + ' alat dipilih.');
    });

    U.on(root, 'click', '[data-act="pilih-kosong"]', function () {
      st.dipilih = {};
      renderList();
      perbaruiRingkasan();
    });

    /* --- pencarian & filter --- */
    U.on(root, 'input', '#label-search', U.debounce(function (e, input) {
      st.q = input.value.trim();
      renderList();
    }, 250));

    U.on(root, 'change', '#label-filter', function (e, sel) {
      st.filter = sel.value;
      renderList();
    });

    /* --- opsi label --- */
    U.on(root, 'change', 'input[name="labelSize"]', function (e, r) {
      st.opts.labelSize = r.value;
      simpanOpsi();
      perbaruiRingkasan();
    });

    U.on(root, 'change', '#opt-nama', function (e, cb) {
      st.opts.showName = cb.checked; simpanOpsi();
    });

    U.on(root, 'change', '#opt-kode', function (e, cb) {
      st.opts.showCode = cb.checked; simpanOpsi();
    });

    U.on(root, 'change', '#opt-garis', function (e, cb) {
      st.opts.cutGuides = cb.checked; simpanOpsi();
    });

    U.on(root, 'change', '#opt-margin', function (e, input) {
      var v = Number(input.value);
      st.opts.marginMm = isNaN(v) ? 8 : Math.min(25, Math.max(0, v));
      simpanOpsi();
    });

    U.on(root, 'change', '#opt-gap', function (e, input) {
      var v = Number(input.value);
      st.opts.gapMm = isNaN(v) ? 3 : Math.min(20, Math.max(0, v));
      simpanOpsi();
    });

    /* --- pratinjau --- */
    U.on(root, 'click', '[data-act="pratinjau"]', bukaPratinjau);

    /* --- cetak --- */
    U.on(root, 'click', '[data-act="cetak"]', cetak);
    U.on(root, 'click', '[data-act="cetak-cepat"]', function (e, btn) {
      e.preventDefault();
      e.stopPropagation();
      var kode = btn.dataset.kode;
      var u = unitLabel().filter(function (x) { return x.kode === kode; })[0];
      if (!u) return;
      Barcode.print([{ nama: u.nama, kode: u.kode }], st.opts);
    });
  }

  /* ======================================================================
     PRATINJAU
     ====================================================================== */
  function itemDipilih() {
    return unitLabel()
      .filter(function (u) { return st.dipilih[u.kode]; })
      .map(function (u) { return { nama: u.nama, kode: u.kode }; });
  }

  function bukaPratinjau() {
    var items = itemDipilih();
    if (!items.length) {
      U.toast.warning('Pilih minimal satu alat untuk dipratinjau.');
      return;
    }

    var preset = Barcode.presets.filter(function (p) { return p.id === st.opts.labelSize; })[0];

    U.modal({
      title: 'Pratinjau Label',
      subtitle: items.length + ' label · ' + (preset ? preset.label : ''),
      glyph: 'print',
      size: 'wide',
      bodyHtml:
        '<div id="pratinjau-slot">' + Barcode.previewHtml(items, st.opts) + '</div>' +
        '<div class="input-note">Pratinjau diskalakan agar muat di layar. ' +
          'Ukuran cetak sebenarnya mengikuti pengaturan dalam milimeter.</div>',
      footerHtml:
        '<button type="button" class="btn btn-secondary" data-act="tutup">Tutup</button>' +
        '<button type="button" class="btn btn-primary" data-act="cetak-dari-pratinjau">' +
          ICON('print', 17) + '<span>Cetak ' + items.length + ' Label</span></button>',
      onMount: function (body, api) {
        Barcode.fillPreview(U.$('#pratinjau-slot', api.root), st.opts);
        U.$('[data-act="tutup"]', api.root).addEventListener('click', function () { api.close(); });
        U.$('[data-act="cetak-dari-pratinjau"]', api.root).addEventListener('click', function () {
          api.close();
          Barcode.print(items, st.opts);
        });
      }
    });
  }

  /* ======================================================================
     CETAK
     ====================================================================== */
  function cetak() {
    var items = itemDipilih();
    if (!items.length) {
      U.toast.warning('Pilih minimal satu alat untuk dicetak.');
      return;
    }
    Barcode.print(items, st.opts);
  }

  window.Views = window.Views || {};
  window.Views.Labels = { render: render };
})();
