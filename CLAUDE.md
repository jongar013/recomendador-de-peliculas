# Pelis de Barrio

## Qué es
Web que recomienda películas a partir de Letterboxd. Sirve para una persona sola o para un grupo de dos o más:
junta los Letterboxd de todos y propone películas que encajen con los gustos del grupo y que nadie haya visto.

## Tecnología (propuesta, se confirma en DN-9)
- Frontend: React + Vite + TypeScript, primero para móvil.
- Servidor: Cloudflare Pages + Functions (Worker) para guardar las claves de TMDB y de la IA.
- Datos de películas: API de TMDB. Gustos: exportación ZIP de Letterboxd + RSS público del usuario.

## Cómo arrancar
Todavía no hay código. Cuando exista el esqueleto (DN-9), aquí irán los comandos exactos
(`npm install`, `npm run dev`) y el README.md los explicará paso a paso.

## Estructura
Árbol propuesto (se crea cuando Jon lo apruebe, en DN-9):
```
pelis-de-barrio/
├── .claude/          # Death Note
├── src/
│   ├── components/   # pantallas y piezas de la interfaz (una por archivo)
│   └── lib/          # lector de Letterboxd, recomendador, llamadas al servidor
├── functions/        # servidor en Cloudflare: TMDB e IA con las claves en .env
├── public/           # iconos y archivos tal cual
├── .env.example      # nombres de las claves, sin valores
├── CLAUDE.md · AGENTS.md · SPEC.md · DESIGN.md · README.md
```
- Qué hace la app: [SPEC.md](SPEC.md). Dirección visual: [DESIGN.md](DESIGN.md) (cine de barrio clásico).
- [PRODUCT.md](PRODUCT.md): ficha del producto que usa la skill impeccable al diseñar.

## Reglas
- Jon no programa a mano: explicar los cambios en corto, en español y sin tecnicismos.
- Las claves (TMDB, IA) van en `.env` y solo en el servidor, nunca en el navegador ni en Git.
- Las exportaciones de Letterboxd son datos personales: no se suben a Git ni se guardan sin decirlo.
- No cambiar rutas del servidor ni nombres del `.env` sin preguntar. Probar que arranca tras cada cambio.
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
- Servidor y datos: cloudflare:workers-development, claude-api (si la IA ordena las recomendaciones).
- Pruebas: run, webapp-testing. Cierre: /cerrar-proyecto y security-audit.
- Instaladas en este proyecto (`.claude/skills`): tmdb (datos de TMDB), react-vite-best-practices,
  onboarding (primer uso corto) y privacy-policy (política de privacidad).
- Prompt completo por fases: [PROMPT-PROYECTO.md](PROMPT-PROYECTO.md).

## Decisiones tomadas
- Letterboxd se lee con el ZIP de exportación (historial completo) + RSS (lo visto después); no se leen las páginas del perfil, porque es frágil y va contra sus condiciones.
- Sin Docker: web en Cloudflare Pages con funciones del servidor y sin base de datos propia; Docker solo complicaría.
- Los grupos pueden ser de 1, 2 o más personas: la lógica se piensa para N desde el principio.
- Estilos: cada persona elige géneros y temas de película (terror, comedia, Navidad…); géneros de TMDB y
  temas por palabras clave de TMDB.
- Grupo en el mismo móvil, sin cuentas ni datos en el servidor; después llegarán el enlace de invitación (DN-17)
  y las cuentas de usuario (DN-18).
- Motor: TMDB da los candidatos reales y Claude (desde el servidor) elige y explica el porqué; la IA nunca
  añade títulos fuera de la lista, así no se inventa películas. Necesita clave de la API de Claude (de pago por uso).

## Estado actual
El roadmap vivo está en `.claude/death-note.json` (panel Death Note).
Hecho: arranque (Git, memoria, skills y prompt) y decisiones de lectura de Letterboxd y del motor.
Decidido también: el grupo usa el mismo móvil (enlace de invitación más adelante, DN-17).
Aún no hay código: el lector espera una exportación real de Letterboxd.
