/**
 * ============================================================================
 *  OUR TOOLS — Generator & Cetak Barcode
 *  Memakai JsBarcode (CDN) untuk CODE128, dengan encoder cadangan bawaan
 *  supaya label tetap bisa dicetak meskipun CDN tidak termuat.
 * ============================================================================
 */
(function () {
  'use strict';

  var U = window.UI;

  /* ----------------------------------------------------------------------
     Encoder CODE128 cadangan (Code Set B + C) — dipakai bila JsBarcode gagal.
     Menghasilkan array lebar modul: [bar, space, bar, space, ...]
     ---------------------------------------------------------------------- */
  var C128_PATTERNS = [
    '212222','222122','222221','121223','121322','131222','122213','122312','132212','221213',
    '221312','231212','112232','122132','122231','113222','123122','123221','223211','221132',
    '221231','213212','223112','312131','311222','321122','321221','312212','322112','322211',
    '212123','212321','232121','111323','131123','131321','112313','132113','132311','211313',
    '231113','231311','112133','112331','132131','113123','113321','133121','313121','211331',
    '231131','213113','213311','213131','311123','311321','331121','312113','312311','332111',
    '314111','221411','431111','111224','111422','121124','121421','141122','141221','112214',
    '112412','122114','122411','142112','142211','241211','221114','413111','241112','134111',
    '111242','121142','121241','114212','124112','124211','411212','421112','421211','212141',
    '214121','412121','111143','111341','131141','114113','114311','411113','411311','113141',
    '114131','311141','411131','211412','211214','211232','2331112'
  ];

  function isDigit(c) { return c >= '0' && c <= '9'; }

  /** Encode ke CODE128B sederhana (aman untuk kode alfanumerik & tanda hubung). */
  function encodeCode128(text) {
    var s = String(text || '');
    if (!s) return null;

    var codes = [104]; // START B
    for (var i = 0; i < s.length; i++) {
      var code = s.charCodeAt(i);
      if (code < 32 || code > 126) return null; // di luar jangkauan Code B
      codes.push(code - 32);
    }

    var checksum = 104;
    for (var j = 0; j < s.length; j++) {
      checksum += (s.charCodeAt(j) - 32) * (j + 1);
    }
    codes.push(checksum % 103);
    codes.push(106); // STOP

    var mods = [];
    codes.forEach(function (c) {
      var pat = C128_PATTERNS[c];
      for (var k = 0; k < pat.length; k++) mods.push(Number(pat[k]));
    });
    return mods;
  }

  /** Render barcode CODE128 sebagai SVG (cadangan). */
  function svgFallback(text, opts) {
    var mods = encodeCode128(text);
    if (!mods) return '<div class="b-md muted">Kode tidak dapat digambar.</div>';

    var modW = (opts && opts.moduleWidth) || 2;
    var height = (opts && opts.height) || 64;
    var total = mods.reduce(function (a, b) { return a + b; }, 0);
    var width = total * modW;

    var x = 0;
    var rects = '';
    for (var i = 0; i < mods.length; i++) {
      var w = mods[i] * modW;
      if (i % 2 === 0) {
        rects += '<rect x="' + x + '" y="0" width="' + w + '" height="' + height + '" fill="#0b1c30"/>';
      }
      x += w;
    }

    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + width + ' ' + height +
      '" width="' + width + '" height="' + height + '" role="img" aria-label="Barcode ' + U.esc(text) + '">' +
      '<rect width="' + width + '" height="' + height + '" fill="#ffffff"/>' + rects + '</svg>';
  }

  /**
   * Render barcode ke dalam container.
   * Memakai JsBarcode bila ada; kalau belum dimuat, gambar dengan encoder
   * cadangan lalu render ulang otomatis begitu JsBarcode siap.
   * @param {HTMLElement|string} target  elemen atau selector
   * @param {string} text
   * @param {object} opts { height, displayValue, fontSize, moduleWidth }
   */
  function render(target, text, opts) {
    var node = typeof target === 'string' ? document.querySelector(target) : target;
    if (!node) return false;

    opts = opts || {};
    var tinggi = opts.height || 64;
    var tampilkanTeks = opts.displayValue !== false;
    var kode = String(text || '').trim();

    if (!kode) {
      node.innerHTML = '<div class="b-sm muted">Nomor register kosong</div>';
      return false;
    }

    node.innerHTML = '';

    /* Coba JsBarcode dulu */
    if (typeof JsBarcode !== 'undefined') {
      try {
        var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        node.appendChild(svg);
        JsBarcode(svg, kode, {
          format: 'CODE128',
          height: tinggi,
          displayValue: tampilkanTeks,
          font: 'Inter, sans-serif',
          fontSize: opts.fontSize || 13,
          fontOptions: '600',
          textMargin: 4,
          margin: opts.margin === undefined ? 6 : opts.margin,
          lineColor: '#0b1c30',
          background: '#ffffff',
          width: opts.moduleWidth || 2
        });
        return true;
      } catch (e) {
        node.innerHTML = '';
      }
    }

    /* Cadangan: encoder bawaan, tampil seketika */
    node.innerHTML = svgFallback(kode, { height: tinggi, moduleWidth: opts.moduleWidth || 2 });
    if (tampilkanTeks) {
      var cap = document.createElement('div');
      cap.className = 'barcode-code';
      cap.textContent = kode;
      node.appendChild(cap);
    }

    /* Tingkatkan ke JsBarcode saat pustaka selesai diunduh */
    if (window.Loader && !node.dataset.upgraded) {
      node.dataset.upgraded = '1';
      window.Loader.barcode()
        .then(function () {
          if (!node.isConnected) return;
          node.innerHTML = '';
          try {
            var svg2 = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            node.appendChild(svg2);
            JsBarcode(svg2, kode, {
              format: 'CODE128', height: tinggi, displayValue: tampilkanTeks,
              font: 'Inter, sans-serif', fontSize: opts.fontSize || 13,
              fontOptions: '600', textMargin: 4,
              margin: opts.margin === undefined ? 6 : opts.margin,
              lineColor: '#0b1c30', background: '#ffffff',
              width: opts.moduleWidth || 2
            });
          } catch (e) { /* biarkan versi cadangan */ }
        })
        .catch(function () { /* tetap pakai cadangan */ });
    }

    return true;
  }

  /** Ambil data URL PNG dari barcode untuk diunduh. */
  function toPng(text, opts) {
    opts = opts || {};
    return new Promise(function (resolve, reject) {
      var wrap = document.createElement('div');
      wrap.style.cssText = 'position:absolute;left:-99999px;top:0;';
      document.body.appendChild(wrap);

      render(wrap, text, Object.assign({ height: 110, moduleWidth: 3, displayValue: true, margin: 10 }, opts));

      var svg = wrap.querySelector('svg');
      if (!svg) {
        document.body.removeChild(wrap);
        reject(new Error('Barcode gagal dibuat.'));
        return;
      }

      var w = Number(svg.getAttribute('width')) || 600;
      var h = Number(svg.getAttribute('height')) || 160;
      var skala = 3; // ~300dpi

      var xml = new XMLSerializer().serializeToString(svg);
      var blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
      var url = URL.createObjectURL(blob);

      var img = new Image();
      img.onload = function () {
        var canvas = document.createElement('canvas');
        canvas.width = w * (skala / 2);
        canvas.height = h * (skala / 2);
        var ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
        document.body.removeChild(wrap);
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        document.body.removeChild(wrap);
        reject(new Error('Barcode gagal dirender ke gambar.'));
      };
      img.src = url;
    });
  }

  /** Unduh barcode sebagai file PNG. */
  function download(text, filename) {
    return toPng(text).then(function (dataUrl) {
      var a = document.createElement('a');
      a.href = dataUrl;
      a.download = (filename || 'barcode-' + text) + '.png';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    });
  }

  /* ======================================================================
     LABEL FISIK UNTUK DITEMPOL DI ALAT
     Ukuran dalam milimeter supaya hasil cetak presisi dan pas di stiker.
     ====================================================================== */

  var LABEL_PRESETS = [
    { id: '50x25', w: 50, h: 25, label: '50 × 25 mm', note: 'Stiker thermal 2 × 1 inci — paling umum' },
    { id: '40x30', w: 40, h: 30, label: '40 × 30 mm', note: 'Kecil — untuk alat berukuran mungil' },
    { id: '60x40', w: 60, h: 40, label: '60 × 40 mm', note: 'Sedang — seimbang antara ukuran & keterbacaan' },
    { id: '70x40', w: 70, h: 40, label: '70 × 40 mm', note: 'Sedang lebar — nama alat lebih panjang' },
    { id: '100x50', w: 100, h: 50, label: '100 × 50 mm', note: 'Besar — mudah dibaca dari jarak jauh' }
  ];

  var A4 = { w: 210, h: 297 };

  function presetById(id) {
    for (var i = 0; i < LABEL_PRESETS.length; i++) {
      if (LABEL_PRESETS[i].id === id) return LABEL_PRESETS[i];
    }
    return LABEL_PRESETS[0];
  }

  function normalOpsi(opts) {
    opts = opts || {};
    var p = presetById(opts.labelSize);
    return {
      labelSize: p.id,
      labelW: p.w,
      labelH: p.h,
      marginMm: opts.marginMm === undefined ? 8 : Number(opts.marginMm),
      gapMm: opts.gapMm === undefined ? 3 : Number(opts.gapMm),
      showName: opts.showName !== false,
      showCode: opts.showCode !== false,
      cutGuides: opts.cutGuides !== false
    };
  }

  /** Tinggi & ukuran font diturunkan dari dimensi label agar tidak tumpang tindih. */
  function metrik(o) {
    var kecil = o.labelH <= 30;
    var pad = kecil ? 1.6 : 2.6;
    var namaH = o.showName ? (kecil ? 5.6 : 8.4) : 0;
    var kodeH = o.showCode ? (kecil ? 3.8 : 4.6) : 0;
    var bcH = Math.max(7, o.labelH - pad * 2 - namaH - kodeH - (o.showName ? 1 : 0));

    return {
      pad: pad,
      namaH: namaH,
      kodeH: kodeH,
      bcH: bcH,
      fontNama: kecil ? 6.2 : 7.8,
      fontKode: kecil ? 5.8 : 7,
      lineClamp: kecil ? 2 : 2
    };
  }

  /**
   * HTML satu label. Barcode diisi nanti oleh renderBarcodeIn().
   * @param {{nama:string, kode:string}} item
   */
  function labelHtml(item, o, m) {
    return '<div class="label">' +
      (o.showName
        ? '<div class="label-name">' + U.esc(item.nama || '') + '</div>'
        : '') +
      '<div class="label-bc" data-kode="' + U.esc(item.kode) + '"></div>' +
      (o.showCode
        ? '<div class="label-code">' + U.esc(item.kode) + '</div>'
        : '') +
    '</div>';
  }

  /** Lempat gaya untuk jendela cetak & pratinjau. */
  function styleHtml(o, m) {
    var border = o.cutGuides ? 'border:1px dashed #9aa6b6;' : 'border:none;';

    return '' +
      '<style>' +
        '@page { size: ' + A4.w + 'mm ' + A4.h + 'mm portrait; margin: ' + o.marginMm + 'mm; }' +
        '*,*::before,*::after { box-sizing: border-box; ' +
          '-webkit-print-color-adjust: exact; print-color-adjust: exact; }' +
        'html,body { margin:0; padding:0; background:#fff; }' +
        'body { font-family: Inter, -apple-system, "Segoe UI", Roboto, Arial, sans-serif; ' +
          'color:#0b1c30; }' +
        '.sheet { display:flex; flex-wrap:wrap; gap:' + o.gapMm + 'mm; align-content:flex-start; }' +
        '.label { width:' + o.labelW + 'mm; height:' + o.labelH + 'mm; ' +
          'padding:' + m.pad + 'mm 1.4mm; display:flex; flex-direction:column; ' +
          'align-items:center; justify-content:flex-start; overflow:hidden; ' +
          'break-inside:avoid; page-break-inside:avoid; ' + border + ' }' +
        '.label-name { font-size:' + m.fontNama + 'pt; font-weight:700; line-height:1.16; ' +
          'max-height:' + m.namaH + 'mm; overflow:hidden; text-align:center; ' +
          'display:-webkit-box; -webkit-line-clamp:' + m.lineClamp + '; ' +
          '-webkit-box-orient:vertical; word-break:break-word; hyphens:auto; padding-bottom:.4mm; }' +
        '.label-bc { flex:1 1 auto; min-height:0; width:100%; display:flex; ' +
          'align-items:center; justify-content:center; }' +
        '.label-bc svg { max-width:100%; max-height:100%; width:auto; height:auto; display:block; }' +
        '.label-code { font-family: ui-monospace, "SF Mono", Menlo, Consolas, monospace; ' +
          'font-size:' + m.fontKode + 'pt; font-weight:600; letter-spacing:.06em; ' +
          'margin-top:.5mm; white-space:nowrap; color:#1e293b; }' +
      '</style>';
  }

  /**
   * Gambar barcode ke dalam setiap .label-bc memakai window yang diberikan.
   * Lebar modul dihitung agar rasio barcode mendekati kotak yang tersedia,
   * sehingga label terisi penuh tanpa gambar melar.
   */
  function renderBarcodeIn(doc, o, m, siapJsBarcode) {
    var nodes = doc.querySelectorAll('.label-bc');
    var boxAspect = Math.max(1.6, (o.labelW - 2.8) / m.bcH);

    Array.prototype.forEach.call(nodes, function (n) {
      var kode = n.getAttribute('data-kode') || '';
      if (!kode) return;

      /* Angka genap → CODE128 Code Set C (~6 modul per 2 digit); selain itu ~11 modul/karakter */
      var modul = (/^\d+$/.test(kode) && kode.length % 2 === 0)
        ? 6 * (kode.length / 2) + 46
        : 11 * kode.length + 46;
      var mw = 2;                               // lebar modul untuk ketajaman
      var margin = Math.round(mw * 10);         // quiet zone 10X, wajib untuk CODE128
      var tinggi = Math.round((modul * mw + margin * 2) / boxAspect);
      tinggi = Math.min(420, Math.max(24, tinggi));

      n.innerHTML = '';

      if (siapJsBarcode) {
        try {
          var svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
          n.appendChild(svg);
          doc.JsBarcode(svg, kode, {
            format: 'CODE128',
            width: mw,
            height: tinggi,
            displayValue: false,
            margin: margin,
            lineColor: '#0b1c30',
            background: '#ffffff'
          });
          return;
        } catch (e) {
          n.innerHTML = '';
        }
      }

      n.innerHTML = svgFallback(kode, { height: tinggi, moduleWidth: mw });
    });
  }

  /**
   * Bangun HTML pratinjau label untuk ditampilkan di dalam aplikasi.
   * @returns {string}
   */
  function previewHtml(items, opts) {
    var o = normalOpsi(opts);
    var m = metrik(o);
    var daftar = (items || []).slice(0, 4);

    /* pratinjau: skala turun agar muat di dialog */
    return '<div class="label-preview">' +
      '<div class="label-preview-sheet" style="gap:' + o.gapMm + 'mm;">' +
        daftar.map(function (it) { return labelHtml(it, o, m); }).join('') +
      '</div>' +
    '</div>' +
    '<style>' +
      '.label-preview { background:#f1f5f9; border:1px solid #e2e8f0; border-radius:12px; ' +
        'padding:14px; overflow:auto; }' +
      '.label-preview-sheet { display:flex; flex-wrap:wrap; align-content:flex-start; }' +
      '.label-preview .label { width:' + o.labelW + 'mm; height:' + o.labelH + 'mm; ' +
        'padding:' + m.pad + 'mm 1.4mm; display:flex; flex-direction:column; align-items:center; ' +
        'justify-content:flex-start; overflow:hidden; background:#fff; ' +
        (o.cutGuides ? 'border:1px dashed #9aa6b6; ' : 'border:1px solid #e2e8f0; ') + '}' +
      '.label-preview .label-name { font-size:' + m.fontNama + 'pt; font-weight:700; ' +
        'line-height:1.16; max-height:' + m.namaH + 'mm; overflow:hidden; text-align:center; ' +
        'display:-webkit-box; -webkit-line-clamp:' + m.lineClamp + '; ' +
        '-webkit-box-orient:vertical; word-break:break-word; padding-bottom:.4mm; }' +
      '.label-preview .label-bc { flex:1 1 auto; min-height:0; width:100%; display:flex; ' +
        'align-items:center; justify-content:center; }' +
      '.label-preview .label-bc svg { max-width:100%; max-height:100%; width:auto; height:auto; display:block; }' +
      '.label-preview .label-code { font-family: ui-monospace, Menlo, Consolas, monospace; ' +
        'font-size:' + m.fontKode + 'pt; font-weight:600; letter-spacing:.06em; ' +
        'margin-top:.5mm; white-space:nowrap; color:#1e293b; }' +
    '</style>';
  }

  /** Isi barcode pada pratinjau di dalam dokumen aplikasi. */
  function fillPreview(rootEl, opts) {
    var o = normalOpsi(opts);
    var m = metrik(o);
    renderBarcodeIn(document, o, m, typeof JsBarcode !== 'undefined');
  }

  /**
   * Cetak label di jendela terpisah, ukuran fisik sesuai preset.
   * @param {Array<{nama:string,kode:string}>} items
   * @param {object} opts { labelSize, marginMm, gapMm, showName, showCode, cutGuides }
   */
  function print(items, opts) {
    items = items || [];
    if (!items.length) {
      U.toast.warning('Tidak ada label yang dipilih untuk dicetak.');
      return;
    }

    /* Pastikan JsBarcode sudah ada sebelum jendela cetak dibuka,
       supaya label langsung tergambar tajam tanpa menunggu unduhan. */
    if (window.Loader && typeof JsBarcode === 'undefined') {
      U.toast.info('Menyiapkan barcode…', 'Mohon tunggu');
      window.Loader.barcode()
        .then(function () { cetakSekarang(items, opts); })
        .catch(function () { cetakSekarang(items, opts); });  // tetap jalan dgn cadangan
      return;
    }

    cetakSekarang(items, opts);
  }

  function cetakSekarang(items, opts) {
    var o = normalOpsi(opts);
    var m = metrik(o);
    var p = presetById(o.labelSize);

    /* perkiraan jumlah per halaman (informasi saja) */
    var cols = Math.max(1, Math.floor((A4.w - o.marginMm * 2 + o.gapMm) / (o.labelW + o.gapMm)));
    var rows = Math.max(1, Math.floor((A4.h - o.marginMm * 2 + o.gapMm) / (o.labelH + o.gapMm)));
    var perHalaman = cols * rows;
    var halaman = Math.ceil(items.length / perHalaman);

    var html =
      '<!DOCTYPE html><html lang="id"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<title>Label Barcode — Our Tools</title>' +
      '<link rel="preconnect" href="https://fonts.googleapis.com">' +
      '<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap" rel="stylesheet">' +
      styleHtml(o, m) +
      '<style>' +
        '.bar { position:sticky; top:0; z-index:10; display:flex; align-items:center; gap:14px; ' +
          'flex-wrap:wrap; padding:14px 18px; background:#fff; border-bottom:1px solid #e2e8f0; ' +
          'box-shadow:0 2px 8px rgba(15,23,42,.06); font-size:13px; }' +
        '.bar strong { font-size:14px; }' +
        '.bar .meta { color:#64748b; }' +
        '.bar button { font:inherit; font-weight:600; padding:10px 20px; border-radius:8px; ' +
          'border:1px solid #cbd5e1; background:#fff; color:#0b1c30; cursor:pointer; }' +
        '.bar button.utama { background:#2563eb; border-color:#2563eb; color:#fff; }' +
        '.bar button.utama:hover { background:#1d4ed8; }' +
        '.bar .tips { flex:1 1 260px; color:#64748b; font-size:12px; line-height:1.5; }' +
        '.wrap { padding:' + o.marginMm + 'mm; }' +
        '@media print { .bar { display:none !important; } ' +
          '.wrap { padding:0 !important; } }' +
      '</style>' +
      '</head><body>' +

      '<div class="bar">' +
        '<strong>Label Barcode</strong>' +
        '<span class="meta">' + items.length + ' label · ' + p.label + ' · ' +
          perHalaman + '/halaman · ±' + halaman + ' halaman</span>' +
        '<span class="tips">Di dialog cetak pilih <strong>Skala = 100%</strong> ' +
          '(atau <em>Actual size</em>) dan matikan <em>Headers and footers</em> ' +
          'agar ukuran label presisi.</span>' +
        '<button class="utama" onclick="window.print()">Cetak</button>' +
        '<button onclick="window.close()">Tutup</button>' +
      '</div>' +

      '<div class="wrap"><div class="sheet">' +
        items.map(function (it) { return labelHtml(it, o, m); }).join('') +
      '</div></div>' +

      '<script src="https://cdn.jsdelivr.net/npm/jsbarcode@3.11.6/dist/JsBarcode.all.min.js"><\/script>' +
      '<script>' +
        '(function(){' +
        '  var percobaan = 0;' +
        '  var timer = setInterval(function(){' +
        '    percobaan++;' +
        '    var siap = typeof window.JsBarcode !== "undefined";' +
        '    if (siap || percobaan > 50) {' +
        '      clearInterval(timer);' +
        '      window.__gambarBarcode(siap);' +
        '    }' +
        '  }, 100);' +
        '})();' +
      '<\/script>' +
      '</body></html>';

    var win = window.open('', '_blank');
    if (!win) {
      U.toast.error('Popup diblokir browser. Izinkan popup untuk situs ini lalu coba lagi.');
      return;
    }

    win.document.open();
    win.document.write(html);
    win.document.close();

    /* fungsi penggambar dipasang pada window cetak */
    win.__gambarBarcode = function (siap) {
      renderBarcodeIn(win.document, o, m, siap);
      setTimeout(function () { try { win.focus(); } catch (e) {} }, 150);
    };

    try { win.focus(); } catch (e) {}
  }

  var OPSI_KEY = 'ourtools.labelOpts';

  /** Muat pengaturan label terakhir dari localStorage (dipakai modal & cetak cepat). */
  function loadSavedOpts() {
    try {
      var raw = localStorage.getItem(OPSI_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { /* abaikan */ }
    return {};
  }

  window.Barcode = {
    render: render,
    toPng: toPng,
    download: download,
    print: print,
    svg: svgFallback,
    presets: LABEL_PRESETS,
    previewHtml: previewHtml,
    fillPreview: fillPreview,
    metrik: metrik,
    normalOpsi: normalOpsi,
    loadSavedOpts: loadSavedOpts,
    opsiKey: OPSI_KEY
  };
})();
