# Pelis de Barrio

Web que recomienda películas a partir de Letterboxd, para una persona sola o para un grupo.
Qué hace: [SPEC.md](SPEC.md). Cómo se ve: [DESIGN.md](DESIGN.md).

## Arrancarla en tu ordenador

Necesitas Node.js 20 o más nuevo (`node --version` para comprobarlo).

1. Abre una terminal en esta carpeta (`Escritorio\Proyectos\pelis-de-barrio`).
2. Instala lo necesario (solo la primera vez o cuando cambie `package.json`):
   ```
   npm install
   ```
3. Arranca la web y el servidor a la vez:
   ```
   npm run dev
   ```
4. Abre en el navegador la dirección que aparece (normalmente http://localhost:5173).

Para pararla, pulsa `Ctrl + C` en la terminal.

## Probar el lector de Letterboxd

1. En letterboxd.com: Settings, pestaña Data, Export your data. Se descarga un ZIP.
2. En la web, sube ese ZIP y, si quieres, escribe tu usuario para sumar lo visto después de exportar.

El ZIP se lee en el navegador y no se envía a ningún servidor. Si lo dejas en esta carpeta con su nombre
original (`letterboxd-....zip`), Git lo ignora y las pruebas automáticas lo usan.

## Otros comandos

| Comando | Para qué |
|---|---|
| `npm test` | Pasa las pruebas automáticas |
| `npm run build` | Revisa el código y prepara la versión para publicar (carpeta `dist/`) |
| `npm run tipos-cloudflare` | Regenera los tipos del servidor tras cambiar `wrangler.jsonc` |

## Claves

Hoy no hace falta ninguna. Cuando lleguen TMDB y la IA: copia `.dev.vars.example` como `.dev.vars` y rellénalo.
`.dev.vars` nunca se sube a Git.

## Publicar

Todavía no está publicada. Se publicará en Cloudflare Workers cuando Jon lo apruebe.
