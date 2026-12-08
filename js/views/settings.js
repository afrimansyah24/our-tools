/**
 * ============================================================================
 *  OUR TOOLS — View: Pengaturan
 *  Profil PIC · Keamanan · Pengingat Email · Integrasi Backend
 * ============================================================================
 */
(function () {
  'use strict';

  var U = window.UI;
  var ICON = U.icon;

  var st = { root: null, settings: null };

  function render(root) {
    st.root = root;
    var pic = API.pic() || {};

    root.innerHTML =
      '<div class="page-head">' +
        '<div class="page-head-text">' +
          '<h1 class="page-title">Pengaturan</h1>' +
          '<p class="page-sub">Kelola profil PIC, keamanan akun, dan otomatisasi pengingat email.</p>' +
        '</div>' +
      '</div>' +

      '<div class="stack" style="max-width:880px;">' +

        /* ---- profil ---- */
        '<div class="card">' +
          '<div class="card-head">' +
            '<span class="card-icon">' + ICON('person', 20) + '</span>' +
            '<div class="card-head-text">' +
              '<div class="card-title">Profil PIC</div>' +
              '<div class="card-sub">Ditampilkan pada header dan riwayat transaksi</div>' +
            '</div>' +
          '</div>' +
          '<div class="card-pad">' +
            '<div class="flex items-center gap-md mb-lg">' +
              '<div class="avatar" style="width:56px;height:56px;font-size:18px;">' +
                U.esc(U.inisial(pic.nama || 'PIC')) + '</div>' +
              '<div class="flex-1">' +
                '<div class="t-lg">' + U.esc(pic.nama || 'PIC Gudang') + '</div>' +
                '<div class="b-sm muted">@' + U.esc(pic.username || 'trial') + ' · ' +
                  U.esc(pic.role || 'PIC') + '</div>' +
              '</div>' +
            '</div>' +

            '<div class="field-row">' +
              '<div class="field">' +
                '<label class="field-label" for="pf-nama">Nama PIC</label>' +
                '<input class="input" id="pf-nama" type="text" maxlength="60" ' +
                  'value="' + U.esc(pic.nama || '') + '">' +
              '</div>' +
              '<div class="field">' +
                '<label class="field-label" for="pf-badge">ID Badge PIC</label>' +
                '<input class="input" id="pf-badge" type="text" maxlength="30" ' +
                  'value="' + U.esc(pic.badgeId || '') + '">' +
              '</div>' +
            '</div>' +

            '<div class="flex" style="justify-content:flex-end;">' +
              '<button type="button" class="btn btn-primary" data-act="simpan-profil">' +
                ICON('save', 17) + '<span>Simpan Profil</span></button>' +
            '</div>' +
          '</div>' +
        '</div>' +

        /* ---- keamanan ---- */
        '<div class="card">' +
          '<div class="card-head">' +
            '<span class="card-icon">' + ICON('key', 20) + '</span>' +
            '<div class="card-head-text">' +
              '<div class="card-title">Keamanan Akun</div>' +
              '<div class="card-sub">Ubah password untuk akun PIC Anda</div>' +
            '</div>' +
          '</div>' +
          '<div class="card-pad">' +
            '<div class="field">' +
              '<label class="field-label" for="pw-lama">Password Saat Ini</label>' +
              '<input class="input" id="pw-lama" type="password" autocomplete="current-password" ' +
                'placeholder="Masukkan password lama">' +
            '</div>' +
            '<div class="field-row">' +
              '<div class="field">' +
                '<label class="field-label" for="pw-baru">Password Baru</label>' +
                '<input class="input" id="pw-baru" type="password" autocomplete="new-password" ' +
                  'placeholder="Minimal 5 karakter">' +
              '</div>' +
              '<div class="field">' +
                '<label class="field-label" for="pw-ulang">Ulangi Password Baru</label>' +
                '<input class="input" id="pw-ulang" type="password" autocomplete="new-password" ' +
                  'placeholder="Ketik ulang password baru">' +
              '</div>' +
            '</div>' +
            '<div class="flex" style="justify-content:flex-end;">' +
              '<button type="button" class="btn btn-secondary" data-act="ubah-pw">' +
                ICON('lock', 17) + '<span>Ubah Password</span></button>' +
            '</div>' +
          '</div>' +
        '</div>' +

        /* ---- pengingat ---- */
        '<div class="card">' +
          '<div class="card-head">' +
            '<span class="card-icon">' + ICON('bell', 20) + '</span>' +
            '<div class="card-head-text">' +
              '<div class="card-title">Pengingat Pengembalian</div>' +
              '<div class="card-sub">Email otomatis untuk alat yang mendekati atau melewati batas waktu</div>' +
            '</div>' +
          '</div>' +
          '<div class="card-pad" id="reminder-body">' + U.loadingBlock('Memuat pengaturan…') + '</div>' +
        '</div>' +

        /* ---- integrasi ---- */
        '<div class="card">' +
          '<div class="card-head">' +
            '<span class="card-icon">' + ICON('link', 20) + '</span>' +
            '<div class="card-head-text">' +
              '<div class="card-title">Integrasi Backend</div>' +
              '<div class="card-sub">Status koneksi ke Google Apps Script &amp; Spreadsheet</div>' +
            '</div>' +
          '</div>' +
          '<div class="card-pad" id="integrasi-body">' + U.loadingBlock('Memeriksa koneksi…') + '</div>' +
        '</div>' +

      '</div>';

    bind();
    muatPengaturan();

    return { destroy: function () { st.root = null; } };
  }

  function bind() {
    var root = st.root;

    U.on(root, 'click', '[data-act="simpan-profil"]', function () {
      var nama = U.$('#pf-nama', root).value.trim();
      var badge = U.$('#pf-badge', root).value.trim();

      if (!nama) { U.toast.warning('Nama PIC wajib diisi.'); return; }

      var btn = U.$('[data-act="simpan-profil"]', root);
      U.setBusy(btn, true, 'Menyimpan…');

      API.savePic({ nama: nama, badgeId: badge })
        .then(function (d) {
          U.setBusy(btn, false);
          if (d.pic) API.setPic(d.pic);
          U.toast.success('Profil berhasil diperbarui.');
          window.App.renderShell();
          window.App.navigate('settings');
        })
        .catch(function (err) {
          U.setBusy(btn, false);
          U.toast.error(err.message);
        });
    });

    U.on(root, 'click', '[data-act="ubah-pw"]', function () {
      var lama = U.$('#pw-lama', root).value;
      var baru = U.$('#pw-baru', root).value;
      var ulang = U.$('#pw-ulang', root).value;

      if (!lama) { U.toast.warning('Masukkan password saat ini.'); return; }
      if (baru.length < 5) { U.toast.warning('Password baru minimal 5 karakter.'); return; }
      if (baru !== ulang) { U.toast.warning('Ulangi password tidak cocok.'); return; }

      var btn = U.$('[data-act="ubah-pw"]', root);
      U.setBusy(btn, true, 'Memproses…');

      API.changePassword(lama, baru)
        .then(function () {
          U.setBusy(btn, false);
          U.$('#pw-lama', root).value = '';
          U.$('#pw-baru', root).value = '';
          U.$('#pw-ulang', root).value = '';
          U.toast.success('Password berhasil diubah. Gunakan password baru saat login berikutnya.');
        })
        .catch(function (err) {
          U.setBusy(btn, false);
          U.toast.error(err.message);
        });
    });

    /* aksi panel pengingat (delegasi, karena isinya dirender ulang) */
    root.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-act="simpan-reminder"], [data-act="jalankan-reminder"]');
      if (!btn) return;
      e.preventDefault();

      if (btn.dataset.act === 'simpan-reminder') simpanReminder(btn);
      else jalankanReminder(btn);
    });
  }

  /* ======================================================================
     MUAT
     ====================================================================== */
  function muatPengaturan() {
    API.getSettings()
      .then(function (s) {
        st.settings = s;
        renderReminder(s);
        renderIntegrasi(s);
      })
      .catch(function (err) {
        var body = U.$('#reminder-body', st.root);
        if (body) {
          body.innerHTML = '<div class="modal-alert is-overdue">' + ICON('error', 18) +
            '<div>' + U.esc(err.message) + '</div></div>';
        }
        var integ = U.$('#integrasi-body', st.root);
        if (integ) {
          integ.innerHTML = '<div class="modal-alert is-overdue">' + ICON('error', 18) +
            '<div>' + U.esc(err.message) + '</div></div>';
        }
      });
  }

  function renderReminder(s) {
    var body = U.$('#reminder-body', st.root);
    if (!body) return;

    body.innerHTML =
      '<div class="setting-row">' +
        '<div class="setting-text">' +
          '<div class="setting-title">Aktifkan pengingat otomatis</div>' +
          '<div class="setting-sub">Pengingat berjalan otomatis lewat trigger Apps Script (per jam).</div>' +
        '</div>' +
        '<div class="setting-control">' +
          '<label class="switch">' +
            '<input type="checkbox" id="rem-aktif"' + (s.reminderAktif ? ' checked' : '') + '>' +
            '<span class="switch-track"></span>' +
          '</label>' +
        '</div>' +
      '</div>' +

      '<div class="setting-row">' +
        '<div class="setting-text">' +
          '<div class="setting-title">Kirim pengingat sebelum jatuh tempo</div>' +
          '<div class="setting-sub">Email dikirim H-<em>n</em> sebelum estimasi pengembalian (harian).</div>' +
        '</div>' +
        '<div class="setting-control">' +
          '<input class="input" id="rem-hari" type="number" min="0" max="14" ' +
            'value="' + Number(s.reminderHariSebelum || 1) + '" ' +
            'style="width:88px;text-align:center;">' +
        '</div>' +
      '</div>' +

      '<div class="setting-row">' +
        '<div class="setting-text">' +
          '<div class="setting-title">Pengingat overdue — tunggu setelah jatuh tempo</div>' +
          '<div class="setting-sub">Kirim email terlambat setelah estimasi + jam ini (bukan hanya pagi).</div>' +
        '</div>' +
        '<div class="setting-control">' +
          '<input class="input" id="rem-jam-overdue" type="number" min="0" max="168" ' +
            'value="' + Number(s.reminderJamOverdue || 0) + '" ' +
            'style="width:88px;text-align:center;">' +
          '<span class="b-sm muted" style="margin-left:6px;">jam</span>' +
        '</div>' +
      '</div>' +

      '<div class="setting-row">' +
        '<div class="setting-text">' +
          '<div class="setting-title">Interval pengingat overdue berikutnya</div>' +
          '<div class="setting-sub">Pengulangan email terlambat setiap N jam.</div>' +
        '</div>' +
        '<div class="setting-control">' +
          '<input class="input" id="rem-interval" type="number" min="1" max="168" ' +
            'value="' + Number(s.reminderIntervalJam || 24) + '" ' +
            'style="width:88px;text-align:center;">' +
          '<span class="b-sm muted" style="margin-left:6px;">jam</span>' +
        '</div>' +
      '</div>' +

      '<div class="setting-row">' +
        '<div class="setting-text">' +
          '<div class="setting-title">Email cadangan PIC</div>' +
          '<div class="setting-sub">Opsional. Menerima salinan ringkasan saat pengingat dijalankan.</div>' +
        '</div>' +
        '<div class="setting-control">' +
          '<input class="input" id="rem-email" type="email" placeholder="pic@perusahaan.co.id" ' +
            'value="' + U.esc(s.emailPIC || '') + '" style="width:240px;max-width:100%;">' +
        '</div>' +
      '</div>' +

      '<div class="setting-row">' +
        '<div class="setting-text">' +
          '<div class="setting-title">Nama gudang pada email</div>' +
          '<div class="setting-sub">Muncul sebagai pengirim dan header email notifikasi.</div>' +
        '</div>' +
        '<div class="setting-control">' +
          '<input class="input" id="rem-nama" type="text" maxlength="60" ' +
            'value="' + U.esc(s.namaGudang || '') + '" style="width:240px;max-width:100%;">' +
        '</div>' +
      '</div>' +

      '<div class="setting-row">' +
        '<div class="setting-text">' +
          '<div class="setting-title">Status trigger pengingat</div>' +
          '<div class="setting-sub">' +
            (s.triggerAktif
              ? 'Trigger aktif — pengecekan pengingat berjalan otomatis setiap jam.'
              : 'Trigger belum terpasang. Jalankan fungsi setup() atau pasangTrigger() di editor Apps Script.') +
          '</div>' +
        '</div>' +
        '<div class="setting-control">' +
          '<span class="status-dot' + (s.triggerAktif ? '' : ' is-off') + '">' +
            (s.triggerAktif ? 'Aktif' : 'Nonaktif') + '</span>' +
        '</div>' +
      '</div>' +

      '<div class="flex gap-sm mt-md" style="justify-content:flex-end;flex-wrap:wrap;">' +
        '<button type="button" class="btn btn-secondary" data-act="jalankan-reminder">' +
          ICON('send', 17) + '<span>Jalankan Sekarang</span></button>' +
        '<button type="button" class="btn btn-primary" data-act="simpan-reminder">' +
          ICON('save', 17) + '<span>Simpan Pengaturan</span></button>' +
      '</div>' +

      (s.kuotaEmail !== null && s.kuotaEmail !== undefined
        ? '<div class="input-note mt-sm">Sisa kuota email harian: <strong>' +
          U.angka(s.kuotaEmail) + '</strong> pesan.</div>'
        : '');
  }

  function renderIntegrasi(s) {
    var body = U.$('#integrasi-body', st.root);
    if (!body) return;

    var apiUrl = (window.APP_CONFIG && window.APP_CONFIG.API_URL) || '';

    body.innerHTML =
      '<div class="setting-row">' +
        '<div class="setting-text">' +
          '<div class="setting-title">Status koneksi</div>' +
          '<div class="setting-sub">Respons terakhir dari Web App Apps Script</div>' +
        '</div>' +
        '<div class="setting-control"><span class="status-dot">Terhubung</span></div>' +
      '</div>' +

      '<div class="setting-row">' +
        '<div class="setting-text">' +
          '<div class="setting-title">URL Backend (/exec)</div>' +
          '<div class="setting-sub">Diatur pada <code>js/config.js</code> → <code>API_URL</code></div>' +
        '</div>' +
        '<div class="setting-control">' +
          '<div class="setting-value mono">' + U.esc(apiUrl || '—') + '</div>' +
        '</div>' +
      '</div>' +

      '<div class="setting-row">' +
        '<div class="setting-text">' +
          '<div class="setting-title">Spreadsheet Database</div>' +
          '<div class="setting-sub">Seluruh data alat, karyawan, dan transaksi</div>' +
        '</div>' +
        '<div class="setting-control">' +
          (s.spreadsheetUrl
            ? '<a class="btn btn-secondary btn-sm" href="' + U.esc(s.spreadsheetUrl) +
              '" target="_blank" rel="noopener">' + ICON('external-link', 15) + '<span>Buka</span></a>'
            : '<div class="setting-value">—</div>') +
        '</div>' +
      '</div>' +

      '<div class="setting-row">' +
        '<div class="setting-text">' +
          '<div class="setting-title">Folder Foto Drive</div>' +
          '<div class="setting-sub">Menyimpan foto alat, bukti pinjam, dan bukti kembali</div>' +
        '</div>' +
        '<div class="setting-control">' +
          (s.folderUrl
            ? '<a class="btn btn-secondary btn-sm" href="' + U.esc(s.folderUrl) +
              '" target="_blank" rel="noopener">' + ICON('external-link', 15) + '<span>Buka</span></a>'
            : '<div class="setting-value">—</div>') +
        '</div>' +
      '</div>' +

      '<div class="setting-row">' +
        '<div class="setting-text">' +
          '<div class="setting-title">Zona waktu server</div>' +
          '<div class="setting-sub">Waktu server: ' + U.esc(s.serverTime || '—') + '</div>' +
        '</div>' +
        '<div class="setting-control">' +
          '<div class="setting-value mono">' + U.esc(s.timezone || '—') + '</div>' +
        '</div>' +
      '</div>';
  }

  /* ======================================================================
     SIMPAN / JALANKAN
     ====================================================================== */
  function simpanReminder(btn) {
    var payload = {
      reminderAktif: U.$('#rem-aktif', st.root).checked,
      reminderHariSebelum: Number(U.$('#rem-hari', st.root).value || 1),
      reminderJamOverdue: Number(U.$('#rem-jam-overdue', st.root).value || 0),
      reminderIntervalJam: Number(U.$('#rem-interval', st.root).value || 24),
      emailPIC: U.$('#rem-email', st.root).value.trim(),
      namaGudang: U.$('#rem-nama', st.root).value.trim()
    };

    if (isNaN(payload.reminderHariSebelum) || payload.reminderHariSebelum < 0 ||
        payload.reminderHariSebelum > 14) {
      U.toast.warning('Pengingat H- harus antara 0 dan 14 hari.');
      return;
    }
    if (isNaN(payload.reminderJamOverdue) || payload.reminderJamOverdue < 0 ||
        payload.reminderJamOverdue > 168) {
      U.toast.warning('Tunggu overdue harus antara 0 dan 168 jam.');
      return;
    }
    if (isNaN(payload.reminderIntervalJam) || payload.reminderIntervalJam < 1 ||
        payload.reminderIntervalJam > 168) {
      U.toast.warning('Interval pengingat harus antara 1 dan 168 jam.');
      return;
    }

    U.setBusy(btn, true, 'Menyimpan…');

    API.saveSettings(payload)
      .then(function (s) {
        U.setBusy(btn, false);
        st.settings = s;
        renderReminder(s);
        U.toast.success('Pengaturan pengingat disimpan.');
      })
      .catch(function (err) {
        U.setBusy(btn, false);
        U.toast.error(err.message);
      });
  }

  function jalankanReminder(btn) {
    U.confirm({
      title: 'Jalankan pengingat sekarang?',
      message: 'Sistem akan memeriksa semua peminjaman aktif dan mengirim email pengingat ' +
        'kepada peminjam yang mendekati atau melewati batas waktu. Tindakan ini memakai kuota email harian.',
      confirmText: 'Ya, jalankan',
      cancelText: 'Batal',
      glyph: 'send',
      tone: 'warning'
    }).then(function (ya) {
      if (!ya) return;

      U.setBusy(btn, true, 'Mengirim…');

      API.runReminders()
        .then(function (r) {
          U.setBusy(btn, false);

          if (r.dilewati) {
            U.toast.warning(r.alasan || 'Pengingat dinonaktifkan.');
            return;
          }

          U.toast.success(
            r.terkirim + ' email terkirim dari ' + r.kandidat + ' kandidat' +
            (r.gagal ? ' (' + r.gagal + ' gagal)' : '') + '.',
            'Pengingat Dijalankan'
          );
          muatPengaturan();
        })
        .catch(function (err) {
          U.setBusy(btn, false);
          U.toast.error(err.message);
        });
    });
  }

  window.Views = window.Views || {};
  window.Views.Settings = { render: render };
})();
