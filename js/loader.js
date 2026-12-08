/**
 * ============================================================================
 *  OUR TOOLS — Pemuatan Pustaka Sesuai Kebutuhan (lazy load)
 * ============================================================================
 *  html5-qrcode (±300 KB) dan JsBarcode (±50 KB) tidak dimuat saat halaman
 *  dibuka, karena keduanya memblokir render dan membuat menu Manajemen
 *  terasa lambat. Pustaka diunduh hanya saat benar-benar dipakai:
 *
 *    Loader.qr()      → sebelum membuka pemindai kamera
 *    Loader.barcode() → sebelum menggambar / mencetak barcode
 *
 *  Setiap pustaka hanya diunduh SEKALI; permintaan berikutnya memakai
 *  promise yang sama.
 * ============================================================================
 */
(function () {
  'use strict';

  var CDN = {
    qr: 'https://cdn.jsdelivr.net/npm/html5-qrcode@2.3.8/html5-qrcode.min.js',
    barcode: 'https://cdn.jsdelivr.net/npm/jsbarcode@3.11.6/dist/JsBarcode.all.min.js'
  };

  var janji = {};

  /** Cek apakah global sudah tersedia (mis. sudah dimuat sebelumnya). */
  function sudahAda(nama) {
    if (nama === 'qr') return typeof Html5Qrcode !== 'undefined';
    if (nama === 'barcode') return typeof JsBarcode !== 'undefined';
    return false;
  }

  function muat(nama) {
    if (sudahAda(nama)) return Promise.resolve(true);
    if (janji[nama]) return janji[nama];

    var src = CDN[nama];
    if (!src) return Promise.reject(new Error('Pustaka tidak dikenal: ' + nama));

    janji[nama] = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.crossOrigin = 'anonymous';
      s.referrerPolicy = 'no-referrer';

      var batas = setTimeout(function () {
        reject(new Error('Gagal memuat pustaka (batas waktu 20 detik). Periksa koneksi internet.'));
      }, 20000);

      s.onload = function () {
        clearTimeout(batas);
        if (sudahAda(nama)) {
          resolve(true);
        } else {
          reject(new Error('Pustaka termuat tetapi tidak dapat diinisialisasi.'));
        }
      };

      s.onerror = function () {
        clearTimeout(batas);
        delete janji[nama];   // biar bisa dicoba lagi
        reject(new Error('Gagal mengunduh pustaka. Periksa koneksi internet.'));
      };

      document.head.appendChild(s);
    });

    return janji[nama];
  }

  window.Loader = {
    qr: function () { return muat('qr'); },
    barcode: function () { return muat('barcode'); },

    /** Muat lebih awal tanpa menunggu (dipanggil saat idle). */
    prefetch: function () {
      if ('requestIdleCallback' in window) {
        requestIdleCallback(function () {
          muat('barcode').catch(function () {});
        }, { timeout: 8000 });
      } else {
        setTimeout(function () { muat('barcode').catch(function () {}); }, 4000);
      }
    }
  };
})();
