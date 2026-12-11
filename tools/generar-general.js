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
R('const KEY = "fsy-consejero-v1" + SES.suf;', 'const KEY = "fsy-general-v1-c"+COMP + SES.suf;');
/* Misma hoja que la versión personal: la conexión viene del enlace "Copiar enlace de la versión general".
   Cada compañía guarda sus datos con el prefijo "c<N>/" y usa la clave general, que no puede leer los datos de la versión personal. */
R('const SK = "fsy-sync" + SES.suf, CONNK = "fsy-sync-conn", PFX = "", CP = "",', 'const SK = "fsy-general-sync-c"+COMP + SES.suf, CONNK = "fsy-general-conn", PFX = "c"+COMP+"/", CP = COMP,');
R('const syncOn = () => !!(SY.url && SY.k);', 'const syncOn = () => !!(SY.url && SY.k && COMP);');
R('m.href="manifest.webmanifest"', 'm.href="manifest-general.webmanifest"');
R('/* Antepone líneas (p. ej. el lugar de la compañía 36) al "what" de una actividad. */', '/* Antepone líneas (p. ej. lugares por compañía) al "what" de una actividad. */');
R("<!DOCTYPE html>", "<!DOCTYPE html>\n<!-- GENERADO por tools/generar-general.js a partir de \"Mi semana FSY.html\". No editar a mano. -->");

/* 3b. En la versión general no se usan "Ver mi plan completo" ni "Exportar / importar". */
R('<button class="btn pri" id="bSum">Ver mi plan completo</button>', '<button class="btn pri" id="bSum" hidden>Ver mi plan completo</button>');
R('<button class="btn" id="bData">Exportar / importar datos</button>', '<button class="btn" id="bData" hidden>Exportar / importar datos</button>');

/* 3b2. La versión general entra a la hoja con la clave general (acceso solo a datos de compañías). */
R('CLAVE_HOJA = desofus("NhINQjEPEA5qAgEUAg")', 'CLAVE_HOJA = desofus("NhINQjEPEAhZDCgPAxMIG0g")');
R('<button class="btn" id="bSync" hidden>Sincronizar</button>', '<button class="btn" id="bSync" hidden>Sincronizar</button>');

/* 3c. Sincronizar oculto: la conexión llega por el enlace. */

/* 3d. Selector de compañía (se guarda en el teléfono, aparte por sesión; solo las compañías de la sesión) y horario según la compañía. */
R('<div class="mode" role="group" aria-label="Vista">', '<label class="comp"><span class="comp-t">Compañía</span> <select id="comp" aria-label="Tu compañía"><option value="">Elige</option>'+Array.from({length:36},(_,i)=>'<option value="'+(i+1)+'">'+(i+1)+'</option>').join("")+'<option value="99">99 prueba</option></select></label>\n  <div class="mode" role="group" aria-label="Vista">');
R('.bar .mode{margin-bottom:10px}', '.bar .mode{margin-bottom:10px}\n.comp{display:flex;gap:clamp(4px,1.6vw,8px);align-items:center;margin-bottom:10px;color:#dfe8f7;font-weight:700;font-size:clamp(13px,3.7vw,16px);flex:0 1 auto;min-width:0}\n.fila .comp{margin-bottom:0}\n.comp select{min-height:clamp(36px,10vw,42px);width:clamp(54px,15vw,62px);border:0;border-radius:10px;padding:clamp(3px,.8vw,5px) clamp(3px,1.2vw,6px);font:700 clamp(13px,3.8vw,16px) "Source Sans 3",sans-serif;background:#fff;color:#1d3a6b;min-width:40px}\n@media(max-width:350px){.comp-t{display:none}}');
const AU = '[[1,4,"Salón General"],[5,8,"Cafetería"],[9,12,"Auditorio"],[13,16,"Sala de Conferencia"],[17,20,"Cancha de Juegos"],[21,24,"Aula 1, Edificio 5"],[25,28,"Aula 2, Edificio 5"],[29,32,"Aula 3, Edificio 5"],[33,36,"Aula 4, Edificio 5"]]';
R('/* ---------- Día y hora actuales ----------', `/* ---------- Compañía elegida (versión general) ---------- */
const COMP = (()=>{ try{ const n=+localStorage.getItem("fsy-general-company"+SES.suf); return (n>=1&&n<=SES.cias)||n===99? n : 0; /* 99 = compañía de pruebas */ }catch(e){ return 0; } })();
const TEMPLO = {"d1-temple":[["7:30 pm","8:30 pm",[1,19]],["8:30 pm","9:30 pm",[2,20]],["9:30 pm","10:30 pm",[3,21]]],
 "d2-temple":[["6:00 am","7:00 am",[4,22]],["7:00 am","8:00 am",[5,23]],["8:00 am","9:00 am",[6,24]]],
 "d2-temple2":[["8:30 pm","9:30 pm",[7,25]],["9:30 pm","10:30 pm",[8,26]]],
 "d3-temple":[["6:00 am","7:00 am",[9,27]],["7:00 am","8:00 am",[10,28]],["8:00 am","9:00 am",[11,29]]],
 "d3-temple2":[["8:30 pm","9:30 pm",[12,30]],["9:30 pm","10:30 pm",[13,31]]],
 "d4-temple":[["6:00 am","7:00 am",[14,32]],["7:00 am","8:00 am",[15,33]],["8:00 am","9:00 am",[16]]],
 "d5-temple":[["6:00 am","7:00 am",[17,34]],["7:00 am","8:00 am",[18,35]],["8:00 am","9:00 am",[36]]]};
const LUGAR = {"d2-live":[[1,9,"Salón General"],[10,19,"Auditorio"],[20,29,"Sala de Conferencia"],[30,36,"Cafetería"]],
 "d2-class":${AU},"d4-class1":${AU},
 "d4-testi":[[1,3,"Aula 1"],[4,6,"Aula 2"],[7,9,"Aula 3"],[10,12,"Aula 4"],[13,20,"Auditorio"],[21,28,"Patio #1 (si llueve, Cafetería)"],[29,36,"Salón Principal"]],
 "d5-pfj":[[1,12,"Salón General"],[13,18,"Auditorio"],[19,24,"Sala de Conferencia"],[25,30,"Cancha de Juegos"],[31,36,"Cafetería"]]};
if(COMP){
  const mm = t => { const m=/(\\d{1,2}):(\\d{2})\\s*(am|pm)/.exec(t)||[0,0,0,"am"]; return (+m[1])%12*60+(m[3]==="pm"?720:0)+(+m[2]); };
  DAYS.forEach(d=>{ d.acts = d.acts.flatMap(a=>{
    const tu = TEMPLO[a.id] && TEMPLO[a.id].find(x=>x[2].includes(COMP));
    if(TEMPLO[a.id]) return tu ? [{...a,t:tu[0],d:"60 min",title:"Visita al templo (compañía "+COMP+")",kind:"support",
      what:["**Tu compañía ("+COMP+") va al templo de "+tu[0]+" a "+tu[1]+".**"].concat(a.what.slice(2))}] : [];
    let w=a.what; const L=LUGAR[a.id], x=L&&L.find(r=>COMP>=r[0]&&COMP<=r[1]);
    if(x) w=w.map(l=>/^\\*\\*(Lugar|Salón) por compañía:\\*\\*/.test(l)? "**Tu compañía ("+COMP+"):** "+x[2]+"."+((l.match(/ Coordinan .*$/)||[""])[0]) : l);
    if(a.id==="d5-photo") w=w.map(l=>/^\\*\\*Turnos:\\*\\*/.test(l)? "**Tu compañía ("+COMP+"):** turno "+(COMP<18?"de 4:30 a 5:00 pm":COMP>18?"de 5:00 a 5:30 pm":"de 4:30 a 5:30 pm (la 18 aparece en los dos turnos; confirma)")+". Pasa primero la que esté lista." : l);
    return [{...a,what:w}];
  }).sort((p,q)=>mm(p.t)-mm(q.t)); });
}

/* ---------- Día y hora actuales ----------`);
R('if(!PANTALLA_SESION) connect().finally(syncStart);', 'if(!PANTALLA_SESION) connect().finally(syncStart);\n[...$("#comp").options].forEach(o=>{ if(+o.value>SES.cias && o.value!=="99") o.remove(); });\n$("#comp").value = COMP||"";\n$("#comp").addEventListener("change",e=>{ try{ localStorage.setItem("fsy-general-company"+SES.suf,e.target.value); sessionStorage.setItem("fsy-dia",cur); }catch(_){} location.reload(); });\nif(!COMP && SY.url) status("Elige tu compañía arriba para sincronizar con la hoja.");');
R('$("#h1").textContent = "Compañía 36";', '$("#h1").textContent = COMP? "Compañía "+COMP : "Elige tu compañía";');
R('<h1 id="h1">Compañía 36</h1>', '<h1 id="h1">Elige tu compañía</h1>');

/* 3e. El calendario usa la compañía elegida. */
R('const MI_CIA = 36;', 'const MI_CIA = COMP;');

/* 3f. La celebración del sábado también va en la general (versión oficial), pero SIN el modo prueba (?prueba=…). */
R('const prueba = (new URLSearchParams(location.search).get("prueba")||"").toLowerCase();', 'const prueba = ""; // la versión general no tiene modo prueba');

/* 3g. Las 3 sesiones conviven: sin ?sesion= en la URL se muestra una pantalla con un botón por sesión
   (cada botón abre general.html?sesion=<id>). "Cambiar región" (en el encabezado, solo se ve arriba del todo) vuelve a esa pantalla.
   La compañía elegida se guarda por sesión ("fsy-general-company" + sufijo de la sesión). */
R('const PANTALLA_SESION = false;', 'const PANTALLA_SESION = !new URLSearchParams(location.search).get("sesion");');
R('<header><small class="ver" id="ver">', `<div id="regiones" hidden><div class="reg-in"><p class="reg-t">Mi semana FSY</p><p class="reg-s">Elige tu sesión</p>
<a class="reg-b" href="?sesion=este" data-ses="este">SPS-ESTE</a><a class="reg-b" href="?sesion=centro" data-ses="centro">SPS-CENTRO</a><a class="reg-b" href="?sesion=oeste" data-ses="oeste">SPS-OESTE</a></div></div>
<header><small class="ver" id="ver">`);
R('<p class="cons" id="cons" hidden></p><button class="binfo bacc" id="bAcc" hidden></button></header>', '<p class="cons" id="cons" hidden></p><button class="binfo bacc" id="bAcc" hidden></button><a class="reg-cambiar" id="bRegion" href="general.html">Cambiar región</a></header>');
R('header{position:relative}', `header{position:relative}
#regiones{position:fixed;inset:0;z-index:50;background:var(--bg);display:grid;place-items:center;padding:24px 16px}
#regiones[hidden]{display:none}
body.en-regiones{overflow:hidden}
.reg-in{width:min(360px,100%);display:grid;gap:14px;text-align:center}
.reg-t{margin:0;font:800 15px Archivo,sans-serif;color:var(--mute);letter-spacing:.04em}
.reg-s{margin:0 0 6px;color:var(--mute)}
.reg-b{display:block;padding:18px;border-radius:14px;background:var(--deep);color:#fff;font:800 20px Archivo,sans-serif;letter-spacing:.05em;text-decoration:none;box-shadow:0 4px 14px rgba(0,0,0,.18)}
.reg-act{display:block;margin-top:4px;font:600 13px "Source Sans 3",sans-serif;letter-spacing:0;opacity:.9}
.reg-cambiar{display:inline-block;margin:4px 0 14px;color:#fff;border:1px solid rgba(255,255,255,.55);border-radius:10px;padding:6px 12px;font-weight:700;font-size:14px;text-decoration:none}`);
R('if(!PANTALLA_SESION) connect().finally(syncStart);', `if(PANTALLA_SESION){ $("#regiones").hidden=false; document.body.classList.add("en-regiones"); document.title="Elige tu sesión · FSY";
  /* "(semana actual)" solo en la sesión cuya semana (domingo a sábado) incluye hoy; después de la última, en ninguna. */
  const ahora=new Date(), act=SESIONES.find(x=>ahora>=x.desde && ahora<new Date(x.desde.getFullYear(),x.desde.getMonth(),x.desde.getDate()+7));
  if(act){ const b=document.querySelector('.reg-b[data-ses="'+act.id+'"]'); if(b) b.insertAdjacentHTML("beforeend",'<span class="reg-act">(semana actual)</span>'); } }
if(!PANTALLA_SESION) connect().finally(syncStart);`);

/* 4. Comprobación: no debe quedar nada personal. */
const resto = h.match(/Tu compañía \(36\)|compañía 36|fsy-consejero-v1/g);
if (resto) { console.error("Quedó texto personal: " + [...new Set(resto)].join(", ")); process.exit(1); }

fs.writeFileSync(path.join(root, "general.html"), h);
console.log("general.html generado (" + Math.round(h.length / 1024) + " KB).");

/* 4b. Versión de los consejeros auxiliares (ConsejeroAuxiliar.html): la general, pero se elige el grupo de CA (1, 2 y 3 · 4, 5 y 6 · … · ambulantes)
   en vez de la compañía; siempre SPS Oeste; vista CA y Participante. Sus notas y su contraseña usan el número 70+g (c71 … c83). */
{
  let c = h; const RC = (a, b) => { if (c.split(a).length !== 2) throw new Error("ConsejeroAuxiliar.html: no se encontró: " + a.slice(0, 80)); c = c.replace(a, () => b); };
  RC("const APP_CA = false;", "const APP_CA = true;");
  RC(`const COMP = (()=>{ try{ const n=+localStorage.getItem("fsy-general-company"+SES.suf); return (n>=1&&n<=SES.cias)||n===99? n : 0; /* 99 = compañía de pruebas */ }catch(e){ return 0; } })();`,
    `const GRUPO = (()=>{ try{ const g=+localStorage.getItem("fsy-ca-grupo"+SES.suf); return g>=1&&g<=13? g : 0; }catch(e){ return 0; } })();
const COMP = GRUPO ? 70+GRUPO : 0; /* notas y contraseña del grupo de CA: c71 … c83 */`);
  const sel = c.match(/<span class="comp-t">Compañía<\/span> <select id="comp" aria-label="Tu compañía">[\s\S]*?<\/select>/g);
  if (!sel || sel.length !== 1) throw new Error("ConsejeroAuxiliar.html: selector");
  c = c.replace(sel[0], () => `<span class="comp-t">CA</span> <select id="comp" aria-label="Tus compañías"><option value="">Elige</option>`
    + Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}">${3 * i + 1}, ${3 * i + 2}, ${3 * i + 3}</option>`).join("") + `<option value="13">Ambulantes</option></select>`);
  RC(`$("#comp").value = COMP||"";`, `$("#comp").value = GRUPO||"";`);
  RC(`localStorage.setItem("fsy-general-company"+SES.suf,e.target.value)`, `localStorage.setItem("fsy-ca-grupo"+SES.suf,e.target.value)`);
  RC(`status("Elige tu compañía arriba para sincronizar con la hoja.")`, `status("Elige tus compañías arriba para sincronizar con la hoja.")`);
  RC(`$("#h1").textContent = COMP? "Compañía "+COMP : "Elige tu compañía";`, `$("#h1").textContent = GRUPO? "CA "+grupoTxt(GRUPO) : "Elige tus compañías";`);
  RC(`const PANTALLA_SESION = !new URLSearchParams(location.search).get("sesion");`, "const PANTALLA_SESION = false; // ConsejeroAuxiliar.html: siempre SPS Oeste");
  RC(`<a class="reg-cambiar" id="bRegion" href="general.html">Cambiar región</a>`, "");
  RC(`m.href="manifest-general.webmanifest"`, `m.href="manifest-ca.webmanifest"`);
  RC("<title>Mi semana FSY</title>", "<title>Mi semana FSY · CA</title>");
  fs.writeFileSync(path.join(root, "ConsejeroAuxiliar.html"), c);
  console.log("ConsejeroAuxiliar.html generado (" + Math.round(c.length / 1024) + " KB).");
}

/* 5. Calendarios por compañía (cal/horario.json y cal/cNN.ics) a partir de la versión general. */
require("./generar-calendarios.js");
