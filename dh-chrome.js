/* My Workspace — one standard top bar on every page: logo + title + "← Home / Inicio".
   Adds the logo and a Home button to each page's existing bar and removes older, differently named back buttons. */
(function () {
  var CONFIRM = /Certification/i.test(location.pathname);
  var css = '.dh-logo{display:inline-flex;align-items:center;flex:none;margin-right:14px}.dh-logo img{height:34px;width:auto;display:block}' +
    '.dh-home{flex:none;display:inline-flex;align-items:center;min-height:40px;margin-left:12px;padding:0 14px;color:#D6E4F7;border:1px solid rgba(214,228,247,.65);border-radius:8px;font:700 13px Arial,sans-serif;text-decoration:none;background:transparent;cursor:pointer;white-space:nowrap}' +
    '.dh-home:hover{background:rgba(255,255,255,.1)}.dh-home:focus-visible,.dh-logo:focus-visible{outline:2px solid #C8922A;outline-offset:2px}' +
    'body > header,body > .top-bar,body > .site-header{position:sticky;top:0;z-index:40;padding-top:max(12px,env(safe-area-inset-top))}' +
    '@media print{.dh-logo,.dh-home{display:none!important}}';
  function leave(e) {
    if (CONFIRM && !window.confirm('Leave this page? Your progress on this test will be lost. / ¿Salir de esta página? Se perderá tu progreso en esta evaluación.')) e.preventDefault();
  }
  function mount() {
    var bar = document.querySelector('body > header, body > .top-bar, body > .site-header, .cockpit-header');
    if (!bar || bar.querySelector('.dh-home')) return;
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    // remove older back/home buttons (different labels on different pages)
    Array.prototype.slice.call(bar.querySelectorAll('a,button')).forEach(function (el) {
      var t = (el.getAttribute('href') || '') + ' ' + (el.getAttribute('onclick') || '');
      if (/index\.html/.test(t)) el.parentNode.removeChild(el);
    });
    // the page already says "Daniel's Home Center" in text: the logo replaces it
    Array.prototype.slice.call(bar.querySelectorAll('.logo-text, .sub')).forEach(function (el) {
      var x = (el.textContent || '').trim();
      if (x.length < 40 && /daniel'?s home center/i.test(x)) el.style.display = 'none';
    });
    var logo = document.createElement('a'); logo.className = 'dh-logo'; logo.href = 'index.html'; logo.setAttribute('aria-label', 'Home / Inicio');
    logo.innerHTML = '<img src="icons/daniels-logo.png" alt="Daniel\'s Home Center">';
    logo.addEventListener('click', leave);
    bar.insertBefore(logo, bar.firstChild);
    var nx = logo.nextElementSibling; if (nx) nx.style.marginRight = 'auto';
    var home = document.createElement('a'); home.className = 'dh-home'; home.href = 'index.html'; home.textContent = '← Home / Inicio';
    home.addEventListener('click', leave);
    // Back: only when we arrived from another page of this app (and not straight from Home, where "Home" does the same)
    var ref = ''; try { var u = new URL(document.referrer); if (u.origin === location.origin) ref = u.pathname; } catch (e) {}
    // Always offer Back (12/16/2026): previous page if there is one inside the app, otherwise Home.
    var canBack = !!ref && history.length > 1;
    var back = document.createElement('a'); back.className = 'dh-home dh-back'; back.href = canBack ? '#' : 'index.html'; back.textContent = '‹ Back / Atrás';
    back.addEventListener('click', function (e) { if (CONFIRM && !window.confirm('Leave this page? Your progress on this test will be lost. / ¿Salir de esta página? Se perderá tu progreso en esta evaluación.')) { e.preventDefault(); return; } if (canBack) { e.preventDefault(); history.back(); } });
    bar.appendChild(back);
    bar.appendChild(home);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();

/* How-to-use strip on each portal (12/16/2026): short steps at the top; long ones go to the bottom. Follows the EN/ES switch. */
(function () {
  var H = {
    'horarios.html': [['Pick a store tab. Weeks run Wednesday to Tuesday; use the arrows to change week.', 'Elige la pestaña de tu tienda. Las semanas van de miércoles a martes; usa las flechas para cambiar de semana.'],
      ['Editors: tap a day to set the hours or mark Free. Use "Sticky note" in that dialog to leave a short note.', 'Editores: toca un día para poner horas o marcar Libre. Con "Nota" en ese cuadro dejas una nota corta.'],
      ['Publish when the week is ready so everyone can see it. Every change is saved in the change log.', 'Publica cuando la semana esté lista para que todos la vean. Cada cambio queda en el historial.'],
      ['A yellow corner on a day means it has a note: tap it to read.', 'Una esquina amarilla en un día significa que tiene nota: tócala para leerla.']],
    'agenda.html': [['Tap a day to see its tasks. Double-click (or double-tap) a day to add a new one.', 'Toca un día para ver sus tareas. Doble clic (o doble toque) en un día para crear una nueva.'],
      ['Admins: choose who it is for. Tap a store to select all its managers at once.', 'Admins: elige para quién es. Toca una tienda para seleccionar a todos sus managers.'],
      ['Mark a task done when finished. Assigned people get a push notification.', 'Marca la tarea como hecha al terminar. Las personas asignadas reciben notificación push.']],
    'expediente.html': [['Pick a person from the list to open their file.', 'Elige una persona de la lista para abrir su expediente.'],
      ['Add a note, commitment, warning or other record with the add button. Commitments can have a due date.', 'Agrega una nota, compromiso, advertencia u otro registro con el botón de agregar. Los compromisos pueden tener fecha límite.'],
      ['Records are never erased: if one was a mistake, void it and say why.', 'Los registros no se borran: si hubo un error, anúlalo y explica por qué.']],
    'valoracion.html': [['Pick the person, then tap Good or Bad performance.', 'Elige a la persona y toca Buen o Mal desempeño.'],
      ['Tap the strengths or areas to improve that apply; the text is filled in for you and you can edit it.', 'Toca las fortalezas o áreas de mejora que apliquen; el texto se llena solo y lo puedes editar.'],
      ['Save: it goes into the employee file. It is separate from the 4-month evaluation.', 'Guarda: queda en el expediente. Es independiente de la evaluación de 4 meses.']],
    'reportes.html': [['Tap a report to open it. You only see the reports you have access to.', 'Toca un reporte para abrirlo. Solo ves los reportes a los que tienes acceso.'],
      ['Reports are view-only: no downloads, and each one carries a watermark with your name.', 'Los reportes son solo de lectura: sin descargas y con marca de agua con tu nombre.']],
    'ventas_dash.html': [['Choose the week and what to compare; the numbers update right away.', 'Elige la semana y con qué comparar; los números se actualizan al instante.'],
      ['Read it by store, then by salesperson and day.', 'Léelo por tienda, luego por vendedor y día.'],
      ['View-only: no downloads.', 'Solo lectura: sin descargas.']],
    'ventas_dept.html': [['Pick the period and the comparison; each department shows against the same period before.', 'Elige el periodo y la comparación; cada departamento se compara con el mismo periodo anterior.'],
      ['Tap a department to see the detail. View-only.', 'Toca un departamento para ver el detalle. Solo lectura.']],
    'ventas_dia_semana.html': [['Shows sales by day of the week so you can see which days are strongest. Pick the period at the top.', 'Muestra ventas por día de la semana para ver los días más fuertes. Elige el periodo arriba.']],
    'budget.html': [['Plan of what to buy this month and the next two, with weeks on hand by department. Use the filters and sliders on the left.', 'Plan de qué comprar este mes y los dos siguientes, con semanas de inventario por departamento. Usa los filtros y sliders de la izquierda.']],
    'ventas_meta.html': [['Shows sales against the goal for each seller. Pick the store or period at the top.', 'Muestra las ventas contra la meta de cada vendedor. Elige la tienda o el periodo arriba.']],
    'pagos.html': [['Shows sales by payment method for the week. Change the week at the top. View-only.', 'Muestra ventas por método de pago de la semana. Cambia la semana arriba. Solo lectura.']],
    'topskus.html': [['The 10 best-selling items for the period. Change the period or store at the top.', 'Los 10 artículos más vendidos del periodo. Cambia el periodo o la tienda arriba.']],
    'calendario.html': [['Each promotion appears on the dates it runs. Tap one to see its details.', 'Cada promoción aparece en las fechas en que corre. Toca una para ver los detalles.']],
    'tickets.html': [['To report a problem, create a ticket: say what happened and where.', 'Para reportar un problema, crea un ticket: di qué pasó y dónde.'],
      ['Follow it from the list. You get a notification when IT replies or closes it.', 'Síguelo desde la lista. Te llega una notificación cuando TI responde o lo cierra.']],
    'mensajes.html': [['Pick a chat on the left, or start a new one. Type and send.', 'Elige un chat a la izquierda, o inicia uno nuevo. Escribe y envía.'],
      ['Use @name to mention someone; they get a notification.', 'Usa @nombre para mencionar a alguien; le llega una notificación.']],
    'ops.html': [['Log an error or inefficiency: what happened, where and who is involved.', 'Registra un error o ineficiencia: qué pasó, dónde y quién participa.'],
      ['Follow open items until they are resolved.', 'Da seguimiento a lo abierto hasta que se resuelva.']],
    'inventario.html': [['Search by item or SKU. Filters narrow it by store or department.', 'Busca por artículo o SKU. Los filtros acotan por tienda o departamento.']],
    'despacho.html': [['Pick a day at the top to see how full it is. Dispatch: press Build draft routes, review each route, then Approve. For a late delivery press Where does it fit? and choose one of the options. Store managers: press Add delivery before the cutoff.', 'Elige un día arriba para ver qué tan lleno está. Despacho: oprime Generar rutas borrador, revisa cada ruta y Aprueba. Para una entrega tardía oprime ¿Dónde cabe? y elige una opción. Gerentes de tienda: oprime Agregar entrega antes de la hora de corte.']],
    'logistica.html': [['Record receiving and next-day deliveries here. Pick the section at the top.', 'Registra aquí las recepciones y las entregas del día siguiente. Elige la sección arriba.']],
    'clientes.html': [['Tap to count each customer that walks in. Corrections are kept in the log.', 'Toca para contar cada cliente que entra. Las correcciones quedan en el historial.']],
    'notas.html': [['Your private notes. Add one with the new button; edit or delete from the list.', 'Tus notas privadas. Agrega una con el botón nuevo; edita o borra desde la lista.']],
    'noticias.html': [['What\'s new in the app and the tip of the week. Newest first.', 'Lo nuevo de la app y el tip de la semana. Lo más reciente primero.']],
    'promociones.html': [['Current promotions and their rules. Tap one to read the details.', 'Promociones vigentes y sus reglas. Toca una para leer el detalle.']],
    'recursos.html': [['Training and reference documents. Search or open by section.', 'Documentos de capacitación y consulta. Busca o abre por sección.']],
    'activity.html': [['Who uses the app and how often. Pick the period at the top.', 'Quién usa la app y con qué frecuencia. Elige el periodo arriba.']],
    'daniels_evaluacion_ventas.html': [['Pick the person to evaluate and fill in each section before the cycle closes.', 'Elige a la persona a evaluar y llena cada sección antes de que cierre el ciclo.'],
      ['Save as you go; you can edit until the deadline.', 'Guarda sobre la marcha; puedes editar hasta la fecha límite.']],
    'daniels_organigrama.html': [['Tap a person or box to see who they report to and who reports to them.', 'Toca una persona o recuadro para ver a quién reporta y quién le reporta.']],
    'credito.html': [['Enter the application details; SAL suggests the next step. Approvers decide.', 'Captura los datos de la solicitud; SAL sugiere el siguiente paso. Los aprobadores deciden.']]
  };
  var page = (location.pathname.split('/').pop() || '').toLowerCase();
  var steps = H[page]; if (!steps) return;
  var KEY = 'dh_help_' + page, box;
  function lang() { return (window.DH && DH.i18n && DH.i18n.lang) || ((navigator.language || '').toLowerCase().indexOf('es') === 0 ? 'es' : 'en'); }
  function render() {
    if (!box) return; var es = lang() === 'es';
    var op = box.open; box.querySelector('summary').innerHTML = '<span>' + (es ? '💡 Cómo usar esta página' : '💡 How to use this page') + '</span><span class="dh-hint">' + (op ? (es ? '▲ Toca para ocultar' : '▲ Tap to hide') : (es ? '▼ Toca para ver' : '▼ Tap to show')) + '</span>';
    box.querySelector('ol').innerHTML = steps.map(function (x) { return '<li>' + (es ? x[1] : x[0]) + '</li>'; }).join('');
  }
  function mount() {
    if (box) return;
    var bottom = steps.length > 4 || steps.join('').length > 520;
    var st = document.createElement('style');
    st.textContent = '.dh-help{margin:10px auto;max-width:1100px;background:#FFF8E6;border:1px solid #E3CF9A;border-radius:10px;color:#3a3220;font:14px/1.45 Arial,sans-serif;padding:0 14px}.dh-help{display:block!important;box-sizing:border-box;position:relative;z-index:1}.dh-help summary{cursor:pointer;min-height:44px;display:flex;align-items:center;justify-content:space-between;gap:10px;font-weight:700;color:#7a5a12;list-style:none;-webkit-tap-highlight-color:transparent}.dh-help summary::-webkit-details-marker{display:none}.dh-help .dh-hint{font-size:12.5px;font-weight:600;background:#F3E3B5;border-radius:999px;padding:4px 10px;white-space:nowrap}.dh-help ol{margin:0 0 10px;padding-left:20px}.dh-help li{margin:3px 0}@media print{.dh-help{display:none}}';
    document.head.appendChild(st);
    box = document.createElement('details'); box.className = 'dh-help'; box.setAttribute('data-no-i18n', '');
    box.innerHTML = '<summary></summary><ol></ol>';
    var closed = false; try { closed = localStorage.getItem(KEY) === 'closed'; } catch (e) {}
    box.open = !closed;
    box.addEventListener('toggle', function () { try { localStorage.setItem(KEY, box.open ? 'open' : 'closed'); } catch (e) {} render(); });
    var bar = document.querySelector('body > header, body > .top-bar, body > .site-header');
    if (!bottom && bar && bar.parentNode) bar.parentNode.insertBefore(box, bar.nextSibling);
    else (document.querySelector('body > main') || document.body).appendChild(box);
    render(); window.addEventListener('dh-lang', render); setInterval(render, 1500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
