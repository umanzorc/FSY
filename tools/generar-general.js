/* Genera general.html (versión para cualquier consejero) a partir de "Mi semana FSY.html".
   Quita lo personal de la compañía 36, pone los lugares y turnos de todas las compañías,
   agrega las visitas al templo de cada día y usa claves de almacenamiento propias
   (para no mezclar datos con la versión personal en el mismo sitio).
   Uso: node tools/generar-general.js   (desde la raíz del proyecto) */
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
let h = fs.readFileSync(path.join(root, "Mi semana FSY.html"), "utf8");

const R = (a, b) => {
  const n = h.split(a).length - 1;
  if (n !== 1) { console.error("No se encontró una sola vez (" + n + "): " + a.slice(0, 100)); process.exit(1); }
  h = h.replace(a, () => b);
};

/* 1. Lugares y turnos: de "tu compañía (36)" a la lista de todas las compañías. */
const AULAS = "1–4 Salón General · 5–8 Cafetería · 9–12 Auditorio · 13–16 Sala de Conferencia · 17–20 Cancha de Juegos · 21–24 Aula 1 · 25–28 Aula 2 · 29–32 Aula 3 · 33–36 Aula 4 (aulas en el Edificio 5)";
R('"**Tu compañía (36):** Cafetería (compañías 30–36, con la Hna. Canales). Coordinan Hellen Briones y Marcio Trejo."',
  '"**Lugar por compañía:** 1–9 Salón General · 10–19 Auditorio · 20–29 Sala de Conferencia · 30–36 Cafetería. Coordinan Hellen Briones y Marcio Trejo."');
R('"**Tu compañía (36):** Aula 4, Edificio 5 (compañías 33–36, con Josselin Gómez)."', '"**Salón por compañía:** ' + AULAS + '."');
R('"**Tu compañía (36):** Aula 4, Edificio 5 (compañías 33–36, con Luis García)."', '"**Salón por compañía:** ' + AULAS + '."');
R('"**Tu compañía (36):** Aula 4, Edificio 5 (confirma si cambian de salón)."', '"**Salón por compañía:** el mismo de la clase anterior (confirma con tu coordinador auxiliar)."');
R('"**Tu compañía (36):** Salón Principal (compañías 29–36, con 2 coordinadores). Coordinan Nicole Hernández y Edis Reyes."',
  '"**Lugar por compañía:** 1–3 Aula 1 · 4–6 Aula 2 · 7–9 Aula 3 · 10–12 Aula 4 · 13–20 Auditorio · 21–28 Patio #1 (si llueve, Cafetería) · 29–36 Salón Principal. Coordinan Nicole Hernández y Edis Reyes."');
R('"**Tu compañía (36):** Cafetería (compañías 31–36, con Luis García). Coordinan Michelle Bardales y Luis García."',
  '"**Lugar por compañía:** 1–12 Salón General · 13–18 Auditorio · 19–24 Sala de Conferencia · 25–30 Cancha de Juegos · 31–36 Cafetería. Coordinan Michelle Bardales y Luis García."');
R('"**Tu compañía (36):** turno de 5:00 a 5:30 pm (las compañías 1–18 van de 4:30 a 5:00). Pasa primero la que esté lista."',
  '"**Turnos:** compañías 1–18 de 4:30 a 5:00 pm y 18–36 de 5:00 a 5:30 pm. Pasa primero la que esté lista."');

/* 2. Visitas al templo: se quita la de la compañía 36 y se agrega una por día con todas las compañías. */
const ini = h.indexOf(' {id:"d5-temple"'), fin = h.indexOf(' {id:"d5-goals"');
if (ini < 0 || fin < ini) { console.error("No se encontró la visita al templo del Día 5."); process.exit(1); }
h = h.slice(0, ini) + h.slice(fin);

const T = (id, t, turnos, extra, d) => ` {id:"${id}",t:"${t}",d:"${d || "3 h"}",title:"Visitas al templo",kind:"gen",
  what:["**Turnos:** ${turnos}.","Busca si tu compañía está en la lista; las demás compañías siguen su horario normal.",${extra}
  "Que se pongan **ropa de domingo** y lleven su **recomendación**."],
  prep:["Si te toca, lleva tu recomendación y verifica la noche anterior quién tiene la suya."]},\n`;
const AM = '"Esa mañana se envía a bañar primero a esas compañías y desayunan primero.",';
const PM = '"Esas compañías se cambian para el templo lo más pronto posible después de la cena o la fiesta.",';
const add = (ancla, txt, antes) => { R(ancla, antes ? txt + ancla : ancla + "\n" + txt.replace(/\n$/, "")); };
add(' {id:"d1-goals"', T("d1-temple", "7:30 pm", "compañías 1 y 19 de 7:30 a 8:30 pm · 2 y 20 de 8:30 a 9:30 pm · 3 y 21 de 9:30 a 10:30 pm", PM), true);
add('BREAK("d2-bf","6:00 am"),', T("d2-temple", "6:00 am", "compañías 4 y 22 de 6:00 a 7:00 am · 5 y 23 de 7:00 a 8:00 am · 6 y 24 de 8:00 a 9:00 am", AM));
add(' MEDIT("d2-medit"', T("d2-temple2", "8:30 pm", "compañías 7 y 25 de 8:30 a 9:30 pm · 8 y 26 de 9:30 a 10:30 pm", PM, "2 h"), true);
add('BREAK("d3-bf","6:00 am"),', T("d3-temple", "6:00 am", "compañías 9 y 27 de 6:00 a 7:00 am · 10 y 28 de 7:00 a 8:00 am · 11 y 29 de 8:00 a 9:00 am", AM));
add(' rr("d3-rr"', T("d3-temple2", "8:30 pm", "compañías 12 y 30 de 8:30 a 9:30 pm · 13 y 31 de 9:30 a 10:30 pm", PM, "2 h"), true);
add('BREAK("d4-bf","6:00 am"),', T("d4-temple", "6:00 am", "compañías 14 y 32 de 6:00 a 7:00 am · 15 y 33 de 7:00 a 8:00 am · 16 de 8:00 a 9:00 am", AM));
add('BREAK("d5-bf","6:00 am"),', T("d5-temple", "6:00 am", "compañías 17 y 34 de 6:00 a 7:00 am · 18 y 35 de 7:00 a 8:00 am · 36 de 8:00 a 9:00 am", AM));

/* 3. Almacenamiento y manifiesto propios. */
R('const KEY = "fsy-consejero-v1";', 'const KEY = "fsy-general-v1";');
R('const SK = "fsy-sync",', 'const SK = "fsy-general-sync",');
R('m.href="manifest.webmanifest"', 'm.href="manifest-general.webmanifest"');
R('/* Antepone líneas (p. ej. el lugar de la compañía 36) al "what" de una actividad. */', '/* Antepone líneas (p. ej. lugares por compañía) al "what" de una actividad. */');
R("<!DOCTYPE html>", "<!DOCTYPE html>\n<!-- GENERADO por tools/generar-general.js a partir de \"Mi semana FSY.html\". No editar a mano. -->");

/* 3b. En la versión general no se usan "Ver mi plan completo" ni "Exportar / importar". */
R('<button class="btn pri" id="bSum">Ver mi plan completo</button>', '<button class="btn pri" id="bSum" hidden>Ver mi plan completo</button>');
R('<button class="btn" id="bData">Exportar / importar datos</button>', '<button class="btn" id="bData" hidden>Exportar / importar datos</button>');

/* 4. Comprobación: no debe quedar nada personal. */
const resto = h.match(/Tu compañía \(36\)|compañía 36|fsy-consejero-v1/g);
if (resto) { console.error("Quedó texto personal: " + [...new Set(resto)].join(", ")); process.exit(1); }

fs.writeFileSync(path.join(root, "general.html"), h);
console.log("general.html generado (" + Math.round(h.length / 1024) + " KB).");
