/**
 * ============================================================================
 *  OUR TOOLS — Scanner Barcode Kamera
 * ============================================================================
 *  Dibuat agar CEPAT dan TIDAK perlu posisi pas:
 *
 *   1. Barcode dibaca dari SELURUH area kamera, bukan hanya kotak di tengah.
 *   2. Bila browser mendukung `BarcodeDetector` (Chrome/Edge Android & desktop),
 *      pemindaian memakai API native — jauh lebih cepat dan tahan barcode
 *      miring / jauh. Ini jalur utama.
 *   3. Bila tidak didukung, jatuh ke html5-qrcode dengan area pindai penuh.
 *   4. fps dinaikkan, autofocus kontinu diaktifkan, dan jeda antar scan
 *      diperpendek supaya respons terasa instan.
 *
 *  Kerangka di layar hanya panduan visual — bukan batas area yang dibaca.
 * ============================================================================
 */
(function () {
  'use strict';

  var U = window.UI;

  /* Format yang didukung. CODE128 dipakai oleh aplikasi ini; sisanya
     ditambahkan supaya stiker lama / merek lain tetap terbaca. */
  var FORMAT_UMUM = [
    'code_128', 'code_39', 'code_93', 'codabar',
    'ean_13', 'ean_8', 'upc_a', 'upc_e', 'itf',
    'qr_code', 'data_matrix', 'pdf417'
  ];

  /* ---------------------------------------------------------------- util */
  function ambilDetector() {
    if (typeof window.BarcodeDetector === 'undefined') return null;
    try {
      return new window.BarcodeDetector({ formats: FORMAT_UMUM });
    } catch (e) {
      /* sebagian browser menolak format tertentu -> coba tanpa daftar */
      try { return new window.BarcodeDetector(); } catch (e2) { return null; }
    }
  }

  /**
   * Buat scanner yang menempel pada sebuah elemen container.
   *
   * @param {HTMLElement} container  elemen .scanner-viewport
   * @param {object} opts
   *   onScan(text)  dipanggil saat barcode terbaca
   *   onError(msg)  dipanggil saat kamera gagal
   *   cooldownMs    jeda minimum untuk kode yang SAMA (default 1200)
   *
   * @returns {{start, stop, destroy, isRunning, isMounted, setStatus,
   *            flashSuccess, flashError}}
   */
  function createScanner(container, opts) {
    opts = opts || {};

    var readerId = 'qr-reader-' + Math.random().toString(36).substring(2, 9);
    var html5Qr = null;
    var stream = null;           // MediaStream untuk jalur BarcodeDetector
    var videoEl = null;
    var loopTimer = null;
    var detector = null;
    var running = false;
    var mounted = false;
    var lastText = '';
    var lastTime = 0;
    var cooldown = opts.cooldownMs || 1200;
    var gagalBeruntun = 0;

    /* ---- DOM: video/reader + panduan visual + status ---- */
    container.innerHTML =
      '<video id="' + readerId + '-video" class="scanner-video" ' +
        'playsinline muted autoplay style="display:none;"></video>' +
      '<div id="' + readerId + '" style="width:100%;height:100%;"></div>' +
      '<div class="scanner-guide"></div>' +
      '<div class="scanner-laser"></div>' +
      '<div class="scanner-overlay">' +
        '<span class="scanner-status">' +
          U.icon('camera', 16) +
          '<span class="scanner-status-text">Arahkan kamera ke barcode alat</span>' +
        '</span>' +
      '</div>';

    var statusEl = container.querySelector('.scanner-status-text');
    var laserEl = container.querySelector('.scanner-laser');
    var videoNode = container.querySelector('#' + readerId + '-video');
    var readerNode = container.querySelector('#' + readerId);

    function setStatus(text) {
      if (statusEl) statusEl.textContent = text;
    }

    /** Terima hasil pembacaan. Kode sama diabaikan selama cooldown. */
    function emit(teks) {
      var now = Date.now();
      var bersih = String(teks || '').trim();
      if (!bersih) return;

      if (bersih === lastText && now - lastTime < cooldown) return;

      lastText = bersih;
      lastTime = now;

      if (navigator.vibrate) { try { navigator.vibrate(60); } catch (e) {} }
      if (typeof opts.onScan === 'function') opts.onScan(bersih);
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
      } else if (/secure|https/i.test(e)) {
        pesan = 'Kamera hanya bisa dipakai lewat HTTPS.';
      }

      setStatus(pesan);
      if (typeof opts.onError === 'function') opts.onError(pesan);
    }

    /* ==================================================================
       JALUR 1 — BarcodeDetector native (tercepat, seluruh frame)
       ================================================================== */
    function mulaiNative() {
      detector = ambilDetector();
      if (!detector) return Promise.reject(new Error('NO_DETECTOR'));

      var constraints = {
        audio: false,
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        }
      };

      return navigator.mediaDevices.getUserMedia(constraints)
        .then(function (s) {
          stream = s;

          /* aktifkan autofocus kontinu bila kamera mendukung */
          try {
            var track = s.getVideoTracks()[0];
            if (track && track.applyConstraints) {
              var cap = track.getCapabilities ? track.getCapabilities() : {};
              if (cap.focusMode && cap.focusMode.indexOf('continuous') >= 0) {
                track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] })
                  .catch(function () {});
              }
            }
          } catch (e) { /* abaikan */ }

          videoNode.srcObject = s;
          videoNode.style.display = 'block';
          if (readerNode) readerNode.style.display = 'none';

          return videoNode.play().catch(function () {});
        })
        .then(function () {
          /* beri waktu kamera menyesuaikan exposure */
          return new Promise(function (r) { setTimeout(r, 250); });
        })
        .then(function () {
          selesaiStart('Memindai seluruh area kamera…');
          mulaiLoopNative();
        });
    }

    function mulaiLoopNative() {
      var sedangBaca = false;

      function deteksi() {
        if (!running || !stream) return;

        /* lewati bila frame sebelumnya belum selesai diproses */
        if (sedangBaca || videoNode.readyState < 2) return;
        sedangBaca = true;

        detector.detect(videoNode)
          .then(function (hasil) {
            sedangBaca = false;
            if (!hasil || !hasil.length) { gagalBeruntun = 0; return; }
            gagalBeruntun = 0;
            var nilai = hasil[0].rawValue || '';
            if (nilai) emit(nilai);
          })
          .catch(function () {
            sedangBaca = false;
            gagalBeruntun++;
            /* 3 kegagalan berturut-turut -> pindah ke html5-qrcode */
            if (gagalBeruntun >= 3) hentikanNative().then(function () {
              if (running) mulaiHtml5Qr().then(selesaiStart).catch(gagalStart);
            });
          });
      }

      /* ~20 kali per detik: cepat, tetap ringan karena frame kode dilewati */
      loopTimer = setInterval(deteksi, 50);
      deteksi();
    }

    function hentikanNative() {
      return new Promise(function (resolve) {
        if (loopTimer) { clearInterval(loopTimer); loopTimer = null; }
        if (stream) {
          try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
          stream = null;
        }
        if (videoNode) {
          try { videoNode.srcObject = null; } catch (e) {}
          videoNode.style.display = 'none';
        }
        if (readerNode) readerNode.style.display = '';
        resolve();
      });
    }

    /* ==================================================================
       JALUR 2 — html5-qrcode (area pindai penuh, bukan kotak kecil)
       ================================================================== */
    function mulaiHtml5Qr() {
      if (typeof Html5Qrcode === 'undefined') {
        return Promise.reject(new Error('Pustaka pemindai belum termuat.'));
      }

      html5Qr = new Html5Qrcode(readerId, { verbose: false });

      var config = {
        fps: 15,

        /* PENTING: kembalikan hampir seluruh area pandangan supaya barcode
           di mana pun dalam frame tetap terbaca. Dulu kotaknya hanya ~86%
           lebar dan 42% tinggi, sehingga barcode di luar kotak gagal. */
        qrbox: function (vw, vh) {
          return {
            width: Math.max(60, Math.round(vw * 0.98)),
            height: Math.max(60, Math.round(vh * 0.98))
          };
        },

        disableFlip: false,
        supportedScanTypes: [Html5QrcodeScanType.SCAN_TYPE_CAMERA],
        experimentalFeatures: { useBarCodeDetectorIfSupported: true }
      };

      /* Batasi ke format barcode saja bila didukung -> lebih cepat */
      try {
        if (typeof Html5QrcodeSupportedFormats !== 'undefined') {
          config.formatsToSupport = [
            Html5QrcodeSupportedFormats.CODE_128,
            Html5QrcodeSupportedFormats.CODE_39,
            Html5QrcodeSupportedFormats.CODE_93,
            Html5QrcodeSupportedFormats.EAN_13,
            Html5QrcodeSupportedFormats.EAN_8,
            Html5QrcodeSupportedFormats.UPC_A,
            Html5QrcodeSupportedFormats.UPC_E,
            Html5QrcodeSupportedFormats.ITF,
            Html5QrcodeSupportedFormats.QR_CODE
          ];
        }
      } catch (e) { /* pakai default */ }

      return html5Qr.start(
        { facingMode: 'environment' },
        config,
        function (decodedText) { emit(decodedText); },
        function () { /* frame tanpa barcode */ }
      );
    }

    var api;

    function selesaiStart(pesan) {
      running = true;
      mounted = true;
      if (laserEl) laserEl.style.display = '';
      setStatus(pesan || 'Memindai seluruh area kamera…');
    }

    api = {
      start: function () {
        if (running) return Promise.resolve();
        setStatus('Menyiapkan kamera…');
        if (laserEl) laserEl.style.display = 'none';
        gagalBeruntun = 0;

        /* utama: BarcodeDetector native */
        return mulaiNative()
          .catch(function (err) {
            if (err && err.message === 'NO_DETECTOR') {
              /* browser tanpa BarcodeDetector -> langsung html5-qrcode */
              return mulaiHtml5Qr().then(function () { selesaiStart(); });
            }
            /* kamera gagal dengan constraint ideal -> coba lebih longgar */
            return hentikanNative().then(function () {
              return mulaiHtml5Qr().then(function () { selesaiStart(); });
            });
          })
          .catch(function (err) {
            /* terakhir: html5-qrcode dengan kamera apa pun */
            return mulaiHtml5Qr()
              .then(function () { selesaiStart(); })
              .catch(function (err2) { gagalStart(err2 || err); });
          });
      },

      stop: function () {
        var self = this;
        return new Promise(function (resolve) {
          var selesai = function () { running = false; resolve(); };
          hentikanNative().then(function () {
            if (!html5Qr || !running) return selesai();
            html5Qr.stop().then(selesai).catch(selesai);
          });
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

      flashSuccess: function (text) { setStatus('Terbaca: ' + text); },
      flashError: function (text) { setStatus(text || 'Barcode tidak dikenali'); }
    };

    return api;
  }

  /**
   * Cek dukungan kamera di perangkat ini.
   * Pustaka html5-qrcode diunduh hanya bila BarcodeDetector tidak tersedia.
   * @returns {Promise<{ok:boolean, alasan?:string, native?:boolean}>}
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

    /* BarcodeDetector tersedia -> tidak perlu pustaka tambahan sama sekali */
    if (typeof window.BarcodeDetector !== 'undefined') {
      return Promise.resolve({ ok: true, native: true });
    }

    if (typeof Html5Qrcode === 'undefined') {
      if (!window.Loader) {
        return Promise.resolve({ ok: false, alasan: 'Pustaka pemindai tidak tersedia.' });
      }
      return window.Loader.qr()
        .then(function () { return { ok: true, native: false }; })
        .catch(function (err) {
          return {
            ok: false,
            alasan: (err && err.message ? err.message : 'Pustaka pemindai gagal dimuat') +
              ' — gunakan input manual di bawah.'
          };
        });
    }

    return Promise.resolve({ ok: true, native: false });
  }

  window.Scanner = {
    create: createScanner,
    cekDukungan: cekDukungan
  };
})();
