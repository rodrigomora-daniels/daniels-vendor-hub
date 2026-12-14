/* View-only protection for report pages: watermark with who/when, no copy/cut/drag/context menu, blur when the page is hidden.
   This deters and traces leaks; browsers cannot truly block screenshots. */
(function () {
  'use strict';
  var css = document.createElement('style');
  css.textContent = 'body{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}input,textarea,select{-webkit-user-select:text;user-select:text}' +
    'body.dh-away #app,body.dh-away main{filter:blur(14px)}' +
    '#dh-wm{position:fixed;inset:0;z-index:9990;pointer-events:none;overflow:hidden}';
  document.head.appendChild(css);

  function who() {
    try {
      var e = (window.DH && DH.emp && DH.emp()) || {};
      return e.nombre_completo || e.nombre || e.username || e.usuario || (e.id ? String(e.id).slice(0, 8) : 'user');
    } catch (x) { return 'user'; }
  }
  function stamp() {
    var d = new Date();
    return new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', month: '2-digit', day: '2-digit', hour: 'numeric', minute: '2-digit' }).format(d).replace(',', '');
  }
  function paint() {
    var el = document.getElementById('dh-wm');
    if (!el) { el = document.createElement('div'); el.id = 'dh-wm'; el.setAttribute('aria-hidden', 'true'); document.body.appendChild(el); }
    var l1 = '\u00A9 DANROS LLC dba Daniels Home Center \u00B7 CONFIDENTIAL \u00B7 DO NOT COPY OR SHARE';
    var l2 = ('Viewed by ' + who() + ' \u00B7 ' + stamp() + ' \u00B7 Access is logged / Acceso registrado').replace(/[<>&"]/g, '');
    var f = 'font-family="Segoe UI,Arial,sans-serif" fill="#C0392B"';
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="260"><g transform="rotate(-24 320 130)"><text x="10" y="120" ' + f + ' font-size="17" font-weight="800" fill-opacity="0.07">' + l1 + '</text><text x="10" y="144" ' + f + ' font-size="11.5" font-weight="600" fill-opacity="0.065">' + l2 + '</text></g></svg>';
    el.style.backgroundImage = 'url("data:image/svg+xml;utf8,' + encodeURIComponent(svg) + '")';
  }
  function ok(t) { return t && t.closest && t.closest('input,textarea,select'); }
  ['copy', 'cut', 'dragstart', 'contextmenu'].forEach(function (ev) {
    document.addEventListener(ev, function (e) { if (!ok(e.target)) e.preventDefault(); }, true);
  });
  var lastLog = {};
  function log(tipo) {
    var now = Date.now(); if (lastLog[tipo] && now - lastLog[tipo] < 8000) return; lastLog[tipo] = now;
    try { if (window.DH && DH.rpc) DH.rpc('reporte_evento', { p_pagina: location.pathname.split('/').pop(), p_tipo: tipo }).catch(function () {}); } catch (x) {}
  }
  function warn(msg) {
    var o = document.getElementById('dh-warn');
    if (!o) {
      o = document.createElement('div'); o.id = 'dh-warn'; o.setAttribute('role', 'alertdialog');
      o.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(20,28,44,.82);display:flex;align-items:center;justify-content:center;padding:20px';
      o.innerHTML = '<div style="background:#fff;max-width:420px;border-radius:16px;padding:22px;font-family:Segoe UI,Arial,sans-serif;text-align:center;box-shadow:0 20px 50px rgba(0,0,0,.4)"><div style="font-size:34px">⚠️</div><h2 id="dh-warn-t" style="font:700 19px Georgia,serif;color:#B03030;margin:6px 0"></h2><p id="dh-warn-p" style="font-size:14.5px;line-height:1.5;color:#1E2735"></p><button id="dh-warn-b" style="margin-top:14px;min-height:44px;padding:0 22px;border-radius:10px;border:0;background:#1B3A6B;color:#fff;font:700 15px Segoe UI,Arial,sans-serif;cursor:pointer">OK / Entendido</button></div>';
      document.body.appendChild(o); o.querySelector('#dh-warn-b').onclick = function () { o.style.display = 'none'; };
    }
    o.querySelector('#dh-warn-t').textContent = 'Capture attempt recorded / Intento de captura registrado';
    o.querySelector('#dh-warn-p').textContent = msg + ' — ' + who() + ' · ' + stamp() + '. This report is confidential. Every capture attempt is logged and every screen carries your name. / Este reporte es confidencial. Cada intento de captura queda registrado y cada pantalla lleva tu nombre.';
    o.style.display = 'flex';
  }
  function capture(why) { log('screenshot_key'); document.body.classList.add('dh-away'); setTimeout(function () { document.body.classList.remove('dh-away'); }, 1500); warn(why); }
  document.addEventListener('keydown', function (e) {
    var k = (e.key || '').toLowerCase();
    if ((e.metaKey && e.shiftKey && (k === '3' || k === '4' || k === '5' || e.code === 'Digit3' || e.code === 'Digit4' || e.code === 'Digit5')) || (e.metaKey && e.shiftKey && k === 's') || (e.shiftKey && e.altKey && k === 's')) { capture('Screenshot shortcut detected / Atajo de captura detectado'); return; }
    if ((e.ctrlKey || e.metaKey) && (k === 'p' || k === 's' || k === 'u' || (e.shiftKey && k === 'i'))) { if (!ok(e.target)) { e.preventDefault(); if (k === 'p') { log('print'); warn('Print attempt / Intento de impresión'); } } }
  }, true);
  document.addEventListener('keyup', function (e) {
    if (e.key === 'PrintScreen') { try { navigator.clipboard.writeText(' '); } catch (x) {} capture('PrintScreen detected / PrintScreen detectado'); }
  });
  ['copy', 'cut'].forEach(function (ev) { document.addEventListener(ev, function (e) { if (!ok(e.target)) log('copy'); }, true); });
  window.addEventListener('beforeprint', function () { log('print'); });
  document.addEventListener('visibilitychange', function () { document.body.classList.toggle('dh-away', document.hidden); });
  function notice() {
    var n = document.createElement('div'); n.id = 'dh-note';
    n.style.cssText = 'position:fixed;left:10px;bottom:10px;z-index:9991;background:rgba(27,58,107,.92);color:#fff;font:600 11.5px Segoe UI,Arial,sans-serif;padding:5px 10px;border-radius:999px;pointer-events:none;max-width:70vw';
    n.textContent = '🔒 Confidential · views and captures are logged / Confidencial · se registran vistas y capturas';
    document.body.appendChild(n); setTimeout(function () { n.style.transition = 'opacity 1s'; n.style.opacity = '.55'; }, 6000);
  }
  function init() { paint(); notice(); setInterval(paint, 60000); }
  if (document.body) init(); else document.addEventListener('DOMContentLoaded', init);
  // the name may not be known yet on first paint (session loads async): repaint shortly
  setTimeout(paint, 1500);
})();
