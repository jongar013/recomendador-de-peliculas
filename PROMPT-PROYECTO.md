# Prompt del proyecto: Pelis de Barrio

Pega esto en un chat nuevo abierto en la carpeta `Proyectos\pelis-de-barrio`.

```
Vamos a construir Pelis de Barrio: una web, pensada primero para móvil, que recomienda películas a partir de
Letterboxd para una persona sola o para un grupo de dos o más. Junta los Letterboxd de todos y propone
películas que nadie haya visto y que encajen con los gustos del grupo, explicando por qué.

Antes de nada lee CLAUDE.md, SPEC.md, PRODUCT.md, DESIGN.md y el Death Note (.claude/death-note.json).
Háblame en español y sin tecnicismos: no programo a mano. Trabaja por fases y espera mi aprobación antes de
tocar código en cada una. Cada commit lleva el id del paso del Death Note entre corchetes.

FASE 1. Estudio (sin código)
- Público: usuarios de Letterboxd que no saben qué ver, solos o en grupo, en el móvil y de noche.
- Referentes: recomendadores de una sola persona y webs para elegir película en grupo. Dime qué hacen
  bien y qué nos diferencia (historiales reales de Letterboxd de todo el grupo + el porqué de cada película).
  Sin inventar cifras.

FASE 2. Definición
- Cierra conmigo las decisiones pendientes del Death Note: motor de recomendaciones (DN-6) y cómo se junta
  el grupo (DN-8). Dame opciones con ventajas e inconvenientes en lenguaje sencillo.
- Separa lo que entra en la primera versión de lo que queda para después (ver «Fuera de esta versión» en SPEC.md).
- Con la skill onboarding, diseña el camino más corto desde abrir la web hasta tener la lista de películas,
  incluido cómo explicar la exportación del ZIP de Letterboxd sin agobiar.

FASE 3. Diseño
- Sigue DESIGN.md (cine de barrio clásico: granate, crema y dorado; la entrada de papel como motivo).
- Usa impeccable o design-taste-frontend, con antislop, antislop-ui, antislop-layoutmobile, antislop-human y
  antislop-copywriting. Textos con ux-writing. Pantallas: inicio, añadir personas, resultados, con sus
  estados vacío, de carga y de error. Primero 360-430 px, zonas táctiles de 44 px, contraste AA.

FASE 4. Arquitectura (DN-9)
- React + Vite + TypeScript en Cloudflare Pages con funciones del servidor (cloudflare:workers-development,
  react-vite-best-practices). Las claves de TMDB y de la IA solo en el servidor, en .env.
- Lector de Letterboxd: ZIP de exportación (watched, ratings, diary, watchlist) + RSS público, sin duplicados.
- Emparejar cada película con TMDB por título y año (skill tmdb para consultar la API y sus referencias),
  con caché para no repetir llamadas.
- Enséñame el árbol de carpetas antes de crearlo (estructura-proyecto-simple, ponytail).

FASE 5. Desarrollo por fases, probando cada una en el navegador del móvil
1. Lector de Letterboxd con mi exportación real (DN-4).
2. Datos de TMDB (DN-5).
3. Recomendaciones para una persona (DN-6).
4. Modo grupo de 1 a N personas, sin que gane siempre la misma (DN-7, DN-8).
5. Interfaz completa (DN-10).

FASE 6. Pulido y cierre
- Pruebas con 1, 2 y 3 Letterboxd reales (run, webapp-testing).
- Auditoría de usabilidad, accesibilidad y textos (ux-heuristics, antislop).
- Política de privacidad con la skill privacy-policy y /cerrar-proyecto con security-audit.

Avisos legales y éticos:
- Las exportaciones de Letterboxd son datos personales: usarlas solo para recomendar, decir qué se guarda y
  cuándo se borra, y no subirlas a Git.
- Citar a TMDB como pide su licencia y aclarar que la web no es oficial de Letterboxd.
- No leer páginas de perfiles de Letterboxd (va contra sus condiciones): solo ZIP y RSS.
- Nada de cifras, testimonios o usuarios inventados.
```
