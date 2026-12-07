/**
 * Mi semana FSY — directorio (teléfonos de consejeros, coordinadores y consejero auxiliar por grupo), POR SESIÓN.
 * Va en el MISMO proyecto de Apps Script, como archivo aparte ("directorio").
 * Lo llaman doGet/doPost de sincronizacion.gs cuando la petición trae "accion".
 *
 * Cada sesión (parámetro "ses": este | centro | oeste) tiene su propio directorio y su propio "fijar".
 * Filas en la pestaña "datos" (valor en texto plano). P = "dir/" para SPS Este (las filas de siempre)
 * y "dir/<ses>/" para las demás (p. ej. "dir/centro/"):
 *   P + tel/<N>/h, P + tel/<N>/m      → teléfono del consejero / la consejera de la compañía N
 *   P + g/<G>/coord                    → coordinadores del grupo G
 *   P + g/<G>/auxnom, P + g/<G>/auxtel → consejero auxiliar del grupo G
 *   P + lock                           → "1" si el administrador fijó el directorio de esa sesión
 * La app siempre ve las claves como "dir/…" (sin la sesión); el script pone y quita el prefijo.
 * La contraseña de administrador está en la pestaña "config", celda B1 (A1 dice "clave_admin").
 */
const DIR_SESIONES_ = ["este", "centro", "oeste"];

function config_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName("config");
  if (!sh) { sh = ss.insertSheet("config"); sh.getRange("A1").setValue("clave_admin"); sh.getRange("B1").setNumberFormat("@"); }
  return sh;
}
const claveAdmin_ = () => String(config_().getRange("B1").getValue() || "");
const claveValida_ = k => !!k && (k === CLAVE || (CLAVE_GENERAL && k === CLAVE_GENERAL));

/* Prefijo de la sesión: "dir/" para Este (o sin sesión: apps viejas), "dir/<ses>/" para las demás. */
function dirPrefijo_(ses) {
  ses = String(ses || "este").toLowerCase();
  if (DIR_SESIONES_.indexOf(ses) < 0) ses = "este";
  return ses === "este" ? "dir/" : "dir/" + ses + "/";
}
/* Filas de una sesión, con la clave ya sin el prefijo de sesión ("dir/tel/5/h"). */
function dirFilas_(ses) {
  const P = dirPrefijo_(ses), otras = DIR_SESIONES_.filter(s => s !== "este").map(s => "dir/" + s + "/");
  const out = {};
  filas_(hoja_()).forEach(r => {
    const k = String(r[0]);
    if (k.indexOf(P) !== 0) return;
    if (P === "dir/" && otras.some(o => k.indexOf(o) === 0)) return; // Este no ve las filas de otras sesiones
    out["dir/" + k.slice(P.length)] = String(r[1]);
  });
  return out;
}
const dirBloqueado_ = ses => dirFilas_(ses)["dir/lock"] === "1";
function dirGuardar_(ses, key, val, quien) { // key relativa: "dir/…"
  const real = dirPrefijo_(ses) + key.slice(4);
  const sh = hoja_(), data = filas_(sh), fila = [real, String(val), String(Date.now()), String(quien || "")];
  const i = data.findIndex(r => String(r[0]) === real);
  if (i < 0) sh.appendRow(fila); else sh.getRange(i + 1, 1, 1, 4).setValues([fila]);
}

/* GET ?accion=dir&k=…&ses=… → {lock, rows:{"dir/…":valor}} */
function dirGet_(e) {
  if (!claveValida_(e.parameter.k)) return json_({ error: "clave" });
  const rows = dirFilas_(e.parameter.ses);
  return json_({ lock: rows["dir/lock"] === "1", rows: rows });
}

/* POST {accion:"dir", k, ses, rows:[{key,value}]}     → guarda (si esa sesión no está fijada)
   POST {accion:"admin", pwd, ses, lock?:true|false}   → verifica la contraseña y, si viene "lock", fija o libera esa sesión
   POST {accion:"setadmin", k:CLAVE, pwd}              → guarda la contraseña de administrador en "config" */
function dirPost_(b) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    if (b.accion === "setadmin") {
      if (b.k !== CLAVE || !b.pwd) return json_({ error: "clave" });
      config_().getRange("B1").setValue(String(b.pwd));
      return json_({ ok: true });
    }
    if (b.accion === "admin") {
      const real = claveAdmin_();
      if (!real || String(b.pwd || "") !== real) return json_({ error: "admin" });
      if (typeof b.lock === "boolean") dirGuardar_(b.ses, "dir/lock", b.lock ? "1" : "0", "admin");
      return json_({ ok: true, lock: typeof b.lock === "boolean" ? b.lock : dirBloqueado_(b.ses) });
    }
    if (b.accion === "dir") {
      if (!claveValida_(b.k)) return json_({ error: "clave" });
      if (dirBloqueado_(b.ses)) return json_({ error: "bloqueado" });
      (b.rows || []).forEach(r => {
        const key = String(r.key || "");
        if (!/^dir\/(tel\/\d{1,2}\/[hm]|g\/\d{1,2}\/(coord|auxnom|auxtel))$/.test(key)) return;
        dirGuardar_(b.ses, key, String(r.value || "").slice(0, 120), b.by);
      });
      return json_({ ok: true });
    }
    return json_({ error: "accion" });
  } finally { lock.releaseLock(); }
}
