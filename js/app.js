/**
 * ============================================================================
 *  OUR TOOLS — App Shell & Router
 *  Menangani autentikasi, layout (sidebar / bottom nav), dan perpindahan view.
 * ============================================================================
 */
(function () {
  'use strict';

  var U = window.UI;
  var ICON = U.icon;

  var ROUTES = {
    manage: {
      hash: '#/manajemen',
      label: 'Manajemen',
      icon: 'dashboard',
      nav: true,
      render: function (el) { return window.Views.Manage.render(el); }
    },
    borrow: {
      hash: '#/peminjaman',
      label: 'Peminjaman',
      icon: 'scan',
      nav: true,
      render: function (el) { return window.Views.Borrow.render(el); }
    },
    ret: {
      hash: '#/pengembalian',
      label: 'Pengembalian',
      icon: 'return',
      nav: true,
      render: function (el) { return window.Views.Return.render(el); }
    },
    labels: {
      hash: '#/cetak-barcode',
      label: 'Cetak Barcode',
      icon: 'barcode',
      nav: true,
      render: function (el) { return window.Views.Labels.render(el); }
    },
    karyawan: {
      hash: '#/karyawan',
      label: 'Karyawan',
      icon: 'people',
      nav: true,
      render: function (el) { return window.Views.Karyawan.render(el); }
    },
    settings: {
      hash: '#/pengaturan',
      label: 'Pengaturan',
      icon: 'settings',
      nav: false,
      render: function (el) { return window.Views.Settings.render(el); }
    }
  };

  var state = {
    route: 'manage',
    pic: null,
    viewHandle: null,
    sidebarOpen: false,
    overdueCount: 0,
    lastOverdueFetch: 0,
    shellBound: false
  };

  function currentHash() { return (location.hash || '').split('?')[0]; }

  function routeFromHash() {
    var h = currentHash();
    var keys = Object.keys(ROUTES);
    for (var i = 0; i < keys.length; i++) {
      if (ROUTES[keys[i]].hash === h) return keys[i];
    }
    return 'manage';
  }

  /* ======================================================================
     RENDER SHELL
     ====================================================================== */
  function appRoot() { return document.getElementById('app'); }

  function renderLogin() {
    document.body.classList.remove('is-app');
    destroyView();
    window.Views.Login.render(appRoot());
  }

  function renderShell() {
    var pic = API.pic() || { nama: 'PIC Gudang', badgeId: '', username: '' };

    appRoot().innerHTML =
      '<div class="shell">' +
        '<aside class="sidebar" id="sidebar">' +
          '<div class="sidebar-brand">' +
            '<div class="brand-mark">' + ICON('grid', 22) + '</div>' +
            '<div class="brand-text">' +
              '<div class="brand-name">' + U.esc(window.APP_CONFIG.APP_NAME) + '</div>' +
              '<div class="brand-sub">' + U.esc(window.APP_CONFIG.APP_SUBTITLE) + '</div>' +
            '</div>' +
          '</div>' +

          '<nav class="sidebar-nav" id="sidebar-nav">' +
            '<div class="nav-label">Operasional</div>' +
            navItem('manage') +
            navItem('borrow') +
            navItem('ret') +
            navItem('karyawan') +
            navItem('labels') +
            '<div class="nav-label" style="margin-top:1rem;">Sistem</div>' +
            navItem('settings') +
          '</nav>' +

          '<div class="sidebar-foot">' +
            '<div class="sidebar-user">' +
              '<div class="avatar">' + U.esc(U.inisial(pic.nama)) + '</div>' +
              '<div class="sidebar-user-text">' +
                '<div class="sidebar-user-name">' + U.esc(pic.nama || 'PIC Gudang') + '</div>' +
                '<div class="sidebar-user-role">' + U.esc(pic.badgeId || 'PIC Gudang') + '</div>' +
              '</div>' +
            '</div>' +
            '<button type="button" class="nav-item" data-act="logout">' +
              ICON('logout', 20) + '<span>Keluar</span>' +
            '</button>' +          '</div>' +
        '</aside>' +

        '<div class="main" id="main-scroll">' +
          '<header class="topbar">' +
            '<button type="button" class="icon-btn mobile-head" data-act="menu" aria-label="Buka menu">' +
              ICON('menu', 22) +
            '</button>' +
            '<div class="topbar-search">' +
              ICON('search', 20) +
              '<input type="search" id="global-search" placeholder="Cari nama alat, nomor register, atau karyawan…" ' +
                'autocomplete="off" aria-label="Pencarian global">' +
            '</div>' +
            '<div class="topbar-actions">' +
              '<button type="button" class="btn btn-primary" data-act="quick-scan">' +
                ICON('qr-scan', 18) + '<span class="quick-scan-label">Scan Barcode</span>' +
              '</button>' +
              '<button type="button" class="icon-btn" data-act="notif" id="btn-notif" aria-label="Notifikasi">' +
                ICON('bell', 21) +
              '</button>' +
              '<button type="button" class="icon-btn" data-act="help" aria-label="Bantuan">' +
                ICON('help', 21) +
              '</button>' +
              '<button type="button" class="icon-btn" data-act="profile" aria-label="Profil">' +
                '<span class="avatar" style="width:32px;height:32px;font-size:11px;">' +
                  U.esc(U.inisial(pic.nama)) +
                '</span>' +
              '</button>' +
            '</div>' +
          '</header>' +
          '<div class="page" id="view-root"></div>' +
        '</div>' +
      '</div>' +

      '<nav class="bottom-nav" id="bottom-nav">' +
        bottomItem('manage') +
        bottomItem('borrow') +
        bottomItem('ret') +
        bottomItem('karyawan') +
      '</nav>' +

      '<button type="button" class="fab" data-act="quick-scan" aria-label="Scan barcode">' +
        ICON('qr-scan', 24) +
      '</button>';

    document.body.classList.add('is-app');
    bindShell();
    updateNav();
  }

  function navItem(key) {
    var r = ROUTES[key];
    return '<a class="nav-item" data-route="' + key + '" href="' + r.hash + '">' +
      ICON(r.icon, 20) +
      '<span>' + U.esc(r.label) + '</span>' +
      (key === 'ret' ? '<span class="nav-badge" id="nav-overdue" hidden>0</span>' : '') +
    '</a>';
  }

  function bottomItem(key) {
    var r = ROUTES[key];
    return '<a class="bottom-nav-item" data-route="' + key + '" href="' + r.hash + '">' +
      ICON(r.icon, 22) +
      '<span>' + U.esc(r.label) + '</span>' +
    '</a>';
  }

  function updateNav() {
    U.$$('[data-route]').forEach(function (a) {
      a.classList.toggle('is-active', a.dataset.route === state.route);
    });

    var badge = document.getElementById('nav-overdue');
    if (badge) {
      if (state.overdueCount > 0) {
        badge.textContent = state.overdueCount;
        badge.hidden = false;
      } else {
        badge.hidden = true;
      }
    }

    var notifBtn = document.getElementById('btn-notif');
    if (notifBtn) notifBtn.classList.toggle('has-dot', state.overdueCount > 0);
  }

  /* ======================================================================
     BINDING SHELL
     ====================================================================== */
  function bindShell() {
    /* navigasi sidebar */
    U.$('#sidebar-nav').addEventListener('click', function (e) {
      var a = e.target.closest('[data-route]');
      if (a) {
        e.preventDefault();
        navigate(a.dataset.route);
        closeSidebar();
      }
    });

    U.$('#bottom-nav').addEventListener('click', function (e) {
      var a = e.target.closest('[data-route]');
      if (a) { e.preventDefault(); navigate(a.dataset.route); }
    });

    /* tombol global — handler delegasi cukup dipasang sekali di document */
    if (!state.shellBound) {
      document.addEventListener('click', shellActionHandler);
      state.shellBound = true;
      window.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') closeSidebar();
      });
    }

    /* pencarian global */
    var search = document.getElementById('global-search');
    if (search) {
      search.addEventListener('input', U.debounce(function () {
        var q = search.value.trim();
        if (state.route !== 'manage') navigate('manage');
        if (window.Views.Manage.applyGlobalSearch) {
          window.Views.Manage.applyGlobalSearch(q);
        }
      }, 320));

      search.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          if (typeof window.Views.Manage.searchNow === 'function') {
            window.Views.Manage.searchNow(search.value.trim());
          }
        }
      });
    }
  }

  function shellActionHandler(e) {
    if (!document.body.classList.contains('is-app')) return;

    var act = e.target.closest('[data-act]');
    if (!act) return;

    switch (act.dataset.act) {
      case 'logout': e.preventDefault(); doLogout(); break;
      case 'menu': e.preventDefault(); openSidebar(); break;
      case 'quick-scan': e.preventDefault(); navigate('borrow', { autoScan: true }); break;
      case 'help': e.preventDefault(); showHelp(); break;
      case 'profile': e.preventDefault(); navigate('settings'); break;
      case 'notif': e.preventDefault(); showOverdueList(); break;
    }
  }

  function openSidebar() {
    var sb = document.getElementById('sidebar');
    if (!sb) return;
    sb.classList.add('is-open');
    state.sidebarOpen = true;
    if (!document.getElementById('sidebar-scrim')) {
      var scrim = U.el('div', { class: 'sidebar-scrim', id: 'sidebar-scrim' });
      scrim.addEventListener('click', closeSidebar);
      document.body.appendChild(scrim);
    }
  }

  function closeSidebar() {
    var sb = document.getElementById('sidebar');
    if (sb) sb.classList.remove('is-open');
    state.sidebarOpen = false;
    var scrim = document.getElementById('sidebar-scrim');
    if (scrim && scrim.parentNode) scrim.parentNode.removeChild(scrim);
  }

  /* ======================================================================
     NAVIGASI
     ====================================================================== */
  function destroyView() {
    if (state.viewHandle && typeof state.viewHandle.destroy === 'function') {
      try { state.viewHandle.destroy(); } catch (e) {}
    }
    state.viewHandle = null;
  }

  function navigate(key, params) {
    if (!ROUTES[key]) key = 'manage';

    if (!API.token()) {
      state.route = 'manage';
      renderLogin();
      return;
    }

    destroyView();
    state.route = key;

    /* sinkronkan hash tanpa memicu handler hashchange berlebih */
    var target = ROUTES[key].hash;
    if (currentHash() !== target) {
      if (params && params.replace) history.replaceState(null, '', target);
      else history.pushState(null, '', target);
    }

    closeSidebar();
    U.scrollTop();

    var host = document.getElementById('view-root');
    if (!host) { renderShell(); host = document.getElementById('view-root'); }
    updateNav();

    /* Setiap view mendapat elemen container BARU. Semua event listener
       yang dipasang view ikut mati bersama elemen ini saat navigasi,
       sehingga tidak ada listener yang menumpuk. */
    host.innerHTML = '';
    var root = document.createElement('div');
    root.className = 'view';
    host.appendChild(root);

    var handle = ROUTES[key].render(root, params || {});

    /* render() boleh mengembalikan Promise<handle> atau handle langsung */
    if (handle && typeof handle.then === 'function') {
      handle.then(function (h) { state.viewHandle = h || null; }).catch(function () {});
    } else {
      state.viewHandle = handle || null;
    }

    /* Badge overdue disegarkan oleh view setelah datanya siap — view
       memanggil App.setOverdue(n). Di sini cukup pakai angka terakhir. */
    updateNav();
  }

  /* ======================================================================
     AUTH
     ====================================================================== */
  function doLogout() {
    U.confirm({
      title: 'Keluar dari portal?',
      message: 'Anda perlu login kembali untuk mengakses dashboard gudang.',
      confirmText: 'Ya, keluar',
      cancelText: 'Batal',
      glyph: 'logout',
      tone: 'warning'
    }).then(function (ya) {
      if (!ya) return;
      API.logout().then(function () {
        history.replaceState(null, '', location.pathname);
        state.overdueCount = 0;
        renderLogin();
        U.toast.info('Anda telah keluar dari portal.', 'Sampai jumpa');
      });
    });
  }

  function boot() {
    /* Sinkronkan token dengan sessionStorage saat tab dibuka ulang */
    var saved = API.pic();

    if (!API.token()) {
      renderLogin();
      return;
    }

    /* Verifikasi sesi ke backend; kalau gagal tetap coba pakai state lokal */
    API.session().then(function (pic) {
      if (!pic) {
        renderLogin();
        U.toast.warning('Sesi berakhir. Silakan login kembali.');
        return;
      }
      state.pic = pic;
      startApp();
    });
  }

  function startApp() {
    var key = routeFromHash();
    renderShell();
    navigate(key);

    /* Muat pustaka barcode di latar saat idle — supaya cetak label
       berikutnya langsung tajam, tanpa menambah waktu buka halaman. */
    if (window.Loader && window.Loader.prefetch) {
      setTimeout(function () { window.Loader.prefetch(); }, 1500);
    }
  }

  /**
   * Segarkan angka overdue di sidebar.
   * Hanya memanggil server bila tidak ada data segar dari view — dashboard
   * sudah mengirim statistik sekaligus, jadi request tambahan tidak perlu.
   * @param {number} [nilai] angka overdue yang sudah diketahui
   */
  function refreshOverdueBadge(nilai) {
    if (!API.token()) return;

    if (typeof nilai === 'number') {
      state.overdueCount = nilai;
      updateNav();
      return;
    }

    /* hindari request berulang dalam 30 detik */
    var sekarang = Date.now();
    if (state.lastOverdueFetch && sekarang - state.lastOverdueFetch < 30000) return;
    state.lastOverdueFetch = sekarang;

    API.stats()
      .then(function (d) {
        state.overdueCount = (d.stats && d.stats.overdue) || 0;
        updateNav();
      })
      .catch(function () { /* diamkan */ });
  }

  /* ======================================================================
     MODAL BANTUAN & NOTIFIKASI
     ====================================================================== */
  function showHelp() {
    U.modal({
      title: 'Panduan Singkat',
      subtitle: 'Alur kerja harian PIC gudang',
      glyph: 'help',
      size: 'wide',
      bodyHtml:
        '<div class="info-list" style="margin-bottom:1rem;">' +
          '<div class="info-row"><span class="k">1. Manajemen</span>' +
            '<span class="v">Daftarkan alat, sub-item paket, dan karyawan. Cetak label barcode dari setiap kartu alat.</span></div>' +
          '<div class="info-row"><span class="k">2. Peminjaman</span>' +
            '<span class="v">Pindai barcode alat, cari karyawan lewat nama/ID badge, isi estimasi kembali, lalu ambil foto bukti.</span></div>' +
          '<div class="info-row"><span class="k">3. Pengembalian</span>' +
            '<span class="v">Pindai alat yang dikembalikan, ambil foto kondisi, lalu selesaikan. Status otomatis jadi Available.</span></div>' +
          '<div class="info-row"><span class="k">Email Otomatis</span>' +
            '<span class="v">Konfirmasi peminjaman terkirim saat disimpan. Pengingat dikirim otomatis setiap pagi untuk alat yang mendekati atau melewati batas waktu.</span></div>' +
        '</div>' +
        '<div class="modal-alert is-info">' + ICON('info', 18) +
          '<div>Kamera scanner hanya aktif pada koneksi <strong>HTTPS</strong>. Jika kamera tidak tersedia, gunakan kolom <strong>input nomor register manual</strong> di bawah area pemindai.</div>' +
        '</div>',
      footerHtml: '<button type="button" class="btn btn-primary" data-act="tutup">Mengerti</button>',
      onMount: function (body, api) {
        U.$('[data-act="tutup"]', api.root).addEventListener('click', function () { api.close(); });
      }
    });
  }

  function showOverdueList() {
    var h = U.modal({
      title: 'Alat Terlambat',
      subtitle: 'Daftar alat yang melewati estimasi pengembalian',
      glyph: 'warning',
      glyphTone: 'error',
      size: 'wide',
      bodyHtml: '<div id="overdue-body">' + U.loadingBlock('Memuat data…') + '</div>',
      footerHtml:
        '<button type="button" class="btn btn-secondary" data-act="tutup">Tutup</button>' +
        '<button type="button" class="btn btn-primary" data-act="ke-pengembalian">Proses Pengembalian</button>',
      onMount: function (body, api) {
        U.$('[data-act="tutup"]', api.root).addEventListener('click', function () { api.close(); });
        U.$('[data-act="ke-pengembalian"]', api.root).addEventListener('click', function () {
          api.close();
          navigate('ret');
        });

        API.activeLoans().then(function (d) {
          var telat = (d.loans || []).filter(function (l) { return l.overdue; });
          var target = U.$('#overdue-body', api.root);

          if (!telat.length) {
            target.innerHTML = U.emptyState({
              icon: 'check-circle',
              title: 'Tidak ada keterlambatan',
              sub: 'Semua alat berada dalam batas waktu pengembalian.'
            });
            return;
          }

          target.innerHTML = '<div class="loan-list">' + telat.map(function (l) {
            return '<div class="loan-item" style="cursor:default;">' +
              '<div class="loan-item-body">' +
                '<div class="loan-item-top">' +
                  '<span class="loan-item-reg">' + U.esc(l.kodeRegister) + '</span>' +
                  '<span class="badge badge-overdue"><span class="dot"></span>Telat ' + l.hariTerlambat + ' hari</span>' +
                '</div>' +
                '<div class="loan-item-name">' + U.esc(l.namaAlat) + '</div>' +
                '<div class="loan-item-sub">' + U.esc(l.namaPeminjam) + ' · ' +
                  U.esc(l.perusahaan) + ' · ' + U.esc(l.crew) + '</div>' +
                '<div class="loan-item-sub">Batas kembali: ' + U.esc(U.fmtTanggal(l.estimasiKembali)) + '</div>' +
              '</div>' +
            '</div>';
          }).join('') + '</div>';
        }).catch(function (err) {
          var target = U.$('#overdue-body', api.root);
          if (target) target.innerHTML = U.emptyState({ icon: 'error', title: 'Gagal memuat', sub: err.message });
        });
      }
    });
    return h;
  }

  /* ======================================================================
     EKSPOR
     ====================================================================== */
  window.App = {
    navigate: navigate,
    renderLogin: renderLogin,
    renderShell: renderShell,
    startApp: startApp,
    doLogout: doLogout,
    route: function () { return state.route; },
    setOverdue: function (n) { refreshOverdueBadge(typeof n === 'number' ? n : undefined); },
    showHelp: showHelp
  };

  /* ---- Mulai ---- */
  function init() {
    window.addEventListener('hashchange', function () {
      if (!API.token()) return;
      var key = routeFromHash();
      if (key !== state.route) navigate(key);
    });

    window.addEventListener('popstate', function () {
      if (!API.token()) return;
      var key = routeFromHash();
      if (key !== state.route) navigate(key);
    });

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', boot);
    } else {
      boot();
    }
  }

  init();
})();
