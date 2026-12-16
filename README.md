# Recomendador de películas

Recomendador de películas para quien apunta lo que ve en [Letterboxd](https://letterboxd.com). Funciona para una persona sola o para un grupo de hasta 8 que quiere ver algo juntos. Propone 10 películas que no ha visto nadie del grupo, explica por qué encaja cada una y dice en qué plataforma se puede ver en España.

Todavía no está publicada: se prueba en local (ver «Arrancarla en tu ordenador»).

## Qué hace

- **Lee tu Letterboxd** de dos maneras: el ZIP que exportas desde la web (todo el historial, se lee en el navegador y no sale de tu móvil) o solo tu usuario (las últimas 50 películas, por el RSS público).
- **Recomienda 10 películas** a una persona o a un grupo en el mismo móvil, sin repetir ninguna que alguien haya visto.
- **Explica el porqué** de cada una con una frase.
- **Dónde verla:** marcas tus plataformas (Netflix, Prime Video, Filmin…) y la web te dice cuáles puedes ver con ellas. También tiene un buscador para cualquier película.
- **Mis votadas:** tus películas con filtros por nota.

Lo que todavía no hace: elegir el género que apetece hoy, invitar al grupo con un enlace ni tener cuentas de usuario. Están en el roadmap.

## Cómo recomienda

1. Coge tus favoritas (3,5 estrellas o más) y pide a [TMDB](https://www.themoviedb.org) las películas parecidas a cada una. En un grupo reparte a partes iguales entre las personas.
2. Quita las que alguien ya ha visto, las que tienen menos de 200 votos y las de adultos.
3. Puntúa las que quedan. Suben mucho las que salen de los gustos de varias personas a la vez y luego cuentan la nota y la popularidad. Se queda con las 30 mejores.
4. Una IA (Gemini, o Claude si no hay clave de Gemini) elige 10 de esas 30 y escribe el porqué.

La IA solo puede elegir películas de esa lista: si devuelve una que no está, se descarta, así que no se inventa títulos. Si falla o se pasa del límite de uso, la web recomienda igual con la puntuación del paso 3.

## Cómo está hecha

```
Navegador (React)  ──  /api/...  ──>  Worker de Cloudflare
  · lee el ZIP                          ├─ RSS de Letterboxd
  · guarda tus datos                    ├─ TMDB (películas y dónde ver)
                                        └─ Gemini o Claude (elige y explica)
```

- **Frontend:** React 19, TypeScript y Vite. Pensada primero para el móvil.
- **Servidor:** un Worker de Cloudflare con 6 rutas en `functions/`. Las claves de TMDB y de la IA solo están en el servidor; el navegador nunca las ve.
- **Datos:** sin base de datos. Lo tuyo y lo del grupo se guarda en el navegador y se puede borrar con un botón. El servidor no guarda nada.
- **Límite de Cloudflare:** el plan gratis permite 50 llamadas a otros servicios por petición. Por eso las películas se emparejan con TMDB en tandas de 12 y una recomendación usa 43 llamadas como mucho.
- **Pruebas:** 54 pruebas con Vitest. Simulan las respuestas de TMDB y de la IA, así que no gastan cuota.

## Arrancarla en tu ordenador

Necesitas Node.js 20 o más nuevo.

```
npm install
npm run dev
```

Abre la dirección que aparece (normalmente http://localhost:5173). Para pararla, `Ctrl + C`.

### Claves

Copia `.dev.vars.example` como `.dev.vars` y rellena:

- `TMDB_TOKEN` (obligatoria): crea una cuenta gratis en themoviedb.org, ve a Ajustes, API, y copia el «API Read Access Token».
- `GEMINI_API_KEY` (opcional): clave gratis de aistudio.google.com/apikey. En el plan gratis Google puede usar lo que se le envía (títulos, notas y nombres del grupo) para mejorar sus productos.
- `ANTHROPIC_API_KEY` (opcional, de pago): solo se usa si no hay clave de Gemini.

Sin clave de IA la web funciona igual, con un porqué más sencillo. `.dev.vars` nunca se sube a Git.

### Otros comandos

| Comando | Para qué |
|---|---|
| `npm test` | Pasa las pruebas |
| `npm run build` | Revisa los tipos y prepara la versión para publicar (`dist/`) |
| `npm run tipos-cloudflare` | Regenera los tipos del servidor tras cambiar `wrangler.jsonc` |

## Más detalle

- [SPEC.md](SPEC.md): qué hace cada pantalla.
- [DESIGN.md](DESIGN.md): dirección visual (cine de barrio clásico).

Datos de películas de [TMDB](https://www.themoviedb.org) y de plataformas de JustWatch a través de TMDB. Este proyecto no está respaldado ni certificado por TMDB ni por Letterboxd.
