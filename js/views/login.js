/**
 * ============================================================================
 *  OUR TOOLS — View: Login & Portal
 * ============================================================================
 */
(function () {
  'use strict';

  var U = window.UI;
  var ICON = U.icon;

  /** Ilustrasi gudang (SVG inline, tanpa dependensi eksternal). */
  function ilustrasiGudang() {
    return '' +
      '<svg viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Ilustrasi gudang penyimpanan alat">' +
        '<defs>' +
          '<linearGradient id="wallG" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0" stop-color="#f4f8fd"/><stop offset="1" stop-color="#dbe6f4"/>' +
          '</linearGradient>' +
          '<linearGradient id="floorG" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0" stop-color="#e3ebf6"/><stop offset="1" stop-color="#cbd8e8"/>' +
          '</linearGradient>' +
          '<linearGradient id="rackG" x1="0" y1="0" x2="1" y2="0">' +
            '<stop offset="0" stop-color="#5b6b80"/><stop offset="1" stop-color="#41505f"/>' +
          '</linearGradient>' +
          '<linearGradient id="screenG" x1="0" y1="0" x2="1" y2="1">' +
            '<stop offset="0" stop-color="#3b82f6"/><stop offset="1" stop-color="#1d4ed8"/>' +
          '</linearGradient>' +
          '<linearGradient id="glowG" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0" stop-color="#ffffff" stop-opacity=".9"/>' +
            '<stop offset="1" stop-color="#ffffff" stop-opacity="0"/>' +
          '</linearGradient>' +
        '</defs>' +

        /* dinding & lantai */
        '<rect width="800" height="500" fill="url(#wallG)"/>' +
        '<path d="M0 372 L800 372 L800 500 L0 500 Z" fill="url(#floorG)"/>' +
        '<path d="M0 372 L800 372 L800 378 L0 378 Z" fill="#b9c8da" opacity=".7"/>' +

        /* jendela atap */
        '<g opacity=".85">' +
          '<path d="M60 0 L190 0 L160 62 L40 62 Z" fill="url(#glowG)"/>' +
          '<path d="M300 0 L430 0 L405 62 L285 62 Z" fill="url(#glowG)"/>' +
          '<path d="M560 0 L690 0 L668 62 L548 62 Z" fill="url(#glowG)"/>' +
        '</g>' +
        '<g stroke="#c2d0e0" stroke-width="1.5" fill="none">' +
          '<rect x="24" y="14" width="740" height="150" rx="6"/>' +
          '<line x1="24" y1="120" x2="764" y2="120"/>' +
        '</g>' +

        /* rak kiri belakang */
        '<g>' +
          '<rect x="48" y="150" width="150" height="222" fill="#526274" opacity=".28"/>' +
          '<rect x="56" y="158" width="134" height="14" fill="url(#rackG)"/>' +
          '<rect x="56" y="216" width="134" height="14" fill="url(#rackG)"/>' +
          '<rect x="56" y="274" width="134" height="14" fill="url(#rackG)"/>' +
          /* krat-krat */
          '<rect x="64" y="180" width="40" height="36" rx="3" fill="#94a3b8"/>' +
          '<rect x="112" y="186" width="46" height="30" rx="3" fill="#64748b"/>' +
          '<rect x="64" y="238" width="52" height="36" rx="3" fill="#fb923c"/>' +
          '<rect x="124" y="244" width="34" height="30" rx="3" fill="#475569"/>' +
          '<rect x="64" y="296" width="44" height="40" rx="3" fill="#334155"/>' +
          '<rect x="116" y="302" width="42" height="34" rx="3" fill="#f59e0b"/>' +
        '</g>' +

        /* rak kanan belakang */
        '<g>' +
          '<rect x="614" y="150" width="150" height="222" fill="#526274" opacity=".28"/>' +
          '<rect x="622" y="158" width="134" height="14" fill="url(#rackG)"/>' +
          '<rect x="622" y="216" width="134" height="14" fill="url(#rackG)"/>' +
          '<rect x="622" y="274" width="134" height="14" fill="url(#rackG)"/>' +
          '<rect x="630" y="180" width="46" height="36" rx="3" fill="#475569"/>' +
          '<rect x="684" y="186" width="42" height="30" rx="3" fill="#94a3b8"/>' +
          '<rect x="630" y="238" width="38" height="36" rx="3" fill="#10b981"/>' +
          '<rect x="676" y="244" width="50" height="30" rx="3" fill="#334155"/>' +
          '<rect x="630" y="296" width="48" height="40" rx="3" fill="#64748b"/>' +
          '<rect x="686" y="304" width="40" height="32" rx="3" fill="#f97316"/>' +
        '</g>' +

        /* meja kerja */
        '<g>' +
          '<rect x="248" y="330" width="304" height="16" rx="4" fill="#dbe4ef"/>' +
          '<rect x="248" y="346" width="304" height="8" fill="#b9c8da"/>' +
          '<rect x="266" y="354" width="12" height="58" fill="#c2cedd"/>' +
          '<rect x="522" y="354" width="12" height="58" fill="#c2cedd"/>' +
        '</g>' +

        /* monitor */
        '<g>' +
          '<rect x="306" y="176" width="196" height="130" rx="8" fill="#1e293b"/>' +
          '<rect x="313" y="183" width="182" height="116" rx="4" fill="#ffffff"/>' +
          /* isi layar: mini dashboard */
          '<rect x="322" y="192" width="164" height="14" rx="3" fill="#eff6ff"/>' +
          '<rect x="322" y="214" width="48" height="34" rx="3" fill="#dbeafe"/>' +
          '<rect x="376" y="214" width="48" height="34" rx="3" fill="#d1fae5"/>' +
          '<rect x="430" y="214" width="56" height="34" rx="3" fill="#fef3c7"/>' +
          '<rect x="322" y="256" width="164" height="6" rx="3" fill="#e2e8f0"/>' +
          '<rect x="322" y="268" width="120" height="6" rx="3" fill="#e2e8f0"/>' +
          '<rect x="322" y="280" width="140" height="6" rx="3" fill="#e2e8f0"/>' +
          /* stand */
          '<rect x="392" y="306" width="24" height="20" fill="#334155"/>' +
          '<rect x="368" y="326" width="72" height="8" rx="4" fill="#334155"/>' +
        '</g>' +

        /* kursi + orang (silhouette) */
        '<g>' +
          /* badan */
          '<ellipse cx="392" cy="392" rx="52" ry="46" fill="#93a5ba" opacity=".55"/>' +
          '<path d="M340 398 q52 -52 104 0 z" fill="#7c8fa6" opacity=".8"/>' +
          /* kepala */
          '<circle cx="392" cy="322" r="24" fill="#a8b8c8"/>' +
          /* lengan ke keyboard */
          '<path d="M362 358 q18 18 34 18" stroke="#8fa1b6" stroke-width="11" stroke-linecap="round" fill="none"/>' +
          /* punggung kursi */
          '<rect x="300" y="344" width="18" height="86" rx="9" fill="#5c6b7d" opacity=".7"/>' +
        '</g>' +

        /* keyboard */
        '<rect x="352" y="326" width="86" height="9" rx="3" fill="#cbd5e1"/>' +

        /* krat di lantai depan */
        '<g>' +
          '<rect x="586" y="392" width="76" height="56" rx="5" fill="#475569"/>' +
          '<rect x="594" y="400" width="60" height="10" rx="2" fill="#64748b"/>' +
          '<rect x="596" y="424" width="60" height="8" rx="2" fill="#334155"/>' +
          '<rect x="120" y="406" width="86" height="46" rx="5" fill="#f97316"/>' +
          '<rect x="130" y="416" width="66" height="8" rx="2" fill="#fdba74"/>' +
        '</g>' +

        /* garis lantai */
        '<path d="M0 470 L800 470" stroke="#b6c5d6" stroke-width="2" opacity=".55"/>' +
      '</svg>';
  }

  function kartuModul(iconName, title, sub) {
    return '<div class="module-card">' +
      '<div class="module-glyph">' + ICON(iconName, 20) + '</div>' +
      '<div class="module-title">' + U.esc(title) + '</div>' +
      '<div class="module-sub">' + U.esc(sub) + '</div>' +
    '</div>';
  }

  function render(root) {
    root.innerHTML =
      '<div class="login-page">' +

        '<div class="login-brand">' +
          '<div class="brand-mark">' + ICON('grid', 18) + '</div>' +
          '<span class="login-brand-name">' + U.esc(window.APP_CONFIG.APP_NAME) + '</span>' +
          '<span class="login-brand-sep"></span>' +
          '<span class="login-brand-portal">Portal ' + U.esc(window.APP_CONFIG.APP_SUBTITLE) + '</span>' +
        '</div>' +

        '<div>' +
          '<h1 class="login-title">Selamat Datang, PIC Gudang</h1>' +
          '<p class="login-lede">Sistem Manajemen Inventaris &amp; Peminjaman Peralatan Kerja Lapangan. ' +
            'Pantau ketersediaan alat, pindai barcode, dan kelola transaksi harian dengan cepat.</p>' +
        '</div>' +

        '<div class="login-grid">' +

          /* ---- kiri: showcase ---- */
          '<div>' +
            '<div class="showcase">' +
              '<div class="showcase-visual">' + ilustrasiGudang() + '</div>' +
              '<div class="showcase-body">' +
                '<div class="showcase-head">' +
                  '<span class="showcase-title">Ringkasan Status Gudang Hari Ini</span>' +
                  '<span class="status-dot" id="login-live">Sistem Aktif</span>' +
                '</div>' +
                '<div class="mini-stats" id="login-stats">' +
                  '<div class="mini-stat is-total">' +
                    '<div class="mini-stat-top">' + ICON('box', 14) + ' Total Alat</div>' +
                    '<div class="mini-stat-val" data-stat="total">—</div>' +
                  '</div>' +
                  '<div class="mini-stat is-available">' +
                    '<div class="mini-stat-top">' + ICON('check-circle', 14) + ' Tersedia</div>' +
                    '<div class="mini-stat-val" data-stat="available">—</div>' +
                  '</div>' +
                  '<div class="mini-stat is-borrowed">' +
                    '<div class="mini-stat-top">' + ICON('clock', 14) + ' Dipinjam</div>' +
                    '<div class="mini-stat-val" data-stat="borrowed">—</div>' +
                  '</div>' +
                '</div>' +
              '</div>' +
            '</div>' +

            '<div class="eyebrow" style="margin-top:1.75rem;">Modul Utama Setelah Login</div>' +
            '<div class="login-modules">' +
              kartuModul('inventory', 'Manajemen Gudang', 'Kelola stok alat, registrasi unit, dan cetak label barcode.') +
              kartuModul('scan', 'Peminjaman Alat', 'Scan barcode cepat dan catat peminjaman tim lapangan.') +
              kartuModul('return', 'Pengembalian Alat', 'Verifikasi kondisi alat kembali dan tutup transaksi.') +
            '</div>' +
          '</div>' +

          /* ---- kanan: form login ---- */
          '<div class="login-card">' +
            '<div class="login-card-glyph">' + ICON('inventory', 26) + '</div>' +
            '<h2 class="login-card-title">Login PIC Gudang</h2>' +
            '<p class="login-card-sub">Masukkan kredensial akun PIC Anda untuk mengakses portal operasional.</p>' +

            '<form id="login-form" novalidate>' +
              '<div class="field">' +
                '<label class="field-label" for="login-username">Username</label>' +
                '<div class="input-icon">' + ICON('person', 18) +
                  '<input class="input" id="login-username" name="username" type="text" ' +
                    'placeholder="Masukkan username PIC" autocomplete="username" autocapitalize="none" ' +
                    'spellcheck="false" required>' +
                '</div>' +
              '</div>' +

              '<div class="field">' +
                '<label class="field-label" for="login-password">Password</label>' +
                '<div class="input-icon">' + ICON('lock', 18) +
                  '<input class="input has-trail" id="login-password" name="password" type="password" ' +
                    'placeholder="Masukkan password" autocomplete="current-password" required>' +
                  '<button type="button" class="icon-trail" id="toggle-pw" aria-label="Tampilkan password">' +
                    ICON('eye', 18) +
                  '</button>' +
                '</div>' +
              '</div>' +

              '<div id="login-error" class="modal-alert is-overdue" hidden style="margin-bottom:1rem;">' +
                ICON('error', 18) + '<div id="login-error-text"></div>' +
              '</div>' +

              '<button type="submit" class="btn btn-primary btn-lg btn-block" id="login-submit">' +
                '<span>Masuk ke Portal</span>' + ICON('arrowRight', 18) +
              '</button>' +
            '</form>' +

            '<div class="demo-box">' +
              ICON('info', 18) +
              '<div class="demo-box-text">' +
                '<div class="demo-box-title">Akun Uji Coba (Demo)</div>' +
                '<div class="demo-box-sub">Username: trial &nbsp;·&nbsp; Password: trial</div>' +
              '</div>' +
              '<button type="button" class="btn btn-secondary btn-sm" id="isi-demo">Isi Otomatis</button>' +
            '</div>' +
          '</div>' +

        '</div>' +
      '</div>';

    bind(root);
    muatStatistik(root);
    return { destroy: function () {} };
  }

  function bind(root) {
    var form = U.$('#login-form', root);
    var usernameEl = U.$('#login-username', root);
    var passwordEl = U.$('#login-password', root);
    var errBox = U.$('#login-error', root);
    var errText = U.$('#login-error-text', root);
    var submitBtn = U.$('#login-submit', root);

    /* toggle password */
    U.$('#toggle-pw', root).addEventListener('click', function () {
      var tampil = passwordEl.type === 'password';
      passwordEl.type = tampil ? 'text' : 'password';
      this.innerHTML = ICON(tampil ? 'eye-off' : 'eye', 18);
      this.setAttribute('aria-label', tampil ? 'Sembunyikan password' : 'Tampilkan password');
    });

    /* isi kredensial demo */
    U.$('#isi-demo', root).addEventListener('click', function () {
      usernameEl.value = 'trial';
      passwordEl.value = 'trial';
      hideError();
      passwordEl.focus();
    });

    function hideError() {
      errBox.hidden = true;
      usernameEl.classList.remove('has-error');
      passwordEl.classList.remove('has-error');
    }

    function showError(msg, target) {
      errText.textContent = msg;
      errBox.hidden = false;
      if (target) target.classList.add('has-error');
    }

    [usernameEl, passwordEl].forEach(function (input) {
      input.addEventListener('input', hideError);
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      hideError();

      var username = usernameEl.value.trim();
      var password = passwordEl.value;

      if (!username) { showError('Username wajib diisi.', usernameEl); usernameEl.focus(); return; }
      if (!password) { showError('Password wajib diisi.', passwordEl); passwordEl.focus(); return; }

      if (API.konfigurasiKosong()) {
        showError('Backend belum tersambung. Buka file js/config.js lalu isi API_URL ' +
          'dengan URL deployment Apps Script (/exec).', null);
        return;
      }

      U.setBusy(submitBtn, true, 'Memverifikasi…');

      API.login(username, password)
        .then(function (data) {
          U.setBusy(submitBtn, false);
          U.toast.success('Selamat bekerja, ' + (data.pic && data.pic.nama ? data.pic.nama : username) + '.');
          window.App.startApp();
        })
        .catch(function (err) {
          U.setBusy(submitBtn, false);

          if (err.code === 'INVALID_CREDENTIALS') {
            showError('Username atau password salah. Periksa kembali.', passwordEl);
            passwordEl.select();
          } else if (err.code === 'TOO_MANY_ATTEMPTS') {
            showError(err.message, null);
          } else if (err.code === 'NOT_CONFIGURED') {
            showError(err.message, null);
          } else {
            showError(err.message || 'Login gagal. Coba lagi.', null);
          }
        });
    });

    /* Enter pada username pindah ke password */
    usernameEl.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); passwordEl.focus(); }
    });

    setTimeout(function () {
      if (usernameEl.offsetParent !== null) usernameEl.focus();
    }, 120);
  }

  function muatStatistik(root) {
    var badge = U.$('#login-live', root);

    if (API.konfigurasiKosong()) {
      if (badge) {
        badge.classList.add('is-off');
        badge.textContent = 'Backend Belum Tersambung';
      }
      setStat(root, 'total', '—');
      setStat(root, 'available', '—');
      setStat(root, 'borrowed', '—');
      return;
    }

    API.publicStats()
      .then(function (d) {
        var s = d.stats || {};
        setStat(root, 'total', U.angka(s.total || 0));
        setStat(root, 'available', U.angka(s.available || 0));
        setStat(root, 'borrowed', U.angka(s.borrowed || 0));
        if (badge) {
          badge.classList.remove('is-off');
          badge.textContent = 'Sistem Aktif';
        }
      })
      .catch(function (err) {
        setStat(root, 'total', '—');
        setStat(root, 'available', '—');
        setStat(root, 'borrowed', '—');
        if (badge) {
          badge.classList.add('is-off');
          badge.textContent = err.code === 'NOT_CONFIGURED' ? 'Backend Belum Tersambung' : 'Server Tidak Merespons';
        }
      });
  }

  function setStat(root, key, value) {
    var el = U.$('[data-stat="' + key + '"]', root);
    if (el) el.textContent = value;
  }

  window.Views = window.Views || {};
  window.Views.Login = { render: render };
})();
