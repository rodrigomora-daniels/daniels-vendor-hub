/* Quick lines for My Evaluation forms. A panel of buttons sits to the left of a text box; each button adds its line
   (a full, ready-to-use sentence) to the text, and pressing it again removes it. The text stays fully editable.
   DH.snips.mount(textarea, 'appr_good')  — the set names are in DH.snips.lib. */
(function () {
  'use strict';
  window.DH = window.DH || {};
  var lang = function () { try { return (window.DH.i18n && DH.i18n.lang) || localStorage.getItem('dh_lang') || 'en'; } catch (e) { return 'en'; } };
  var T = function (en, es) { return lang() === 'es' ? es : en; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  /* item = [label EN, label ES, line EN, line ES] */
  var G = function (en, es, items) { return { h: [en, es], items: items }; };
  var lib = {};
  lib.appr_good = [G('Strengths', 'Fortalezas', [
    ['Attendance', 'Asistencia', 'Attendance and punctuality: arrives on time and ready to work, and gives notice when something comes up.', 'Asistencia y puntualidad: llega a tiempo y listo para trabajar, y avisa cuando surge algo.'],
    ['Quality of work', 'Calidad', 'Quality of work: does the job carefully and correctly, with few mistakes or rework.', 'Calidad del trabajo: hace el trabajo con cuidado y correctamente, con pocos errores o retrabajo.'],
    ['Teamwork', 'Trabajo en equipo', 'Teamwork: supports coworkers, shares information and helps cover the work when the team is busy.', 'Trabajo en equipo: apoya a sus compañeros, comparte información y ayuda a cubrir el trabajo cuando el equipo está ocupado.'],
    ['Initiative', 'Iniciativa', 'Initiative: sees what needs to be done and does it without being asked.', 'Iniciativa: ve lo que hay que hacer y lo hace sin que se lo pidan.'],
    ['Speed', 'Rapidez', 'Speed and productivity: completes tasks on time and keeps a good pace, including on busy days.', 'Rapidez y productividad: termina las tareas a tiempo y mantiene buen ritmo, también en días de mucho trabajo.'],
    ['Customers', 'Clientes', 'Customer service: treats customers with respect and patience and solves their questions.', 'Servicio al cliente: trata a los clientes con respeto y paciencia y resuelve sus dudas.'],
    ['Reliability', 'Confiabilidad', 'Reliability: can be counted on to follow through on what is asked of them.', 'Confiabilidad: se puede contar con esta persona para cumplir lo que se le pide.'],
    ['Learns fast', 'Aprende rápido', 'Learning: picks up new tasks and procedures quickly and applies feedback.', 'Aprendizaje: aprende rápido tareas y procedimientos nuevos y aplica la retroalimentación.'],
    ['Safety', 'Seguridad', 'Safety and procedures: follows safety rules and company procedures consistently.', 'Seguridad y procedimientos: sigue las reglas de seguridad y los procedimientos de la empresa de manera constante.'],
    ['Attitude', 'Actitud', 'Attitude: positive, respectful and open to feedback.', 'Actitud: positiva, respetuosa y abierta a la retroalimentación.'],
    ['Goes beyond', 'Va más allá', 'Goes beyond: takes on extra tasks or covers shifts when the team needs it.', 'Va más allá: toma tareas extra o cubre turnos cuando el equipo lo necesita.']])];
  lib.appr_bad = [G('Areas to improve', 'Áreas a mejorar', [
    ['Attendance', 'Asistencia', 'Attendance and punctuality: has arrived late or missed work without notice. Expected: be on time every shift and notify the manager in advance.', 'Asistencia y puntualidad: ha llegado tarde o faltado sin avisar. Se espera: llegar a tiempo en cada turno y avisar al gerente con anticipación.'],
    ['Quality of work', 'Calidad', 'Quality of work: there have been mistakes and work that had to be redone. Expected: double-check the work before finishing it.', 'Calidad del trabajo: ha habido errores y trabajo que se tuvo que repetir. Se espera: revisar el trabajo antes de terminarlo.'],
    ['Attitude', 'Actitud', 'Attitude: reacts poorly to feedback or to instructions. Expected: respectful communication with managers and coworkers.', 'Actitud: reacciona mal a la retroalimentación o a las instrucciones. Se espera: comunicación respetuosa con gerentes y compañeros.'],
    ['Safety', 'Seguridad', 'Safety and procedures: has not followed safety rules or company procedures. Expected: follow them every time.', 'Seguridad y procedimientos: no ha seguido las reglas de seguridad o los procedimientos de la empresa. Se espera: seguirlos siempre.'],
    ['Speed', 'Rapidez', 'Speed and productivity: tasks take longer than expected. Expected: meet the pace of the position.', 'Rapidez y productividad: las tareas tardan más de lo esperado. Se espera: cumplir el ritmo del puesto.'],
    ['Teamwork', 'Trabajo en equipo', 'Teamwork: does not always coordinate or help the team. Expected: communicate and support coworkers.', 'Trabajo en equipo: no siempre se coordina ni apoya al equipo. Se espera: comunicarse y apoyar a los compañeros.'],
    ['Customers', 'Clientes', 'Customer treatment: there have been complaints about how customers were treated. Expected: patience and respect with every customer.', 'Trato al cliente: ha habido quejas sobre cómo se trató a clientes. Se espera: paciencia y respeto con cada cliente.'],
    ['Instructions', 'Instrucciones', 'Following instructions: does not always do what was asked. Expected: follow instructions or raise concerns with the manager first.', 'Seguir instrucciones: no siempre hace lo que se le pidió. Se espera: seguir las instrucciones o hablar primero con el gerente.'],
    ['Damage', 'Daños', 'Care of merchandise and equipment: there has been damage. Expected: handle merchandise, vehicles and equipment with care.', 'Cuidado de mercancía y equipo: ha habido daños. Se espera: manejar con cuidado la mercancía, los vehículos y el equipo.'],
    ['Phone use', 'Celular', 'Phone use: personal phone use during work time. Expected: use it only on breaks.', 'Uso del celular: uso personal durante el horario de trabajo. Se espera: usarlo solo en los descansos.'],
    ['Follow-up', 'Seguimiento', 'A follow-up meeting is set to review progress.', 'Se programa una reunión de seguimiento para revisar el avance.']])];
  lib.warn = [G('What happened', 'Qué pasó', [
    ['Late arrival', 'Llegada tarde', 'The employee arrived late to the scheduled shift.', 'El empleado llegó tarde al turno programado.'],
    ['No call / no show', 'Falta sin aviso', 'The employee was absent without notifying the manager.', 'El empleado faltó sin avisar al gerente.'],
    ['Left post', 'Dejó su puesto', 'The employee left the work area without permission.', 'El empleado dejó el área de trabajo sin permiso.'],
    ['Procedure', 'Procedimiento', 'The employee did not follow the established company procedure.', 'El empleado no siguió el procedimiento establecido por la empresa.'],
    ['Safety', 'Seguridad', 'The employee did not follow safety rules.', 'El empleado no siguió las reglas de seguridad.'],
    ['Damage', 'Daños', 'Merchandise, vehicle or equipment was damaged.', 'Se dañó mercancía, un vehículo o equipo.'],
    ['Customer complaint', 'Queja de cliente', 'A customer complained about how they were treated.', 'Un cliente se quejó del trato que recibió.'],
    ['Attitude', 'Actitud', 'Disrespectful attitude toward a manager or coworker.', 'Actitud irrespetuosa hacia un gerente o compañero.'],
    ['Insubordination', 'Insubordinación', 'The employee refused or did not carry out a reasonable instruction.', 'El empleado se negó a cumplir o no cumplió una instrucción razonable.'],
    ['Phone use', 'Celular', 'Personal phone use during work time.', 'Uso personal del celular durante el horario de trabajo.'],
    ['Dress code', 'Uniforme', 'The employee did not follow the dress code or uniform policy.', 'El empleado no siguió la política de vestimenta o uniforme.'],
    ['Cash / discounts', 'Cobros / descuentos', 'Cash, payment or discount rules were not followed.', 'No se siguieron las reglas de cobros, pagos o descuentos.'],
    ['Repeated issue', 'Se repite', 'This has happened before and was discussed with the employee.', 'Esto ya había pasado y se habló con el empleado.']]),
    G('Expected from now on', 'Se espera de aquí en adelante', [
    ['Be on time', 'Puntualidad', 'Arrive on time and ready to work every shift.', 'Llegar a tiempo y listo para trabajar en cada turno.'],
    ['Give notice', 'Avisar', 'Notify the manager in advance of any absence or delay.', 'Avisar al gerente con anticipación de cualquier falta o retraso.'],
    ['Follow procedure', 'Seguir procedimiento', 'Follow company procedures and safety rules at all times.', 'Seguir los procedimientos y reglas de seguridad de la empresa en todo momento.'],
    ['Respect', 'Respeto', 'Communicate respectfully with customers, coworkers and managers.', 'Comunicarse con respeto con clientes, compañeros y gerentes.'],
    ['Care of equipment', 'Cuidado del equipo', 'Handle merchandise, vehicles and equipment with care.', 'Manejar con cuidado la mercancía, los vehículos y el equipo.'],
    ['Follow-up', 'Seguimiento', 'A follow-up meeting will be held in 30 days to review progress.', 'Se hará una reunión de seguimiento en 30 días para revisar el avance.']])];
  lib.commit = [G('I commit to', 'Me comprometo a', [
    ['On time', 'Puntualidad', 'Arrive on time every day.', 'Llegar a tiempo todos los días.'],
    ['Give notice', 'Avisar', 'Notify my manager in advance if I will be late or absent.', 'Avisar a mi gerente con anticipación si voy a llegar tarde o faltar.'],
    ['Reach my goal', 'Cumplir mi meta', 'Reach my monthly sales goal.', 'Cumplir mi meta mensual de ventas.'],
    ['Quality', 'Calidad', 'Check my work before finishing it to reduce mistakes.', 'Revisar mi trabajo antes de terminarlo para reducir errores.'],
    ['Procedures', 'Procedimientos', 'Follow company procedures and safety rules.', 'Seguir los procedimientos y las reglas de seguridad de la empresa.'],
    ['Respect', 'Respeto', 'Treat customers, coworkers and managers with respect.', 'Tratar con respeto a clientes, compañeros y gerentes.'],
    ['Training', 'Capacitación', 'Complete the assigned training by the due date.', 'Completar la capacitación asignada antes de la fecha límite.'],
    ['Customers', 'Clientes', 'Follow up with my customers and keep their information up to date.', 'Dar seguimiento a mis clientes y mantener su información actualizada.'],
    ['Phone', 'Celular', 'Use my phone only during breaks.', 'Usar mi celular solo durante los descansos.'],
    ['Review', 'Revisión', 'Meet with my manager to review progress on the due date.', 'Reunirme con mi gerente para revisar el avance en la fecha límite.']])];
  lib.note = [G('Quick notes', 'Notas rápidas', [
    ['Positive feedback', 'Reconocimiento', 'Positive feedback given to the employee for good work.', 'Se reconoció al empleado por su buen trabajo.'],
    ['Coaching', 'Conversación', 'Coaching conversation held about performance.', 'Se tuvo una conversación de acompañamiento sobre el desempeño.'],
    ['Customer praise', 'Elogio de cliente', 'A customer praised the employee\'s service.', 'Un cliente elogió el servicio del empleado.'],
    ['Customer complaint', 'Queja de cliente', 'A customer complaint was received and discussed with the employee.', 'Se recibió una queja de un cliente y se habló con el empleado.'],
    ['Attendance', 'Asistencia', 'Attendance or punctuality was discussed.', 'Se habló de asistencia o puntualidad.'],
    ['Schedule request', 'Cambio de horario', 'The employee asked for a schedule change.', 'El empleado pidió un cambio de horario.'],
    ['Training done', 'Capacitación', 'The employee completed training.', 'El empleado completó una capacitación.'],
    ['Personal issue', 'Asunto personal', 'The employee shared a personal matter that may affect work. Handled with discretion.', 'El empleado compartió un asunto personal que puede afectar el trabajo. Se manejó con discreción.'],
    ['Follow-up', 'Seguimiento', 'A follow-up is needed; date to be agreed with the employee.', 'Se necesita seguimiento; la fecha se acordará con el empleado.']])];
  lib.sep = [G('Reason', 'Motivo', [
    ['Resignation', 'Renuncia', 'The employee resigned.', 'El empleado renunció.'],
    ['Attendance', 'Asistencia', 'Separation due to attendance and punctuality.', 'Baja por asistencia y puntualidad.'],
    ['Performance', 'Desempeño', 'Separation due to performance below expectations.', 'Baja por desempeño por debajo de lo esperado.'],
    ['Policy violation', 'Violación de política', 'Separation due to a violation of company policy.', 'Baja por violación de una política de la empresa.'],
    ['Position eliminated', 'Puesto eliminado', 'The position was eliminated.', 'Se eliminó el puesto.'],
    ['Temporary ended', 'Fin de temporal', 'Temporary or seasonal assignment ended.', 'Terminó la asignación temporal o de temporada.'],
    ['Abandonment', 'Abandono', 'The employee stopped coming to work without notice.', 'El empleado dejó de presentarse a trabajar sin avisar.'],
    ['Warnings', 'Avisos previos', 'Previous warnings are in the employee file.', 'Los avisos anteriores están en el expediente del empleado.']]),
    G('Closing items', 'Cierre', [
    ['Property returned', 'Propiedad devuelta', 'Company property returned: keys, badge, uniform.', 'Propiedad de la empresa devuelta: llaves, gafete, uniforme.'],
    ['Property pending', 'Propiedad pendiente', 'Company property still pending to be returned.', 'Falta devolver propiedad de la empresa.'],
    ['Final pay by HR', 'Pago final por RH', 'Final pay and benefits will be handled by HR.', 'El pago final y las prestaciones los gestiona RH.'],
    ['Eligible for rehire', 'Recontratable', 'Eligible for rehire: yes.', 'Recontratable: sí.'],
    ['Not for rehire', 'No recontratable', 'Eligible for rehire: no.', 'Recontratable: no.']])];
  lib.ev_str = [G('Strengths', 'Fortalezas', [
    ['Reliable', 'Confiable', 'Reliable and punctual; can be counted on.', 'Confiable y puntual; se puede contar con esta persona.'],
    ['Quality', 'Calidad', 'Does careful, quality work.', 'Hace un trabajo cuidadoso y de calidad.'],
    ['Teamwork', 'Trabajo en equipo', 'Works well with the team and helps coworkers.', 'Trabaja bien con el equipo y ayuda a sus compañeros.'],
    ['Customers', 'Clientes', 'Treats customers with respect and builds good relationships.', 'Trata con respeto a los clientes y construye buenas relaciones.'],
    ['Product knowledge', 'Producto', 'Knows the products and explains them clearly.', 'Conoce los productos y los explica con claridad.'],
    ['Results', 'Resultados', 'Meets or exceeds the goals of the position.', 'Cumple o supera las metas del puesto.'],
    ['Initiative', 'Iniciativa', 'Takes initiative and does not wait to be told.', 'Toma la iniciativa y no espera a que le digan.'],
    ['Learns fast', 'Aprende rápido', 'Learns quickly and applies feedback.', 'Aprende rápido y aplica la retroalimentación.']])];
  lib.ev_imp = [G('Areas to improve', 'Áreas de mejora', [
    ['Attendance', 'Asistencia', 'Attendance and punctuality need to improve.', 'La asistencia y la puntualidad deben mejorar.'],
    ['Product knowledge', 'Producto', 'Needs to strengthen product knowledge.', 'Necesita reforzar el conocimiento del producto.'],
    ['Closing sales', 'Cierre de ventas', 'Needs to improve closing skills and follow-up with customers.', 'Necesita mejorar el cierre de ventas y el seguimiento a clientes.'],
    ['Attachments', 'Complementos', 'Needs to offer protection plans and add-ons more consistently.', 'Necesita ofrecer con más constancia garantías y complementos.'],
    ['Paperwork', 'Documentación', 'Paperwork and data entry need more accuracy.', 'La documentación y la captura de datos necesitan más precisión.'],
    ['Communication', 'Comunicación', 'Communication with the team and managers can improve.', 'La comunicación con el equipo y los gerentes puede mejorar.'],
    ['Procedures', 'Procedimientos', 'Needs to follow procedures and policies more consistently.', 'Necesita seguir los procedimientos y políticas con más constancia.'],
    ['Goal', 'Meta', 'Is below the monthly goal and needs a plan to reach it.', 'Está por debajo de la meta mensual y necesita un plan para alcanzarla.']]),
    G('What is being done', 'Qué se está haciendo', [
    ['Coaching', 'Acompañamiento', 'Weekly coaching with the manager.', 'Acompañamiento semanal con el gerente.'],
    ['Training', 'Capacitación', 'Training assigned in the workspace.', 'Capacitación asignada en el workspace.'],
    ['Shadowing', 'Acompañar a un compañero', 'Shadowing a high-performing coworker.', 'Acompañará a un compañero de alto desempeño.'],
    ['Follow-up', 'Seguimiento', 'Follow-up review in 30 days.', 'Revisión de seguimiento en 30 días.']])];
  lib.ev_com = [G('Priorities for the next period', 'Prioridades del siguiente periodo', [
    ['Goal', 'Meta', 'Reach the monthly goal.', 'Cumplir la meta mensual.'],
    ['Attendance', 'Asistencia', 'Improve attendance and punctuality.', 'Mejorar asistencia y puntualidad.'],
    ['Training', 'Capacitación', 'Complete the assigned training.', 'Completar la capacitación asignada.'],
    ['Customer follow-up', 'Seguimiento a clientes', 'Follow up with customers consistently.', 'Dar seguimiento constante a los clientes.'],
    ['Support team', 'Apoyar al equipo', 'Support teammates and share what works.', 'Apoyar a los compañeros y compartir lo que funciona.'],
    ['Procedures', 'Procedimientos', 'Follow procedures and policies consistently.', 'Seguir procedimientos y políticas con constancia.'],
    ['Meets expectations', 'Cumple', 'Overall performance meets expectations.', 'En general, el desempeño cumple lo esperado.'],
    ['Exceeds', 'Supera', 'Overall performance exceeds expectations.', 'En general, el desempeño supera lo esperado.'],
    ['Below', 'Por debajo', 'Overall performance is below expectations.', 'En general, el desempeño está por debajo de lo esperado.']])];
  function css() {
    if (document.getElementById('dhs-css')) return;
    var s = document.createElement('style'); s.id = 'dhs-css';
    s.textContent = '.dhs{display:flex;gap:10px;flex-wrap:wrap;align-items:flex-start;margin-top:6px}' +
      '.dhs-p{flex:1 1 200px;max-width:270px;max-height:360px;overflow:auto;-webkit-overflow-scrolling:touch;border:1px solid #dfe5ee;border-radius:10px;padding:8px;background:#f7f9fc}' +
      '.dhs-p h4{font:700 12px "Segoe UI",Arial,sans-serif;color:#1B3A6B;margin:8px 0 5px}.dhs-p h4:first-child{margin-top:2px}' +
      '.dhs-c{display:block;width:100%;text-align:left;margin:0 0 5px;padding:8px 10px;min-height:40px;border:1px solid #c5ccd8;border-radius:8px;background:#fff;color:#1B3A6B;font:600 13px "Segoe UI",Arial,sans-serif;cursor:pointer}' +
      '.dhs-c.on{background:#1B3A6B;color:#fff;border-color:#1B3A6B}' +
      '.dhs-t{flex:2 1 280px;min-width:0}.dhs-t textarea{width:100%}' +
      '@media print{.dhs-p{display:none!important}}';
    document.head.appendChild(s);
  }
  function mount(ta, setName, opts) {
    if (!ta || !lib[setName]) return;
    css();
    var old = ta.parentNode && ta.parentNode.classList && ta.parentNode.classList.contains('dhs-t') ? ta.parentNode.parentNode : null;
    if (old) { var pn = old.parentNode; pn.insertBefore(ta, old); old.remove(); }
    var wrap = document.createElement('div'); wrap.className = 'dhs'; wrap.setAttribute('data-no-i18n', '');
    var panel = document.createElement('div'); panel.className = 'dhs-p';
    var right = document.createElement('div'); right.className = 'dhs-t';
    ta.parentNode.insertBefore(wrap, ta); wrap.appendChild(panel); wrap.appendChild(right); right.appendChild(ta);
    var chips = [];
    lib[setName].forEach(function (g) {
      var h = document.createElement('h4'); h.textContent = T(g.h[0], g.h[1]); panel.appendChild(h);
      g.items.forEach(function (it) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'dhs-c'; b.textContent = T(it[0], it[1]);
        b._it = it; chips.push(b); panel.appendChild(b);
        b.addEventListener('click', function () { toggle(it); });
      });
    });
    var lineOf = function (txt) { return '• ' + txt; };
    var has = function (it) { var v = ta.value; return v.indexOf(lineOf(it[2])) >= 0 || v.indexOf(lineOf(it[3])) >= 0; };
    function refresh() { chips.forEach(function (c) { var on = has(c._it); c.classList.toggle('on', on); c.setAttribute('aria-pressed', on ? 'true' : 'false'); }); }
    function fire() { ta.dispatchEvent(new Event('input', { bubbles: true })); refresh(); }
    function toggle(it) {
      var v = ta.value, en = lineOf(it[2]), es = lineOf(it[3]);
      if (has(it)) {
        [en, es].forEach(function (ln) { v = v.replace(ln + '\n', '').replace(ln, ''); });
        ta.value = v.replace(/\n{3,}/g, '\n\n');
      } else {
        var ln = lineOf(T(it[2], it[3]));
        if (v && !/\n$/.test(v)) v += '\n';
        ta.value = v + ln + '\n';
        ta.scrollTop = ta.scrollHeight;
      }
      fire();
    }
    ta.addEventListener('input', refresh);
    refresh();
  }
  window.DH.snips = { mount: mount, lib: lib };
})();
