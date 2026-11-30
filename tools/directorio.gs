/**
 * Mi semana FSY — directorio (teléfonos de consejeros, coordinadores y consejero auxiliar por grupo).
 * Va en el MISMO proyecto de Apps Script, como archivo aparte ("directorio").
 * Lo llaman doGet/doPost de sincronizacion.gs cuando la petición trae "accion".
 *
 * Filas en la pestaña "datos" (valor en texto plano):
 *   dir/tel/<N>/h, dir/tel/<N>/m   → teléfono del consejero / la consejera de la compañía N
 *   dir/g/<G>/coord                → coordinadores del grupo G (1 = compañías 1–6, 2 = 7–12, …)
 *   dir/g/<G>/auxnom, dir/g/<G>/auxtel → consejero auxiliar del grupo G
 *   dir/lock                       → "1" si el administrador fijó el directorio (nadie puede editar)
 * La contraseña de administrador está en la pestaña "config", celda B1 (A1 dice "clave_admin").
 */

function config_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName("config");
  if (!sh) { sh = ss.insertSheet("config"); sh.getRange("A1").setValue("clave_admin"); sh.getRange("B1").setNumberFormat("@"); }
  return sh;
}
const claveAdmin_ = () => String(config_().getRange("B1").getValue() || "");
const claveValida_ = k => !!k && (k === CLAVE || (CLAVE_GENERAL && k === CLAVE_GENERAL));

function dirFilas_() {
  return filas_(hoja_()).filter(r => String(r[0]).indexOf("dir/") === 0);
}
function dirBloqueado_() {
  const r = dirFilas_().find(r => String(r[0]) === "dir/lock");
  return !!r && String(r[1]) === "1";
}
function dirGuardar_(key, val, quien) {
  const sh = hoja_(), data = filas_(sh), fila = [key, String(val), String(Date.now()), String(quien || "")];
  const i = data.findIndex(r => String(r[0]) === key);
  if (i < 0) sh.appendRow(fila); else sh.getRange(i + 1, 1, 1, 4).setValues([fila]);
}

/* GET ?accion=dir&k=… → {lock, rows:{key:valor}} */
function dirGet_(e) {
  if (!claveValida_(e.parameter.k)) return json_({ error: "clave" });
  const rows = {};
  dirFilas_().forEach(r => { rows[String(r[0])] = String(r[1]); });
  return json_({ lock: rows["dir/lock"] === "1", rows: rows });
}

/* POST {accion:"dir", k, rows:[{key,value}]}       → guarda (si no está fijado)
   POST {accion:"admin", pwd, lock?:true|false}     → verifica la contraseña y, si viene "lock", fija o libera
   POST {accion:"setadmin", k:CLAVE, pwd}           → guarda la contraseña de administrador en "config" */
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
      if (typeof b.lock === "boolean") dirGuardar_("dir/lock", b.lock ? "1" : "0", "admin");
      return json_({ ok: true, lock: typeof b.lock === "boolean" ? b.lock : dirBloqueado_() });
    }
    if (b.accion === "dir") {
      if (!claveValida_(b.k)) return json_({ error: "clave" });
      if (dirBloqueado_()) return json_({ error: "bloqueado" });
      (b.rows || []).forEach(r => {
        const key = String(r.key || "");
        if (!/^dir\/(tel\/\d{1,2}\/[hm]|g\/[1-6]\/(coord|auxnom|auxtel))$/.test(key)) return;
        dirGuardar_(key, String(r.value || "").slice(0, 120), b.by);
      });
      return json_({ ok: true });
    }
    return json_({ error: "accion" });
  } finally { lock.releaseLock(); }
}
