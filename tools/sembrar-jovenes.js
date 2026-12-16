/* Carga la lista de jóvenes de SPS Oeste en la pestaña "jovenes" de la hoja (ver tools/acceso.gs) y revisa que quedó igual.
   Lee NewFiles/jovenes-oeste.json (fuera de git: son menores) y la contraseña de superusuario de NewFiles/accesos-oeste.json.
   Uso: node tools/sembrar-jovenes.js                → carga (si la pestaña ya tiene jóvenes, no la toca)
        node tools/sembrar-jovenes.js --reemplazar   → carga encima de lo que haya (se pierden los cambios hechos a mano en la hoja)
        node tools/sembrar-jovenes.js --esperar      → espera (hasta 12 h) a que se publique el acceso.gs nuevo y entonces carga */
const fs = require("fs"), path = require("path");
const raiz = path.join(__dirname, ".."), leer = f => JSON.parse(fs.readFileSync(path.join(raiz, "NewFiles", f), "utf8")).filas;
const h = fs.readFileSync(path.join(raiz, "Mi semana FSY.html"), "utf8"), OB = "fsy-anda-conmigo-2026";
const desofus = t => [...decodeURIComponent(escape(Buffer.from(t.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("binary")))]
  .map((c, i) => String.fromCharCode(c.charCodeAt(0) ^ OB.charCodeAt(i % OB.length))).join("");
const url = desofus(/const HOJA = desofus\("([^"]+)"\)/.exec(h)[1]);
const post = b => fetch(url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(b) }).then(r => r.json());
const pausa = ms => new Promise(r => setTimeout(r, ms));
/* Sin contraseña, el acceso.gs nuevo responde "falta"; el viejo, "sesion". No cuenta como intento fallido.
   Recién publicado, Google responde un rato a veces con el viejo: se piden 6 respuestas seguidas del nuevo. */
const publicado = async () => { try { for (let i = 0; i < 6; i++) if ((await post({ accion: "acc-jovenes" })).error !== "falta") return false; return true; } catch (e) { return false; } };

(async () => {
  const filas = leer("jovenes-oeste.json"), pwd = leer("accesos-oeste.json")["pwd/super"];
  if (process.argv.includes("--esperar")) { const fin = Date.now() + 12 * 36e5; while (!(await publicado())) { if (Date.now() > fin) throw new Error("no se publicó en 12 h"); await pausa(30000); } }
  else if (!(await publicado())) { console.log("Todavía NO: falta publicar el acceso.gs nuevo en Apps Script."); process.exit(1); }
  const j = await post({ accion: "acc-jov-cargar", pwd, filas, reemplazar: process.argv.includes("--reemplazar") });
  if (!j.ok) { console.log(j.error === "ya" ? `La pestaña ya tiene ${j.filas} jóvenes: no se cambió nada (usa --reemplazar).` : "Error: " + JSON.stringify(j)); process.exit(1); }
  const l = (await post({ accion: "acc-jovenes", pwd })).l || [];
  const debe = filas.map(r => JSON.stringify([r[0], r[1], r[2], r[3] === "Mujer" ? "F" : "M", r[4], r[5], r[6], r[7] ? 1 : 0, r[8] ? 1 : 0, r[9]]));
  const mal = debe.filter((x, i) => x !== JSON.stringify(l[i])).length;
  console.log(`Cargados ${j.filas} jóvenes; leídos de vuelta ${l.length}; diferentes ${mal}.`);
  process.exit(mal || l.length !== filas.length ? 1 : 0);
})().catch(e => { console.error("Error:", e.message); process.exit(1); });
