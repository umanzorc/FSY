/**
 * Mi semana FSY — calendarios de Google por compañía (para Android / Google Calendar).
 *
 * Va en el MISMO proyecto de Apps Script que sincronizacion.gs, como un archivo aparte.
 * Instalación (una sola vez):
 *  1. En el editor de Apps Script: "+" junto a Archivos → Secuencia de comandos → nómbralo "calendarios"
 *     y pega este archivo completo. Guarda (Ctrl+S).
 *  2. "+" junto a Servicios → "Google Calendar API" → Agregar (sirve para hacer públicos los calendarios).
 *  3. Arriba, elige la función "instalarCalendarios" y toca Ejecutar. Autoriza los permisos.
 *  Listo: crea un calendario por compañía (empieza por la 36), y si se le acaba el tiempo sigue solo
 *  cada minuto hasta terminar. Después revisa cada hora si el horario cambió y actualiza los eventos.
 *  No hace falta volver a implementar la aplicación web.
 *
 * De dónde sale el horario: cal/horario.json en GitHub Pages (lo genera tools/generar-calendarios.js).
 * Cambiar el horario = editar la app, regenerar, hacer Push. En menos de una hora llega a los calendarios.
 */
const URL_HORARIO = "https://umanzorc.github.io/FSY/cal/horario.json";
const ZONA = "America/Tegucigalpa";
const ORDEN = [36].concat(Array.from({ length: 35 }, (_, i) => i + 1)); // la 36 primero

/* Ejecutar UNA vez a mano. */
function instalarCalendarios() {
  ScriptApp.getProjectTriggers().filter(t => /Calendarios$/.test(t.getHandlerFunction())).forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger("revisarCalendarios").timeBased().everyHours(1).create();
  PropertiesService.getScriptProperties().deleteProperty("cal_version");
  return actualizarCalendarios();
}

/* Cada hora: si el horario publicado cambió (o quedó trabajo pendiente), actualiza. */
function revisarCalendarios() {
  const p = PropertiesService.getScriptProperties();
  const h = leerHorario_();
  if (h.version !== p.getProperty("cal_version") || p.getProperty("cal_pend")) actualizarCalendarios(h);
}

/* Continúa el trabajo pendiente (lo programa el propio script). */
function continuarCalendarios() { actualizarCalendarios(); }

function actualizarCalendarios(h) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return "ocupado";
  const t0 = Date.now();
  try {
    h = h || leerHorario_();
    const p = PropertiesService.getScriptProperties();
    let pend = JSON.parse(p.getProperty("cal_pend") || "null");
    if (!pend || pend.version !== h.version) pend = { version: h.version, cias: ORDEN.slice() };
    while (pend.cias.length) {
      const n = pend.cias[0];
      let terminado;
      try { terminado = sincronizarCia_(n, h, t0); }
      catch (e) { // p. ej. "demasiadas llamadas en poco tiempo": se reintenta solo en 1 minuto
        if (/Google Calendar API/.test(String(e))) throw e;
        p.setProperty("cal_pend", JSON.stringify(pend)); programarContinuacion_();
        return "reintento en 1 minuto (compañía " + n + "): " + e;
      }
      if (!terminado) { p.setProperty("cal_pend", JSON.stringify(pend)); programarContinuacion_(); return "sigue (compañía " + n + ")"; }
      pend.cias.shift();
      p.setProperty("cal_pend", JSON.stringify(pend));
    }
    p.deleteProperty("cal_pend");
    p.setProperty("cal_version", h.version);
    borrarContinuacion_();
    return "listo: versión " + h.version;
  } finally {
    lock.releaseLock();
  }
}

function leerHorario_() {
  return JSON.parse(UrlFetchApp.fetch(URL_HORARIO + "?t=" + Date.now(), { muteHttpExceptions: false }).getContentText());
}

const sinTiempo_ = t0 => Date.now() - t0 > 4.5 * 60 * 1000;

/* Crea (si hace falta) el calendario de la compañía n y deja sus eventos igual que en el horario.
   Devuelve false si se acabó el tiempo (se retoma después; no duplica nada). */
function sincronizarCia_(n, h, t0) {
  const p = PropertiesService.getScriptProperties();
  let id = p.getProperty("cal_" + n), cal = id ? CalendarApp.getCalendarById(id) : null;
  if (!cal) {
    cal = CalendarApp.createCalendar("FSY · Compañía " + n, { timeZone: ZONA, summary: "Horario de la compañía " + n + " · FSY Este 2026" });
    id = cal.getId();
    p.setProperty("cal_" + n, id);
    try { Calendar.Acl.insert({ role: "reader", scope: { type: "default" } }, id); } // público (solo lectura)
    catch (e) { throw new Error("Activa el servicio 'Google Calendar API' (Servicios → +) y vuelve a ejecutar. " + e); }
    guardarIdEnHoja_(n, id);
    Utilities.sleep(1000);
  }
  const evs = h.cias[String(n)] || [];
  const existentes = {};
  cal.getEvents(new Date(h.desde), new Date(h.hasta)).forEach(e => {
    const tag = e.getTag("fsy");
    if (tag) { if (existentes[tag]) e.deleteEvent(); else existentes[tag] = e; } // borra duplicados
  });
  for (const ev of evs) {
    if (sinTiempo_(t0)) return false;
    const ini = new Date(ev.ini), fin = new Date(ev.fin), e = existentes[ev.id];
    if (!e) {
      const nuevo = cal.createEvent(ev.titulo, ini, fin, { description: ev.desc, location: ev.lugar || "" });
      nuevo.setTag("fsy", ev.id);
      Utilities.sleep(250);
    } else {
      if (e.getTitle() !== ev.titulo) e.setTitle(ev.titulo);
      if (e.getStartTime().getTime() !== ini.getTime() || e.getEndTime().getTime() !== fin.getTime()) e.setTime(ini, fin);
      if (e.getDescription() !== ev.desc) e.setDescription(ev.desc);
      if ((e.getLocation() || "") !== (ev.lugar || "")) e.setLocation(ev.lugar || "");
      delete existentes[ev.id];
    }
  }
  for (const tag in existentes) { if (sinTiempo_(t0)) return false; existentes[tag].deleteEvent(); } // quitados del horario
  return true;
}

/* La app lee el ID del calendario desde la hoja (fila "c<N>/cal"), con la misma sincronización de siempre. */
function guardarIdEnHoja_(n, id) {
  const sh = hoja_(), data = filas_(sh), key = "c" + n + "/cal", fila = [key, JSON.stringify(id), String(Date.now()), "calendario"];
  const i = data.findIndex(r => String(r[0]) === key);
  if (i < 0) sh.appendRow(fila); else sh.getRange(i + 1, 1, 1, 4).setValues([fila]);
}

function programarContinuacion_() {
  borrarContinuacion_();
  ScriptApp.newTrigger("continuarCalendarios").timeBased().after(60 * 1000).create();
}
function borrarContinuacion_() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === "continuarCalendarios").forEach(t => ScriptApp.deleteTrigger(t));
}
