/**
 * ============================================================================
 *  OUR TOOLS — Konfigurasi Aplikasi
 * ============================================================================
 *  ISI API_URL dengan URL deployment Google Apps Script Anda.
 *
 *  Cara mendapatkannya:
 *   1. Buka project Apps Script  ->  Deploy  ->  New deployment
 *   2. Type: Web app
 *   3. Execute as: Me  |  Who has access: Anyone
 *   4. Deploy, lalu salin URL yang berakhiran  /exec
 *
 *  Contoh:
 *    API_URL: 'https://script.google.com/macros/s/AKfycb..../exec',
 * ============================================================================
 */
window.APP_CONFIG = {
  /* ---- WAJIB DIISI ---- */
  API_URL: 'https://script.google.com/macros/s/AKfycbxoWqmMFYtRJRe6Vn0x9-dhLIKWz3bdfQH377NtLsZDubtNp5-g3evIT3sFURoLXULGTg/exec',

  /* ---- Identitas aplikasi ---- */
  APP_NAME: 'Our Tools',
  APP_SUBTITLE: 'PIC Gudang',
  NAMA_GUDANG: 'Gudang Our Tools',

  /* ---- Opsi perilaku ---- */
  // Kirim request POST sebagai text/plain agar tidak memicu preflight CORS
  // (Apps Script tidak menangani OPTIONS). Jangan diubah.
  USE_TEXT_PLAIN: true,

  // Timeout request ke backend (ms)
  TIMEOUT_MS: 45000,

  // Maks ukuran foto sebelum dikompres di browser (byte)
  MAX_FOTO_BYTES: 6 * 1024 * 1024,

  // Sisi terpanjang foto setelah dikompres (px) dan kualitas JPEG
  FOTO_MAX_DIM: 1400,
  FOTO_QUALITY: 0.82,

  // Durasi toast (ms)
  TOAST_MS: 4200,

  // Jam refresh statistik dashboard (ms)
  STATS_REFRESH_MS: 60000
};
