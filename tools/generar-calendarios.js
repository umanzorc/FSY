/* Genera los calendarios de cada compañía a partir de general.html:
     cal/horario.json   → lo lee el script de Google (tools/calendarios.gs) para crear y actualizar
                          los calendarios de Google (Android: los cambios llegan al momento).
     cal/c01.ics … c36.ics → calendarios por suscripción para iPhone, con avisos 5 min antes y al empezar
                          (el iPhone los revisa cada 15 minutos).
   Sesiones: cada sesión (SPS Este, SPS Centro…) tiene su semana y su número de compañías (SESIONES en la app).
     horario.json lleva SOLO la sesión actual (la última que ya empezó): el script de Google solo toca esa semana
     (desde–hasta), así los eventos de las semanas anteriores se quedan en los calendarios de Google.
     Los .ics (iPhone) llevan todas las sesiones, con UID distinto por sesión.
   Uso: node tools/generar-calendarios.js   (lo llama también tools/generar-general.js) */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "general.html"), "utf8");

const ini = html.indexOf("/* ---------- Plantillas reutilizables");
const fin = html.indexOf("/* ---------- Estado y base de datos");
if (ini < 0 || fin < ini) throw new Error("No se encontró el bloque de datos en general.html");
const datos = html.slice(ini, fin);

const APP = "https://umanzorc.github.io/FSY/general.html";
const TZ = "-06:00"; // Honduras (America/Tegucigalpa), sin horario de verano

/* Horario de una compañía en una sesión: se ejecuta el bloque de datos de la app como si esa compañía
   estuviera elegida y la página se hubiera abierto con ?sesion=<id>. */
function horario(n, sesion) {
  const ls = { getItem: k => (String(k).startsWith("fsy-general-company") ? String(n) : null), setItem() {}, removeItem() {} };
  return new Function("localStorage", "location", datos + "\nreturn {DAYS, INICIO, toMin, SESIONES};")(ls, { search: "?sesion=" + sesion });
}
/* Sesiones con horario propio (Oeste usa por ahora el de Centro: no se generan calendarios para ella). */
const SESIONES = horario(1, "este").SESIONES.filter(x => x.horario === x.id);

const limpia = s => String(s).replace(/\*\*(.+?)\*\*/g, "$1").replace(/\*(.+?)\*/g, "$1");
const dur = d => { // "1 h 20 min" → 80
  const h = /(\d+)\s*h/.exec(d || ""), m = /(\d+)\s*min/.exec(d || "");
  return h || m ? (h ? +h[1] * 60 : 0) + (m ? +m[1] : 0) : null;
};
const fecha = (base, dia, min) => {
  const f = new Date(base.getFullYear(), base.getMonth(), base.getDate() + dia);
  const p = x => String(x).padStart(2, "0");
  return `${f.getFullYear()}-${p(f.getMonth() + 1)}-${p(f.getDate())}T${p(Math.floor(min / 60))}:${p(min % 60)}:00${TZ}`;
};

function eventos(n, sesion) {
  const { DAYS, INICIO, toMin } = horario(n, sesion);
  const out = [];
  for (const day of DAYS) {
    const m = /^d(\d)$/.exec(day.key); if (!m) continue;
    const dia = +m[1];
    // Solo actividades oficiales (manual y horario de la sesión): sin las sugerencias de la IA.
    const acts = day.acts.filter(a => !a.ia).map(a => ({ a, ini: toMin(a.t) })).filter(x => x.ini !== null);
    acts.forEach((x, i) => {
      const sig = acts.find(y => y.ini > x.ini);
      const luces = /luces (\d{1,2}:\d{2}\s*[ap]m)/.exec(x.a.d || "");
      let finMin = luces ? toMin(luces[1]) : dur(x.a.d) != null ? x.ini + dur(x.a.d) : sig ? sig.ini : x.ini + 30;
      if (finMin <= x.ini) finMin = x.ini + 15;
      const lugarLinea = (x.a.what || []).find(l => /^\*\*Tu compañía \(\d+\):\*\*/.test(l) && !/turno/.test(l));
      const lugar = lugarLinea ? limpia(lugarLinea).replace(/^Tu compañía \(\d+\):\s*/, "").replace(/\. Coordinan.*$/, "").replace(/\.$/, "") : "";
      const rol = { lead: " · tú diriges", support: "", gen: "" }[x.a.kind] || "";
      const desc = [
        ...(x.a.what || []).map(l => "• " + limpia(l)),
        sig ? `\nSiguiente: ${sig.a.title} (${sig.a.t})` : "",
        `\nAbrir la app: ${APP}`
      ].filter(Boolean).join("\n");
      out.push({ id: `${x.a.id}`, ses: sesion, titulo: x.a.title + rol, ini: fecha(INICIO, dia, x.ini), fin: fecha(INICIO, dia, Math.min(finMin, 23 * 60 + 59)), lugar, desc });
    });
  }
  return out;
}

/* ---------- ICS (iPhone) ---------- */
const utc = iso => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const escIcs = s => String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const plegar = linea => { // líneas de máximo 75 bytes
  const b = Buffer.from(linea, "utf8"); if (b.length <= 75) return linea;
  const partes = []; let actual = "", largo = 0;
  for (const ch of linea) { const l = Buffer.byteLength(ch); if (largo + l > (partes.length ? 74 : 75)) { partes.push(actual); actual = ""; largo = 0; } actual += ch; largo += l; }
  partes.push(actual); return partes.join("\r\n ");
};
function ics(n, evs, stamp) {
  const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Mi semana FSY//ES", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    `X-WR-CALNAME:FSY · Compañía ${n}`, "X-WR-TIMEZONE:America/Tegucigalpa",
    "REFRESH-INTERVAL;VALUE=DURATION:PT15M", "X-PUBLISHED-TTL:PT15M"];
  for (const e of evs) {
    L.push("BEGIN:VEVENT", `UID:${e.id}-c${n}@fsy-${e.ses}-2026`, `DTSTAMP:${stamp}`, `DTSTART:${utc(e.ini)}`, `DTEND:${utc(e.fin)}`,
      `SUMMARY:${escIcs(e.titulo)}`, `DESCRIPTION:${escIcs(e.desc)}`);
    if (e.lugar) L.push(`LOCATION:${escIcs(e.lugar)}`);
    L.push("BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${escIcs("En 5 min: " + e.titulo)}`, "TRIGGER:-PT5M", "END:VALARM",
      "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${escIcs("Ahora: " + e.titulo)}`, "TRIGGER:PT0M", "END:VALARM", "END:VEVENT");
  }
  L.push("END:VCALENDAR");
  return L.map(plegar).join("\r\n") + "\r\n";
}

const porSesion = {};
for (const x of SESIONES) { porSesion[x.id] = {}; for (let n = 1; n <= x.cias; n++) porSesion[x.id][n] = eventos(n, x.id); }
/* Sesión actual: la última que ya empezó (si ninguna, la primera). */
const actual = [...SESIONES].reverse().find(x => x.desde <= new Date()) || SESIONES[0];
const cias = porSesion[actual.id];
const version = crypto.createHash("sha1").update(JSON.stringify(cias)).digest("hex").slice(0, 12);
const todos = Object.values(cias).flat().map(e => e.ini).sort();
const dir = path.join(root, "cal");
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, "horario.json"), JSON.stringify({ version, sesion: actual.id, desde: fecha(actual.desde, 0, 0), hasta: fecha(actual.desde, 7, 0), cias }));
const stamp = utc(new Date().toISOString());
const maxCias = Math.max(...SESIONES.map(x => x.cias));
for (let n = 1; n <= maxCias; n++) fs.writeFileSync(path.join(dir, `c${String(n).padStart(2, "0")}.ics`), ics(n, SESIONES.flatMap(x => porSesion[x.id][n] || []), stamp));
console.log(`Calendarios: sesión actual ${actual.nombre}, ${Object.keys(cias).length} compañías, ${todos.length} eventos, versión ${version} (${todos[0]} → ${todos[todos.length - 1]}). iPhone (.ics): ${SESIONES.map(x => x.nombre).join(" + ")}.`);
