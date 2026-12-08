/**
 * ============================================================================
 *  OUR TOOLS — API Client
 *  Membungkus komunikasi ke backend Google Apps Script.
 * ============================================================================
 *
 *  Kontrak backend:
 *    POST  { action, token, payload }
 *    Respon: { ok: true, data: {...} }
 *         atau { ok: false, error: { code, message } }
 * ============================================================================
 */
(function () {
  'use strict';

  var CFG = window.APP_CONFIG || {};
  var TOKEN_KEY = 'ourtools.token';
  var PIC_KEY = 'ourtools.pic';

  /* Token disimpan di sessionStorage: hilang saat tab ditutup. */
  function getToken() {
    try { return sessionStorage.getItem(TOKEN_KEY) || ''; } catch (e) { return ''; }
  }

  function setToken(t) {
    try {
      if (t) sessionStorage.setItem(TOKEN_KEY, t);
      else sessionStorage.removeItem(TOKEN_KEY);
    } catch (e) { /* mode privat: token hanya bertahan di memori */ }
    memToken = t || '';
  }

  var memToken = '';
  function token() { return memToken || getToken(); }

  function getPic() {
    try {
      var raw = sessionStorage.getItem(PIC_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function setPic(p) {
    try {
      if (p) sessionStorage.setItem(PIC_KEY, JSON.stringify(p));
      else sessionStorage.removeItem(PIC_KEY);
    } catch (e) {}
    memPic = p || null;
  }

  var memPic = null;
  function pic() { return memPic || getPic(); }

  /* --- Error bertipe supaya UI bisa membedakan jenis kegagalan --- */
  function ApiError(code, message, extra) {
    this.name = 'ApiError';
    this.code = code || 'ERROR';
    this.message = message || 'Terjadi kesalahan.';
    this.extra = extra || {};
    this.isAuth = code === 'UNAUTHENTICATED' || code === 'SESSION_EXPIRED';
  }
  ApiError.prototype = Object.create(Error.prototype);
  ApiError.prototype.constructor = ApiError;

  function konfigurasiKosong() {
    return !CFG.API_URL || String(CFG.API_URL).indexOf('http') !== 0;
  }

  /**
   * Panggil action di backend.
   * @param {string} action
   * @param {object} payload
   * @param {object} opts { auth: bool (default true), timeout: number }
   */
  function call(action, payload, opts) {
    opts = opts || {};
    var butuhAuth = opts.auth !== false;

    if (konfigurasiKosong()) {
      return Promise.reject(new ApiError(
        'NOT_CONFIGURED',
        'API_URL belum diisi di js/config.js. Buka file tersebut dan tempel URL deployment Apps Script Anda.'
      ));
    }

    if (butuhAuth && !token()) {
      return Promise.reject(new ApiError('UNAUTHENTICATED', 'Silakan login terlebih dahulu.'));
    }

    var body = { action: action, payload: payload || {} };
    if (butuhAuth) body.token = token();

    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timeoutMs = opts.timeout || CFG.TIMEOUT_MS || 45000;
    var timer = setTimeout(function () {
      if (controller) controller.abort();
    }, timeoutMs);

    var fetchOpts = {
      method: 'POST',
      redirect: 'follow',
      cache: 'no-store',
      body: JSON.stringify(body)
    };

    if (CFG.USE_TEXT_PLAIN === false) {
      fetchOpts.headers = { 'Content-Type': 'application/json;charset=utf-8' };
    } else {
      /* text/plain = "simple request", menghindari preflight OPTIONS
         yang tidak didukung Apps Script Web App. */
      fetchOpts.headers = { 'Content-Type': 'text/plain;charset=utf-8' };
    }
    if (controller) fetchOpts.signal = controller.signal;

    return fetch(CFG.API_URL, fetchOpts)
      .then(function (res) {
        clearTimeout(timer);
        if (!res.ok) {
          throw new ApiError('HTTP_' + res.status,
            'Server merespons dengan status ' + res.status + '. Periksa deployment Apps Script.');
        }
        return res.text();
      })
      .then(function (text) {
        var json;
        try {
          json = JSON.parse(text);
        } catch (e) {
          throw new ApiError('BAD_RESPONSE',
            'Respons server tidak dapat dibaca. Pastikan Web App di-deploy dengan akses "Anyone" ' +
            'dan URL berakhiran /exec.');
        }

        if (json && json.ok === true) return json.data;

        var err = (json && json.error) || {};
        throw new ApiError(err.code || 'ERROR', err.message || 'Permintaan gagal.');
      })
      .catch(function (err) {
        clearTimeout(timer);
        if (err instanceof ApiError) {
          if (err.isAuth) { setToken(''); setPic(null); }
          throw err;
        }
        if (err && err.name === 'AbortError') {
          throw new ApiError('TIMEOUT',
            'Permintaan melebihi batas waktu. Koneksi lambat atau server sedang sibuk — coba lagi.');
        }
        throw new ApiError('NETWORK',
          'Tidak dapat menghubungi server. Periksa koneksi internet Anda.');
      });
  }

  /* ---------- Endpoint helpers ---------- */

  var API = {
    ApiError: ApiError,
    konfigurasiKosong: konfigurasiKosong,
    token: token,
    pic: pic,
    setToken: setToken,
    setPic: setPic,

    /* auth */
    login: function (username, password) {
      return call('login', { username: username, password: password }, { auth: false })
        .then(function (data) {
          setToken(data.token);
          setPic(data.pic);
          return data;
        });
    },
    logout: function () {
      return call('logout', {}, { auth: true }).catch(function () { return null; })
        .then(function () { setToken(''); setPic(null); });
    },
    session: function () {
      var t = token();
      if (!t) return Promise.resolve(null);
      return call('session', { }, { auth: false, timeout: 15000 })
        .then(function (d) {
          if (d && d.pic) { setPic(d.pic); return d.pic; }
          setToken(''); setPic(null);
          return null;
        })
        .catch(function () { return pic(); });
    },

    /* statistik publik (halaman login) */
    publicStats: function () {
      return call('publicStats', {}, { auth: false });
    },

    /* dashboard */
    dashboard: function () { return call('dashboard'); },
    stats: function () { return call('publicStats', {}, { auth: false }); },

    /* alat */
    listTools: function (q, status) {
      return call('listTools', { q: q || '', status: status || '' });
    },
    getTool: function (id) { return call('getTool', { id: id }); },
    saveTool: function (data) { return call('saveTool', data, { timeout: 90000 }); },
    deleteTool: function (id) { return call('deleteTool', { id: id }); },
    deleteAllTools: function () { return call('deleteAllTools', {}, { timeout: 90000 }); },
    lookupTool: function (kode) { return call('lookupTool', { kode: kode }); },

    /* karyawan */
    listEmployees: function (q) { return call('listEmployees', { q: q || '' }); },
    saveEmployee: function (data) { return call('saveEmployee', data); },
    deleteEmployee: function (id) { return call('deleteEmployee', { id: id }); },

    /* transaksi */
    activeLoans: function () { return call('activeLoans'); },
    loanHistory: function (limit) { return call('loanHistory', { limit: limit || 100 }); },
    createLoan: function (data) { return call('createLoan', data, { timeout: 90000 }); },
    returnTool: function (data) { return call('returnTool', data, { timeout: 90000 }); },

    /* pengaturan */
    getSettings: function () { return call('getSettings'); },
    saveSettings: function (data) { return call('saveSettings', data); },
    savePic: function (data) { return call('savePic', data); },
    changePassword: function (lama, baru) {
      return call('changePassword', { passwordLama: lama, passwordBaru: baru });
    },
    runReminders: function () { return call('runReminders', {}, { timeout: 120000 }); },
    kirimPengingatSatu: function (id) {
      return call('kirimPengingatSatu', { id: id }, { timeout: 60000 });
    }
  };

  window.API = API;
})();
