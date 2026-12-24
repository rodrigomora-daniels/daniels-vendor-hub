# My Workspace — Control de cambios

Repo: rodrigomora-daniels/daniels-vendor-hub (main, GitHub Pages) · Supabase: ecfxeebhtgkbsdeuiueb
App: https://rodrigomora-daniels.github.io/daniels-vendor-hub/index.html
Punto de restauración: commit `9838fca` (último cambio funcional del 16 nov; el tag no se pudo subir a GitHub desde este entorno).

## 2026-12-24 — Price Changes: cambio individual (sw v434)
- Nuevo botón "+ Un solo cambio de precio" (compradores): SKU, descripción opcional, precio viejo, precio nuevo, fecha y tiendas (una, varias o todas). Usa el mismo flujo y la misma lista que la carga masiva (mismos checks por tienda y push diario). Sin cambios en base de datos.

## 2026-12-23 (tarde) — Price Changes / Cambios de precio (sw v433)
- Nuevo módulo `precios.html` (menú: Price Changes). Los compradores cargan listas de cambios de precio (Excel .xlsx, CSV o pegado desde Excel: SKU, descripción, precio viejo, precio nuevo, tiendas opcional), eligen fecha de aplicación y tiendas (una, varias o todas).
- Gerentes de tienda y supervisores (los mismos de la Agenda; Guadalupe incluida) solo marcan el check de cada artículo (o "marcar todo") de SU tienda; no pueden modificar nada más. Rodrigo puede marcar cualquier tienda. Vistas Día / Semana / Mes; arriba, pendientes por tienda; lo atrasado de fechas anteriores aparece aparte.
- Push: al cargar una lista a los gerentes de las tiendas afectadas; todos los días 8:35 am PT (cron `precios-recordatorio`) a los gerentes con pendientes vencidos hasta que los marquen; al comprador cuando una tienda termina su lista.
- DB: `precios_compradores`, `precios_lotes`, `precios_items`, `precios_hecho`, `precios_log`; RPCs `precios_mi_acceso/ver/cargar/marcar/marcar_lote/cancelar/compradores`. Compradores iniciales: Angel Delgado, Jose Padron, Rosie Aguilar, Misael Estrada (+ Rodrigo); Rodrigo los administra desde el botón Buyers.

## 2026-12-23 (tarde) — Resources: editores por categoría (sw v432)
- Nueva tabla `recursos_editores`: Angel Delgado puede subir, reemplazar y editar recursos solo de la categoría Sales Resources (Appliance Chart, etc.). No ve el botón de SAL ni puede tocar otras categorías.

## 2026-12-23 (tarde) — Renglones rápidos en los formularios de My Evaluation (sw v431)
- Nuevo `dh-snips.js`: panel de botones a la izquierda del cuadro de texto; cada botón agrega su renglón completo (bilingüe, según el idioma) y al volver a tocarlo lo quita. El texto sigue editable.
- Aplicado a: Quick Appraisal (fortalezas / áreas a mejorar, reemplaza los chips de áreas), Employee files (aviso, compromiso, nota, baja) y la evaluación del supervisor (fortalezas, áreas de mejora y qué se hace, prioridades y comentarios).

## 2026-12-23 — My Evaluation: texto estándar prellenado + botón de imprimir (sw v430)
- Employee files (compromiso, aviso verbal/escrito/último aviso, nota, baja): título y texto estándar prellenados, editables; cambiar el nivel del aviso actualiza el texto si no se ha editado. No se puede guardar sin completar el texto estándar.
- Evaluación del supervisor: Fortalezas, Áreas de mejora y Comentarios generales vienen prellenados (bilingüe); la terminación exige explicación distinta del texto estándar.
- Quick Appraisal: una valoración "mala" ya no se guarda con el texto estándar sin detalles.
- Botón Imprimir/Print: Quick Appraisal, cada entrada del expediente, expediente completo de la persona, compromisos del empleado y revisión de la evaluación. Nuevo `dh-print.js` (formato limpio con firmas y pie confidencial).

## Línea de tiempo

| Fecha | Cambio | Commits |
|---|---|---|
| 11 nov | Evaluación v1: escalas cerradas 1-5, KPIs y pesos por rol, pares, feedback hacia arriba, jerarquía por roster, elegibilidad del periodo | db72087, e16253c, f3dd276 |
| 12 nov | Dashboard de evaluación en cockpit, Team Dashboard, KPIs de equipo, autoevaluación en el score, multi-jefe, Lead Source conectado a Supabase, PWA instalable | 5828734, c975bf4, 272e5cd, d05f5ba, f964697, b3ed5a5 |
| 13 nov | Seguridad Fase 1–3: sesiones con token (12 h, hash), 35 funciones con `p_token`, lecturas por RPC, carpeta `next/` | 71aba60 |
| 16 nov | Organigrama: Board, líneas directas/indirectas (punteadas), pisos, contador, zoom, Rebecca/Rey/Dennis, branding | 319a7ff … 1848560 |
| 16 nov | KPI por puesto con candados; herramientas de tienda solo para su gente; Certifications para todos | 27c1e6c |
| 16 nov | Registros de evaluación con acceso verificado por el servidor | 8dbbf11 |
| 16 nov | Renombrado "My Workspace"; códigos de invitación personales (40) con registro en un paso | 33b76c6 |
| 16 nov | Puntos de certificación como componente del score (6 meses, solo roles que las requieren) | 8358c76 |
| 16 nov | Fase 4 preparación: `next/` reconstruido con las páginas de hoy, sin llamadas directas a tablas | cd09175 |
| 16 nov | Popup de bienvenida bilingüe (primera visita, clave `dh_welcome_v1`) | d5088f4 … 9838fca |
| 16 nov | Fase 4 cutover: páginas raíz = versión con token; respaldo en `backup_pre_phase4/`; sw cache v2 | 3ebff90 |
| 16 nov | Fase 4 cierre en base de datos + SQL con rollback | 9426b5f |
| 16 nov (noche) | Motor de formatos en base de datos (sin tocar la página de evaluación en uso): 10 formatos v1 (ventas, gerencia, almacén, general + contabilidad, crédito, cobranza, cajeros, compras, marketing con núcleo común de 7 + 2 por área, benchmark), versionado/historial/revertir, núcleo editable solo por Rodrigo/Rey, preguntas propias de managers ≤30% y ≤6, pesos recalculados a 100%, bloqueo si ya hay evaluaciones completadas (RRHH puede forzar), bitácora. Editor de jerarquía/roster (quién evalúa a quién, pesos, alta/baja, anti-ciclos) para Rodrigo/Rey. Nueva página `editor.html` (sin enlace desde el sitio). Pendiente: conectar la página de evaluación a los formatos de la base con bandera y respaldo. | (este commit) |
| 16 nov (noche) | Página de evaluación conectada a los formatos de la base (`USE_DB_FORMS`, con respaldo automático al formato anterior si falla). El servidor (`evaluacion_guardar`) valida que estén todas las respuestas y recalcula la calificación de conducta y final con los pesos del formato; guarda `form_version_id`/`form_slice_id` en cada evaluación. Probado con rollback: 7 preguntas ventas = 75 con todo 4, calificación manipulada por el cliente se sobrescribe, evaluación incompleta se rechaza, ruta anterior intacta. | (este commit) |
| 17 nov | Héctor (Misael Estrada) pasa de director a manager; Rodrigo queda como General Manager / COO (rol manager). Ya no hay rol «director» en la configuración del cockpit. Metas vacías de los KPIs por rol rellenadas (propuesta editable): ventas vs meta 100%, gerentes en meta 100%, attachment 10%, certificación 100%, meses en meta 9, vendedores en cuota 75%. Staff muestra aviso de que sus KPIs vienen del perfil del puesto. | (este commit) |
| 17 nov | Módulo Recursos: tabla `recursos` en la base (links al SharePoint «Daniels Knowledge Base», los documentos se quedan en SharePoint), visibilidad por rol, página `recursos.html` con búsqueda por idioma, tarjeta en el inicio, alta/edición/ocultar solo para Rodrigo y Rey (solo links mydaniels.sharepoint.com, auditado). Sembrados 9 PDFs (OSHA, manuales de ventas y cajeras, guías de crédito, manual de aprobadores solo gerentes/staff). Pendiente: resto de la librería y otras bibliotecas del Operations Hub. | (este commit) |
| 17 nov | Archivos propios del workspace (Fase 1 del HUB): bucket privado `workspace-files` en Supabase Storage (sin acceso directo; URLs firmadas de 1 h vía edge function `workspace-files`, que valida el token de sesión en la base), tablas `archivos`, `promociones`, `empleado_permisos`; módulo **Promociones** (`promociones.html`: galería vigente/próximas/anteriores con secciones iguales a las del SharePoint de marketing (Current week Mailers, Spiders and Aldi Signs, Future WRAP Mailers, Spectrum Commercials, Insert & Billboard, Social Media Post & Current Running Product List, Holiday List, Campaign Calendar), vigencia, audiencia por rol, subida con compresión de fotos para marketing; Rodrigo/Rey asignan quién puede publicar); Recursos ahora acepta archivos subidos además de links a SharePoint; nuevas versiones del manual de aprobadores v3.1, guías rápidas X090 y guía de crédito ES v1.2 en Recursos. Pruebas de permisos en la base (vendedor no publica, rol y vigencia filtran, mime/ruta inválidos rechazados) pasaron; la subida real desde navegador queda por probar. | (este commit) |
| 17 nov | Módulo **Noticias** (`noticias.html`): publicaciones con texto plano, foto opcional, fijar arriba, fecha de publicación/vencimiento y audiencia por rol; solo publican Rodrigo, Rey y quien tenga el permiso `noticias` (panel para asignarlo en la misma página); edge function acepta imágenes de noticias. Tarjeta en el inicio. | (este commit) |
| 17 nov | Recursos: **subida masiva** de archivos (arrastrar varios PDF/imágenes, título e idioma deducidos del nombre, categoría y audiencia para todo el lote, reintento de los que fallen); Recursos acepta links de SharePoint, SharePoint personal, Google Docs/Sheets/Drive y el portal de storage de marketing (lista cerrada de dominios); sección «Manager Tools» (PTO Calendar, Marketing Storage Portal); corregido apellido «Luz Madril» en el roster. | (este commit) |

## Decisiones de producto de hoy (16 nov)
- Herramientas de tienda (Pre-Screener, How They Found Us): solo sales / store_management / senior_management, admins, Ted, Karen. Certifications, Evaluation y Org chart: todos.
- KPI por puesto: metas con límites, peso mín/máx, hasta 3 KPIs extra (≤25% combinado), siempre prorrateado a 100%; se guarda la plantilla usada en cada evaluación.
- Acceso a registros: Rodrigo, dueños (Ted, Karen, Rebecca, Dani) y Rey Quiroz ven todo; el evaluador ve los suyos; los demás sus propios resultados.
- Certificaciones suman al score (esquema 70 + 10/10/10, propuesta de Claude), vigencia 6 meses.
- Feedback a managers: anónimo, solo si el manager tiene ≥3 en su equipo; el manager ve solo un resumen del grupo con ≥3 respuestas (`feedback_resumen_mi`); detalle anónimo solo para Rodrigo, dueños y Héctor; avisos de anonimato en pantalla.
- Dennis Jover: supervisor IT, directo a Ted, línea punteada a Rodrigo (peso 0), fuera del ciclo.
- Códigos personales: 40 (6 son de gente fuera de ciclo). Excel de códigos solo para managers/evaluadores.
- Correos (en espera): uno de anuncio a todos (sin Excel) y uno de guía a managers (con Excel), en inglés; contacto Hector Estrada; fecha límite 18 dic; cadencia trimestral + check-ins mensuales (propuesta); complementa el coaching log de Infinity.

## Base de datos (Supabase)
Creado hoy: `kpi_perfiles`, `kpi_plantilla`, `cert_requeridas`, `codigos_invitacion.roster_id`, columnas extra en `evaluacion_metricas`; funciones `kpi_plantilla_para`, `metricas_guardar` (validada), `eval_registros`, `eval_ve_todo`, `cert_score_all`, `codigo_signup_info`, `registrar_empleado`, `feedback_managers_elegibles` (regla ≥3), `feedback_ve_detalle`, `admin_ver_feedback_anonimo`, `feedback_puede_detalle`, `feedback_resumen_mi`, y las RPC de Fase 4 (`evaluacion_guardar`, `evaluacion_ciclo_activo`, `cert_intento_iniciar/guardar/abandonar`, `admin_organigrama_*`, `admin_ciclos_listar`, `admin_ciclo_crear`, `admin_ciclo_set_activo`, `admin_lead_source_listar`, `admin_audit_listar`). Constraint `evaluacion_config_componente_check2` ampliado con 'certificaciones'. SQL en `security/04`, `05`, `06`.

Cierre Fase 4 (verificado como rol anon): 0 filas en empleados y evaluaciones; `verificar_login` y funciones por id denegadas; login, registro, config pública y Lead Source siguen funcionando. Quedan abiertas solo: INSERT en `customer_source_log` y `prescreen_widget_log`, y las funciones públicas `evaluacion_config_get`, `evaluacion_no_elegibles_get`, `evaluacion_metricas_pct`, `organigrama_publico`, `codigo_reset_info`, `codigo_signup_info`, `registrar_empleado`, `iniciar_sesion`.

## Incidente post-cutover (16 nov, 17:28)
- Síntoma: el módulo de Evaluación decía "no hay ciclo activo" aunque el ciclo "Year-End 2026" sí está activo.
- Causa: 9 funciones nuevas de lectura estaban marcadas STABLE y la API rechaza POST sobre ellas (error 405): `evaluacion_ciclo_activo`, `feedback_puede_detalle`, `admin_ciclos_listar`, `admin_organigrama_listar`, `admin_lead_source_listar`, `admin_audit_listar`, y de forma preventiva `eval_registros`, `feedback_resumen_mi`, `kpi_plantilla_para`. Mi prueba con backend simulado no lo detectó.
- Arreglo: las 9 pasaron a VOLATILE (`alter function ... volatile`). Ninguna función con token queda STABLE. Regla: toda RPC nueva llamada por POST debe ser VOLATILE.
- Los registros de la API no muestran ningún otro error 4xx desde las 22:00 UTC.

## Limpieza previa al lanzamiento (16 nov, 17:40)
- A pedido de Rodrigo se borraron todas las evaluaciones de prueba: 4 evaluaciones (autoevaluaciones de Misael, Patricia Rivas y Brenda; evaluación de pares Rodrigo→Misael), 22 respuestas, 0 métricas y 2 feedbacks anónimos. Quedaron en cero; el ciclo "Year-End 2026" sigue activo (16 nov – 18 dic).
- Auditoría funcional previa al lanzamiento: ver incidente anterior; además se corrigió `codigo_signup_info` (pasó a VOLATILE, habría roto el registro con código) y `admin_organigrama_guardar` (convierte `nivel` a entero).
- Se agregó un código personal para Dennis Jover (total 41 códigos, ninguno usado) y el Excel se regeneró.

## Plantilla de ventas alineada al coaching log real (16 nov, 17:56)
- Fuente: "Progress Appraisal Report" de Jaime González (semana 1–7 nov, Brenda Vaccaro) y reporte semanal de ventas. Metas reales: ventas $70,000 por 4 semanas, servicios 10% (W2/W3 1.5%, Profit Boost 3.5%, Fabric Protection 5%), descuentos ≤1.8%, ticket promedio $1,350.
- Plantilla `vendedor` ahora: Monthly sales 40% (30–55) · Attachment rate 25% (15–35) · Average ticket 15% (10–25, meta $1,350, piso $1,200 = propuesta) · Lead source logged 10% (5–15) · Discounts 10% (5–15, meta ≤1.8%, dirección "menor es mejor"). Close rate se retiró porque no está en el coaching report. Suma 100.
- Pendiente: `sales_sup` conserva su plantilla anterior; el coaching log muestra revisión semanal/quincenal, no se ha reflejado en la cadencia.

## Cómo revertir
- **Páginas:** copiar `backup_pre_phase4/*` a la raíz (incluye `Daniels_Manager_Cert.html`, huérfana) y volver a `sw.js` cache `dhc-v1`; o `git revert 3ebff90`. Ojo: las páginas viejas dependen de las políticas/funciones antiguas, hay que revertir también la base.
- **Base de datos:** SQL de rollback de políticas en `security/06_phase4_lockdown.sql`; funciones: `grant execute on function ... to anon` por firma. Revertir páginas y base juntas o ninguna.
- **Punto completo:** commit `9838fca`.

## Limitaciones conocidas
- Los puntajes calculados en el navegador (evaluaciones, exámenes) el servidor los acepta tal cual.
- Cambiar contraseña no revoca otras sesiones; no hay limpieza de sesiones vencidas; throttle de login puede bloquear 10 min a un tercero.
- `daniels-prescreen-widget.html` inserta directo en `prescreen_widget_log` por diseño.
- La resolución de sobrecargas por nombre en PostgREST solo se probó con backend simulado y la prueba de Rodrigo; no hay prueba automatizada contra el sitio vivo (el entorno bloquea esa conexión).

## Pendientes
1. Actualizar los dos correos (resumen para managers, anonimato) y poner el link; enviar (esperando OK de Rodrigo).
2. Confirmar Héctor = Misael Estrada (admin_secundario).
3. Ted, Karen y Rey sin cuenta aún (acceso total se enlaza por nombre al registrarse; cockpit requiere es_admin).
4. Metas de ventas ($70k, 10% attachment) pendientes del coaching log de Infinity.
5. Rosario Rubi (part-time Cerritos) no está en el roster.
6. Certificados aún dicen "My Daniels Workspace".
7. Pesos nuevos y esquema de puntos de certificación: propuestas de Claude, sin ratificar.

## 2026-11-16 (tarde) — Appraisal traits integrated into the evaluation module
- Staff/warehouse behavior set is now 9 anchored 1–5 bilingual dimensions, ordered like the company's existing Performance Appraisal: Knowledge of work, Quantity, Quality, Ability to learn, Initiative, Cooperation, Judgment & common sense, Attendance/compliance, Service. New: conocimiento, volumen, aprendizaje, juicio (Supervisory Ability maps to existing `talento`).
- KPIs optional for profiles with no data source: `kpi_perfiles.kpi_opcional` = true for all except vendedor, sales_sup, store_mgr. `kpi_plantilla_para` returns `kpi_opcional`; UI shows "No KPI data yet: skip KPIs"; score_final falls back to conduct only; no metricas_guardar when skipped.
- Confidential "Recommendation & Comments" step (supervisor evaluations only): none/raise/promotion/transfer/termination, proposed $, strengths, areas to improve, comments (termination requires a written explanation). Columns on `evaluaciones`: reco_tipo, reco_aumento, fortalezas, debilidades, comentarios. `evaluacion_guardar` stores them only for tipo supervisor; `eval_registros` returns them only to the evaluator and eval_ve_todo users, never to the evaluee.
- Tested in rolled-back DB test: admin sees recommendation, evaluee does not.
- Rollback: restore previous Daniels_Evaluacion_Ventas.html from git (commit before this one); DB columns are additive and harmless.
- Pending: score-distribution view per evaluator (anti-leniency), Rey visibility decisions.

## 2026-11-16 (noche) — Bilingual pass + evaluator distribution
- Bilingual EN/ES (inline "EN / ES" style): index (login, signup, reset, password change, dashboard, badges, cert cards, history, all runtime errors/banners), Lead Source form (labels only; stored `data-source` values unchanged so reports keep working), Tier 1/2 exam intro screens. Exams and evaluation module were already bilingual.
- Left English-only by decision: Org Chart (user request), Admin Cockpit (admin tool), certificate text.
- New `admin_eval_distribucion` RPC (token + id overloads; id overload not executable by anon; returns [] for non-leadership) and cockpit section "Rating Distribution by Evaluator": n, average, min–max, spread, % ≥90, % raise/promotion, flag "Review leniency" (avg ≥ 88 or spread < 5 with 3+ evals).
- Verified: exam size is 28 per attempt (static "38" in HTML is overwritten at render).

- Welcome popup now shows on EVERY visit during the registration period (`ALWAYS_SHOW=true` in index.html). Set to false to return to first-visit-only.

## 2026-11-16 (19:40) — Fix: non-super admins were logged out of the cockpit
- Symptom: Héctor (Misael Estrada, `Misa`, admin_secundario) could not stay in the cockpit. Same would have hit the 4 store-management viewers (Jaime, Lourdes, Juan López, Marco).
- Cause: cockpit loads the activity log with `admin_audit_listar`, which raised a 401 for anyone who is not Super Admin. `dh-session.js` treats any 401 as an expired session, clears the token and redirects to `index.html?expired=1`.
- Fix (live in DB): `admin_audit_listar` now returns zero rows for non-super (no error). Cockpit also hides the activity-log section for non-super admins.
- Verified in rolled-back test as `Misa`: every cockpit load call and every admin action (reset password, reclassify store/department, extra attempts, cert reset, roster cycle, generate codes) succeed; super-only actions (create/activate cycle, org chart edit) still answer with a normal "Only a Super Admin can change this." message, which does not log anyone out.
- Rule: authorization failures must never use 401/"Not authorized"; reserve them for invalid sessions.
- Role-matrix test (rolled back): every page-load RPC called with sessions of super_admin, admin_secundario, manager_visor, non-admin manager and vendedor. Result: no authorization 401 for any admin level; non-admins only get 401 on `admin_*` list calls, which they never make (cockpit rejects non-admin logins before loading). Run this matrix before every future release.

## 2026-11-16 (20:00) — Access for newly registering managers, supervisors, owners and Rey
- Missing codes: Ted, Karen and Rebecca Rosenberg had no invitation code (only Rey did). Created 3 personal codes. Dani Rosenberg is not in the roster (no code); add if he should register.
- Registration links the person to the roster by name (`trg_roster_link`) and managers/directors get role manager, so team dashboard, evaluations to give, team KPIs, leadership summary and records appear automatically.
- NEW: when Ted, Karen, Rebecca, Dani (if added) or Rey Quiroz register, the trigger gives them `es_admin` + `manager_visor` (view-only cockpit) so they can reach the results dashboard. `evaluacion_progreso` now also answers `eval_ve_todo` people (they see all locations); cockpit shows the results section to view-only accounts only if the server allows it.
- Simulated registration (rolled back) for Ted, Karen, Rebecca, Rey, Marcela Oyarce, Polo Torres, Luz Madril, Angel Delgado, Jose Reynoso: all link correctly; managers get team access; owners/Rey get cockpit + all records + results; store-level managers do not get results dashboard; vendedor gets neither.
- Hardening pending: `admin_generar_codigo`, `admin_otorgar_intentos_extra`, `admin_reset_certificacion`, `admin_eliminar_empleado` do not check the admin level on the server (the view-only limit is only in the cockpit UI). Applies to the 4 store-management viewers today and to owners/Rey after they register.

## 2026-11-16 (20:20) — HR manager level for Rey Quiroz + server-side write guards
- Rey Quiroz (HR manager): on sign-up gets `admin_secundario` (like Misael) plus org rights: edit/remove org chart rows, roster (who is in the cycle, listing), rename employees (new `admin_empleado_renombrar`), reclassify departments, anonymous leadership feedback (aggregated), full results dashboard and records. Evaluation setup (weights, KPI templates, create/activate cycles, change roles, audit log) stays Super Admin only.
- Owners (Ted, Karen, Rebecca, Dani) remain view-only (`manager_visor`) with all records and results.
- Helpers: `_es_rrhh`, `_puede_org` (super or Rey), `_es_admin_escritura` (super or secundario). Applied to organigrama guardar/quitar, roster list/set cycle, department change, rename; and now ENFORCED SERVER-SIDE on generate codes, extra attempts, cert reset, delete employee (view-only accounts are denied even via direct API calls). Closes the pending hardening item.
- Rey's original code (DHC-1D988C) was in the manager Excel: marked used and replaced by a new one so a manager cannot register as Rey. Owners' codes were never in the Excel.
- Role test (rolled back): Rey can do all of the above except create cycles; Ted/Jaime (view-only) denied on every write; Misael can generate codes/reset certs but not edit org/roster/names.
- Known limit: the Org Chart table (`organigrama`) is what Rey edits; WHO EVALUATES WHOM lives in `roster_jefes` and still has no screen. Changing evaluators needs either Claude or a new roster editor.
