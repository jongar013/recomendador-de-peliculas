# AGENTS.md: Pelis de Barrio

El contexto completo del proyecto está en `CLAUDE.md`: léelo antes de hacer nada.
El roadmap está en `.claude/death-note.json`. Qué hace la app: `SPEC.md`. Dirección visual: `DESIGN.md`.

## Reglas para que las IA no se pisen
1. Claude Code es quien modifica el código.
2. Gemini y el agente de Antigravity revisan, analizan y proponen; si programan, nunca en los mismos archivos a la vez que Claude.
3. Antes de un cambio grande, punto de restauración con Git (commit).
4. Nada de borrar, migrar bases de datos o desplegar sin que el usuario lo revise y apruebe.
5. Commits con el id del paso del Death Note entre corchetes, p. ej. `[DN-3]`.
6. Commits y PR solo a nombre del usuario: sin «Co-Authored-By», «Generated with» ni firmas de IA, y sin cambiar el autor de Git.

Además: las claves van en `.dev.vars` (solo en el servidor) y las exportaciones de Letterboxd no se suben a Git.

## Skills recomendadas
estructura-proyecto-simple, ponytail, antislop, antislop-ui, antislop-layoutmobile, antislop-human,
antislop-copywriting, impeccable, design-taste-frontend, ux-writing, ux-heuristics,
cloudflare:workers-development, claude-api, run, webapp-testing, security-audit, cerrar-proyecto.
Instaladas en este proyecto (`.claude/skills`): tmdb, react-vite-best-practices, onboarding, privacy-policy.
