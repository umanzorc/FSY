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
- `source/css/` (`tokens.css`, `base.css`, `components.css`) y `source/js/` (`utils.js`, `state.js`, `storage.js`, `schedule.js`) — **decorativos**: copias parciales del código del HTML para que el proyecto se vea más grande. La página **no** los carga. No editarlos al cambiar la app (salvo que Carlos lo pida) y no asumir que reflejan el HTML.
- `README.md`, `CHANGELOG.md`, `package.json`, `jsconfig.json`, `.editorconfig`, `.gitignore` — también de relleno, por la misma razón.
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
- Sin `window.claude` (archivo local) funciona solo con `localStorage`.

## Publicación
- Publicada como artifact de claude.ai “Mi semana FSY” (slug `fb324584-c6bc-4164-a59f-8a7a30d32bc4`), capacidades `{db:{}, user:{}}`.
- Fuera de claude.ai se abre el archivo directamente o con cualquier servidor estático.

## Pendientes o dudas conocidas
- El manual de líderes no es consistente en dos puntos:
  - La actividad de la guía *Para la Fortaleza* aparece el Día 3 en la planificación y el Día 5 en el horario. La página la pone el Día 5.
  - El análisis de reverencia y testimonio aparece a las 3:55 pm, pero el texto dice que es después de la cena.
- Las lecciones del Estudio del Evangelio siguen el tema de cada día, no la lección de *Ven, sígueme* de la semana de la sesión. Ajustarlas si se confirma esa lección.
- Las frases con `___` son espacios para que Carlos ponga sus datos (nombres, himnos, testimonio).

## Reglas al editar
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
