/**
 * Mi semana FSY — base de datos compartida en Google Sheets.
 *
 * Instalación (una sola vez, unos 5 minutos):
 *  1. Crea una hoja de cálculo en Google Sheets (por ejemplo "FSY datos").
 *  2. Menú Extensiones → Apps Script. Borra lo que haya y pega este archivo completo.
 *  3. Cambia CLAVE por una palabra secreta tuya (sin espacios) y CLAVE_GENERAL por OTRA distinta.
 *     CLAVE: acceso completo (tu versión). CLAVE_GENERAL: la que va en el enlace de la versión general;
 *     solo puede leer y escribir datos de compañías ("c<N>/"), nunca los de tu versión personal.
 *     Guarda (Ctrl+S).
 *  4. Implementar → Nueva implementación → tipo "Aplicación web".
 *       Ejecutar como: Yo.   Quién tiene acceso: Cualquier usuario.
 *     Autoriza los permisos que pide Google (es tu propia hoja).
 *  5. Copia la URL que termina en /exec y pégala en la app (botón "Sincronizar") junto con la CLAVE y la CLAVE_GENERAL.
 *
 * Archivos del mismo proyecto: sincronizacion.gs (este), directorio.gs y acceso.gs (contraseñas de SPS Oeste).
 *
 * Si cambias este código, usa Implementar → Gestionar implementaciones → Editar → Versión nueva,
 * para que la URL siga siendo la misma.
 *
 * Cada fila de la pestaña "datos" es un dato: clave | valor (JSON) | actualizado (ms) | quién.
 * Gana el cambio más reciente de cada clave.
 */
const CLAVE = "cambia-esta-clave";
const CLAVE_GENERAL = "cambia-esta-otra-clave";

/* Qué puede ver cada clave: todo (CLAVE) o solo la compañía c (CLAVE_GENERAL). */
function acceso_(k, c) {
  if (k && k === CLAVE) return { todo: true };
  if (k && CLAVE_GENERAL && k === CLAVE_GENERAL && k !== CLAVE && /^\d{1,2}$/.test(String(c))) return { pre: "c" + Number(c) + "/" };
  return null;
}
function permite_(a, key) { return a.todo || key.indexOf(a.pre) === 0; }

function hoja_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName("datos");
  if (!sh) {
    sh = ss.insertSheet("datos");
    sh.getRange("A:D").setNumberFormat("@"); // todo como texto, para que Sheets no convierta valores
  }
  return sh;
}

function filas_(sh) {
  const n = sh.getLastRow();
  return n ? sh.getRange(1, 1, n, 4).getValues() : [];
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  if (e.parameter.accion === "dir") return dirGet_(e); // directorio.gs
  const a = acceso_(e.parameter.k, e.parameter.cia) // "cia": Google no deja usar "c" en la URL;
  if (!a) return json_({ error: "clave" });
  let rows = filas_(hoja_()).filter(r => permite_(a, String(r[0]))).map(r => ({ key: String(r[0]), value: String(r[1]), updated: Number(r[2]), by: String(r[3]) }));
  if (a.todo) return json_({ rows: rows });
  /* SPS Oeste (acceso.gs): las notas de la compañía solo con contraseña válida, y si están ocultas, solo para ella y el superusuario. */
  const ctx = accContexto_(e.parameter.p);
  if (!ctx) return json_({ error: "sesion" });
  const cia = Number(e.parameter.cia), leer = accPuedeLeer_(ctx.r, cia, ctx.m);
  rows = rows.filter(r => !accEsFilaOeste_(r.key) || leer);
  return json_({ rows: rows, priv: ctx.m["priv/" + ACC_SES + "/c" + cia] === "1", leer: leer });
}

function doPost(e) {
  let b;
  try { b = JSON.parse(e.postData.contents); } catch (err) { return json_({ error: "json" }); }
  if (String(b.accion || "").indexOf("acc-") === 0) return accPost_(b); // acceso.gs
  if (b.accion) return dirPost_(b); // directorio.gs
  const a = acceso_(b.k, b.c);
  if (!a) return json_({ error: "clave" });
  const ctx = a.todo ? null : accContexto_(b.p); // SPS Oeste: escribir notas de compañía requiere la contraseña de esa compañía
  if (!a.todo && !ctx) return json_({ error: "sesion" });
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = hoja_();
    const data = filas_(sh);
    const idx = {};
    data.forEach((r, i) => { idx[String(r[0])] = i; });
    (b.rows || []).forEach(r => {
      const key = String(r.key || ""), val = String(r.value), up = Number(r.updated) || 0, by = String(r.by || "");
      if (!key || val.length > 45000 || !permite_(a, key)) return;
      if (ctx && accEsFilaOeste_(key) && !accPuedeEscribir_(ctx.r, accCiaDeFila_(key))) return;
      const fila = [key, val, String(up), by];
      const i = idx[key];
      if (i === undefined) {
        sh.appendRow(fila);
        idx[key] = data.length;
        data.push(fila);
      } else if (Number(data[i][2]) < up) {
        sh.getRange(i + 1, 1, 1, 4).setValues([fila]);
        data[i] = fila;
      }
    });
    return json_({ ok: true });
  } finally {
    lock.releaseLock();
  }
}
