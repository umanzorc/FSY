/* Genera los calendarios de cada compañía a partir de general.html:
     cal/horario.json   → lo lee el script de Google (tools/sincronizacion.gs) para crear y actualizar
                          los calendarios de Google (Android: los cambios llegan al momento).
     cal/c01.ics … c36.ics → calendarios por suscripción para iPhone, con avisos 5 min antes y al empezar
                          (el iPhone los revisa cada 15 minutos).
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

/* Horario de una compañía: se ejecuta el bloque de datos de la app como si esa compañía estuviera elegida. */
function horario(n) {
  const ls = { getItem: k => (k === "fsy-general-company" ? String(n) : null), setItem() {}, removeItem() {} };
  return new Function("localStorage", datos + "\nreturn {DAYS, INICIO, toMin};")(ls);
}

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

function eventos(n) {
  const { DAYS, INICIO, toMin } = horario(n);
  const out = [];
  for (const day of DAYS) {
    const m = /^d(\d)$/.exec(day.key); if (!m) continue; // sin el Día -1 de prueba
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
      out.push({ id: `${x.a.id}`, titulo: x.a.title + (x.a.ia ? " (sugerencia IA)" : "") + rol, ini: fecha(INICIO, dia, x.ini), fin: fecha(INICIO, dia, Math.min(finMin, 23 * 60 + 59)), lugar, desc });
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
    L.push("BEGIN:VEVENT", `UID:${e.id}-c${n}@fsy-este-2026`, `DTSTAMP:${stamp}`, `DTSTART:${utc(e.ini)}`, `DTEND:${utc(e.fin)}`,
      `SUMMARY:${escIcs(e.titulo)}`, `DESCRIPTION:${escIcs(e.desc)}`);
    if (e.lugar) L.push(`LOCATION:${escIcs(e.lugar)}`);
    L.push("BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${escIcs("En 5 min: " + e.titulo)}`, "TRIGGER:-PT5M", "END:VALARM",
      "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${escIcs("Ahora: " + e.titulo)}`, "TRIGGER:PT0M", "END:VALARM", "END:VEVENT");
  }
  L.push("END:VCALENDAR");
  return L.map(plegar).join("\r\n") + "\r\n";
}

const cias = {};
for (let n = 1; n <= 36; n++) cias[n] = eventos(n);
const version = crypto.createHash("sha1").update(JSON.stringify(cias)).digest("hex").slice(0, 12);
const todos = Object.values(cias).flat().map(e => e.ini).sort();
const dir = path.join(root, "cal");
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, "horario.json"), JSON.stringify({ version, desde: "2026-11-29T00:00:00" + TZ, hasta: "2026-12-06T00:00:00" + TZ, cias }));
const stamp = utc(new Date().toISOString());
for (let n = 1; n <= 36; n++) fs.writeFileSync(path.join(dir, `c${String(n).padStart(2, "0")}.ics`), ics(n, cias[n], stamp));
console.log(`Calendarios generados: 36 compañías, ${Object.values(cias).reduce((s, e) => s + e.length, 0)} eventos, versión ${version} (${todos[0]} → ${todos[todos.length - 1]}).`);
