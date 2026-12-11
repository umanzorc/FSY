/* Extrae el texto original de los manuales y lo inserta en "Mi semana FSY.html"
   entre /* MANUAL:INICIO *\/ y /* MANUAL:FIN *\/.

   Uso (requiere pdftotext):
     pdftotext -enc UTF-8 -layout Manuals/<lideres>.pdf      l.txt
     pdftotext -enc UTF-8 -layout Manuals/<participantes>.pdf p.txt
     node tools/extraer-manuales.js l.txt p.txt

   Los números de línea de abajo corresponden a esa salida de pdftotext. */
const fs = require("fs"), path = require("path");
const [lPath, pPath] = process.argv.slice(2);
const L = fs.readFileSync(lPath, "utf8").split(/\r?\n/), P = fs.readFileSync(pPath, "utf8").split(/\r?\n/);

/* ---------- Secciones ----------
   c: true  → solo la parte "Consejero" (se corta en el siguiente rol: Coordinador Auxiliar, etc.)
   r: [[ini, fin], …] rangos de líneas (1-based, inclusivos); fin null = automático */
const SEC = {
 // Manual para líderes
 L_rooms:[1083], L_tour:[1117], L_orientc:[1155], L_group:[1222], L_devo0:[1335], L_plan:[1385],
 L_bf:[1553], L_meet:[1575], L_reg:[1639,1880], L_meal:[1943], L_couns:[2013], L_comp:[2249],
 L_verse:{r:[[2345,2361]]}, L_orient:[2384], L_fhe:[2547], L_fhegames:[2613], L_goals:[2776],
 L_medit:[2894], L_rr:[2919], L_lights:[3117],
 L_devop:[3270], L_break:[3289], L_study:[3308], L_devom:[3364], L_live:[3422],
 L_love:[3604], L_class:[3661], L_banner1:[3713], L_banner:[3746], L_dance:[3813], L_rehe:[3841], L_party:[3881],
 L_sport:{r:[[4048,4058]]}, L_games:{r:[[4223,null],[4401,4552]]}, L_karaoke:[4606],
 L_bom:[4715], L_music:[4839], L_rev:[4867], L_testi:[4899],
 L_goals5:[4996], L_pfj:[5116], L_show:[5245], L_msg:{r:[[5264,5284]]}, L_home:{r:[[5285,5367]]},
 L_lights5:{r:[[3117,null],[5465,5507]]}, L_cam:{r:[[3051,3115]]},
 // Manual para el participante
 P_couns:{p:1,r:[[322,381]]}, P_comp:{p:1,r:[[382,428]]}, P_verse:{p:1,r:[[426,428]]}, P_goals:{p:1,r:[[447,509]]},
 P_rr1:{p:1,r:[[510,544]]}, P_devo2:{p:1,r:[[609,638]]}, P_study2:{p:1,r:[[639,773]]}, P_devom2:{p:1,r:[[774,783]]},
 P_live:{p:1,r:[[784,894]]}, P_love:{p:1,r:[[895,919]]}, P_class2:{p:1,r:[[920,928]]}, P_banner:{p:1,r:[[929,968]]},
 P_dance:{p:1,r:[[969,1015]]}, P_rr2:{p:1,r:[[1016,1043]]},
 P_devo3:{p:1,r:[[1097,1126]]}, P_study3:{p:1,r:[[1127,1171]]}, P_devom3:{p:1,r:[[1172,1181]]}, P_class3:{p:1,r:[[1182,1190]]},
 P_games:{p:1,r:[[1191,1287]]}, P_rr3:{p:1,r:[[1288,1317]]},
 P_devo4:{p:1,r:[[1358,1387]]}, P_study4:{p:1,r:[[1388,1431]]}, P_devom4:{p:1,r:[[1432,1442]]}, P_bom:{p:1,r:[[1443,1793]]},
 P_class4a:{p:1,r:[[1794,1802]]}, P_class4b:{p:1,r:[[1803,1811]]}, P_rev:{p:1,r:[[1812,1887]]}, P_music:{p:1,r:[[1888,1920]]},
 P_testi:{p:1,r:[[1921,1936]]}, P_rr4:{p:1,r:[[1937,1963]]},
 P_devo5:{p:1,r:[[2000,2029]]}, P_study5:{p:1,r:[[2030,2074]]}, P_goals5:{p:1,r:[[2075,2091]]}, P_devom5:{p:1,r:[[2092,2102]]},
 P_pfj:{p:1,r:[[2103,2131]]}, P_msg:{p:1,r:[[2132,2153]]}, P_home:{p:1,r:[[2154,2191]]}
};

/* ---------- Actividad → sección ---------- */
const MAP = {
 "d0-rooms":"L_rooms","d0-tour":"L_tour","d0-orient":"L_orientc","d0-group":"L_group","d0-devo":"L_devo0",
 "d0-plan":"L_plan","d0-name":"L_plan","d0-lights":"L_lights",
 "d1-bf":"L_bf","d1-meet":"L_meet","d1-reg":"L_reg","d1-lunch":"L_meal","d1-counselor":"L_couns","d1-company":"L_comp",
 "d1-verse":"L_verse","d1-orient":"L_orient","d1-fhe":"L_fhe","d1-fhegames":"L_fhegames","d1-dinner":"L_meal",
 "d1-goals":"L_goals","d1-medit":"L_medit","d1-rr":"L_rr","d1-lights":"L_lights",
 "d2-live":"L_live","d2-love":"L_love","d2-class":"L_class","d2-banner1":"L_banner1","d2-banner":"L_banner",
 "d2-dance":"L_dance","d2-rehe":"L_rehe","d2-party":"L_party",
 "d3-sport":"L_sport","d3-noon":"L_meal","d3-class":"L_class","d3-rehe":"L_rehe","d3-games":"L_games","d3-dinner":"L_karaoke",
 "d4-bom":"L_bom","d4-class1":"L_class","d4-class2":"L_class","d4-rev":"L_rev","d4-music":"L_music","d4-testi":"L_testi",
 "d5-goals":"L_goals5","d5-pfj":"L_pfj","d5-show":"L_show","d5-party":"L_party","d5-msg":"L_msg","d5-home":"L_home",
 "d5-lights":"L_lights5",
 "p1-couns":"P_couns","p1-comp":"P_comp","p1-verse":"P_verse","p1-goals":"P_goals","p1-rr":"P_rr1",
 "p2-devo":"P_devo2","p2-study":"P_study2","p2-devom":"P_devom2","p2-live":"P_live","p2-love":"P_love","p2-class":"P_class2",
 "p2-banner":"P_banner","p2-dance":"P_dance","p2-rr":"P_rr2",
 "p3-devo":"P_devo3","p3-study":"P_study3","p3-devom":"P_devom3","p3-class":"P_class3","p3-games":"P_games","p3-rr":"P_rr3",
 "p4-devo":"P_devo4","p4-study":"P_study4","p4-devom":"P_devom4","p4-bom":"P_bom","p4-c1":"P_class4a","p4-c2":"P_class4b",
 "p4-rev":"P_rev","p4-music":"P_music","p4-testi":"P_testi","p4-rr":"P_rr4",
 "p5-devo":"P_devo5","p5-study":"P_study5","p5-goals":"P_goals5","p5-devom":"P_devom5","p5-pfj":"P_pfj","p5-msg":"P_msg","p5-home":"P_home"
};
// Plantillas repetidas en los días 2 a 5
for(const d of [2,3,4,5]){
  Object.assign(MAP,{[`d${d}-meet`]:"L_meet",[`d${d}-devo`]:"L_devop",[`d${d}-bf`]:"L_break",[`d${d}-study`]:"L_study",
   [`d${d}-devom`]:"L_devom",[`d${d}-lunch`]:"L_meal",[`d${d}-medit`]:"L_medit",[`d${d}-lights`]:"L_lights"});
  if(d<5) MAP[`d${d}-rr`]="L_rr";
  if(d===2||d===4) MAP[`d${d}-dinner`]="L_meal";
}
MAP["d5-dinner"]="L_meal"; MAP["d5-lights"]="L_lights5";
// Reunión de coordinadores y coordinadores auxiliares (solo aparece en la vista del CA)
for(const d of [1,2,3,4]) MAP[`d${d}-cam`]="L_cam";
delete MAP["d3-lunch"]; delete MAP["d5-medit"]; // no existen en el horario

/* ---------- Limpieza ---------- */
const ROLE = /^\s*(Coordinador(es)?( [Aa]uxiliar(es)?)?( de ([Ss]esión|Logística|Alimentos))?|Matrimonio [Dd]irector( de [Ss]esión)?|Director de Sesión|Coordinadores de sesión)\s*$/;
const COUNS = /^\s*Consejeros?\s*$/;
const JUNK = /[§ƲǛȉǾƇ٪ɬȬȷ˛ɫ]|Imagen cortesía|Lightweave|Lorem ipsu|^\s*\d{4}\s*$|MANUAL PARA EL LÍDER|^\s*(DÍA|Día|Dia) [0-5]\s*$|^\s*Hora\s|(?<![\/.\w])[A-Za-zÁÉÍÓÚáéíóúñ?]{26,}/;
const PAGE = /^\s*\d{1,3}\s*$/;
const END = /[.!?:;”"’…]$/
const ind = s => s.match(/^\s*/)[0].length;

function rangeLines(src, [a, b], couns){
  const out = []; let seenC = false;
  for(let i = a; i <= (b || src.length); i++){
    const s = src[i-1]; if(s === undefined) break;
    if(b == null && i > a){
      const prev = out.filter(x => x.trim()).pop() || "";
      // "Responsable: … y" sigue en la línea siguiente: no es un rol nuevo
      if(couns && COUNS.test(s)){ seenC = true; continue; }
      if(couns && ROLE.test(s) && !/(\sy|,)\s*$/.test(prev)) break;
      // Empieza otra actividad (título seguido de "Duración:")
      if(i > a + 2 && /^[A-ZÁÉÍÓÚÑ¿¡]/.test(s) && !END.test(s.trim()) && src.slice(i, i + 4).some(x => /^\s*Duración:/.test(x))) break;
    }
    if(COUNS.test(s)) continue;
    out.push(s);
  }
  return out;
}

const HEND = /[.?:;,”"’]$/, UP = /^[A-ZÁÉÍÓÚÑ¿¡“"]/, LOW = /^[a-záéíóúñü(]/;
function clean(lines){
  const pages = [], items = []; let cur = null, gap = false;
  const flush = () => { if(cur){ items.push(cur); cur = null; } };
  const add = t => { cur.t += " " + t; cur.last = t; cur.lines++; gap = false; };
  for(const raw of lines){
    if(PAGE.test(raw)){ pages.push(+raw.trim()); continue; }
    if(JUNK.test(raw)) continue;
    const s = raw.replace(/[ﬀ-ﬆ]/g, m => ({"ﬁ":"fi","ﬂ":"fl","ﬀ":"ff"}[m]||"")).replace(/\s+$/,"");
    if(!s.trim()){ gap = true; continue; }
    const t = s.trim(), n = ind(s);
    if(t.startsWith("•")){ flush(); cur = {k:"b", ind:n, t:t.replace(/^•\s*/,""), last:t, lines:1}; gap = false; continue; }
    // Una línea que empieza en minúscula siempre continúa la anterior
    if(cur && LOW.test(t) && !END.test(cur.t)){ add(t); continue; }
    if(cur && cur.k === "b" && n >= cur.ind + 2 && n <= cur.ind + 6 && (!gap || !END.test(cur.t))){ add(t); continue; }
    if(cur && cur.k === "s" && n === cur.ind && !gap && !END.test(cur.t) && !(/^[A-ZÁÉÍÓÚÑ¿¡]/.test(t) && cur.last.length < 60)){ add(t); continue; }
    if(n >= 8 && (gap || !cur || cur.k !== "p" || END.test(cur.t))){ flush(); cur = {k:"s", ind:n, t, last:t, lines:1}; gap = false; continue; }
    // Bloque nuevo: tras un espacio, tras una línea corta sin puntuación (título) o tras el fin de una viñeta
    if(gap || !cur || (END.test(cur.t) && cur.k !== "p") || (UP.test(t) && cur.last.length < 50)){ flush(); cur = {k:"p", ind:n, t, last:t, lines:1}; gap = false; continue; }
    add(t);
  }
  flush();
  const out = [];
  for(const it of items){
    const t = it.t.replace(/\s{2,}/g," ").replace(/\*/g,"").replace(/:\s*:/g,":").replace(/([a-záéíóúñ])- ([a-záéíóúñ])/g,"$1$2").trim(); if(!t) continue;
    const dm = t.match(/^(.{3,90}?)\s+(Duración:.*)$/);
    if(dm){ out.push("## " + dm[1], "**Duración:** " + dm[2].replace(/^Duración:\s*/, "")); continue; }
    if(/^(Duración|Responsable):/.test(t)) out.push(t.replace(/^(Duración|Responsable):\s*/, "**$1:** "));
    else if(it.k === "b" || it.k === "s") out.push("- " + t);
    else if(t.length < 95 && !HEND.test(t) && !/^[“"(]/.test(t) && UP.test(t) && (!/!$/.test(t) || t.length < 45)
      && !/\b(1[89]|20)\d{2}\b|pág\.|Liahona|Ensign|New Era/.test(t)) out.push("## " + t);
    else out.push(t);
  }
  // Une los títulos de varias líneas, junta Duración y Responsable y quita párrafos repetidos
  const res = [], seen = new Set();
  for(const l of out){
    const p = res[res.length-1];
    if(p && l === p) continue;
    if(l.length > 60 || l.startsWith("## ")){ if(seen.has(l)) continue; seen.add(l); }
    if(p && p.startsWith("## ") && l.startsWith("## ") && /\s(de|del|a|al|la|el|los|las|y|con|en)$/.test(p)) { res[res.length-1] = p + " " + l.slice(3); continue; }
    if(p && p.startsWith("## ") && l.startsWith("## ") && res.length === 1) { res[0] = p + " " + l.slice(3); continue; }
    if(p && p.startsWith("**Duración:**") && l.startsWith("**Responsable:**")){ res[res.length-1] = p + " · " + l; continue; }
    res.push(l);
  }
  return {pages, out:res};
}

const sec = {};
for(const [k, v] of Object.entries(SEC)){
  const spec = Array.isArray(v) ? {c:true, r:v.map(a => [a, null])} : {c:!v.p, ...v};
  const src = v.p ? P : L, all = [], spans = [];
  for(const r of spec.r){
    // El número de página va arriba de cada página: la página inicial es el último número antes del rango.
    // Dentro del rango solo cuentan los números que siguen la secuencia (ignora números sueltos como "107").
    let i = r[0] - 1; while(i > 0 && !PAGE.test(src[i-1])) i--;
    const c = clean(rangeLines(src, r, spec.c)); all.push(...c.out);
    const seq = i > 0 ? [+src[i-1].trim()] : [];
    for(const p of c.pages) if(!seq.length || (p >= seq[seq.length-1] && p - seq[seq.length-1] <= 3)) seq.push(p);
    if(seq.length) spans.push([seq[0], seq[seq.length-1]]);
  }
  // Une rangos contiguos y arma "pág. 30", "págs. 30–31" o "págs. 80, 142–143".
  spans.sort((a, b) => a[0] - b[0]);
  const merged = [];
  for(const s of spans){ const m = merged[merged.length-1]; if(m && s[0] <= m[1] + 1) m[1] = Math.max(m[1], s[1]); else merged.push([...s]); }
  const one = merged.length === 1 && merged[0][0] === merged[0][1];
  const pg = !merged.length ? "" : (one ? "pág. " : "págs. ") + merged.map(([a, b]) => a === b ? a : a + "–" + b).join(", ");
  sec[k] = {b: v.p ? "p" : "l", pg, t: all};
}

/* ---------- Parte del coordinador auxiliar (vista CA) ----------
   De cada sección del manual de líderes: su título, duración y responsable, y el bloque
   "Coordinador Auxiliar". Solo las secciones que tienen ese bloque. Claves A_… en MSEC; MMAPCA: actividad → A_… */
const CAH = /^\s*Coordinador(es)? [Aa]uxiliar(es)?\s*$/;
const SIN_CA = new Set(["L_sport"]); // en el PDF va a dos columnas mezcladas con otra actividad: no sale limpio
const INDICE = /^- (Reflexiona y Repasa|Lectura de El Libro de Mormón|Estudio de El Libro de Mormón|Apagar las luces)$/; // índice del día que se cuela
function caLines(src, [a, b]){
  const intro = [], ca = []; let est = "intro";
  for(let i = a; i <= (b || src.length); i++){
    const s = src[i-1]; if(s === undefined) break;
    if(b == null && i > a + 2 && /^[A-ZÁÉÍÓÚÑ¿¡]/.test(s) && !END.test(s.trim()) && src.slice(i, i + 4).some(x => /^\s*Duración:/.test(x))) break;
    const sigue = /(\sy|,)$/.test((src[i-2] || "").trim()); // "Responsable: … y" sigue en la línea siguiente
    if(CAH.test(s) && !sigue){ est = "ca"; continue; }
    if((ROLE.test(s) || COUNS.test(s)) && !sigue){ est = "otro"; continue; }
    if(est === "intro") intro.push(s); else if(est === "ca") ca.push(s);
  }
  return {intro, ca};
}
const MAPCA = {};
for(const [k, v] of Object.entries(SEC)){
  if(!k.startsWith("L_") || SIN_CA.has(k)) continue;
  const rs = Array.isArray(v) ? v.map(a => [a, null]) : v.r, intro = [], ca = [];
  for(const r of rs){ const x = caLines(L, r); intro.push(...x.intro); ca.push(...x.ca); }
  const parte = clean(ca).out.filter(l => !INDICE.test(l));
  if(!parte.length) continue;
  // De la introducción solo el título y la línea de duración y responsable (el texto general ya está en la vista del consejero).
  const cab = clean(intro).out.filter((l, i) => i < 3 && (l.startsWith("## ") || l.startsWith("**")));
  sec["A_" + k.slice(2)] = {b: "l", pg: sec[k].pg, t: cab.concat(["## Coordinador auxiliar"], parte)};
}
for(const [id, k] of Object.entries(MAP)) if(sec["A_" + k.slice(2)]) MAPCA[id] = "A_" + k.slice(2);

/* Página del horario de cada día, para las actividades sin sección propia.
   Solo donde el número de página impreso es claro en el PDF (en el del participante faltan los
   números de varias páginas de horario, por eso los días 1 y 2 no llevan página). */
const HOR = {l:{d0:"pág. 29",d1:"págs. 41–42",d2:"págs. 83–84",d3:"págs. 104–105",d4:"págs. 121–122",d5:"págs. 129–130"},
             p:{d3:"pág. 48",d4:"pág. 65",d5:"pág. 99"}};

const js = "/* MANUAL:INICIO */\n/* Generado por tools/extraer-manuales.js: texto original de los manuales, sin imágenes ni íconos. */\n"
 + "const MSEC = " + JSON.stringify(sec) + ";\nconst MMAP = " + JSON.stringify(MAP) + ";\nconst MMAPCA = " + JSON.stringify(MAPCA) + ";\nconst MHOR = " + JSON.stringify(HOR) + ";\n/* MANUAL:FIN */";
const html = path.join(__dirname, "..", "Mi semana FSY.html");
const page = fs.readFileSync(html, "utf8");
if(!/\/\* MANUAL:INICIO \*\/[\s\S]*?\/\* MANUAL:FIN \*\//.test(page)) throw new Error("Faltan los marcadores MANUAL en el HTML");
fs.writeFileSync(html, page.replace(/\/\* MANUAL:INICIO \*\/[\s\S]*?\/\* MANUAL:FIN \*\//, () => js));
console.log("Secciones:", Object.keys(sec).length, "· actividades:", Object.keys(MAP).length, "· bytes:", js.length);
if(process.env.DUMP) for(const [k, v] of Object.entries(sec)) console.log("\n#### " + k + " " + v.pg + "\n" + v.t.join("\n"));
