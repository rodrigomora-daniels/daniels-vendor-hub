/* Print helper for My Evaluation forms (appraisals, employee files, evaluations).
   DH.print({title, sub, meta:[[label,value]], sections:[{h,t}], sign:true|false})
   Builds a clean one-document print layout, opens the print dialog and removes it afterwards. */
(function () {
  'use strict';
  window.DH = window.DH || {};
  var lang = function () { try { return (window.DH.i18n && DH.i18n.lang) || localStorage.getItem('dh_lang') || 'en'; } catch (e) { return 'en'; } };
  var T = function (en, es) { return lang() === 'es' ? es : en; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  function css() {
    if (document.getElementById('dhp-css')) return;
    var s = document.createElement('style'); s.id = 'dhp-css';
    s.textContent = '#dhp{display:none}' +
      '@media print{body>*:not(#dhp){display:none!important}body{background:#fff!important}#dhp{display:block!important;font:12pt/1.45 "Segoe UI",Arial,sans-serif;color:#111;padding:0}' +
      '#dhp .hd{border-bottom:3px solid #C8922A;padding-bottom:8px;margin-bottom:14px}#dhp .hd b{font:700 16pt Georgia,serif;color:#1B3A6B;display:block}#dhp .hd span{font-size:10pt;color:#555}' +
      '#dhp h1{font:700 15pt Georgia,serif;color:#1B3A6B;margin:0 0 4px}#dhp .sub{font-size:11pt;color:#444;margin-bottom:10px}' +
      '#dhp table.m{border-collapse:collapse;width:100%;margin:8px 0 12px}#dhp table.m td{border:1px solid #bbb;padding:5px 8px;font-size:11pt;vertical-align:top}#dhp table.m td:first-child{width:32%;background:#f3f5f9;font-weight:700}' +
      '#dhp h2{font:700 12pt "Segoe UI",Arial,sans-serif;color:#1B3A6B;margin:14px 0 4px;page-break-after:avoid}#dhp .t{white-space:pre-wrap;word-break:break-word;border:1px solid #ddd;padding:8px 10px;min-height:24px}' +
      '#dhp .sg{display:flex;gap:28px;margin-top:46px;page-break-inside:avoid}#dhp .sg div{flex:1;border-top:1px solid #111;padding-top:4px;font-size:10pt}' +
      '#dhp .ft{margin-top:26px;font-size:9pt;color:#666;border-top:1px solid #ccc;padding-top:6px}#dhp .e{page-break-inside:avoid;margin-bottom:18px}}';
    document.head.appendChild(s);
  }
  DH.print = function (o) {
    css();
    var old = document.getElementById('dhp'); if (old) old.remove();
    var d = document.createElement('div'); d.id = 'dhp';
    var now = new Date().toLocaleDateString(lang() === 'es' ? 'es-US' : 'en-US', { timeZone: 'America/Los_Angeles', year: 'numeric', month: 'long', day: 'numeric' });
    var pages = (o.pages || [o]).map(function (p) {
      var meta = (p.meta || []).filter(function (m) { return m[1] != null && m[1] !== ''; }).map(function (m) { return '<tr><td>' + esc(m[0]) + '</td><td>' + esc(m[1]) + '</td></tr>'; }).join('');
      var secs = (p.sections || []).map(function (s) { return '<h2>' + esc(s.h) + '</h2><div class="t">' + esc(s.t || '') + '</div>'; }).join('');
      var sign = p.sign ? '<div class="sg"><div>' + esc(T('Employee signature', 'Firma del empleado')) + '</div><div>' + esc(T('Manager signature', 'Firma del gerente')) + '</div><div>' + esc(T('Date', 'Fecha')) + '</div></div>' : '';
      return '<div class="e"><h1>' + esc(p.title || '') + '</h1>' + (p.sub ? '<div class="sub">' + esc(p.sub) + '</div>' : '') + (meta ? '<table class="m">' + meta + '</table>' : '') + secs + sign + '</div>';
    }).join('');
    d.innerHTML = '<div class="hd"><b>Daniels Home Center</b><span>' + esc(o.heading || 'My Workspace') + ' · ' + esc(T('Printed', 'Impreso')) + ' ' + esc(now) + '</span></div>' + pages +
      '<div class="ft">' + esc(T('Confidential. For the employee file and authorized management only.', 'Confidencial. Solo para el expediente del empleado y la gerencia autorizada.')) + '</div>';
    document.body.appendChild(d);
    var done = function () { var x = document.getElementById('dhp'); if (x) x.remove(); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    setTimeout(function () { try { window.print(); } catch (e) { done(); } }, 80);
    setTimeout(done, 120000);
  };
})();
