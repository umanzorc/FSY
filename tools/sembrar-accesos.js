/* Carga inicial de las contraseñas y teléfonos de SPS Oeste en la pestaña "acceso" de la hoja (ver tools/acceso.gs).
   Lee NewFiles/accesos-oeste.json (fuera de git: tiene contraseñas y teléfonos) y la URL y CLAVE de la hoja desde la app.
   Solo funciona una vez: el servidor la rechaza ("ya") si ya hay superusuario. Después, todo se maneja desde la app (superusuario).
   Uso: node tools/sembrar-accesos.js            → carga
        node tools/sembrar-accesos.js --probar   → solo revisa que el script publicado ya tenga acceso.gs (no escribe nada)
        node tools/sembrar-accesos.js --fijar=<contraseña de superusuario actual>
                                                 → reemplaza en la hoja TODAS las contraseñas por las del archivo (acc-set) */
const fs = require("fs"), path = require("path");
const raiz = path.join(__dirname, "..");
const h = fs.readFileSync(path.join(raiz, "Mi semana FSY.html"), "utf8");
const OB = "fsy-anda-conmigo-2026";
const desofus = t => [...decodeURIComponent(escape(Buffer.from(t.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("binary")))]
  .map((c, i) => String.fromCharCode(c.charCodeAt(0) ^ OB.charCodeAt(i % OB.length))).join("");
const url = desofus(/const HOJA = desofus\("([^"]+)"\)/.exec(h)[1]), clave = desofus(/CLAVE_HOJA = desofus\("([^"]+)"\)/.exec(h)[1]);
const post = b => fetch(url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(b) }).then(r => r.json());

(async () => {
  if (process.argv.includes("--probar")) {
    const j = await post({ accion: "acc-check", pwd: "prueba-que-no-existe" });
    console.log(j.error === "sesion" ? "OK: el script publicado ya tiene acceso.gs." : "Todavía NO: el script publicado no conoce acc-check → " + JSON.stringify(j));
    return;
  }
  const fijar = (process.argv.find(a => a.startsWith("--fijar=")) || "").slice(8);
  if (fijar) {
    const { filas } = JSON.parse(fs.readFileSync(path.join(raiz, "NewFiles", "accesos-oeste.json"), "utf8")), claves = {};
    for (const k in filas) if (k === "pwd/super") claves.super = filas[k]; else if (k.indexOf("pwd/oeste/") === 0) claves[k.slice(10)] = filas[k];
    const j = await post({ accion: "acc-set", pwd: fijar, claves });
    console.log(j.ok ? `Listo: ${j.filas} contraseñas fijadas.` : "Error: " + JSON.stringify(j));
    return;
  }
  const { filas } = JSON.parse(fs.readFileSync(path.join(raiz, "NewFiles", "accesos-oeste.json"), "utf8"));
  const j = await post({ accion: "acc-seed", k: clave, filas });
  console.log(j.ok ? `Listo: ${j.filas} filas cargadas en la pestaña "acceso".` : j.error === "ya" ? "Ya estaba cargado (hay superusuario): no se cambió nada." : "Error: " + JSON.stringify(j));
})().catch(e => { console.error("Sin conexión:", e.message); process.exit(1); });
