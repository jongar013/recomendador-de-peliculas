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

Van en el archivo `.dev.vars` de esta carpeta (si no existe, copia `.dev.vars.example` con ese nombre).
`.dev.vars` nunca se sube a Git. Después de cambiarlo, para la web (`Ctrl + C`) y vuelve a arrancarla.

- `TMDB_TOKEN`: necesario para buscar las películas en TMDB.
  1. Crea una cuenta gratis en themoviedb.org.
  2. Ve a Ajustes → API y pide una clave (tipo «Developer», uso personal).
  3. Copia el «API Read Access Token» (el largo, que empieza por `eyJ`) y pégalo tras `TMDB_TOKEN=`.
- `GEMINI_API_KEY`: la IA gratuita que elige las películas y explica el porqué (Gemini 3.5 Flash-Lite, rápido y gratis). Opcional:
  sin ella la web recomienda igual, pero sin IA y con un porqué más sencillo.
  1. Entra en aistudio.google.com/apikey con tu cuenta de Google.
  2. Acepta las condiciones y pulsa «Create API key». No hace falta tarjeta.
  3. Copia la clave y pégala tras `GEMINI_API_KEY=`.
  En el plan gratis Google puede usar lo que se le manda (títulos, notas y nombres del grupo) para mejorar sus
  productos, y hay un límite de consultas al día; al pasarlo, la web recomienda sin IA hasta el día siguiente.
- `ANTHROPIC_API_KEY`: alternativa de pago (Claude Opus 5.5, unos céntimos por búsqueda). Solo se usa si no hay
  clave de Gemini.
  1. Entra en console.anthropic.com con tu cuenta.
  2. En Billing (Facturación) añade un método de pago y algo de saldo (de pago por uso).
  3. En API Keys, crea una clave y pégala tras `ANTHROPIC_API_KEY=`.

## Publicar

Todavía no está publicada. Se publicará en Cloudflare Workers cuando Jon lo apruebe.
