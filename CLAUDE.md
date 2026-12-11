# Pelis de Barrio

## Qué es
Web que recomienda películas a partir de Letterboxd. Sirve para una persona sola o para un grupo de dos o más:
junta los Letterboxd de todos y propone películas que encajen con los gustos del grupo y que nadie haya visto.

## Tecnología
- Frontend: React 19 + Vite 8 + TypeScript, primero para móvil. Lectura de ZIP con fflate.
- Servidor: Cloudflare Workers con archivos estáticos (`@cloudflare/vite-plugin`): web y servidor arrancan juntos.
- Datos de películas: API de TMDB. Gustos: exportación ZIP de Letterboxd + RSS público del usuario.
- Pruebas: Vitest (`tests/`).

## Cómo arrancar
`npm install` y `npm run dev` (web y servidor juntos). `npm test` para las pruebas, `npm run build` para
revisar tipos y preparar `dist/`. Paso a paso en [README.md](README.md). En Claude Code: `.claude/launch.json`.

## Estructura
```
pelis-de-barrio/
├── .claude/              # Death Note, skills del proyecto y launch.json
├── src/
│   ├── components/       # PruebaLector (conectar Letterboxd), PruebaTmdb (resumen de Mi Letterboxd),
│   │                     # PruebaRecomendar, Grupo, MisVotadas, MisPlataformas, DondeVer y BuscadorDondeVer.
│   │                     # App.tsx: pestañas (Mis votadas, Recomendar, Dónde ver, Mi Letterboxd) y puesta al día
│   ├── lib/              # letterboxd.ts (lector ZIP + RSS), api.ts (llamadas al servidor), recomendador.ts (gustos),
│   │                     # guardado.ts (tus datos y los del grupo en el navegador, puesta al día con el RSS)
│   ├── App.tsx · main.tsx · styles.css (tokens de DESIGN.md)
├── functions/            # servidor: index.ts reparte /api; api/rss.ts, api/tmdb.ts (emparejar),
│                         # api/recomendar.ts (candidatos de TMDB), api/ia.ts (instrucciones y validación comunes),
│                         # api/gemini.ts (IA gratis, la que se usa), api/claude.ts (alternativa de pago),
│                         # api/plataformas.ts (lista de España y dónde ver) y api/consultaTmdb.ts (llamada común a TMDB)
│   └── worker-configuration.d.ts  # tipos generados con `npm run tipos-cloudflare` (no editar)
├── tests/                # pruebas del lector (con la exportación real si está) y de TMDB (simulado)
├── wrangler.jsonc        # ajustes de Cloudflare
├── .dev.vars.example     # nombres de las claves (.dev.vars es el .env de Cloudflare)
├── CLAUDE.md · AGENTS.md · SPEC.md · PRODUCT.md · DESIGN.md · README.md · PROMPT-PROYECTO.md
```
- El ZIP de Letterboxd se lee en el navegador; al servidor solo llegan peticiones con títulos o el usuario.
- Rutas del servidor: `GET /api/rss?usuario=<usuario>` y `POST /api/tmdb/emparejar` (máx. 12 películas por
  petición, por el límite de llamadas de Cloudflare; la web manda tandas) y `POST /api/recomendar`
  (1-8 personas con favoritas, flojas, vistas y plataformas; `excluir` para «otras 10»; `soloNuestrasPlataformas`)
  `GET /api/plataformas`, `GET /api/buscar?q=` y `GET /api/donde?id=&mias=`. Límite de Cloudflare gratis: 50 llamadas externas por petición (recomendar usa 12 + 30
  + 1-2). Las pruebas no cargan Cloudflare.
- Qué hace la app: [SPEC.md](SPEC.md). Dirección visual: [DESIGN.md](DESIGN.md) (cine de barrio clásico).
- [PRODUCT.md](PRODUCT.md): ficha del producto que usa la skill impeccable al diseñar.

## Reglas
- Jon no programa a mano: explicar los cambios en corto, en español y sin tecnicismos.
- Las claves (TMDB, IA) van en `.dev.vars` (el .env de Cloudflare) y solo en el servidor, nunca en el navegador ni en Git.
- Las exportaciones de Letterboxd son datos personales: no se suben a Git ni se guardan sin decirlo.
- No cambiar rutas del servidor ni nombres de `.dev.vars` sin preguntar. Probar que arranca tras cada cambio.
- Trabajo con varias IA:
  1. Claude Code es quien modifica el código.
  2. Gemini y el agente de Antigravity revisan, analizan y proponen; si programan, nunca en los mismos archivos a la vez que Claude.
  3. Antes de un cambio grande, punto de restauración con Git (commit).
  4. Nada de borrar, migrar bases de datos o desplegar sin que Jon lo revise y apruebe.
  5. Commits con el id del paso del Death Note entre corchetes, p. ej. `[DN-3]`.
  6. Commits y PR solo a nombre de Jon: sin «Co-Authored-By», «Generated with» ni firmas de IA, y sin cambiar el autor de Git.

## Skills
- Estructura y memoria: estructura-proyecto-simple, ponytail.
- Interfaz: antislop (+ antislop-ui, antislop-layoutmobile, antislop-human, antislop-copywriting), impeccable, design-taste-frontend, ux-writing, ux-heuristics.
- Servidor y datos: cloudflare:workers-development, claude-api (solo si se usa la alternativa de Claude).
- Pruebas: run, webapp-testing. Cierre: /cerrar-proyecto y security-audit.
- Instaladas en este proyecto (`.claude/skills`): tmdb (datos de TMDB), react-vite-best-practices,
  onboarding (primer uso corto) y privacy-policy (política de privacidad).
- Prompt completo por fases: [PROMPT-PROYECTO.md](PROMPT-PROYECTO.md).

## Decisiones tomadas
- Letterboxd se lee con el usuario (RSS, modo rápido: últimas 50) y, opcionalmente, el ZIP (historial completo).
  No se leen las páginas del perfil (frágil y contra sus condiciones). La API oficial no se concede a proyectos de
  recomendaciones, con IA ni personales (letterboxd.com/api-beta, revisado 6/12/2026): no proponerla salvo que cambie.
- Sin Docker: web en Cloudflare Workers con archivos estáticos y sin base de datos propia; Docker solo complicaría.
- Los grupos pueden ser de 1, 2 o más personas: la lógica se piensa para N desde el principio.
- TMDB se consulta en inglés (los títulos de Letterboxd están en inglés); acepta token largo o clave corta.
- Plataformas: datos de JustWatch vía TMDB para España; sin precios. En la lista para marcar no salen tiendas de
  alquiler; las habituales en España van primero (lista HABITUALES en api/plataformas.ts).
- Estilos: cada persona elige géneros y temas de película (terror, comedia, Navidad…); géneros de TMDB y
  temas por palabras clave de TMDB.
- Grupo en el mismo móvil, sin cuentas ni datos en el servidor; después llegarán el enlace de invitación (DN-17)
  y las cuentas de usuario (DN-18).
- Datos guardados solo en el móvil o navegador (Letterboxd, usuario y plataformas, tuyos y del grupo), con botón de
  borrar (DN-24, 11/12/2026). Los cambios asíncronos se guardan sobre lo último guardado (actualizar en App.tsx).
- Motor: TMDB da los candidatos reales y la IA (desde el servidor) elige y explica el porqué; la IA nunca
  añade títulos fuera de la lista, así no se inventa películas.
- IA: Gemini 3.5 Flash-Lite con el plan gratis de Google AI Studio (Jon eligió gratis frente a Opus 5.5, 11/12/2026)
  y salida JSON. No 3.8 Flash: en el plan gratis tardaba 45-75 s por consulta; Flash-Lite, 3-4 s con buenos porqués. En el plan gratis Google puede usar los datos enviados: decirlo en la política
  de privacidad (DN-12). Claude Opus 5.5 queda como alternativa de pago si solo hay ANTHROPIC_API_KEY.
  Sin clave o al pasar el límite gratis, recomienda por puntos (sin IA).

## Estado actual
El roadmap vivo está en `.claude/death-note.json` (panel Death Note).
Hecho: arranque, decisiones, esqueleto de la web (DN-9) y lector de Letterboxd ZIP + RSS con pruebas (DN-4).
Decidido también: el grupo usa el mismo móvil (enlace de invitación más adelante, DN-17).
Hecho también: modo rápido (DN-19) y emparejado con TMDB (DN-5): 218/218 de jongar01 con título exacto.
Motor de recomendaciones hecho y probado con IA (DN-6): Gemini Flash-Lite gratis, 3-4 s por búsqueda.
Hecho también: Mis votadas con filtros (DN-23), guardado en el móvil (DN-24) y Mis plataformas con dónde ver cada
recomendación (DN-21), buscador «Dónde ver» (DN-22) y modo grupo en el mismo móvil (DN-7).
Siguiente: estilos de hoy (DN-15) y diseño definitivo (DN-10).
