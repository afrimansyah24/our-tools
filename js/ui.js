/**
 * ============================================================================
 *  OUR TOOLS — Utilitas UI
 *  Ikon, helper DOM, toast, modal, format tanggal, kompres foto.
 * ============================================================================
 */
(function () {
  'use strict';

  /* ======================================================================
     IKON — Material Symbols (outline), disuntikkan sebagai inline SVG
     ====================================================================== */
  var ICON_PATHS = {
    dashboard: 'M3 3h7v9H3V3zm0 12h7v6H3v-6zm11 0h7v6h-7v-6zM14 3h7v9h-7V3z',
    inventory: 'M20 4H4v2h16V4zm1 10v-2l-1-5H4l-1 5v2h1v6h10v-6h4v6h2v-6h1zm-9 4H6v-4h6v4z',
    scan: 'M4 7V5h3V4H3v3h1zm0 10H3v3h4v-1H4v-2zm16 2h-3v1h4v-3h-1v2zM17 4v1h2v2h1V4h-3zM4 11h16v2H4v-2z',
    barcode: 'M2 6h2v12H2V6zm3 0h1v12H5V6zm2 0h2v12H7V6zm3 0h1v12h-1V6zm2 0h2v12h-2V6zm3 0h1v12h-1V6zm2 0h1v12h-1V6zm2 0h2v12h-2V6z',
    'qr-scan': 'M3 3h6v6H3V3zm2 2v2h2V5H5zm10-2h6v6h-6V3zm2 2v2h2V5h-2zM3 15h6v6H3v-6zm2 2v2h2v-2H5zm8-2h2v2h-2v-2zm4 0h4v2h-2v2h-2v-4zm-4 4h2v2h-2v-2z',
    camera: 'M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zM9 2L7.17 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-3.17L15 2H9z',
    'camera-plus': 'M9 2L7.17 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-3.17L15 2H9zm3 15a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9zm6-11h-1v2h-2v1h2v2h1v-2h2v-1h-2V6z',
    plus: 'M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z',
    edit: 'M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z',
    trash: 'M6 19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z',
    search: 'M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0A4.5 4.5 0 1 1 14 9.5 4.5 4.5 0 0 1 9.5 14z',
    close: 'M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',
    check: 'M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z',
    'check-circle': 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z',
    warning: 'M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z',
    error: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z',
    info: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z',
    clock: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 18a8 8 0 1 1 0-16 8 8 0 0 1 0 16zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67V7z',
    calendar: 'M19 4h-1V2h-2v2H8V2H6v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 16H5V10h14v10z',
    person: 'M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm0 2c-3.33 0-10 1.67-10 5v3h20v-3c0-3.33-6.67-5-10-5z',
    people: 'M16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm-8 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5C15 14.17 10.33 13 8 13zm8 0c-.29 0-.62.02-.97.05C16.16 14.13 17 15.15 17 16.5V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z',
    logout: 'M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.59L17 17l5-5-5-5zM4 5h8V3H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8v-2H4V5z',
    settings: 'M19.14 12.94a7.07 7.07 0 0 0 0-1.88l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.61-.22l-2.39.96a7 7 0 0 0-1.62-.94l-.36-2.54a.5.5 0 0 0-.5-.42h-3.84a.5.5 0 0 0-.5.42l-.36 2.54a7 7 0 0 0-1.62.94l-2.39-.96a.5.5 0 0 0-.61.22L2.65 8.84a.5.5 0 0 0 .12.64l2.03 1.58a7.07 7.07 0 0 0 0 1.88L2.77 14.52a.5.5 0 0 0-.12.64l1.92 3.32c.14.24.42.34.66.24l2.39-.96c.5.38 1.05.7 1.62.94l.36 2.54c.04.24.25.42.5.42h3.84c.25 0 .46-.18.5-.42l.36-2.54a7 7 0 0 0 1.62-.94l2.39.96c.24.1.52 0 .66-.24l1.92-3.32a.5.5 0 0 0-.12-.64l-2.03-1.58zM12 15.6a3.6 3.6 0 1 1 0-7.2 3.6 3.6 0 0 1 0 7.2z',
    print: 'M19 8H5a3 3 0 0 0-3 3v6h4v4h12v-4h4v-6a3 3 0 0 0-3-3zm-3 11H8v-5h8v5zm3-7a1 1 0 1 1 0-2 1 1 0 0 1 0 2zm-1-9H6v4h12V3z',
    download: 'M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z',
    upload: 'M9 16h6v-6h4l-7-7-7 7h4v6zm-4 2h14v2H5v-2z',
    swap: 'M6.99 11L3 15l3.99 4v-3H14v-2H6.99v-3zM21 9l-3.99-4v3H10v2h7.01v3L21 9z',
    arrowRight: 'M8.59 16.59L13.17 12 8.59 7.41 10 6l6 6-6 6-1.41-1.41z',
    chevronLeft: 'M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12l4.58-4.59z',
    chevronDown: 'M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z',
    menu: 'M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z',
    bell: 'M12 22a2 2 0 0 0 2-2h-4a2 2 0 0 0 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4a1.5 1.5 0 0 0-3 0v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z',
    help: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 17h-2v-2h2v2zm2.07-7.75l-.9.92C13.45 12.9 13 13.5 13 15h-2v-.5c0-1.1.45-2.1 1.17-2.83l1.24-1.26A1.99 1.99 0 0 0 12 7a2 2 0 0 0-2 2H8a4 4 0 0 1 8 0c0 .88-.36 1.68-.93 2.25z',
    box: 'M20 2H4a2 2 0 0 0-2 2v3.01A2 2 0 0 0 3 9v11a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9c.67-.33 1-.98 1-1.99V4a2 2 0 0 0-2-2zm-3 10h-4v2h4v2h-4v2h-2v-8h6v2zM4 4h16v3H4V4z',
    tools: 'M22.7 19l-9.1-9.1a5.5 5.5 0 0 0-6.9-7.1l3.2 3.2-2.1 2.1-3.2-3.2a5.5 5.5 0 0 0 7.1 6.9l9.1 9.1a1 1 0 0 0 1.4 0l.5-.5a1 1 0 0 0 0-1.4z',
    return: 'M19 7v4H5.83l3.58-3.59L8 6l-6 6 6 6 1.41-1.41L5.83 13H21V7z',
    email: 'M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z',
    whatsapp: 'M12 2a10 10 0 0 0-8.5 15.3L2 22l4.8-1.5A10 10 0 1 0 12 2zm5.5 14.1c-.2.6-1.2 1.2-1.7 1.2-.4 0-1 .1-3.2-.9-2.6-1.2-4.2-3.9-4.3-4.1-.1-.2-1-1.4-1-2.6 0-1.3.7-1.9.9-2.1.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.4l.8 1.9c.1.2 0 .4-.1.5l-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1.1 2.2 1.4 2.5 1.6.3.1.4.1.6-.1l.8-.9c.2-.2.3-.2.6-.1l1.8.9c.3.1.5.2.5.3.1.1.1.6-.2 1.2z',
    location: 'M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z',
    tag: 'M21.41 11.58l-9-9A2 2 0 0 0 11 2H4a2 2 0 0 0-2 2v7c0 .55.22 1.05.59 1.42l9 9a2 2 0 0 0 2.82 0l7-7a2 2 0 0 0 0-2.84zM5.5 7A1.5 1.5 0 1 1 7 5.5 1.5 1.5 0 0 1 5.5 7z',
    refresh: 'M17.65 6.35A8 8 0 1 0 19.73 14h-2.08A6 6 0 1 1 12 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z',
    eye: 'M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zm0 12.5a5 5 0 1 1 0-10 5 5 0 0 1 0 10zm0-8a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
    'eye-off': 'M12 7a5 5 0 0 1 5 5c0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.44-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46A11.8 11.8 0 0 0 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65a3 3 0 0 0 3 3c.22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53a5 5 0 0 1-5-5c0-.79.2-1.53.53-2.2z',
    lock: 'M18 8h-1V6a5 5 0 0 0-10 0v2H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2zM9 6a3 3 0 0 1 6 0v2H9V6zm3 12a2 2 0 1 1 0-4 2 2 0 0 1 0 4z',
    key: 'M12.65 10A6 6 0 1 0 7 16c.83 0 1.62-.17 2.34-.47L11 17.19V19h2v2h2v2h4v-4l-6.35-6.35A6 6 0 0 0 12.65 10zM7 13.5A1.5 1.5 0 1 1 8.5 12 1.5 1.5 0 0 1 7 13.5z',
    link: 'M3.9 12A3.1 3.1 0 0 1 7 8.9h4V7H7a5 5 0 0 0 0 10h4v-1.9H7A3.1 3.1 0 0 1 3.9 12zM8 13h8v-2H8v2zm9-6h-4v1.9h4a3.1 3.1 0 1 1 0 6.2h-4V17h4a5 5 0 0 0 0-10z',
    'file-photo': 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6zm-3.5 14.5l-2-2.5-1.5 2v-2.5l2-2h2.5l2 2v2.5h-3zM13 9V3.5L18.5 9H13z',
    filter: 'M10 18h4v-2h-4v2zM3 6v2h18V6H3zm3 7h12v-2H6v2z',
    save: 'M17 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V7l-4-4zm-5 16a3 3 0 1 1 0-6 3 3 0 0 1 0 6zm3-10H5V5h10v4z',
    send: 'M2.01 21L23 12 2.01 3 2 10l15 2-15 2z',
    'external-link': 'M19 19H5V5h7V3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z',
    grid: 'M3 3h8v8H3V3zm10 0h8v8h-8V3zM3 13h8v8H3v-8zm10 0h8v8h-8v-8z',
    list: 'M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z',
    history: 'M13 3a9 9 0 0 0-9 9H1l3.89 3.89.07.14L9 12H6a7 7 0 1 1 2.05 4.95l-1.42 1.42A9 9 0 1 0 13 3zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z',
    'arrow-back': 'M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z',
    inbox: 'M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zm0 12h-4a3 3 0 0 1-6 0H5V5h14v10z',
    clipboard: 'M19 3h-4.18A3 3 0 0 0 12 1a3 3 0 0 0-2.82 2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zm-7 0a1 1 0 1 1 0 2 1 1 0 0 1 0-2zm7 16H5V5h2v3h10V5h2v14z',
    flash: 'M7 2v11h3v9l7-12h-4l4-8H7z'
  };

  var FILLED = {
    check: true, 'check-circle': true, error: true, warning: true, person: true,
    people: true, bell: true, box: true, dashboard: true, location: true, tag: true,
    whatsapp: true, 'qr-scan': true
  };

  /**
   * Hasilkan markup SVG ikon.
   * @param {string} name  kunci di ICON_PATHS
   * @param {number} size  ukuran px (default 20)
   * @param {string} cls   kelas tambahan
   */
  function icon(name, size, cls) {
    var d = ICON_PATHS[name];
    if (!d) d = ICON_PATHS.info;
    var s = size || 20;
    var fill = FILLED[name] ? 'currentColor' : 'none';
    var stroke = FILLED[name]
      ? 'none'
      : 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
    var extra = FILLED[name] ? '' : '';
    return '<svg class="icon ' + (cls || '') + '" width="' + s + '" height="' + s +
      '" viewBox="0 0 24 24" fill="' + fill + '" ' + stroke + ' aria-hidden="true" ' + extra + '>' +
      '<path d="' + d + '"/></svg>';
  }

  /* ======================================================================
     DOM HELPERS
     ====================================================================== */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /** Escape HTML supaya data pengguna tidak merusak markup. */
  function esc(v) {
    if (v === null || v === undefined) return '';
    return String(v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /** Delegasi event sederhana. */
  function on(root, eventName, selector, handler) {
    if (!root) return;
    root.addEventListener(eventName, function (e) {
      var target = e.target.closest(selector);
      if (target && root.contains(target)) handler.call(target, e, target);
    });
  }

  function el(tag, attrs, html) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === 'class') node.className = attrs[k];
        else if (k === 'dataset') {
          Object.keys(attrs[k]).forEach(function (dk) { node.dataset[dk] = attrs[k][dk]; });
        } else if (k.indexOf('on') === 0) {
          node.addEventListener(k.substring(2).toLowerCase(), attrs[k]);
        } else {
          node.setAttribute(k, attrs[k]);
        }
      });
    }
    if (html !== undefined && html !== null) node.innerHTML = html;
    return node;
  }

  /* ======================================================================
     FORMAT TANGGAL & ANGKA
     ====================================================================== */
  var BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  var BULAN_PANJANG = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli',
    'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

  function parseDate(s) {
    if (!s) return null;
    var m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return null;
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }

  function pad2(n) { return n < 10 ? '0' + n : String(n); }

  /** ISO yyyy-mm-dd untuk input date & backend. */
  function isoDate(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  /** 07 Des 2026 */
  function fmtTanggal(s) {
    var d = parseDate(s);
    if (!d) return s || '-';
    return pad2(d.getDate()) + ' ' + BULAN[d.getMonth()] + ' ' + d.getFullYear();
  }

  /** 07 Des 2026 · 17:00 WIB (jika ada jam di string estimasi) */
  function fmtTanggalWaktu(s) {
    if (!s) return '-';
    var tgl = fmtTanggal(s);
    var m = String(s).match(/(?:T|\s)(\d{2}):(\d{2})/);
    if (!m) return tgl;
    return tgl + ' · ' + m[1] + ':' + m[2] + ' WIB';
  }

  function gabungTanggalJam(tanggalIso, jamHm) {
    if (!tanggalIso) return '';
    var jam = String(jamHm || '17:00').trim();
    if (!/^\d{2}:\d{2}$/.test(jam)) jam = '17:00';
    return tanggalIso + ' ' + jam;
  }

  /** Senin, 7 Desember 2026 */
  function fmtTanggalLengkap(s) {
    var d = parseDate(s);
    if (!d) return s || '-';
    return HARI[d.getDay()] + ', ' + d.getDate() + ' ' + BULAN_PANJANG[d.getMonth()] + ' ' + d.getFullYear();
  }

  /** Senin, 7 Des 2026 · 09:45 WIB */
  function fmtSekarang() {
    var d = new Date();
    return HARI[d.getDay()] + ', ' + d.getDate() + ' ' + BULAN[d.getMonth()] + ' ' + d.getFullYear() +
      ' · ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ' WIB';
  }

  function fmtJam(s) {
    var d = s ? new Date(String(s).replace(' ', 'T')) : new Date();
    if (isNaN(d.getTime())) return '';
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ' WIB';
  }

  function tambahHari(iso, n) {
    var d = parseDate(iso);
    if (!d) return iso;
    d.setDate(d.getDate() + n);
    return isoDate(d);
  }

  function selisihHari(dariIso, keIso) {
    var a = parseDate(dariIso), b = parseDate(keIso);
    if (!a || !b) return 0;
    return Math.round((b.getTime() - a.getTime()) / 86400000);
  }

  function angka(n) {
    if (n === null || n === undefined || n === '') return '0';
    return Number(n).toLocaleString('id-ID');
  }

  function inisial(nama) {
    var parts = String(nama || '?').trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  /** Label status → kelas badge */
  function badgeStatus(status) {
    var s = String(status || '').toLowerCase();
    if (s === 'available') return { cls: 'badge-available', label: 'Available' };
    if (s === 'overdue') return { cls: 'badge-overdue', label: 'Overdue' };
    if (s === 'dipinjam' || s === 'borrowed') return { cls: 'badge-borrowed', label: 'Dipinjam' };
    return { cls: 'badge-neutral', label: status || '-' };
  }

  function badgeHtml(status) {
    var b = badgeStatus(status);
    return '<span class="badge ' + b.cls + '"><span class="dot"></span>' + esc(b.label) + '</span>';
  }

  /* ======================================================================
     TOAST
     ====================================================================== */
  var toastStack = null;

  function ensureToastStack() {
    if (!toastStack) {
      toastStack = el('div', { class: 'toast-stack', role: 'status', 'aria-live': 'polite' });
      document.body.appendChild(toastStack);
    }
    return toastStack;
  }

  function toast(message, type, title) {
    var stack = ensureToastStack();
    var map = {
      success: { icon: 'check-circle', cls: 'is-success', title: title || 'Berhasil' },
      error: { icon: 'error', cls: 'is-error', title: title || 'Gagal' },
      warning: { icon: 'warning', cls: 'is-warning', title: title || 'Perhatian' },
      info: { icon: 'info', cls: 'is-info', title: title || 'Info' }
    };
    var cfg = map[type] || map.info;

    var node = el('div', { class: 'toast ' + cfg.cls },
      icon(cfg.icon, 20) +
      '<div class="toast-text">' +
        '<div class="toast-title">' + esc(cfg.title) + '</div>' +
        '<div class="toast-sub">' + esc(message) + '</div>' +
      '</div>'
    );
    stack.appendChild(node);

    var ms = (window.APP_CONFIG && window.APP_CONFIG.TOAST_MS) || 4200;
    setTimeout(function () {
      node.classList.add('is-out');
      setTimeout(function () {
        if (node.parentNode) node.parentNode.removeChild(node);
      }, 220);
    }, ms);

    return node;
  }

  toast.success = function (m, t) { return toast(m, 'success', t); };
  toast.error = function (m, t) { return toast(m, 'error', t); };
  toast.warning = function (m, t) { return toast(m, 'warning', t); };
  toast.info = function (m, t) { return toast(m, 'info', t); };

  /* ======================================================================
     MODAL
     ====================================================================== */
  var openModals = [];

  /**
   * Buka modal.
   * @param {object} opts
   *   title, subtitle, bodyHtml, glyph, glyphTone,
   *   footerHtml, size ('', 'wide', 'narrow'), onMount(bodyEl, api),
   *   closable (default true), dismissible
   * @returns {object} api { close(), root, body }
   */
  function modal(opts) {
    opts = opts || {};
    var backdrop = el('div', { class: 'modal-backdrop', role: 'dialog', 'aria-modal': 'true' });

    var sizeCls = opts.size === 'wide' ? ' is-wide' : (opts.size === 'narrow' ? ' is-narrow' : '');
    var glyphTone = opts.glyphTone ? ' is-' + opts.glyphTone : '';

    var html =
      '<div class="modal' + sizeCls + '">' +
        '<div class="modal-head">' +
          (opts.glyph ? '<div class="modal-glyph' + glyphTone + '">' + icon(opts.glyph, 24) + '</div>' : '') +
          '<div class="modal-head-text">' +
            '<h2 class="modal-title">' + esc(opts.title || '') + '</h2>' +
            (opts.subtitle ? '<p class="modal-sub">' + esc(opts.subtitle) + '</p>' : '') +
          '</div>' +
          '<button type="button" class="modal-close" aria-label="Tutup">' + icon('close', 20) + '</button>' +
        '</div>' +
        '<div class="modal-body">' + (opts.bodyHtml || '') + '</div>' +
        (opts.footerHtml ? '<div class="modal-foot">' + opts.footerHtml + '</div>' : '') +
      '</div>';

    backdrop.innerHTML = html;
    document.body.appendChild(backdrop);
    document.body.style.overflow = 'hidden';

    var dialogEl = $('.modal', backdrop);
    var bodyEl = $('.modal-body', backdrop);

    function close(result) {
      var idx = openModals.indexOf(handle);
      if (idx >= 0) openModals.splice(idx, 1);
      if (backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
      if (!openModals.length) document.body.style.overflow = '';
      if (typeof opts.onClose === 'function') opts.onClose(result);
    }

    var handle = { close: close, root: backdrop, dialog: dialogEl, body: bodyEl };

    if (opts.closable !== false) {
      $('.modal-close', backdrop).addEventListener('click', function () { close(null); });
      backdrop.addEventListener('mousedown', function (e) {
        if (e.target === backdrop) close(null);
      });
    } else {
      $('.modal-close', backdrop).style.display = 'none';
    }

    /* Esc menutup modal teratas */
    function onKey(e) {
      if (e.key === 'Escape' && openModals[openModals.length - 1] === handle && opts.closable !== false) {
        close(null);
      }
    }
    document.addEventListener('keydown', onKey);
    var origClose = handle.close;
    handle.close = function (r) {
      document.removeEventListener('keydown', onKey);
      origClose(r);
    };

    openModals.push(handle);

    if (typeof opts.onMount === 'function') {
      /* beri kesempatan animasi masuk selesai */
      requestAnimationFrame(function () { opts.onMount(bodyEl, handle); });
    }

    return handle;
  }

  /** Dialog konfirmasi. Mengembalikan Promise<boolean>. */
  function confirm(opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      var done = false;
      var h = modal({
        title: opts.title || 'Konfirmasi',
        subtitle: opts.subtitle || '',
        glyph: opts.glyph || 'warning',
        glyphTone: opts.tone || 'warning',
        size: 'narrow',
        bodyHtml: '<p class="b-md" style="color:var(--on-surface-variant);line-height:22px;">' +
          esc(opts.message || '') + '</p>',
        footerHtml:
          '<button type="button" class="btn btn-secondary" data-act="batal">' +
            esc(opts.cancelText || 'Batal') +
          '</button>' +
          '<button type="button" class="btn ' + (opts.danger ? 'btn-danger' : 'btn-primary') + '" data-act="ya">' +
            esc(opts.confirmText || 'Ya, lanjutkan') +
          '</button>',
        onClose: function () { if (!done) { done = true; resolve(false); } },
        onMount: function (body, api) {
          $('[data-act="batal"]', api.root).addEventListener('click', function () { api.close(); });
          $('[data-act="ya"]', api.root).addEventListener('click', function () {
            done = true;
            resolve(true);
            api.close();
          });
        }
      });
      return h;
    });
  }

  /* ======================================================================
     FOTO — kompres & konversi ke data URL
     ====================================================================== */
  function bacaFile(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () { resolve(reader.result); };
      reader.onerror = function () { reject(new Error('Gagal membaca file.')); };
      reader.readAsDataURL(file);
    });
  }

  function muatGambar(dataUrl) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error('File bukan gambar yang valid.')); };
      img.src = dataUrl;
    });
  }

  var MAX_DIM = (window.APP_CONFIG && window.APP_CONFIG.FOTO_MAX_DIM) || 1400;
  var QUALITY = (window.APP_CONFIG && window.APP_CONFIG.FOTO_QUALITY) || 0.82;
  var MAX_BYTES = (window.APP_CONFIG && window.APP_CONFIG.MAX_FOTO_BYTES) || 6 * 1024 * 1024;

  /**
   * Baca file gambar, perkecil, kembalikan data URL JPEG.
   * @returns {Promise<{dataUrl:string, nama:string, ukuran:number, lebar:number, tinggi:number}>}
   */
  function siapkanFoto(file) {
    if (!file) return Promise.reject(new Error('Tidak ada file yang dipilih.'));
    if (!/^image\//.test(file.type)) {
      return Promise.reject(new Error('File harus berupa gambar (JPG atau PNG).'));
    }
    if (file.size > MAX_BYTES) {
      return Promise.reject(new Error(
        'Ukuran file ' + (file.size / 1048576).toFixed(1) + ' MB melebihi batas ' +
        (MAX_BYTES / 1048576).toFixed(0) + ' MB.'
      ));
    }

    return bacaFile(file)
      .then(function (dataUrl) { return muatGambar(dataUrl); })
      .then(function (img) {
        var w = img.naturalWidth || img.width;
        var h = img.naturalHeight || img.height;
        var skala = Math.min(1, MAX_DIM / Math.max(w, h));
        var tw = Math.round(w * skala);
        var th = Math.round(h * skala);

        var canvas = document.createElement('canvas');
        canvas.width = tw;
        canvas.height = th;
        var ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, tw, th);
        ctx.drawImage(img, 0, 0, tw, th);

        var out = canvas.toDataURL('image/jpeg', QUALITY);
        return {
          dataUrl: out,
          nama: file.name || 'foto.jpg',
          ukuran: Math.round(out.length * 0.75),
          lebar: tw,
          tinggi: th
        };
      });
  }

  function ukuranTeks(bytes) {
    if (!bytes) return '0 KB';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return Math.round(bytes / 1024) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
  }

  /* ======================================================================
     LAIN-LAIN
     ====================================================================== */
  function debounce(fn, ms) {
    var t;
    return function () {
      var args = arguments, self = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(self, args); }, ms || 300);
    };
  }

  function nilai(sel, root) {
    var node = $(sel, root);
    return node ? node.value.trim() : '';
  }

  function setBusy(btn, busy, labelBusy) {
    if (!btn) return;
    if (busy) {
      btn.dataset.original = btn.innerHTML;
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner is-white" style="width:16px;height:16px;border-width:2px;"></span>' +
        (labelBusy ? '<span>' + esc(labelBusy) + '</span>' : '');
    } else {
      btn.disabled = false;
      if (btn.dataset.original) {
        btn.innerHTML = btn.dataset.original;
        delete btn.dataset.original;
      }
    }
  }

  function emptyState(opts) {
    opts = opts || {};
    return '<div class="empty">' +
      '<div class="empty-glyph">' + icon(opts.icon || 'inbox', 30) + '</div>' +
      '<div class="empty-title">' + esc(opts.title || 'Belum ada data') + '</div>' +
      (opts.sub ? '<div class="empty-sub">' + esc(opts.sub) + '</div>' : '') +
      (opts.actionHtml || '') +
    '</div>';
  }

  function loadingBlock(text) {
    return '<div class="loading-block"><span class="spinner"></span><span>' +
      esc(text || 'Memuat data…') + '</span></div>';
  }

  function skeletonCards(n) {
    var out = '';
    for (var i = 0; i < (n || 8); i++) {
      out += '<div class="tool-card">' +
        '<div class="tool-thumb skeleton" style="border-radius:0;"></div>' +
        '<div class="tool-body">' +
          '<div class="skeleton" style="height:12px;width:40%;"></div>' +
          '<div class="skeleton" style="height:18px;width:80%;margin-top:6px;"></div>' +
          '<div class="skeleton" style="height:12px;width:60%;margin-top:6px;"></div>' +
        '</div>' +
        '<div class="tool-foot"><div class="skeleton" style="height:36px;border-radius:8px;"></div></div>' +
      '</div>';
    }
    return out;
  }

  /** Scroll ke atas halaman utama saat pindah view. */
  function scrollTop() {
    var main = $('#main-scroll');
    if (main) main.scrollTop = 0;
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }

  window.UI = {
    icon: icon,
    $: $,
    $$: $$,
    esc: esc,
    on: on,
    el: el,

    parseDate: parseDate,
    isoDate: isoDate,
    fmtTanggal: fmtTanggal,
    fmtTanggalWaktu: fmtTanggalWaktu,
    gabungTanggalJam: gabungTanggalJam,
    fmtTanggalLengkap: fmtTanggalLengkap,
    fmtSekarang: fmtSekarang,
    fmtJam: fmtJam,
    tambahHari: tambahHari,
    selisihHari: selisihHari,
    angka: angka,
    inisial: inisial,

    badgeStatus: badgeStatus,
    badgeHtml: badgeHtml,

    toast: toast,
    modal: modal,
    confirm: confirm,

    siapkanFoto: siapkanFoto,
    ukuranTeks: ukuranTeks,

    debounce: debounce,
    nilai: nilai,
    setBusy: setBusy,
    emptyState: emptyState,
    loadingBlock: loadingBlock,
    skeletonCards: skeletonCards,
    scrollTop: scrollTop
  };
})();
