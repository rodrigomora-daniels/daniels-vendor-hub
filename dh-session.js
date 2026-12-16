/* Phones stuck in "Desktop site" mode render a ~980px-wide page (tiny text, desktop sidebar).
   On a real phone screen, ask the browser for the phone's own width so the mobile layout applies. */
(function(){try{
  var sw=Math.min(screen.width||0,screen.height||0), coarse=window.matchMedia&&matchMedia('(pointer:coarse)').matches;
  if(coarse&&sw>0&&sw<=500&&window.innerWidth>=800){
    var m=document.querySelector('meta[name=viewport]'); if(!m){m=document.createElement('meta');m.name='viewport';document.head.appendChild(m);}
    m.setAttribute('content','width='+sw+', initial-scale=1');
  }
}catch(e){}})();
/* DH — server-issued session helper (Phase 1, used only by /next/ pages).
   The token lives in sessionStorage (cleared when the tab closes) and is sent as p_token to the
   p_token overloads of the RPCs. The browser never sends an employee id as proof of identity. */
(function () {
  var SOFT_RPC = { sal_pendientes: 1, sal_ocr_pendientes: 1, sal_guardar_ocr: 1, sal_guardar_paginas: 1 };
  var SELF_SRC = document.currentScript && document.currentScript.src;
  var SUPABASE_URL = 'https://ecfxeebhtgkbsdeuiueb.supabase.co';
  var SUPABASE_KEY = 'sb_publishable_oRxEOMLizp1kjlsRjWWaxg_muaaMHFt';
  var KT = 'dh_token', KE = 'dh_emp';
  // Session lives in sessionStorage (this tab only) or, when the person chose "keep me signed in", in localStorage.
  function sget(k) { try { return sessionStorage.getItem(k) || localStorage.getItem(k); } catch (e) { return null; } }
  function sset(k, v, persist) { try { (persist ? localStorage : sessionStorage).setItem(k, v); (persist ? sessionStorage : localStorage).removeItem(k); } catch (e) {} }
  function sdel(k) { try { sessionStorage.removeItem(k); localStorage.removeItem(k); } catch (e) {} }
  function isPersist() { try { return !!localStorage.getItem(KT); } catch (e) { return false; } }

  var DH = {
    token: function () { return sget(KT); },
    emp: function () { try { return JSON.parse(sget(KE) || 'null'); } catch (e) { return null; } },
    save: function (emp, token, persist) { if (persist === undefined) persist = isPersist(); sset(KT, token, persist); sset(KE, JSON.stringify(emp), persist); },
    clear: function () { sdel(KT); sdel(KE); },

    // plain PostgREST call (apikey only) — for public RPCs and the few direct table calls still left
    rest: async function (path, options) {
      options = options || {};
      var res = await fetch(SUPABASE_URL + '/rest/v1/' + path, Object.assign({}, options, {
        headers: Object.assign({ 'Content-Type': 'application/json', apikey: SUPABASE_KEY, Authorization: 'Bearer ' + SUPABASE_KEY }, options.headers || {})
      }));
      if (!res.ok) {
        var t = await res.text();
        var err = new Error('Supabase error ' + res.status + ': ' + t);
        err.status = res.status;
        throw err;
      }
      return res.status === 204 ? null : res.json();
    },

    // background helpers (SAL indexing/OCR): admin-only; a permission error there must never log the user out
    // token RPC: adds p_token automatically; an expired/invalid token clears the session
    rpc: async function (name, params) {
      var token = DH.token();
      var body = Object.assign({ p_token: token }, params || {});
      var out;
      try {
        out = await DH.rest('rpc/' + name, { method: 'POST', body: JSON.stringify(body) });
      } catch (e) {
        if (!SOFT_RPC[name] && (e.status === 401 || /PT401|Not authorized/.test(String(e.message)))) { DH.expired(); }
        throw e;
      }
      if (out && !Array.isArray(out) && out.error === 'unauthorized') { DH.expired(); throw new Error('Session expired'); }
      return out;
    },

    // READ-ONLY rpc with automatic retry (network blips, 5xx, DB timeouts) and a last-good-value fallback.
    // Never use for writes. On final failure it returns the last successful result (DH.staleAt[name] = ms timestamp)
    // instead of throwing, so screens keep showing data rather than blanking out.
    staleAt: {},
    rpcR: async function (name, params, opts) {
      opts = opts || {};
      var tries = opts.tries || 3, delays = [600, 1800, 3500], emp = DH.emp(), ck = 'dhc_c:' + (emp && emp.id || '') + ':' + name + ':' + JSON.stringify(params || {});
      var last;
      for (var i = 0; i < tries; i++) {
        try {
          var out = await DH.rpc(name, params);
          if (out && !Array.isArray(out) && out.error && out.error !== 'forbidden' && out.error !== 'auth') throw new Error('rpc ' + out.error);
          delete DH.staleAt[name]; DH.stalePill();
          try { localStorage.setItem(ck, JSON.stringify({ t: Date.now(), v: out })); } catch (e) {}
          return out;
        } catch (e) {
          last = e;
          if (/Session expired/.test(String(e.message)) || e.status === 401 || e.status === 403 || e.status === 400 || e.status === 404) break;
          if (i < tries - 1) await new Promise(function (r) { setTimeout(r, delays[i]); });
        }
      }
      try {
        var c = JSON.parse(localStorage.getItem(ck) || 'null');
        if (c && c.v !== undefined && Date.now() - c.t < 12 * 3600 * 1000) { DH.staleAt[name] = c.t; DH.stalePill(); return c.v; }
      } catch (e) {}
      throw last;
    },

    stalePill: function () {
      try {
        var ks = Object.keys(DH.staleAt), el = document.getElementById('dh-stale');
        if (!ks.length) { if (el) el.remove(); return; }
        var t = Math.min.apply(null, ks.map(function (k) { return DH.staleAt[k]; })), es = localStorage.getItem('dh_lang') === 'es';
        var hm = new Date(t).toLocaleTimeString(es ? 'es-US' : 'en-US', { hour: 'numeric', minute: '2-digit' });
        if (!el) { el = document.createElement('div'); el.id = 'dh-stale'; el.setAttribute('role', 'status'); el.style.cssText = 'position:fixed;left:50%;bottom:12px;transform:translateX(-50%);background:#1B3A6B;color:#fff;font:12px/1.3 system-ui,sans-serif;padding:6px 12px;border-radius:14px;z-index:9999;box-shadow:0 2px 8px rgba(0,0,0,.25);max-width:92vw;text-align:center'; document.body.appendChild(el); }
        el.textContent = es ? 'Reconectando… mostrando datos de las ' + hm : 'Reconnecting… showing data from ' + hm;
      } catch (e) {}
    },

    expired: function () {
      DH.clear();
      if (!/index\.html$|\/next\/?$/.test(location.pathname)) { location.href = 'index.html?expired=1'; }
    },

    login: async function (username, password, remember) {
      var rows = await DH.rest('rpc/iniciar_sesion', { method: 'POST', body: JSON.stringify({ p_username: username, p_password: password, p_recordar: !!remember }) });
      if (!rows || !rows.length) return null;
      var r = rows[0], token = r.token;
      var emp = Object.assign({}, r); delete emp.token;
      DH.save(emp, token, !!remember);
      return emp;
    },

    logout: async function () {
      var t = DH.token();
      DH.clear();
      if (t) { try { await DH.rest('rpc/cerrar_sesion', { method: 'POST', body: JSON.stringify({ p_token: t }) }); } catch (e) {} }
    },

    // re-validate a stored session (returns the employee or null)
    restore: async function () {
      if (!DH.token()) return null;
      try {
        var rows = await DH.rpc('sesion_yo', {});
        if (!rows || !rows.length) { DH.clear(); return null; }
        DH.save(rows[0], DH.token());
        return rows[0];
      } catch (e) { return null; }
    }
  };

  // ---- Private files (Supabase Storage via the workspace-files edge function) ----
  var SOFT_FN = { 'sal-indexar': 1 };
  var FN = SUPABASE_URL + '/functions/v1/workspace-files';
  async function fn(payload, slug) {
    var res = await fetch(slug ? SUPABASE_URL + '/functions/v1/' + slug : FN, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY }, body: JSON.stringify(Object.assign({ token: DH.token() }, payload)) });
    var out = null; try { out = await res.json(); } catch (e) {}
    if (res.status === 401) { if (!(slug && SOFT_FN[slug])) DH.expired(); throw new Error('Session expired'); }
    if (!res.ok || !out || out.error) { var er = new Error((out && out.error) || ('HTTP ' + res.status)); er.code = out && out.error; throw er; }
    return out;
  }
  DH.creditRead = function (images) { return fn({ images: images }, 'credit-read'); };
  DH.tagRead = function (image) { return fn({ image: image }, 'tag-read'); };
  DH.creditAssist = function (datos) { return fn({ datos: datos }, 'credit-assist'); };
  DH.salWeb = function (q, detail, mode) { return fn({ q: q, detail: !!detail, mode: mode || '' }, 'sal-web'); };
  DH.salAsk = function (q, hist) { return fn({ q: q, hist: hist || [] }, 'sal-ask'); };
  DH.files = {
    // ids -> { id: { url, mime, nombre } }; links last 1 hour
    sign: async function (ids) {
      ids = (ids || []).filter(Boolean);
      var urls = {};
      for (var i = 0; i < ids.length; i += 50) {
        var r = await fn({ action: 'sign', ids: ids.slice(i, i + 50) });
        Object.assign(urls, r.urls || {});
      }
      return urls;
    },
    // one file for the viewer (logged): { url, url_descarga?, mime, nombre, descargar, quien, texto }
    open: function (id) { return fn({ action: 'open', id: id }); },
    // downscale big photos so flyers load fast on tablets (PDFs and small images pass through)
    prepare: async function (file) {
      // any other picture format (GIF, BMP, HEIC, AVIF, "image/jpg", no type...) -> JPEG so almost anything can be attached
      var isImgExt = /\.(gif|bmp|heic|heif|avif|jfif|tiff?|jpe?g|png|webp)$/i.test(file.name || '');
      if ((/^image\//.test(file.type) || (!file.type && isImgExt)) && !/^image\/(jpeg|png|webp)$/.test(file.type)) {
        try {
          var b0 = await createImageBitmap(file);
          var c0 = document.createElement('canvas'); c0.width = b0.width; c0.height = b0.height;
          c0.getContext('2d').drawImage(b0, 0, 0);
          var bl0 = await new Promise(function (ok) { c0.toBlob(ok, 'image/jpeg', 0.9); });
          if (bl0) file = new File([bl0], (file.name || 'image').replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' });
        } catch (e) {}
      }
      if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size < 400 * 1024) return file;
      try {
        var bmp = await createImageBitmap(file);
        var max = 2400, k = Math.min(1, max / Math.max(bmp.width, bmp.height));
        var c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
        c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
        var blob = await new Promise(function (ok) { c.toBlob(ok, 'image/jpeg', 0.88); });
        if (blob && blob.size < file.size) return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' });
      } catch (e) {}
      return file;
    },
    // scope: 'promo' | 'recurso'. Returns the archivo_id to attach to a promotion/resource.
    upload: async function (scope, file) {
      var OFFICE = { xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', ppt: 'application/vnd.ms-powerpoint', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' };
      if (scope === 'recurso' || scope === 'promo' || scope === 'expediente') {
        var ext = (file.name.split('.').pop() || '').toLowerCase();
        if (OFFICE[ext] && file.type !== OFFICE[ext]) file = new File([file], file.name, { type: OFFICE[ext] });
      }
      file = await DH.files.prepare(file);
      var okType = /^(application\/pdf|image\/(jpeg|png|webp))$/.test(file.type) || (scope === 'promo' && file.type === 'video/mp4') || ((scope === 'recurso' || scope === 'promo' || scope === 'expediente') && Object.keys(OFFICE).some(function (k) { return OFFICE[k] === file.type; }));
      if (!okType) throw new Error((scope === 'recurso' || scope === 'expediente') ? 'Only PDF, images, Word, Excel or PowerPoint. / Solo PDF, imágenes, Word, Excel o PowerPoint.' : 'Only PDF, images, Excel, Word, PowerPoint or MP4. / Solo PDF, imágenes, Excel, Word, PowerPoint o MP4.');
      file = await DH.files.prepare(file);
      if (scope === 'ticket' && !/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error('Only photos can be attached. / Solo se pueden adjuntar fotos.');
      if (scope === 'chat' && !/^(application\/pdf|image\/(jpeg|png|webp))$/.test(file.type)) throw new Error('Only photos and PDF files can be sent in chat. / En el chat solo se pueden enviar fotos y archivos PDF.');
      var MAXMB = scope === 'promo' ? 50 : (scope === 'chat' || scope === 'ticket') ? 10 : 20;
      if (file.size > MAXMB * 1024 * 1024) throw new Error('File is larger than ' + MAXMB + ' MB. / El archivo pesa más de ' + MAXMB + ' MB.');
      var r = await fn({ action: 'upload', scope: scope, nombre: file.name, mime: file.type, bytes: file.size });
      var fd = new FormData(); fd.append('cacheControl', '3600'); fd.append('', file);
      var up = await fetch(r.signedUrl, { method: 'PUT', headers: { apikey: SUPABASE_KEY }, body: fd });
      if (!up.ok) throw new Error('Upload failed (' + up.status + '). / Falló la subida.');
      return r.archivo_id;
    }
  };

  // ---- SAL indexer (admins): reads library PDFs page by page so Ask SAL can search them ----
  DH.salIndexer = {
    pending: async function (all) { return (await fn({ action: 'pending', all: !!all }, 'sal-indexar')).items || []; },
    index: async function (id) { return await fn({ action: 'index', archivo_id: id }, 'sal-indexar'); }
  };

  // ---- Site-wide language switch (EN / ES), remembered in this browser ----
  // Pages opt in with <meta name="dh-i18n" content="on">. The UI strings are written "English / Español";
  // this shows only the chosen side. Text inside [data-no-i18n] (user-written content) is never touched.
  (function () {
    var KEY = 'dh_lang', ORIG = new WeakMap(), lang;
    try { lang = localStorage.getItem(KEY); } catch (e) {}
    if (lang !== 'en' && lang !== 'es') lang = ((navigator.language || '').toLowerCase().indexOf('es') === 0) ? 'es' : 'en';
    function pick(s, l) {
      if (!s || s.indexOf(' / ') < 0) return s;
      if (s.split(' / ').length !== 2) return s;
      var m = s.match(/^([\s\S]*?\()([^()]*?) \/ ([^()]*?)(\)[\s\S]*)$/);
      if (m) return m[1] + (l === 'es' ? m[3] : m[2]) + m[4];
      var i = s.indexOf(' / '), a = s.slice(0, i), b = s.slice(i + 3);
      var A = a.trim(), B = b.trim(), pre = '', suf = '';
      try {
        pre = (A.match(/^[^\p{L}\p{N}(]+/u) || [''])[0].trim();
        suf = (B.match(/[^\p{L}\p{N}\s.,;:!?)'"\]]+$/u) || [''])[0].trim();
      } catch (e) {}
      var r = l === 'es' ? B : A;
      if (l === 'es' && pre && !/^[^\p{L}\p{N}]/u.test(B)) r = pre + ' ' + B;   // keep a leading icon / arrow
      if (l !== 'es' && suf && A.slice(-suf.length) !== suf) r = A + ' ' + suf;     // keep a trailing ✕
      return a.match(/^\s*/)[0] + r + b.match(/\s*$/)[0];
    }
    var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, NOSCRIPT: 1 };
    function okText(n) { var p = n.parentNode; return p && !SKIP[p.nodeName] && !(p.closest && p.closest('[data-no-i18n]')); }
    function text(n) {
      if (!okText(n)) return;
      var has = ORIG.has(n), o = has ? ORIG.get(n) : n.nodeValue;
      if (!has) { if (o.indexOf(' / ') < 0) return; ORIG.set(n, o); }
      var v = pick(o, lang); if (v !== n.nodeValue) n.nodeValue = v;
    }
    function attrs(el) {
      if (!el.getAttribute || (el.closest && el.closest('[data-no-i18n]'))) return;
      ['placeholder', 'title', 'aria-label'].forEach(function (a) {
        var v = el.getAttribute(a); if (v === null) return;
        el.__dho = el.__dho || {};
        if (el.__dho[a] === undefined) { if (v.indexOf(' / ') < 0) return; el.__dho[a] = v; }
        var nv = pick(el.__dho[a], lang); if (nv !== v) el.setAttribute(a, nv);
      });
    }
    function walk(root) {
      if (root.nodeType === 3) { text(root); return; }
      if (root.nodeType !== 1) return;
      attrs(root);
      var tw = document.createTreeWalker(root, 4), n; while ((n = tw.nextNode())) text(n);
      var els = root.querySelectorAll('[placeholder],[title],[aria-label]'); for (var i = 0; i < els.length; i++) attrs(els[i]);
    }
    var TITLE0;
    function applyAll() {
      document.documentElement.setAttribute('lang', lang);
      if (TITLE0 === undefined) TITLE0 = document.title;
      document.title = pick(TITLE0, lang);
      walk(document.body);
      var bs = document.querySelectorAll('#dh-lang button'); for (var i = 0; i < bs.length; i++) bs[i].className = bs[i].getAttribute('data-l') === lang ? 'on' : '';
    }
    function set(l) {
      lang = l; try { localStorage.setItem(KEY, l); } catch (e) {}
      applyAll(); try { window.dispatchEvent(new CustomEvent('dh-lang', { detail: l })); } catch (e) {}
    }
    function visible(el) { return !!(el && (el.offsetWidth || el.offsetHeight || el.getClientRects().length)); }
    function place(box) {
      var host = document.querySelector('.dash-header .right-group'); if (!visible(host)) host = document.querySelector('header'); if (!visible(host)) { var hm = document.querySelector('.dh-home'); host = visible(hm) ? hm.parentNode : null; }
      if (host) { if (box.parentNode !== host) { box.style.cssText = box.getAttribute('data-base'); host.insertBefore(box, host.querySelector('.dh-home') || host.firstChild); } }
      else if (box.parentNode !== document.body || box.style.position !== 'fixed') { box.style.cssText = box.getAttribute('data-base') + 'position:fixed;top:8px;right:10px;z-index:10001;'; document.body.appendChild(box); }
    }
    function init() {
      if (!document.querySelector('meta[name="dh-i18n"]')) return;
      var st = document.createElement('style');
      st.textContent = '#dh-lang button{background:transparent;border:0;color:#D6E4F7;font:700 12.5px Arial,sans-serif;padding:5px 10px;cursor:pointer}#dh-lang button.on{background:#C8922A;color:#fff}';
      document.head.appendChild(st);
      var box = document.createElement('div'); box.id = 'dh-lang'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Language');
      var base = 'display:inline-flex;overflow:hidden;border:1px solid rgba(255,255,255,.55);border-radius:16px;background:#1B3A6B;margin-right:12px;flex:none;';
      box.setAttribute('data-base', base);
      box.innerHTML = '<button type="button" data-l="en">EN</button><button type="button" data-l="es">ES</button>';
      box.addEventListener('click', function (e) { var l = e.target && e.target.getAttribute && e.target.getAttribute('data-l'); if (l) set(l); });
      place(box); applyAll();
      new MutationObserver(function (ms) {
        ms.forEach(function (m) { for (var i = 0; i < m.addedNodes.length; i++) { var n = m.addedNodes[i]; if (n !== box && !(box.contains && box.contains(n))) walk(n); } });
      }).observe(document.body, { childList: true, subtree: true });
      setInterval(function () { place(box); }, 1000);
    }
    DH.i18n = { pick: function (s) { return pick(s, lang); }, set: set, get lang() { return lang; } };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  })();
  // ---- Ask SAL: floating assistant, loaded after the page is idle (never on exams, the board or the lead form) ----
  (function () {
    if (/Certification|Evaluacion|board\.html|Lead_Source|offline|\/next\//i.test(location.pathname)) return;
    function load() {
      if (window.__salLoading) return; window.__salLoading = true;
      var s = document.createElement('script'); s.src = SELF_SRC ? new URL('sal.js', SELF_SRC).href : 'sal.js'; s.defer = true; document.head.appendChild(s);
    }
    function go() { (window.requestIdleCallback || function (f) { setTimeout(f, 800); })(load, { timeout: 4000 }); }
    if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
  })();
  // ---- Usage ping: one count per module per day per person (feeds the "App activity" report). Skips the wall kiosk (no sign-in). ----
  (function () {
    try {
      var pg = (location.pathname.split('/').pop() || 'index.html');
      if (/board_monitor|offline/i.test(pg)) return;
      var mod = pg.replace(/\.html$/i, '').toLowerCase().replace(/[^a-z0-9_-]/g, '_').slice(0, 40) || 'home';
      if (mod === 'index') mod = 'home';
      DH.usoPing = function (m, force) {
        if (!DH.token()) return;
        var k = 'dh_up_' + m, now = Date.now();
        try { var l = +sessionStorage.getItem(k) || 0; if (now - l < (force ? 30 * 1000 : 5 * 60 * 1000)) return; sessionStorage.setItem(k, String(now)); } catch (e) {}
        try { var q = DH.rest('rpc/uso_ping', { method: 'POST', keepalive: true, body: JSON.stringify({ p_token: DH.token(), p_modulo: m }) }); if (q && q.catch) q.catch(function () {}); } catch (e) {}
      };
      var ping = function () { DH.usoPing(mod); };
      setTimeout(ping, 2500);
      document.addEventListener('visibilitychange', function () { if (!document.hidden) setTimeout(ping, 500); });
    } catch (e) {}
  })();
  window.DH = DH;
})();
