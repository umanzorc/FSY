# Mi semana FSY — contexto del proyecto

> **Regla para Claude:** este es el archivo de contexto del proyecto. En **cada petición** de Carlos, actualízalo con lo que cambie (estructura, decisiones, pendientes) y agrega una línea con fecha al final, en “Historial”. `CLAUDE.md` solo lo importa (`@context.md`); no dupliques contenido allí.

## Qué es
Una página web de un solo archivo (`Mi semana FSY.html`) que funciona como agenda interactiva para un **consejero** de la conferencia FSY 2026 (Para la Fortaleza de la Juventud, Centroamérica, lema “Anda conmigo”). Se basa en dos PDF oficiales, que están en `Manuals/`:
- `Manuals/1794400896907_Manual_lideres_FSY_2026_1.pdf` — *Manual para líderes FSY 2026*
- `Manuals/1794400896917_MANUAL FSY 2026 Participantes_FSY_1.pdf` — *Manual para el participante FSY 2026*

Todo el texto está en español.

El dueño (Carlos) es desarrollador .NET/Blazor con experiencia; quiere respuestas breves y que la página le haga pensar lo menos posible: guiones listos para leer en voz alta.

## Archivos del proyecto
- `context.md` — este archivo (contexto vivo del proyecto).
- `CLAUDE.md` — solo importa `context.md` para que Claude Code lo cargue al iniciar.
- `Mi semana FSY.html` — **la aplicación real** (~287 KB, ~1 140 líneas; ~160 KB son el texto generado de los manuales). Todo el CSS y JS vive aquí.
- `Manuals/` — los PDF oficiales.
- `NewFiles/CARPETA FSY ESTE 2026.pdf` — **horario oficial de la sesión SPS Este 2026** (manda sobre el horario del manual) + compañerismos de consejeros y de coordinadores auxiliares, y el plan de cada actividad (responsables, salones por compañía). Tiene nombres de ~100 personas: está en `.gitignore`, no subirlo.
- Carlos es consejero de la **compañía 36**. En la app se muestran líneas “**Tu compañía (36):** …” con su salón/turno (helper `at()`).
- `source/css/` (`tokens.css`, `base.css`, `components.css`) y `source/js/` (`utils.js`, `state.js`, `storage.js`, `schedule.js`) — **decorativos**: copias parciales del código del HTML para que el proyecto se vea más grande. La página **no** los carga. No editarlos al cambiar la app (salvo que Carlos lo pida) y no asumir que reflejan el HTML.
- `README.md`, `CHANGELOG.md`, `package.json`, `jsconfig.json`, `.editorconfig`, `.gitignore` — también de relleno, por la misma razón.
- `index.html`, `manifest.webmanifest`, `sw.js`, `icon.svg` — **reales**: para GitHub Pages. `index.html` redirige a la app conservando el `#hash`; el manifiesto y el service worker (modo sin conexión, primero red y luego caché) solo se activan en `*.github.io`.
- `general.html` + `manifest-general.webmanifest` — **versión general** para cualquier consejero, **generada** por `tools/generar-general.js` desde `Mi semana FSY.html` (no editar a mano; regenerar después de cada cambio a la app). Diferencias: **selector de compañía** (1–36, guardado en `localStorage` `fsy-general-company`; al cambiar recarga). Con compañía elegida: solo muestra su visita al templo con su hora, cambia “Lugar por compañía” por “Tu compañía (N): …”, turno de foto, y ordena por hora. Usa **la misma hoja de Google** que la personal: la conexión llega por el enlace “Copiar enlace de la versión general” (botón en Sincronizar de la personal); datos con prefijo `c<N>/` (la 36 sin prefijo = comparte con Carlos). “Sincronizar”, “Exportar” y “Ver mi plan” ocultos. Además: sin las líneas “Tu compañía (36)” (en su lugar, lugares y turnos de todas las compañías), una actividad “Visitas al templo” por día con los turnos de todas las compañías (en vez de la del Día 5 de la 36), botones “Ver mi plan completo” y “Exportar / importar” ocultos, claves `localStorage` propias (`fsy-general-v1`, `fsy-general-sync`) para no mezclar datos con la personal en el mismo sitio, y su propio manifiesto. El script falla si queda texto de la compañía 36.
- **Enlaces:**  personal (Carlos y su compañera, sincronizado con su hoja) https://umanzorc.github.io/FSY/ · general https://umanzorc.github.io/FSY/general.html (cada consejero guarda en su teléfono; puede conectar su propia hoja con “Sincronizar”).
- `tools/generar-calendarios.js` — **real**: desde `general.html` genera `cal/horario.json` (eventos de las 36 compañías, con versión) y `cal/c01.ics`…`c36.ics` (suscripción iPhone, avisos 5 min antes y al empezar, refresco 15 min). Lo llama `generar-general.js`.
- `tools/calendarios.gs` — **real**: segundo archivo del mismo proyecto de Apps Script. `instalarCalendarios()` (una vez, a mano; requiere el servicio avanzado “Google Calendar API”) crea un calendario de Google público por compañía (la 36 primero), guarda su ID en la hoja (fila `c<N>/cal`) y sincroniza eventos por etiqueta `fsy` (crea, actualiza, borra; sin duplicar). Si se le acaba el tiempo sigue sola cada minuto; luego `revisarCalendarios()` cada hora aplica cambios si cambió la versión de `horario.json`.
- `tools/sincronizacion.gs` — **real**: Apps Script para la hoja de Google compartida (pestaña `datos`: clave | valor JSON | actualizado ms | quién). `doGet` devuelve todo; `doPost` hace upsert si el cambio es más nuevo. La `CLAVE` real **no** va en el repositorio.
- `tools/extraer-manuales.js` — **real**: genera el texto original de los manuales (`MSEC`, `MMAP`) y lo inserta en el HTML entre `/* MANUAL:INICIO */` y `/* MANUAL:FIN */`. Requiere `pdftotext` (viene con Git para Windows). Uso: `pdftotext -enc UTF-8 -layout <pdf> l.txt` (y `p.txt` para el del participante), luego `node tools/extraer-manuales.js l.txt p.txt`. Los números de línea del script corresponden a esa salida. No editar a mano el bloque generado.

## Cómo está hecha
- HTML + CSS + JS vanilla en un solo archivo, sin build ni dependencias (solo Google Fonts: Archivo y Source Sans 3).
- Todo el script va dentro de un bloque `{ … }` al final del `<body>`.
- Tema claro y oscuro con `light-dark()` y `:root[data-theme]`.
- Diseño móvil primero: la mayoría de las veces se usa en el teléfono.

## Estructura de datos (en el `<script>`)
- **Plantillas** de actividades repetidas: `DEVO_P`, `MEET`, `BREAK`, `LUNCH`, `DINNER`, `DEVO_M`, `CLASS`, `MEDIT`, `LIGHTS`, `rr()` (Reflexiona y repasa) y `study()` (Estudio del Evangelio).
- **`L`**: lecciones de 15 minutos del Estudio del Evangelio, dos por día (`d2a`, `d2b` … `d5b`).
- **`RQ`**: banco de preguntas para Reflexiona y repasa, por día.
- **`DAYS`**: vista del consejero, Día 0 al Día 5. Cada actividad: `{id, t, d, title, kind: "lead"|"support"|"gen", what: [], prep?: [], opts?: {label, multi, items: [{id, name, body: []}]}}`. Ids tipo `d1-goals`, `d3-games`.
- **`MORE`**: guion del botón “Ver más” de cada opción, indexado por id de opción. Formato de cada línea:
  - `## ` → subtítulo
  - `> ` → frase que el consejero dice (“Di: …”)
  - `- ` → viñeta
  - cualquier otra → párrafo
  - Helpers: `lessonScript()`, `gameScript()`, `rq()`.
- **`fields`** (opcional en una actividad): `{label, items: [{id, name}]}`. Muestra un campo de texto por item en vez de casillas; el valor va en `S.fields[id]`, aparece en la lista como “X de N asignados” y en “Ver mi plan completo”. Si existe `MORE[id]`, muestra su “Ver más”.
- **`SCRIPT`**: “Ver guion completo” de cada actividad que dirige el consejero, indexado por id de actividad, mismo formato.
- **`PDAYS`**: vista del participante (solo consulta). Cada actividad: `{id: "p1-…", t, d, title, expect: [], page?, link?}`. `link` apunta al id de la actividad en la vista del consejero.
- **`MSEC` / `MMAP`** (generados por `tools/extraer-manuales.js`, no editar a mano): `MMAP[idActividad]` → clave de sección; `MSEC[clave] = {b: "l"|"p", pg, t: []}` con el texto limpio del manual, en el mismo formato que `MORE`. En el manual de líderes se toma solo la parte “Consejero” de cada actividad. Si una actividad no tiene sección, la pestaña dice que solo aparece en el horario.
- El texto acepta `**negrita**` y `*cursiva*` y pasa por `md()`, que escapa el HTML primero.

## Interfaz
- **Opciones obligatorias** (`REQ` + `reqHTML()`, según manual de líderes): d0-plan (una dinámica o parecida), d1-company (al menos un juego), d1-fhegames (al menos un juego), d3-games (practicar todos). Muestra “Obligatorio: … Manual de líderes, págs.” en rojo; las demás dicen “Opcional.”. En la lista: “falta elegir (obligatorio)” u “opcional”.
- **Agregar a mi calendario** (`calPanel()`, compañía `MI_CIA`: 36 en la personal, la elegida en la general): iPhone → `webcal://…/cal/cNN.ics`; Android → `calendar.google.com/calendar/u/0?cid=<base64 id>` + pasos (Sincronizar y Notificaciones 5 min / a la hora). El ID sale de la hoja (`CALS`, `localStorage` `fsy-cals`).
- Modal: bloquea el scroll de la página de atrás (`body:has(.shade.on)`), encabezado con la X fijo arriba (sticky), y el botón “atrás” del teléfono lo cierra (`abrirModal()` agrega un paso al historial; `close()` hace `history.back()`).
- Versión general: al cambiar de compañía (recarga) se conserva el día elegido (`sessionStorage` `fsy-dia`).
- **Alertas** (botón “Activar alertas”, ambas versiones): pide permiso de notificaciones y avisa 5 min antes y al empezar cada actividad de hoy y mañana, con la siguiente (`programarAlertas()`, `avisar()` vía service worker). Solo con la app abierta o en segundo plano reciente: no hay servidor push, así que con la app cerrada pueden no llegar. En iPhone solo si la app está agregada a inicio (iOS 16.4+). En la general usa el horario de la compañía elegida.
- **Día y hora actuales:** la sesión empieza el **domingo 29 nov 2026 = Día 0** (`INICIO` en el script). Al abrir, se elige la pestaña de hoy (marcada “· hoy”) y se resalta con “Ahora” la última actividad que ya empezó (`marcarAhora()`, cada minuto). Usa la hora del teléfono.
- **Pestaña Manual:** siempre muestra página cuando se puede: secciones (82/82 con página; varias partes → “págs. 80, 142–143”), y para actividades sin sección, la página del horario del día (`MHOR`; en el manual del participante solo días 3–5 son fiables). Las que vienen del horario de la sesión (templo, refrigerio, Día 6) lo dicen. `d0-lights` lleva nota: el manual aplica del Día 1 al 5.
- Encabezado con el título (se va al hacer scroll) y barra fija (`.bar`) con el selector Consejero | Participante (`#mC`, `#mP`) y las pestañas de días (`#days`).
- La lista del día (`#list`) abre un modal (`#shade`, `#modal`):
  - Consejero: `openAct(id)` muestra qué hacer, preparación, guion completo, opciones con “Ver más”, notas y la casilla “Listo”.
  - Participante: `openPart(id)` muestra qué se espera y el botón “Ver mi parte como consejero”.
  - Ambos modales tienen dos pestañas (`tabs()`, `[data-tab]` / `[data-panel]`): la guía (“Qué hacer” / “Qué se espera”) y “Manual” (`manualHTML(id)`: texto original del manual de líderes en la vista consejero y del manual del participante en la vista participante).
- Botones de abajo: Ver mi plan completo (`summary()`), Notas generales y Exportar / importar JSON.

## Persistencia
- Estado `S = {choices, custom, notes, done, general, fields}`. `fields` guarda texto libre por id de campo (p. ej. `dv2`).
- Se guarda en `localStorage` (clave `fsy-consejero-v1`) y, como artifact de claude.ai, también en la capacidad `db`: `claude.use("db")` + `claude.use("user")`, documento `data/users/<id>/plan`.
- La vista elegida se guarda en `localStorage` con la clave `fsy-mode`.
- Sin `window.claude` (archivo local o GitHub Pages) funciona con `localStorage`.
- **Sincronización con Google Sheets** (botón “Sincronizar”, funciones `syncMark/push/pull/syncStart`): config en `localStorage` `fsy-sync` = `{url,k,by,ts,dirty}`. Cada dato se aplana a una clave (`notes/<id>`, `choices/<id>`, `custom/<id>`, `done/<id>`, `fields/<id>`, `general`); gana el más reciente por clave. Pull al abrir, cada 20 s con la página visible y al volver a ella; push 1,5 s después de cada cambio (los pendientes se guardan si no hay internet). El botón “Copiar enlace” lleva `#sync=<base64 {url,k}>` y configura el otro teléfono al abrirlo. Carlos y su compañera comparten **el mismo plan** (notas, elecciones y casillas).

## Publicación
- Publicada como artifact de claude.ai “Mi semana FSY”: https://claude.ai/artifact/Y26EvhnBkpwtpe862ubXtF (slug `fb324584-c6bc-4164-a59f-8a7a30d32bc4`), capacidades `{db:{}, user:{}}`. Desde otra conversación, publicar con `url` de ese enlace (si no, se crea uno nuevo).
- Git: repositorio local en la raíz (rama `main`). Falta publicarlo en GitHub desde GitHub Desktop (no hay `gh` instalado).
- Fuera de claude.ai se abre el archivo directamente o con cualquier servidor estático.

## Pendientes o dudas conocidas
- **Hoja conectada fija** (v1.006): URL de Apps Script y claves van en el código, ofuscadas (`HOJA`, `CLAVE_HOJA`; la general usa la clave general vía el generador). Botón “Sincronizar” oculto en ambas versiones. El repo es público: cualquiera con conocimientos puede sacar las claves (Carlos lo aceptó). El parámetro de compañía en la URL es `cia` (Google no permite `c`).
- **Etiqueta IA** (v1.007, constante `IA`): se muestra en los títulos de opciones de `AI_OPTS` (estudio, Reflexiona y repasa, nombre de compañía, reverencia, repaso de metas, Libro de Mormón), en todos los botones “Ver más” y “Ver guion completo”, y en “Análisis sugerido (IA)” de los juegos. Al agregar contenido propio nuevo, marcarlo igual.
- **“Levantarse y bañarse”** (plantilla `WAKE`, `ia:true`, etiqueta IA en la lista y “(sugerencia IA)” en el calendario): Día 1 5:15, Días 2/4/5 4:15, Día 3 3:55, Día 6 5:15; con la hora sugerida para los jóvenes (5:20; 5:30 el Día 6). **Pendiente: Carlos lo valida con los coordinadores.** Base del manual: el consejero no se baña en Tiempo para meditar (líderes pág. 74); el CA reparte las duchas (pág. 85); los jóvenes sí pueden bañarse en la noche (pág. 74).
- **Contenido creado por IA (no viene del manual):** lecciones del Estudio del Evangelio (`L`), banco de preguntas de Reflexiona y repasa (`RQ`), ideas de nombre/verso de la compañía (`nm1`–`nm4`), preguntas de análisis de reverencia (`r1`–`r4`) y de repaso de metas (`m1`–`m4`), opciones de cómo dirigir el análisis del Libro de Mormón (`b1`–`b3`, aunque la idea de que cada joven elija un tema sí está en el manual), los guiones “Ver más / Ver guion completo” (`MORE`, `SCRIPT`, redactados a partir del manual) y las conexiones con escrituras de los juegos. Los juegos, dinámicas y variaciones en sí sí son del manual.
- Juegos: todos los juegos y variaciones de la app están en el manual de líderes. Pero las **conexiones con el Evangelio** de los juegos de la noche de hogar y de la noche de juegos (Juan 10:27, Helamán 5:12, D. y C. 38:27, D. y C. 88:119, “el Salvador es el gran médico”) **no son del manual**: el manual solo da preguntas generales de análisis. Pendiente decidir si se quitan o se marcan como sugerencia propia.
- El manual de líderes no es consistente en dos puntos:
  - La actividad de la guía *Para la Fortaleza* aparece el Día 3 en la planificación y el Día 5 en el horario. El horario de la sesión confirma el Día 5.
  - Análisis de reverencia: el horario de la sesión lo pone a las 3:50 pm (antes de la comida cargada).
- Horario de la sesión, cosas por confirmar: la compañía 36 va al templo el Día 5 de 8:00 a 9:00 am (choca con Estudio del Evangelio y repaso de metas); en Día 4 la 2.ª clase no tiene salón propio en la carpeta; el documento de la Noche de juegos dice Día 5 pero el horario dice Día 3 (se dejó Día 3).
- App en línea: **https://umanzorc.github.io/FSY/** (GitHub Pages, rama `main`, raíz). El repo `umanzorc/FSY` es **público**: se ven los PDF de `Manuals/`, los nombres de coordinadores del HTML y `context.md`. Cada cambio se publica al hacer push (tarda 1–10 min).
- Si dos personas escriben **la misma nota** a la vez, gana la última (no se mezclan).
- Las lecciones del Estudio del Evangelio siguen el tema de cada día, no la lección de *Ven, sígueme* de la semana de la sesión. Ajustarlas si se confirma esa lección.
- Las frases con `___` son espacios para que Carlos ponga sus datos (nombres, himnos, testimonio).

## Reglas al editar
- **Flujo para cambiar el horario:** editar `Mi semana FSY.html` → `node tools/generar-general.js` (regenera general + calendarios) → commit → Push. Calendarios de Google se actualizan en ≤1 h; iPhone en ≤15 min tras publicar Pages. Nadie más tiene que hacer nada.
- **Versión visible:** número chiquito arriba a la derecha (`<small id="ver">`). **Subirlo 0.001 en cada cambio** que se publique (empezó en v1.005). Carlos lo usa para saber si ya se publicó.
- Después de cambiar `Mi semana FSY.html`, correr `node tools/generar-general.js` para actualizar `general.html`.
- Mantener la app en un solo archivo (`Mi semana FSY.html`), sin frameworks.
- Todo dato del usuario se escapa con `esc()` o se muestra con `textContent`.
- Probar en 420 px de ancho.
- No inventar contenido de los manuales: consultar los PDF de `Manuals/`.

## Historial
- 2026-11-24 — Se creó este archivo. Se anotó que los manuales están en `Manuals/` y que el HTML se llama `Mi semana FSY.html` (no `index.html`). Se agregaron `source/css`, `source/js` y archivos de relleno en la raíz (decorativos, no los usa la página).
- 2026-11-24 — Revisado `d1-counselor` contra los manuales (líderes págs. 54–59, participante págs. 14–15): la actividad no tiene opciones; es una lista fija + firma. Lo único por decidir es **asignar los devocionales matutinos del Día 2 al 5 (de dos en dos)**. Resuelto en la siguiente entrada.
- 2026-11-24 — `d1-counselor`: la asignación de devocionales pasó de casillas (`opts`) a campos de texto (`fields`), uno por día (`dv2`–`dv5`), para escribir los dos nombres. Nuevo `S.fields`. Se actualizó el guion. Republicado (versión 6).
- 2026-11-25 — Nueva pestaña “Manual” en cada actividad con el texto original (sin imágenes ni íconos), generado por `tools/extraer-manuales.js`. 122 de 163 actividades tienen sección; las demás (comidas del Día 0, tiempo libre, foto, y muchas del participante que solo están en el horario) muestran un aviso. La página pesa ~290 KB. Republicado (versión 7).
  - Las págs. que muestra la pestaña salen de los números impresos arriba de cada página del PDF. En las secciones donde la numeración salía mal, no se muestra la página.
- 2026-11-28 — Se analizó el proyecto y se creó `context.md` como archivo de contexto principal (contenido movido desde `CLAUDE.md`). `CLAUDE.md` quedó solo con `@context.md`. Regla: actualizar `context.md` en cada petición.
- 2026-11-28 — Horario adaptado a `NewFiles/CARPETA FSY ESTE 2026.pdf`. Cambios: Día 0 sesión de grupo 45 min y cena 5:35; Día 1 reunión 40 min; Día 4 reverencia 3:50, se quitó “Tiempo libre”, comida cargada 4:00, programa musical 6:00 (1 h 30, élder Giuffra), testimonios 8:00 (60 min), refrigerio 9:00, meditar 30 min; Día 5 visita al templo de la compañía 36 (8:00), devocional 50 min, cambio de ropa 2:45, foto 5:00–5:30 para la 36, mensaje final 9:00; nuevo **Día 6** (salida). Horas de lectura/luces separadas (`LIGHTS(id,t,luces)`). Temas de fiesta (Vaqueros / Navidad), salones de la compañía 36 y coordinadores responsables. Plantillas `MEET`, `DEVO_M`, `MEDIT` aceptan duración. Republicado (versión 8). Repo git local creado. Por error se creó también un artifact duplicado (https://claude.ai/artifact/J5i2fWNFHEV9nFniubYL7Y), pendiente de borrar si Carlos lo pide.
- 2026-11-28 — Carlos necesita sincronizar con su compañera en teléfonos sin sesión de claude.ai. Solución: hoja de Google + Apps Script (`tools/sincronizacion.gs`) como base de datos y la app en GitHub Pages instalable (manifiesto + service worker). Probado con una hoja simulada: lo escrito en un teléfono aparece en otro que abre el enlace `#sync=`. Repo publicado por Carlos en https://github.com/umanzorc/FSY. Republicado en claude.ai (versión 9).
- 2026-11-28 — Carlos activó Pages; el primer intento dio 404 porque el sitio aún se estaba construyendo. Verificado: el sitio y sus archivos responden 200.
- 2026-11-28 — Textos: se quitó el párrafo de “Exportar / importar datos” y el de “Sincronizar”; el botón “Copiar enlace para tu compañera” ahora dice “Copiar enlace”. Republicado en claude.ai (versión 10).
- 2026-11-28 — Se quitó el texto de ayuda de “Notas generales” (“Contactos, números de habitación…”). Republicado (versión 11).
- 2026-11-28 — Nueva versión general (`general.html`, generada por `tools/generar-general.js`) para los demás consejeros. Probada en el navegador: visitas al templo en los días 1 a 5 y sin datos de la compañía 36. `sw.js` ahora también guarda `general.html` (caché `fsy-v2`).
- 2026-11-28 — Revisados los juegos contra el manual de líderes (todos aprobados; ver Pendientes por las conexiones con escrituras). En `general.html` se ocultaron “Ver mi plan completo” y “Exportar / importar” (desde el generador).
- 2026-11-28 — Páginas en la pestaña Manual para todas las secciones y horarios; nota del Día 0 (sin jóvenes); actividades “solo de la sesión”. Resaltado del día y la actividad actual. Versión general: selector de compañía, horario según la compañía (templo, salones, foto) y la misma hoja que la personal con prefijo por compañía. Conexión de la hoja guardada aparte (`fsy-sync-conn`). Probado en navegador con fecha simulada. Republicado (versión 12).
- 2026-11-28 — Alertas de actividades + Día -1 de prueba. Clave protegida: (1) el script de Google tiene dos claves, `CLAVE` (todo) y `CLAVE_GENERAL` (solo filas `c<N>/` de la compañía que pide; no puede ver ni pisar los datos personales) — probado con hoja simulada; (2) la URL y las claves se guardan y viajan ofuscadas (`ofus`, enlace `#s=`), campos tipo contraseña. La versión general ya no comparte la 36 con Carlos (usa `c36/`). **Carlos debe pegar el nuevo `tools/sincronizacion.gs`, poner `CLAVE_GENERAL` y publicar una versión nueva de la misma implementación.** Republicado (versión 13).
- 2026-11-28 — v1.005: número de versión visible; cambio de compañía conserva el día; modal sin scroll de fondo, X siempre visible, botón atrás lo cierra; mensaje de guardado fuera de claude.ai (“Guardado solo en este teléfono.”) y aviso en la general si falta elegir compañía. Republicado (versión 14 del artifact).
- 2026-11-28 — v1.006: hoja de Google conectada en duro (sin configurar nada); probado contra la hoja real: clave personal OK; parámetro de compañía cambiado a `cia`. **Carlos debe volver a pegar `tools/sincronizacion.gs` y publicar Versión nueva.** Republicado (versión 15 del artifact).
- 2026-11-29 — v1.007: etiqueta morada “IA” en todo lo sugerido por IA. Republicado (versión 16 del artifact).
- 2026-11-29 — Carlos publicó el script nuevo; verificado contra la hoja real: clave personal OK, clave general con `cia` OK, general sin compañía rechazada. Pregunta sobre calendario: se recomendó **suscripción** a archivos `.ics` estáticos por compañía en GitHub Pages (se actualizan solos; iPhone bien; Android vía Google Calendar web, con avisos por calendario). Importar un `.ics` suelto duplica eventos al reimportar. Pendiente de que Carlos confirme si se hace.
- 2026-11-29 — Explicado a Carlos el límite de las alertas en Android: confiables con la app en pantalla; en segundo plano >5 min o pantalla apagada se retrasan o se pierden (congelamiento de pestañas, Doze, ahorro de batería); con la app o el navegador cerrados no llegan. Recomendado: calendario por suscripción como alerta principal.
- 2026-11-29 — Explicado el esfuerzo del calendario: iPhone ~3 toques (avisos incluidos); Android/Google Calendar ~2–3 min (agregar por URL, a veces en modo escritorio; activar sincronizar; poner notificaciones predeterminadas 5 min y a la hora, porque Google ignora las alarmas de calendarios suscritos; cambios tardan 8–24 h). Propuesto: suscripción + guía paso a paso en la app. Pendiente de confirmar.
- 2026-11-29 — Google Calendar no permite forzar la actualización de un calendario suscrito por URL (refresca cada 8–24 h). Opciones dadas: (1) volver a agregarlo con URL distinta (molesto); (2) recomendada si habrá cambios: Apps Script de Carlos crea/actualiza calendarios nativos de Google por compañía (públicos) → cambios casi inmediatos; iPhone vía iCal público de Google. Esperando decisión.
- 2026-11-29 — v1.008: calendarios por compañía (opción 2). Probado con simulación: 36 calendarios, 3492 eventos, segunda pasada sin cambios, cambios/borrados aplicados. **Carlos debe agregar `tools/calendarios.gs` al proyecto, activar Google Calendar API y ejecutar `instalarCalendarios` una vez.** Republicado (versión 17 del artifact).
- 2026-11-29 — `instalarCalendarios` falló con 404 porque `cal/horario.json` no estaba publicado (5 commits sin Push; Pages en v1.007). Solución: Push, esperar v1.008 y volver a ejecutar.
- 2026-11-29 — Carlos hizo Push y ejecutó `instalarCalendarios`. Verificado: `cal/horario.json` publicado (200); calendarios creados 2 de 36 (36 y 1) al momento de revisar. No requiere acción: sigue solo con `continuarCalendarios`.
- 2026-11-29 — v1.009: se quitó la leyenda “IA = …” de arriba (la etiqueta IA sigue en cada sugerencia) y se quitó el Día -1 de prueba. Calendarios sin cambios (misma versión). Republicado (versión 18 del artifact).
- 2026-11-29 — Pregunta sobre horas de levantarse/duchas: ningún documento da hora de levantarse ni horario de duchas. Manual líderes: “Desayuno / limpieza personal” 6:00–7:45 y el CA ayuda con la “asignación de las duchas” (no publicada); en Tiempo para meditar los jóvenes pueden ducharse, el consejero no. Carpeta: 5:00 am “enviar a bañar primero” a las compañías del templo; Día 3 aseo 12:00–12:40. Ofrecido agregar sugerencia “Levantarse y bañarse” con etiqueta IA; pendiente de respuesta.
- 2026-11-29 — v1.010: sugerencia IA “Levantarse y bañarse” en días 1–6 (app y calendarios: 3708 eventos, nueva versión → los calendarios de Google la agregan en la próxima revisión horaria). Quitados del panel de calendario: “Lo haces una sola vez…” y “Ya trae los avisos…”. Respondido: los jóvenes pueden bañarse de noche según manual de líderes, “Tiempo para meditar”, pág. 74. Republicado (versión 19 del artifact).
- 2026-11-29 — En Android, a Carlos no le sale “Agregar” porque su cuenta es la dueña de los 36 calendarios (ya están en su lista). Indicado: dejar visible solo “FSY · Compañía 36” y ponerle notificaciones. Falta probar con otra cuenta (p. ej. la compañera); riesgo: la versión móvil web de Calendar puede no mostrar “Agregar” (usar Sitio de escritorio). Plan B ofrecido: mostrar el ID del calendario con botón Copiar para “Suscribirse a un calendario”.
- 2026-11-29 06:25 — Verificado en los calendarios públicos de Google: c36 y c1 con 103 eventos (incluye 6 “Levantarse”); c12 en proceso. Avance 13/36 en 36 min (~100 min total): riesgo de tocar el límite de 90 min/día de triggers; si se detiene, Carlos ejecuta `continuarCalendarios` a mano (no cuenta para ese límite). Herramienta de verificación: leer `c<N>/cal` de la hoja y el iCal público `calendar.google.com/calendar/ical/<id>/public/basic.ics`.
- 2026-11-29 — Para usar Claude desde el teléfono: recomendado Remote Control (`/remote-control FSY 2026`, app Claude → Code; PC encendida). Alternativa: claude.ai/code con el repo de GitHub (sin `NewFiles/`, cambios vía rama/PR).
- 2026-11-29 — v1.011: opciones marcadas como obligatorias u opcionales según el manual. “Levantarse y bañarse” se mantiene en los calendarios (Carlos pidió no quitarlo). Republicado (versión 20 del artifact).
