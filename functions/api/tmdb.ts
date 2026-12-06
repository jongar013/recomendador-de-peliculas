// Empareja las películas de Letterboxd con TMDB: id, tipo (película o serie), título en español, año, póster y géneros.
// Usa el id de TMDB si el RSS lo trae; si no, busca por título y año, y si no hay película prueba con series (miniseries).
const API = 'https://api.themoviedb.org/3'
const MAX_POR_PETICION = 40 // Cloudflare limita las llamadas externas por petición: la web manda tandas de 40.

export interface PeliPedida {
  titulo: string
  anio: number | null
  tmdbId: number | null
}

export interface PeliTmdb {
  tmdbId: number | null
  tipo: 'pelicula' | 'serie' | null
  titulo: string | null
  anio: number | null
  poster: string | null
  generos: number[]
}

interface Resultado {
  id: number
  title?: string
  name?: string
  original_title?: string
  original_name?: string
  release_date?: string
  first_air_date?: string
  poster_path?: string | null
  genre_ids?: number[]
  genres?: { id: number }[]
}

class TokenNoValido extends Error {}

export async function emparejarConTmdb(request: Request, token: string | undefined): Promise<Response> {
  if (!token) {
    return Response.json({ error: 'Falta el token de TMDB en el servidor (.dev.vars).' }, { status: 503 })
  }

  const cuerpo = (await request.json().catch(() => null)) as { peliculas?: unknown } | null
  const peliculas = cuerpo?.peliculas
  if (!Array.isArray(peliculas) || peliculas.length === 0 || peliculas.length > MAX_POR_PETICION || !peliculas.every(esPedida)) {
    return Response.json({ error: `Manda entre 1 y ${MAX_POR_PETICION} películas con título y año.` }, { status: 400 })
  }

  try {
    const resultados = await Promise.all(peliculas.map((p) => emparejarUna(p, token)))
    return Response.json({ peliculas: resultados })
  } catch (e) {
    if (e instanceof TokenNoValido) {
      return Response.json({ error: 'El token de TMDB no es válido. Revisa TMDB_TOKEN en .dev.vars.' }, { status: 502 })
    }
    return Response.json({ error: 'TMDB no ha respondido bien. Prueba en un rato.' }, { status: 502 })
  }
}

async function emparejarUna(p: PeliPedida, token: string): Promise<PeliTmdb> {
  if (p.tmdbId) {
    const peli = await pedir(`/movie/${p.tmdbId}`, {}, token)
    if (peli) return convertir(peli, 'pelicula')
  }

  const buscar = async (tipo: 'movie' | 'tv', anio: number | null) => {
    const filtroAnio: Record<string, string> = anio ? { [tipo === 'movie' ? 'primary_release_year' : 'first_air_date_year']: String(anio) } : {}
    const datos = await pedir(`/search/${tipo}`, { query: p.titulo, ...filtroAnio }, token)
    return ((datos as { results?: Resultado[] } | null)?.results ?? []) as Resultado[]
  }

  // 1) película con su año exacto; 2) película sin año pero como mucho un año de diferencia; 3) serie con su año.
  const exacta = elegir(await buscar('movie', p.anio), p.titulo)
  if (exacta) return convertir(exacta, 'pelicula')
  if (p.anio) {
    const cercana = elegir(
      (await buscar('movie', null)).filter((r) => Math.abs(anioDe(r.release_date)! - p.anio!) <= 1),
      p.titulo,
    )
    if (cercana) return convertir(cercana, 'pelicula')
  }
  const serie = elegir(await buscar('tv', p.anio), p.titulo)
  if (serie) return convertir(serie, 'serie')

  return { tmdbId: null, tipo: null, titulo: null, anio: null, poster: null, generos: [] }
}

/** Prefiere el resultado cuyo título coincide; si ninguno coincide, el primero (TMDB ordena por relevancia). */
function elegir(resultados: Resultado[], titulo: string): Resultado | null {
  const buscado = normalizar(titulo)
  return (
    resultados.find((r) => [r.title, r.original_title, r.name, r.original_name].some((t) => t && normalizar(t) === buscado)) ??
    resultados[0] ??
    null
  )
}

function convertir(r: Resultado, tipo: 'pelicula' | 'serie'): PeliTmdb {
  return {
    tmdbId: r.id,
    tipo,
    titulo: r.title ?? r.name ?? null,
    anio: anioDe(r.release_date ?? r.first_air_date),
    poster: r.poster_path ?? null,
    generos: r.genre_ids ?? r.genres?.map((g) => g.id) ?? [],
  }
}

async function pedir(ruta: string, parametros: Record<string, string>, token: string): Promise<Resultado | null> {
  const url = new URL(API + ruta)
  url.search = new URLSearchParams({ language: 'es-ES', ...parametros }).toString()
  const respuesta = await fetch(url, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } })
  if (respuesta.status === 401) throw new TokenNoValido()
  if (respuesta.status === 404) return null
  if (!respuesta.ok) throw new Error(`TMDB ${respuesta.status}`)
  return (await respuesta.json()) as Resultado
}

function esPedida(p: unknown): p is PeliPedida {
  const x = p as PeliPedida
  return (
    typeof x === 'object' && x !== null && typeof x.titulo === 'string' && x.titulo.length > 0 && x.titulo.length < 300 &&
    (x.anio === null || Number.isInteger(x.anio)) && (x.tmdbId === null || Number.isInteger(x.tmdbId))
  )
}

function anioDe(fecha: string | undefined): number | null {
  const n = Number(fecha?.slice(0, 4))
  return n ? n : null
}

function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}
