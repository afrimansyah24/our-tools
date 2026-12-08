/**
 * ============================================================================
 *  OUR TOOLS — Scanner Barcode Kamera
 *  Memakai html5-qrcode (CDN) dengan fallback ke BarcodeDetector bawaan browser.
 * ============================================================================
 */
(function () {
  'use strict';

  var U = window.UI;

  /**
   * Buat scanner yang menempel pada sebuah elemen container.
   *
   * @param {HTMLElement} container  elemen .scanner-viewport
   * @param {object} opts
   *   onScan(text)  dipanggil saat barcode terbaca (sudah di-debounce)
   *   onError(msg)  dipanggil saat kamera gagal
   *   cooldownMs    jeda minimum antar scan kode yang sama (default 2500)
   *
   * @returns {{start:Function, stop:Function, destroy:Function, isRunning:Function}}
   */
  function createScanner(container, opts) {
    opts = opts || {};

    var readerId = 'qr-reader-' + Math.random().toString(36).substring(2, 9);
    var html5Qr = null;
    var running = false;
    var lastText = '';
    var lastTime = 0;
    var cooldown = opts.cooldownMs || 2500;
    var mounted = false;

    /* Siapkan DOM: reader + frame + laser + overlay */
    container.innerHTML =
      '<div id="' + readerId + '" style="width:100%;height:100%;"></div>' +
      '<div class="scanner-frame"><span></span></div>' +
      '<div class="scanner-laser"></div>' +
      '<div class="scanner-overlay">' +
        '<span class="scanner-status">' +
          U.icon('camera', 16) +
          '<span class="scanner-status-text">Arahkan kamera ke barcode alat</span>' +
        '</span>' +
      '</div>';

    var statusEl = container.querySelector('.scanner-status-text');
    var laserEl = container.querySelector('.scanner-laser');

    function setStatus(text) {
      if (statusEl) statusEl.textContent = text;
    }

    function emit(text) {
      var now = Date.now();
      var bersih = String(text || '').trim();
      if (!bersih) return;
      if (bersih === lastText && now - lastTime < cooldown) return;

      lastText = bersih;
      lastTime = now;

      if (navigator.vibrate) { try { navigator.vibrate(60); } catch (e) {} }
      if (typeof opts.onScan === 'function') opts.onScan(bersih);
    }

    function selesaiStart() {
      running = true;
      mounted = true;
      if (laserEl) laserEl.style.display = '';
      setStatus('Memindai… arahkan ke barcode');
    }

    function gagalStart(err) {
      running = false;
      if (laserEl) laserEl.style.display = 'none';

      var pesan = 'Kamera tidak dapat diakses.';
      var e = String((err && (err.message || err.name)) || '');

      if (/NotAllowed|Permission|denied/i.test(e)) {
        pesan = 'Izin kamera ditolak. Aktifkan izin kamera di pengaturan browser lalu muat ulang halaman.';
      } else if (/NotFound|Requested device not found|no camera/i.test(e)) {
        pesan = 'Kamera tidak ditemukan. Gunakan input nomor register manual di bawah.';
      } else if (/NotReadable|TrackStart/i.test(e)) {
        pesan = 'Kamera sedang dipakai aplikasi lain. Tutup aplikasi tersebut lalu coba lagi.';
      } else if (/secure|https/i.test(location.protocol === 'http:' ? 'https' : '')) {
        pesan = 'Kamera hanya bisa dipakai lewat HTTPS.';
      }

      setStatus(pesan);
      if (typeof opts.onError === 'function') opts.onError(pesan);
    }

    function mulaiHtml5Qr() {
      if (typeof Html5Qrcode === 'undefined') {
        return Promise.reject(new Error('Pustaka pemindai belum termuat.'));
      }

      html5Qr = new Html5Qrcode(readerId, { verbose: false });

      var config = {
        fps: 10,
        qrbox: function (vw, vh) {
          var min = Math.min(vw, vh);
          var w = Math.round(min * 0.86);
          return { width: w, height: Math.max(90, Math.round(w * 0.42)) };
        },
        aspectRatio: 1.0,
        supportedScanTypes: [
          Html5QrcodeScanType.SCAN_TYPE_CAMERA
        ],
        experimentalFeatures: { useBarCodeDetectorIfSupported: true }
      };

      return html5Qr.start(
        { facingMode: 'environment' },
        config,
        function (decodedText) { emit(decodedText); },
        function () { /* frame tanpa barcode — abaikan */ }
      );
    }

    var api = {
      start: function () {
        if (running) return Promise.resolve();
        setStatus('Menyiapkan kamera…');
        if (laserEl) laserEl.style.display = 'none';

        return mulaiHtml5Qr()
          .then(selesaiStart)
          .catch(function (err) {
            /* coba sekali lagi tanpa preferensi environment (kamera depan/laptop) */
            if (html5Qr) {
              return html5Qr.stop().catch(function () { return null; }).then(function () {
                return new Promise(function (resolve, reject) {
                  try {
                    new Html5Qrcode(readerId, { verbose: false })
                      .start({ facingMode: 'user' }, { fps: 10, qrbox: 250,
                        supportedScanTypes: [Html5QrcodeScanType.SCAN_TYPE_CAMERA] },
                        function (t) { emit(t); }, function () {})
                      .then(function (x) { html5Qr = x; resolve(); })
                      .catch(reject);
                  } catch (e) { reject(e); }
                });
              }).then(selesaiStart);
            }
            throw err;
          })
          .catch(gagalStart);
      },

      stop: function () {
        return new Promise(function (resolve) {
          if (!html5Qr || !running) { running = false; resolve(); return; }
          html5Qr.stop()
            .then(function () { running = false; resolve(); })
            .catch(function () { running = false; resolve(); });
        });
      },

      destroy: function () {
        var self = this;
        return this.stop().then(function () {
          if (html5Qr) {
            try { html5Qr.clear(); } catch (e) {}
            html5Qr = null;
          }
          running = false;
          mounted = false;
          self.destroyed = true;
        });
      },

      isRunning: function () { return running; },

      isMounted: function () { return mounted; },

      setStatus: setStatus,

      /** Tampilkan status "berhasil terbaca" sementara */
      flashSuccess: function (text) {
        setStatus('Terbaca: ' + text);
      },

      flashError: function (text) {
        setStatus(text || 'Barcode tidak dikenali');
      }
    };

    return api;
  }

  /**
   * Cek dukungan kamera di perangkat ini.
   * Pustaka html5-qrcode diunduh dulu bila belum ada.
   * @returns {Promise<{ok:boolean, alasan?:string}>}
   */
  function cekDukungan() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return Promise.resolve({
        ok: false,
        alasan: 'Browser ini tidak mendukung akses kamera. Gunakan input manual.'
      });
    }
    if (location.protocol !== 'https:' && !/^localhost|127\.0\.0\.1/.test(location.hostname)) {
      return Promise.resolve({
        ok: false,
        alasan: 'Kamera hanya aktif di HTTPS. Gunakan input manual di bawah.'
      });
    }

    /* unduh pustaka pemindai saat dibutuhkan */
    if (typeof Html5Qrcode === 'undefined') {
      if (!window.Loader) {
        return Promise.resolve({ ok: false, alasan: 'Pustaka pemindai tidak tersedia.' });
      }
      return window.Loader.qr()
        .then(function () { return { ok: true }; })
        .catch(function (err) {
          return {
            ok: false,
            alasan: (err && err.message ? err.message : 'Pustaka pemindai gagal dimuat') +
              ' — gunakan input manual di bawah.'
          };
        });
    }

    return Promise.resolve({ ok: true });
  }

  window.Scanner = {
    create: createScanner,
    cekDukungan: cekDukungan
  };
})();
