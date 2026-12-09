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
    var t = (who() + ' · ' + stamp() + ' · Confidential').replace(/[<>&"]/g, '');
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="360" height="190"><text x="20" y="110" transform="rotate(-24 180 95)" font-family="Segoe UI,Arial,sans-serif" font-size="15" font-weight="600" fill="#1E2735" fill-opacity="0.09">' + t + '</text></svg>';
    el.style.backgroundImage = 'url("data:image/svg+xml;utf8,' + encodeURIComponent(svg) + '")';
  }
  function ok(t) { return t && t.closest && t.closest('input,textarea,select'); }
  ['copy', 'cut', 'dragstart', 'contextmenu'].forEach(function (ev) {
    document.addEventListener(ev, function (e) { if (!ok(e.target)) e.preventDefault(); }, true);
  });
  document.addEventListener('keydown', function (e) {
    var k = (e.key || '').toLowerCase();
    if ((e.ctrlKey || e.metaKey) && (k === 'p' || k === 's' || k === 'u' || ((e.shiftKey) && (k === 's' || k === 'i')))) { if (!ok(e.target)) e.preventDefault(); }
  }, true);
  document.addEventListener('keyup', function (e) {
    if (e.key === 'PrintScreen') { try { navigator.clipboard.writeText(' '); } catch (x) {} document.body.classList.add('dh-away'); setTimeout(function () { document.body.classList.remove('dh-away'); }, 1500); }
  });
  document.addEventListener('visibilitychange', function () { document.body.classList.toggle('dh-away', document.hidden); });
  function init() { paint(); setInterval(paint, 60000); }
  if (document.body) init(); else document.addEventListener('DOMContentLoaded', init);
  // the name may not be known yet on first paint (session loads async): repaint shortly
  setTimeout(paint, 1500);
})();
