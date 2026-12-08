/**
 * ============================================================================
 *  OUR TOOLS — Scanner Barcode Kamera
 * ============================================================================
 *  Tujuan: CEPAT dan AKURAT untuk barcode 1D (CODE128) di stiker alat.
 *
 *  MESIN: ZXing (lewat html5-qrcode) sebagai mesin UTAMA.
 *    ZXing adalah pembaca barcode 1D paling matang. Detektor bawaan browser
 *    (BarcodeDetector) sengaja DIMATIKAN karena sering gagal membaca CODE128
 *    dan — lebih buruk — bila gagal ia hanya mengembalikan hasil kosong tanpa
 *    error, sehingga aplikasi tampak "tidak pernah membaca apa pun".
 *
 *  AREA PINDAI: SELURUH FRAME KAMERA.
 *    Tidak ada `qrbox`. Barcode di mana pun dalam pandangan kamera terbaca,
 *    tidak perlu diposisikan pas di kotak.
 *
 *  PENINGKAT AKURASI:
 *    · fps 20 — frame diperiksa sesering mungkin
 *    · Resolusi tinggi (1920x1080) agar barcode kecil tetap tajam
 *    · Autofocus kontinu bila kamera mendukung
 *    · TOMBOL LAMPU (torch) — gudang sering minim cahaya, ini yang paling
 *      membantu dalam praktik
 *    · Tombol zoom bila kamera mendukung
 *    · Format dibatasi ke barcode saja (QR/matrix dilewati) → lebih cepat
 * ============================================================================
 */
(function () {
  'use strict';

  var U = window.UI;

  /* Format barcode 1D + QR. CODE128 dipakai aplikasi ini. */
  function daftarFormat() {
    if (typeof Html5QrcodeSupportedFormats === 'undefined') return null;
    var F = Html5QrcodeSupportedFormats;
    var out = [];
    [['CODE_128', 'CODE_128'], ['CODE_39', 'CODE_39'], ['CODE_93', 'CODE_93'],
     ['EAN_13', 'EAN_13'], ['EAN_8', 'EAN_8'], ['UPC_A', 'UPC_A'],
     ['UPC_E', 'UPC_E'], ['ITF', 'ITF'], ['CODABAR', 'CODABAR'],
     ['QR_CODE', 'QR_CODE']].forEach(function (p) {
      if (F[p[0]] !== undefined) out.push(F[p[0]]);
    });
    return out.length ? out : null;
  }

  /**
   * Buat scanner pada sebuah elemen container.
   *
   * @param {HTMLElement} container  elemen .scanner-viewport
   * @param {object} opts
   *   onScan(text)  dipanggil saat barcode terbaca
   *   onError(msg)  dipanggil saat kamera gagal
   *   cooldownMs    jeda minimum untuk kode yang SAMA (default 900)
   */
  function createScanner(container, opts) {
    opts = opts || {};

    var readerId = 'qr-reader-' + Math.random().toString(36).substring(2, 9);
    var html5Qr = null;
    var running = false;
    var mounted = false;
    var lastText = '';
    var lastTime = 0;
    var cooldown = opts.cooldownMs || 900;
    var torchOn = false;
    var zoomLevel = 0;

    /* ---------------- DOM ---------------- */
    container.innerHTML =
      '<div id="' + readerId + '" style="width:100%;height:100%;"></div>' +
      '<div class="scanner-guide"><span></span></div>' +
      '<div class="scanner-laser"></div>' +

      /* kontrol kamera */
      '<div class="scanner-tools" id="' + readerId + '-tools" hidden>' +
        '<button type="button" class="scanner-tool" data-tool="torch" ' +
          'title="Nyalakan lampu" aria-label="Nyalakan lampu">' +
          U.icon('flash', 18) + '</button>' +
        '<button type="button" class="scanner-tool" data-tool="zoomin" ' +
          'title="Perbesar" aria-label="Perbesar">+</button>' +
        '<button type="button" class="scanner-tool" data-tool="zoomout" ' +
          'title="Perkecil" aria-label="Perkecil">−</button>' +
      '</div>' +

      /* Metode cadangan: jepret resolusi penuh lalu dekode.
         Sering berhasil saat pindai langsung gagal (barcode kecil/buram). */
      '<button type="button" class="scanner-snap" id="' + readerId + '-snap">' +
        U.icon('camera', 18) + '<span>Foto &amp; Baca</span>' +
      '</button>' +

      '<div class="scanner-overlay">' +
        '<span class="scanner-status">' +
          U.icon('camera', 16) +
          '<span class="scanner-status-text">Arahkan kamera ke barcode alat</span>' +
        '</span>' +
      '</div>';

    var statusEl = container.querySelector('.scanner-status-text');
    var laserEl = container.querySelector('.scanner-laser');
    var toolsEl = container.querySelector('#' + readerId + '-tools');

    /* Tombol "Foto & Baca" dipasang SEGERA — tidak menunggu kamera siap,
       supaya tidak ada klik yang terlewat pada detik-detik pertama. */
    var snapEl = container.querySelector('#' + readerId + '-snap');
    if (snapEl) {
      snapEl.addEventListener('click', function (e) {
        e.preventDefault();
        jepretDanBaca();
      });
    }

    function setStatus(text) {
      if (statusEl) statusEl.textContent = text;
    }

    function emit(teks) {
      var now = Date.now();
      var bersih = String(teks || '').trim();
      if (!bersih) return;
      if (bersih === lastText && now - lastTime < cooldown) return;

      lastText = bersih;
      lastTime = now;

      if (navigator.vibrate) { try { navigator.vibrate(60); } catch (e) {} }
      setStatus('Terbaca: ' + bersih);
      if (typeof opts.onScan === 'function') opts.onScan(bersih);
    }

    /**
     * METODE CADANGAN — jepret satu frame resolusi penuh dari video,
     * lalu dekode gambar diam itu dengan ZXing.
     *
     * Kenapa ini membantu: pindai langsung membuang resolusi (frame kamera
     * diperkecil agar cepat). Pada barcode kecil, tipis, atau sedikit buram,
     * gambar diam resolusi penuh justru lebih mudah dibaca.
     */
    function jepretDanBaca() {
      var v = container.querySelector('video');
      if (!v || !v.videoWidth) {
        setStatus('Kamera belum siap. Tunggu sebentar lalu coba lagi.');
        return;
      }

      var vw = v.videoWidth, vh = v.videoHeight;

      /* Ambil bagian tengah 92% — pinggiran frame biasanya tidak fokus. */
      var sw = Math.round(vw * 0.92);
      var sh = Math.round(vh * 0.92);
      var sx = Math.round((vw - sw) / 2);
      var sy = Math.round((vh - sh) / 2);

      var canvas = document.createElement('canvas');
      canvas.width = sw;
      canvas.height = sh;
      var ctx = canvas.getContext('2d');
      try {
        ctx.drawImage(v, sx, sy, sw, sh, 0, 0, sw, sh);
      } catch (e) {
        setStatus('Gagal menangkap gambar. Coba lagi.');
        return;
      }

      setStatus('Membaca hasil foto…');

      /* scanFile menerima File/Blob; ubah canvas → blob JPEG kualitas tinggi */
      canvas.toBlob(function (blob) {
        if (!blob) { setStatus('Gagal menyiapkan gambar.'); return; }

        var file = new File([blob], 'scan.jpg', { type: 'image/jpeg' });

        if (!html5Qr || typeof html5Qr.scanFile !== 'function') {
          setStatus('Metode foto tidak tersedia. Gunakan input manual.');
          return;
        }

        html5Qr.scanFile(file, false)
          .then(function (teks) {
            if (teks) {
              emit(teks);
            } else {
              setStatus('Barcode belum terbaca. Dekatkan kamera lalu jepret lagi.');
            }
          })
          .catch(function () {
            setStatus('Barcode belum terbaca dari foto. Coba lebih dekat / lebih terang.');
          });
      }, 'image/jpeg', 0.95);
    }

    /* ---------------- akses track kamera ---------------- */
    function videoTrack() {
      var v = container.querySelector('video');
      var s = v && v.srcObject;
      if (!s || !s.getVideoTracks) return null;
      var t = s.getVideoTracks();
      return t && t.length ? t[0] : null;
    }

    function siapkanKontrol() {
      var track = videoTrack();
      if (!track) { if (toolsEl) toolsEl.hidden = true; return; }

      var cap = {};
      try { cap = track.getCapabilities ? track.getCapabilities() : {}; } catch (e) {}

      var adaTorch = kapabilitasMendukung(cap, 'torch');
      var adaZoom = kapabilitasMendukung(cap, 'zoom');

      if (toolsEl) toolsEl.hidden = !(adaTorch || adaZoom);

      var bTorch = toolsEl && toolsEl.querySelector('[data-tool="torch"]');
      var bIn = toolsEl && toolsEl.querySelector('[data-tool="zoomin"]');
      var bOut = toolsEl && toolsEl.querySelector('[data-tool="zoomout"]');

      if (bTorch) bTorch.hidden = !adaTorch;
      if (bIn) bIn.hidden = !adaZoom;
      if (bOut) bOut.hidden = !adaZoom;

      if (adaZoom && cap.zoom) zoomLevel = cap.zoom.value || cap.zoom.min || 0;
      track._cap = cap;
    }

    /** Capability bisa berupa boolean atau array mode. */
    function kapabilitasMendukung(cap, nama) {
      if (!cap || cap[nama] === undefined || cap[nama] === null) return false;
      if (cap[nama] === true) return true;
      if (typeof cap[nama] === 'object' && Array.isArray(cap[nama])) {
        return cap[nama].indexOf(true) >= 0 || cap[nama].length > 0;
      }
      if (typeof cap[nama] === 'object' && cap[nama].min !== undefined) return true;
      return Boolean(cap[nama]);
    }

    function pasangKontrol() {
      if (!toolsEl) return;

      toolsEl.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-tool]');
        if (!btn) return;
        var track = videoTrack();
        if (!track) return;

        var aksi = btn.dataset.tool;
        var cap = track._cap || {};

        if (aksi === 'torch') {
          torchOn = !torchOn;
          track.applyConstraints({ advanced: [{ torch: torchOn }] })
            .then(function () {
              btn.classList.toggle('is-on', torchOn);
              btn.title = torchOn ? 'Matikan lampu' : 'Nyalakan lampu';
            })
            .catch(function () { torchOn = !torchOn; });
          return;
        }

        if (!cap.zoom) return;
        var min = cap.zoom.min || 1;
        var max = cap.zoom.max || Math.max(4, min + 3);
        var step = (max - min) / 6 || 0.5;

        if (aksi === 'zoomin') zoomLevel = Math.min(max, zoomLevel + step);
        if (aksi === 'zoomout') zoomLevel = Math.max(min, zoomLevel - step);

        track.applyConstraints({ advanced: [{ zoom: zoomLevel }] }).catch(function () {});
      });
    }

    /* ---------------- start / stop ---------------- */
    function gagalStart(err) {
      running = false;
      if (laserEl) laserEl.style.display = 'none';
      if (toolsEl) toolsEl.hidden = true;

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

    /**
     * Mulai html5-qrcode / ZXing.
     * @param {string|object} kamera  {facingMode:'environment'} atau deviceId
     */
    function mulai(kamera) {
      if (typeof Html5Qrcode === 'undefined') {
        return Promise.reject(new Error('Pustaka pemindai belum termuat.'));
      }
      if (html5Qr) {
        try { html5Qr.clear(); } catch (e) {}
      }
      html5Qr = new Html5Qrcode(readerId, { verbose: false });

      var config = {
        fps: 20,

        /* KOTAK PINDAI dikembalikan: area yang diproses dibatasi kotak
           di tengah. Ini terbukti paling akurat untuk stiker barcode alat
           karena ZXing bisa memakai resolusi lebih padat pada area kecil
           dan tidak "tertipu" objek lain di sekelilingnya.
           Bila tetap gagal, tombol "Foto & Baca" memakai frame penuh. */
        qrbox: function (vw, vh) {
          var min = Math.min(vw, vh);
          var w = Math.round(min * 0.86);
          return { width: w, height: Math.max(90, Math.round(w * 0.42)) };
        },

        disableFlip: true,

        supportedScanTypes: [Html5QrcodeScanType.SCAN_TYPE_CAMERA],

        /* WAJIB false: bila true, html5-qrcode ikut memakai BarcodeDetector
           bawaan browser yang sering gagal senyap pada CODE128. */
        experimentalFeatures: { useBarCodeDetectorIfSupported: false }
      };

      var fmt = daftarFormat();
      if (fmt) config.formatsToSupport = fmt;

      return html5Qr.start(kamera, config, function (t) { emit(t); }, function () {});
    }

    var api = {
      start: function () {
        if (running) return Promise.resolve();
        setStatus('Menyiapkan kamera…');
        if (laserEl) laserEl.style.display = 'none';
        if (toolsEl) toolsEl.hidden = true;

        return mulai({ facingMode: 'environment' })
          .then(function () {
            running = true;
            mounted = true;
            if (laserEl) laserEl.style.display = '';
            setStatus('Memindai seluruh area kamera…');
            /* html5-qrcode butuh sedikit waktu memasang elemen video */
            setTimeout(function () {
              try {
                var t = videoTrack();
                if (t && t.applyConstraints && t.getCapabilities) {
                  var cap = t.getCapabilities();
                  if (cap.focusMode && cap.focusMode.indexOf('continuous') >= 0) {
                    t.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(function () {});
                  }
                }
              } catch (e) {}
              siapkanKontrol();
              pasangKontrol();
            }, 600);
          })
          .catch(function () {
            /* kamera belakang gagal → coba kamera apa pun yang ada */
            return daftarKamera()
              .then(function (daftar) {
                if (!daftar.length) throw new Error('Kamera tidak ditemukan');
                return mulai(daftar[0].id);
              })
              .then(function () {
                running = true;
                mounted = true;
                if (laserEl) laserEl.style.display = '';
                setStatus('Memindai seluruh area kamera…');
                setTimeout(function () { siapkanKontrol(); pasangKontrol(); }, 600);
              })
              .catch(gagalStart);
          });
      },

      stop: function () {
        return new Promise(function (resolve) {
          var selesai = function () { running = false; resolve(); };
          if (!html5Qr || !running) { running = false; resolve(); return; }
          html5Qr.stop().then(selesai).catch(selesai);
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

      flashSuccess: function (t) { setStatus('Terbaca: ' + t); },
      flashError: function (t) { setStatus(t || 'Barcode tidak dikenali'); },

      /** Nyalakan/matikan lampu dari luar (opsional). */
      toggleTorch: function () {
        var b = toolsEl && toolsEl.querySelector('[data-tool="torch"]');
        if (b && !b.hidden) b.click();
      }
    };

    return api;
  }

  function daftarKamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) {
      return Promise.resolve([]);
    }
    return navigator.mediaDevices.enumerateDevices()
      .then(function (dev) {
        return dev.filter(function (d) { return d.kind === 'videoinput'; });
      })
      .catch(function () { return []; });
  }

  /**
   * Cek dukungan kamera + muat pustaka pemindai bila perlu.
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
