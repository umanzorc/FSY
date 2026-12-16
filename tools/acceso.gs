/**
 * Mi semana FSY — acceso con contraseña de SPS Oeste (solo esa sesión)..
 * Va en el MISMO proyecto de Apps Script, como archivo aparte ("acceso").
 * Lo llaman doGet/doPost de sincronizacion.gs.
 *
 * Pestaña "acceso" de la hoja (clave | valor). NUNCA se sube al repositorio:
 *   pwd/super            superusuario (Carlos): ve todo, cambia de vista, ve y reinicia contraseñas
 *   pwd/oeste/lectura    lectura general (ambulantes, líderes y CA): ve notas y teléfonos
 *   pwd/oeste/c<N>       compañía N (1–36; 99 = pruebas): además escribe las notas de SU compañía
 *   pwd/oeste/c<70+G>    pareja de CA del grupo G (c71 = compañías 1–3 … c82 = 34–36, c83 = CA de ambulantes):
 *                        para ca.html; escribe las notas de SU grupo (filas c<70+G>/oeste/…) y ve las de las compañías.
 *                        (Números de 2 cifras para que sincronizacion.gs los acepte sin cambios.)
 *   uso/oeste/<clave>    uso de cada contraseña (super, lectura, c<N>): {"l": inicios de sesión, "d": {teléfono: [primera, última]}}
 *                        (ms). Los teléfonos son el id al azar que guarda la app (fsy-disp): sirve para contar personas, aproximado.
 *   tel/oeste/<id>       teléfono (8 dígitos) de cada persona del directorio (ids como en img/oeste/)
 *   priv/oeste/c<N>      "1" si la compañía N oculta sus notas (solo ella y el superusuario las ven)
 *   ident/oeste/c<N>/nombre|verso|versos   nombre, verso cantado y versos cantados de la compañía N:
 *                        los ve cualquiera (acc-ident-lista, sin contraseña; no se ocultan); los escriben la compañía N y el superusuario
 * Las notas siguen en la pestaña "datos", con claves "c<N>/oeste/…".
 * Pestaña "reportes" (se crea sola): una fila por cada “Reportar un problema” de la app (solo con sesión; “Reportó” dice
 *   con qué contraseña). La columna “Revisado” queda vacía para que Carlos marque lo que ya vio.
 * Pestaña "jovenes" (la crea acc-jov-cargar): una fila por joven. Son menores: sus datos NUNCA van en el HTML ni en el repositorio;
 *   la app los recibe solo con sesión (acc-jovenes). Se puede corregir a mano en la hoja (la app la revisa cada 10 min):
 *   Foráneo y Se retiró = "Sí" o vacío. Una fila nueva puede ir sin Id: se le pone solo. No cambiar los Id: las notitas de los
 *   consejeros se guardan con él.
 * Las contraseñas son de 6 dígitos (la app solo deja escribir números). Se comparan sin espacios.
 * Al reiniciar una contraseña, el teléfono que usaba la vieja pierde la sesión en su siguiente consulta.
 */
const ACC_SES = "oeste";
const ACC_PWD = /^\d{6}$/;

function accHoja_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName("acceso");
  if (!sh) { sh = ss.insertSheet("acceso"); sh.getRange("A:B").setNumberFormat("@"); }
  return sh;
}
function accMapa_() {
  const sh = accHoja_(), n = sh.getLastRow(), m = {};
  if (n) sh.getRange(1, 1, n, 2).getValues().forEach(r => { if (String(r[0])) m[String(r[0])] = String(r[1]); });
  return m;
}
function accGuardar_(filas) { // filas: {clave: valor}
  const sh = accHoja_(), n = sh.getLastRow(), datos = n ? sh.getRange(1, 1, n, 2).getValues() : [], idx = {}, nuevas = [];
  datos.forEach((r, i) => { idx[String(r[0])] = i; });
  Object.keys(filas).forEach(k => {
    const v = String(filas[k]);
    if (idx[k] === undefined) nuevas.push([k, v]); else sh.getRange(idx[k] + 1, 2).setValue(v);
  });
  if (nuevas.length) sh.getRange(sh.getLastRow() + 1, 1, nuevas.length, 2).setValues(nuevas);
}
const accNorm_ = s => String(s || "").trim().toLowerCase();

/* Rol de una contraseña: {rol:"super"} | {rol:"lectura"} | {rol:"cia", cia:N} | null. */
function accRol_(pwd, m) {
  pwd = accNorm_(pwd); if (!pwd) return null;
  m = m || accMapa_();
  if (m["pwd/super"] && pwd === accNorm_(m["pwd/super"])) return { rol: "super" };
  const P = "pwd/" + ACC_SES + "/";
  for (const k in m) {
    if (k.indexOf(P) !== 0 || pwd !== accNorm_(m[k])) continue;
    const nombre = k.slice(P.length), c = /^c(\d+)$/.exec(nombre);
    if (nombre === "lectura") return { rol: "lectura" };
    if (c) return { rol: "cia", cia: Number(c[1]) };
  }
  return null;
}
const accPuedeLeer_ = (r, cia, m) => !!r && (r.rol === "super" || (r.rol === "cia" && r.cia === cia) || m["priv/" + ACC_SES + "/c" + cia] !== "1");
const accPuedeEscribir_ = (r, cia) => !!r && (r.rol === "super" || (r.rol === "cia" && r.cia === cia));
const accEsFilaOeste_ = key => /^c\d+\/oeste\//.test(key);
const accCiaDeFila_ = key => Number(/^c(\d+)\//.exec(key)[1]);
function accTels_(m) {
  const P = "tel/" + ACC_SES + "/", t = {};
  for (const k in m) if (k.indexOf(P) === 0 && m[k]) t[k.slice(P.length)] = m[k];
  return t;
}
/* Contraseña nueva: 6 dígitos, distinta de todas las demás. */
function accNueva_(m) {
  const usadas = {}; for (const k in m) if (k.indexOf("pwd/") === 0) usadas[accNorm_(m[k])] = 1;
  for (;;) { const p = String(100000 + Math.floor(Math.random() * 900000)); if (!usadas[p]) return p; }
}
/* Freno contra quien prueba números al azar. Apps Script no ve la IP, así que hay 3 contadores en el servidor:
   1) por teléfono: la app manda un identificador al azar guardado en el teléfono (dev). ACC_MAX_DEV fallos → solo ese
      teléfono espera ACC_ESPERA segundos. Una ventana de incógnito estrena identificador, por eso existe el 2.
   2) por huella: la app manda un resumen de rasgos del teléfono que no cambian en incógnito (modelo, pantalla, zona
      horaria, idioma…) (hue). ACC_MAX_HUE fallos → espera quien tenga esa huella (dos teléfonos
      del mismo modelo pueden compartirla: se frenan juntos).
   3) general, de respaldo: ACC_MAX_TODOS fallos entre todos → nadie puede INICIAR sesión ACC_ESPERA segundos
      (por si alguien manda peticiones a mano sin identificador ni huella, o los cambia en cada intento).
   Las esperas son fijas (intentar durante la espera no la alarga). Los fallos sueltos se olvidan tras ACC_ESPERA sin
   fallar. Con el freno puesto no se dice si la contraseña sirve. Las sesiones ya abiertas siguen funcionando. */
const ACC_MAX_DEV = 5, ACC_MAX_HUE = 5, ACC_MAX_TODOS = 30, ACC_ESPERA = 1200;
const accCache_ = () => CacheService.getScriptCache();
const accLlave_ = (tipo, v) => { v = String(v || "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 64); return v ? tipo + "-" + v : ""; };
/* Llaves que cuentan para este intento: [llave, máximo]. */
function accContadores_(b) {
  const l = [["todos", ACC_MAX_TODOS]], d = accLlave_("dev", b.dev), h = accLlave_("hue", b.hue);
  if (d) l.push([d, ACC_MAX_DEV]); if (h) l.push([h, ACC_MAX_HUE]);
  return l;
}
/* null si puede intentar; si no, "tel" (este teléfono) o "general". */
function accFrenado_(b) {
  const c = accCache_(), l = accContadores_(b), v = c.getAll(l.map(x => "acc-freno-" + x[0]));
  for (const x of l) if (v["acc-freno-" + x[0]] === "1") return x[0] === "todos" ? "general" : "tel";
  return null;
}
function accFallo_(b) {
  const c = accCache_(), l = accContadores_(b), v = c.getAll(l.map(x => "acc-fallos-" + x[0]));
  l.forEach(([k, max]) => {
    const n = Number(v["acc-fallos-" + k] || 0) + 1;
    if (n >= max) { c.put("acc-freno-" + k, "1", ACC_ESPERA); c.remove("acc-fallos-" + k); }
    else c.put("acc-fallos-" + k, String(n), ACC_ESPERA);
  });
}
function accAcierto_(b) { // quien acierta limpia sus fallos de teléfono (no los generales)
  const c = accCache_(), d = accLlave_("dev", b.dev);
  if (d) c.remove("acc-fallos-" + d);
}
/* Nombre, verso cantado y versos cantados de cada compañía. [campo]: máximo de letras. */
const ACC_IDENT = { nombre: 60, verso: 120, versos: 400 };
function accIdent_(m) {
  const P = "ident/" + ACC_SES + "/c", o = {};
  for (const k in m) {
    if (k.indexOf(P) !== 0 || !m[k]) continue;
    const x = /^(\d+)\/(\w+)$/.exec(k.slice(P.length));
    if (x && ACC_IDENT[x[2]]) (o[x[1]] = o[x[1]] || {})[x[2]] = m[k];
  }
  return o;
}
/* Uso de las contraseñas: cuántas veces se inició sesión y desde cuántos teléfonos (personas, aproximado).
   acc-login suma un inicio; acc-check (al abrir la app) solo actualiza la última vez, como mucho cada 30 min por teléfono. */
const accClaveRol_ = r => r.rol === "cia" ? "c" + r.cia : r.rol;
function accUso_(r, m, dev, login) {
  const k = "uso/" + ACC_SES + "/" + accClaveRol_(r), d = String(dev || "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 32) || "sin-id", ahora = Date.now();
  let u; try { u = JSON.parse(m[k] || "{}"); } catch (e) { u = {}; }
  u.l = u.l || 0; u.d = u.d || {};
  const t = u.d[d];
  if (!login && t && ahora - t[1] < 30 * 60 * 1000) return; // nada nuevo que guardar
  if (login) u.l++;
  u.d[d] = [t ? t[0] : ahora, ahora];
  accGuardar_({ [k]: JSON.stringify(u) });
}
function accUsos_(m) {
  const P = "uso/" + ACC_SES + "/", o = {};
  for (const k in m) {
    if (k.indexOf(P) !== 0) continue;
    let u; try { u = JSON.parse(m[k]); } catch (e) { continue; }
    const ds = Object.keys(u.d || {}); let ult = 0; ds.forEach(d => { ult = Math.max(ult, u.d[d][1] || 0); });
    o[k.slice(P.length)] = { l: u.l || 0, p: ds.length, u: ult };
  }
  return o;
}
/* Reportar un problema (caja al final de la app y bandera del visor de fotos). Solo con sesión: la columna “Reportó” dice
   con qué contraseña (compañía N, CA del grupo, lectura general o superusuario); la contraseña no se guarda.
   Una contraseña equivocada cuenta en el mismo freno que el inicio de sesión (así no sirve para adivinar).
   Freno propio: ACC_REP_DEV reportes por teléfono y ACC_REP_TODOS entre todos; el contador se borra ACC_REP_VENT segundos
   después del último reporte. El teléfono reintenta lo que no llegó con el mismo id (rid): si ya se había guardado,
   responde ok sin repetir la fila. */
const ACC_REP_MAX = 1500, ACC_REP_DEV = 10, ACC_REP_TODOS = 300, ACC_REP_VENT = 3600;
function accRepHoja_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName("reportes");
  if (!sh) {
    sh = ss.insertSheet("reportes");
    sh.appendRow(["Fecha", "Reportó", "Problema", "Persona", "Región", "Página", "Compañía vista", "Teléfono (id)", "Versión", "Revisado"]);
    sh.setFrozenRows(1); sh.getRange("A1:J1").setFontWeight("bold");
    sh.setColumnWidth(2, 190); sh.setColumnWidth(3, 420); sh.setColumnWidth(4, 280); sh.getRange("C:D").setWrap(true);
  }
  return sh;
}
/* Texto limpio para una celda: sin caracteres de control, recortado y sin “=”, “+”, “-” ni “@” al inicio que la hoja
   tomaría como fórmula (se le pone un apóstrofo, que la hoja no muestra). linea: todo en una línea. */
function accCelda_(v, max, linea) {
  let s = String(v == null ? "" : v).replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, "");
  if (linea) s = s.replace(/\n+/g, " ");
  s = s.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim().slice(0, max);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}
/* Quién reportó, como lo dice la app: “Compañía 13”, “CA de las compañías 1, 2 y 3”, “CA de los ambulantes”, “Lectura general”… */
function accRolTxt_(r) {
  if (r.rol === "super") return "Superusuario";
  if (r.rol === "lectura") return "Lectura general";
  const g = r.cia - 70;
  if (g >= 1 && g <= 12) return "CA de las compañías " + (3 * g - 2) + ", " + (3 * g - 1) + " y " + 3 * g;
  if (g === 13) return "CA de los ambulantes";
  return "Compañía " + r.cia + (r.cia === 99 ? " (pruebas)" : "");
}
function accReporte_(b, m) {
  const texto = accCelda_(b.texto, ACC_REP_MAX);
  if (!texto) return { error: "formato" };
  if (accFrenado_(b)) return { error: "espera" };
  const r = accRol_(b.pwd, m);
  if (!r) { accFallo_(b); return { error: "sesion" }; }
  const c = accCache_(), rid = accLlave_("rep-id", b.rid), d = accLlave_("rep-dev", b.dev);
  if (rid && c.get(rid)) return { ok: true, ya: true };
  const v = c.getAll(d ? ["rep-todos", d] : ["rep-todos"]);
  if (Number(v["rep-todos"] || 0) >= ACC_REP_TODOS || (d && Number(v[d] || 0) >= ACC_REP_DEV)) return { error: "espera" };
  accRepHoja_().appendRow([new Date(), accRolTxt_(r), texto, accCelda_(b.persona, 300, 1), accCelda_(b.ses, 40, 1), accCelda_(b.pag, 100, 1),
    accCelda_(b.cia, 40, 1), accCelda_(b.dev, 32, 1), accCelda_(b.ver, 20, 1), ""]);
  c.put("rep-todos", String(Number(v["rep-todos"] || 0) + 1), ACC_REP_VENT);
  if (d) c.put(d, String(Number(v[d] || 0) + 1), ACC_REP_VENT);
  if (rid) c.put(rid, "1", 21600); // 6 h, lo más que guarda CacheService
  return { ok: true };
}
/* Jóvenes (pestaña "jovenes"). Cada uno: [id, compañía, nombre, "F"|"M", edad, estaca, barrio, foráneo 1|0, se retiró 1|0, confirmación]. */
const ACC_JOV_COLS = ["Id", "Compañía", "Nombre", "Sexo", "Edad", "Estaca", "Barrio", "Foráneo", "Se retiró", "Confirmación"];
function accJovLeer_() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("jovenes"), n = sh ? sh.getLastRow() : 0;
  if (n < 2) return [];
  const s = v => String(v == null ? "" : v).trim(), si = v => /^s[ií]$/i.test(s(v)) ? 1 : 0;
  const filas = sh.getRange(2, 1, n - 1, ACC_JOV_COLS.length).getValues(), ult = {}, vistos = {}, l = [];
  filas.forEach(r => { const x = /^j(\d+)n(\d+)$/.exec(s(r[0])); if (x) ult[x[1]] = Math.max(ult[x[1]] || 0, Number(x[2])); });
  filas.forEach((r, i) => {
    const cia = Number(r[1]), nombre = s(r[2]); let id = s(r[0]);
    if (!(cia >= 1 && cia <= 99) || !nombre) return;
    if (!/^j\d+n\d+$/.test(id) || vistos[id]) { // fila agregada (o copiada) a mano: Id nuevo
      id = "j" + cia + "n" + (ult[cia] = (ult[cia] || 0) + 1); sh.getRange(i + 2, 1).setValue(id);
    }
    vistos[id] = 1;
    l.push([id, cia, nombre, /^mu/i.test(s(r[3])) ? "F" : "M", Number(r[4]) || 0, s(r[5]), s(r[6]), si(r[7]), si(r[8]), s(r[9])]);
  });
  return l;
}
/* Solo con sesión (cualquier contraseña). v: versión que ya tiene el teléfono; si no cambió, no se manda la lista otra vez.
   Una contraseña equivocada cuenta en el freno del inicio de sesión (no sirve para adivinar). */
function accJovenes_(b) {
  if (!b.pwd) return { error: "falta" };
  if (accFrenado_(b)) return { error: "espera" };
  if (!accRol_(b.pwd)) { accFallo_(b); return { error: "sesion" }; }
  const l = accJovLeer_();
  const v = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, JSON.stringify(l), Utilities.Charset.UTF_8).map(x => (x & 255).toString(16).padStart(2, "0")).join("");
  return b.v === v ? { ok: true, v: v, igual: true } : { ok: true, v: v, l: l };
}
/* Carga la pestaña completa (tools/sembrar-jovenes.js). Si ya tiene jóvenes, no la toca salvo con reemplazar:true. */
function accJovCargar_(filas, reemplazar) {
  const n = ACC_JOV_COLS.length, ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!Array.isArray(filas) || !filas.length || filas.some(r => !Array.isArray(r) || r.length !== n)) return { error: "formato" };
  let sh = ss.getSheetByName("jovenes");
  if (sh && sh.getLastRow() > 1 && reemplazar !== true) return { error: "ya", filas: sh.getLastRow() - 1 };
  if (sh) sh.clearContents(); else sh = ss.insertSheet("jovenes");
  sh.getRange(1, 1, filas.length + 1, n).setNumberFormat("@").setValues([ACC_JOV_COLS].concat(filas.map(r => r.map(v => accCelda_(v, 120, 1)))));
  sh.setFrozenRows(1); sh.getRange("A1:J1").setFontWeight("bold");
  sh.setColumnWidth(3, 280); sh.setColumnWidth(6, 170); sh.setColumnWidth(7, 190);
  return { ok: true, filas: filas.length };
}
function accRespuesta_(r, m) {
  return { ok: true, rol: r.rol, cia: r.cia || 0, tels: accTels_(m), priv: r.rol === "cia" ? m["priv/" + ACC_SES + "/c" + r.cia] === "1" : false };
}

/* POST {accion:"acc-login", pwd, dev, hue}             → {ok, rol, cia, tels, priv} | {error:"pwd"} | {error:"espera", freno:"tel"|"general"}
   POST {accion:"acc-check", pwd, dev?}                   → {ok, rol, cia, tels, priv} | {error:"sesion"} (con dev, anota la última vez de ese teléfono)
   POST {accion:"acc-priv", pwd, cia, priv:true|false}    → la compañía (o el superusuario) oculta o muestra sus notas
   POST {accion:"acc-ident-lista"}                        → {ok, ident:{"13":{nombre, verso, versos}}} (sin contraseña)
   POST {accion:"acc-ident", pwd, cia, campo, valor}      → la compañía (o el superusuario) cambia su nombre, verso o versos
   POST {accion:"acc-reporte", pwd, rid, texto, persona?, ses, pag, cia, dev, hue, ver} → {ok} | {error:"sesion"|"formato"|"espera"}
                                                          (solo con sesión; la fila dice con qué contraseña: compañía, CA, lectura o super)
   POST {accion:"acc-jovenes", pwd, v?, dev, hue}         → {ok, v, l:[[id, cía, nombre, sexo, edad, estaca, barrio, foráneo, se retiró, confirmación]]}
                                                          | {ok, v, igual:true} | {error:"sesion"|"espera"|"falta"}
   POST {accion:"acc-jov-cargar", pwd:super, filas, reemplazar?} → {ok, filas} | {error:"ya"|"formato"}
   POST {accion:"acc-lista", pwd:super}                   → {claves:{lectura, c1…c36, c71…c83, c99}, privs, uso:{clave:{l, p, u}}}
   POST {accion:"acc-reset", pwd:super, rol:"lectura"|"c<N>"} → {ok, pwd} (contraseña nueva; la vieja deja de servir)
   POST {accion:"acc-tels", pwd:super, tels:{id:"99998888"}} → actualiza teléfonos
   POST {accion:"acc-set", pwd:super, claves:{super?, lectura?, c<N>?}} → fija contraseñas de 6 dígitos (todas distintas)
   POST {accion:"acc-seed", k:CLAVE, filas:{…}}           → carga inicial; solo si todavía no hay superusuario */
function accPost_(b) {
  if (b.accion === "acc-jovenes") return json_(accJovenes_(b)); // solo lee: no hace fila con los que escriben
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const m = accMapa_();
    if (b.accion === "acc-seed") {
      if (b.k !== CLAVE) return json_({ error: "clave" });
      if (m["pwd/super"]) return json_({ error: "ya" });
      const f = b.filas || {}, ok = {};
      Object.keys(f).forEach(k => { if (/^(pwd|tel|priv)\//.test(k)) ok[k] = String(f[k]); });
      if (!ok["pwd/super"]) return json_({ error: "falta-super" });
      accGuardar_(ok);
      return json_({ ok: true, filas: Object.keys(ok).length });
    }
    if (b.accion === "acc-login") { // con el freno puesto no se dice si la contraseña sirve o no
      const fr = accFrenado_(b);
      if (fr) return json_({ error: "espera", freno: fr });
      const r0 = accRol_(b.pwd, m);
      if (!r0) { accFallo_(b); return json_({ error: "pwd" }); }
      accAcierto_(b);
      try { accUso_(r0, m, b.dev, true); } catch (e) {}
      return json_(accRespuesta_(r0, m));
    }
    if (b.accion === "acc-ident-lista") return json_({ ok: true, ident: accIdent_(m) });
    if (b.accion === "acc-reporte") return json_(accReporte_(b, m));
    const r = accRol_(b.pwd, m);
    if (b.accion === "acc-check") { if (r && b.dev) { try { accUso_(r, m, b.dev, false); } catch (e) {} } return json_(r ? accRespuesta_(r, m) : { error: "sesion" }); }
    if (!r) return json_({ error: "sesion" });
    if (b.accion === "acc-priv") {
      const c = Number(b.cia);
      if (!accPuedeEscribir_(r, c)) return json_({ error: "permiso" });
      accGuardar_({ ["priv/" + ACC_SES + "/c" + c]: b.priv ? "1" : "0" });
      return json_({ ok: true, priv: !!b.priv });
    }
    if (b.accion === "acc-ident") {
      const c = Number(b.cia), campo = String(b.campo || "");
      if (!ACC_IDENT[campo] || !(c >= 1 && c <= 99)) return json_({ error: "campo" });
      if (!accPuedeEscribir_(r, c)) return json_({ error: "permiso" });
      let v = String(b.valor == null ? "" : b.valor).replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, "");
      if (campo === "nombre") v = v.replace(/\n+/g, " "); // el verso y los versos sí llevan saltos de línea
      v = v.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim().replace(/^[=+\-@]+/, "").trim().slice(0, ACC_IDENT[campo]); // sin “=” al inicio: la hoja no lo toma como fórmula
      accGuardar_({ ["ident/" + ACC_SES + "/c" + c + "/" + campo]: v });
      return json_({ ok: true, valor: v });
    }
    if (r.rol !== "super") return json_({ error: "permiso" });
    const P = "pwd/" + ACC_SES + "/";
    if (b.accion === "acc-jov-cargar") return json_(accJovCargar_(b.filas, b.reemplazar));
    if (b.accion === "acc-lista") {
      const claves = {};
      for (const k in m) if (k.indexOf(P) === 0) claves[k.slice(P.length)] = m[k];
      return json_({ ok: true, claves: claves, privs: Object.keys(m).filter(k => k.indexOf("priv/" + ACC_SES + "/") === 0 && m[k] === "1").map(k => k.split("/").pop()), uso: accUsos_(m) });
    }
    if (b.accion === "acc-reset") {
      const rol = String(b.rol || "");
      if (!/^(lectura|c\d{1,3})$/.test(rol)) return json_({ error: "rol" });
      const nueva = accNueva_(m);
      accGuardar_({ [P + rol]: nueva });
      return json_({ ok: true, pwd: nueva });
    }
    if (b.accion === "acc-set") {
      const c = b.claves || {}, f = {}, final = {};
      for (const k in m) if (k.indexOf("pwd/") === 0) final[k] = accNorm_(m[k]);
      for (const k in c) {
        if (!/^(super|lectura|c\d{1,3})$/.test(k) || !ACC_PWD.test(String(c[k]))) return json_({ error: "formato", rol: k });
        const fila = k === "super" ? "pwd/super" : P + k; f[fila] = String(c[k]); final[fila] = String(c[k]);
      }
      const vals = Object.keys(final).map(k => final[k]);
      if (new Set(vals).size !== vals.length) return json_({ error: "repetidas" });
      accGuardar_(f);
      return json_({ ok: true, filas: Object.keys(f).length });
    }
    if (b.accion === "acc-tels") {
      const f = {}; Object.keys(b.tels || {}).forEach(id => { if (/^[a-z0-9]+$/.test(id)) f["tel/" + ACC_SES + "/" + id] = String(b.tels[id]).replace(/\D/g, ""); });
      accGuardar_(f);
      return json_({ ok: true });
    }
    return json_({ error: "accion" });
  } finally { lock.releaseLock(); }
}

/* Para doGet/doPost con la clave general: reglas de las filas "c<N>/oeste/…".
   Devuelve null si la contraseña enviada ya no sirve (el teléfono debe cerrar la sesión). */
function accContexto_(pwd) {
  const m = accMapa_(), r = accRol_(pwd, m);
  if (pwd && !r) return null;
  return { m: m, r: r };
}
