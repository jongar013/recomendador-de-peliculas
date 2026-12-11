// Plataformas de España (datos de JustWatch a través de TMDB): la lista para que cada persona marque las suyas,
// dónde ver una película (incluida en la suscripción, gratis, canal de pago extra, alquiler o compra) y el buscador.
import { consultarTmdb } from './consultaTmdb'

const PAIS = 'ES'

export interface Plataforma {
  id: number
  nombre: string
  logo: string | null
  /** Canal de pago extra dentro de otra plataforma (p. ej. «MUBI Amazon Channel»). */
  canal: boolean
}

export interface Disponibilidad {
  /** Página de TMDB con los enlaces de JustWatch para verla. */
  enlace: string | null
  incluida: Plataforma[]
  gratis: Plataforma[]
  alquiler: Plataforma[]
  compra: Plataforma[]
}

interface ProveedorTmdb {
  provider_id: number
  provider_name: string
  logo_path?: string | null
  display_priorities?: Record<string, number>
  display_priority?: number
}

// Tiendas de alquiler o compra película a película: no son algo que «se tiene», así que no salen para marcar.
const TIENDA = /store|rakuten|amazon video|google play|microsoft|chili|tvcortos/i
const CANAL = /(amazon|apple tv) channel/i
// Las más habituales en España van primero, en este orden; el resto, por la popularidad que da TMDB.
const HABITUALES = [
  'netflix', 'amazon prime video', 'disney plus', 'hbo max', 'movistar plus+', 'filmin', 'apple tv', 'skyshowtime',
  'atres player', 'rtve', 'movistar plus+ ficción total', 'mubi', 'flixolé', 'pluto tv',
]
const orden = (p: ProveedorTmdb) => {
  const i = HABITUALES.indexOf(familia(p.provider_name))
  return i >= 0 ? i : 100 + (p.display_priorities?.[PAIS] ?? 999)
}

/** Nombre de la familia de una plataforma: «Netflix Standard with Ads» y «Netflix» son la misma. */
export function familia(nombre: string): string {
  return nombre
    .toLowerCase()
    .replace(/\s+(standard|basic)?\s*with ads$/i, '')
    .replace(/\s+/g, ' ')
    .trim()
}

const aPlataforma = (p: ProveedorTmdb): Plataforma => ({
  id: p.provider_id,
  nombre: p.provider_name.trim().replace(/\s+(Standard |Basic )?with Ads$/i, ''),
  logo: p.logo_path ?? null,
  canal: CANAL.test(p.provider_name),
})

/** GET /api/plataformas: las plataformas de España que se pueden tener, de más a menos conocidas. */
export async function listaPlataformas(token: string | undefined): Promise<Response> {
  if (!token) return Response.json({ error: 'Falta el token de TMDB en el servidor (.dev.vars).' }, { status: 503 })
  try {
    const datos = await consultarTmdb<{ results?: ProveedorTmdb[] }>(
      '/watch/providers/movie',
      { watch_region: PAIS, language: 'es-ES' },
      token,
    )
    const vistas = new Set<string>()
    const plataformas = (datos?.results ?? [])
      .filter((p) => !TIENDA.test(p.provider_name))
      .sort((a, b) => orden(a) - orden(b))
      .map(aPlataforma)
      .filter((p) => !vistas.has(familia(p.nombre)) && vistas.add(familia(p.nombre)))
    return Response.json({ plataformas }, { headers: { 'Cache-Control': 'public, max-age=86400' } })
  } catch (e) {
    console.error('Fallo al pedir la lista de plataformas:', (e as Error).message)
    return Response.json({ error: 'TMDB no ha respondido bien. Prueba en un rato.' }, { status: 502 })
  }
}

/** Dónde ver una película en España. Sin datos, devuelve todo vacío. */
export async function disponibilidad(tmdbId: number, token: string): Promise<Disponibilidad> {
  const datos = await consultarTmdb<{ results?: Record<string, Record<string, ProveedorTmdb[] | string>> }>(
    `/movie/${tmdbId}/watch/providers`,
    {},
    token,
  )
  const pais = datos?.results?.[PAIS] ?? {}
  const lista = (clave: string) => unicas(((pais[clave] as ProveedorTmdb[] | undefined) ?? []).map(aPlataforma))
  return {
    enlace: typeof pais.link === 'string' ? pais.link : null,
    incluida: lista('flatrate'),
    gratis: unicas([...lista('free'), ...lista('ads')]),
    alquiler: lista('rent'),
    compra: lista('buy'),
  }
}

function unicas(plataformas: Plataforma[]): Plataforma[] {
  const vistas = new Set<string>()
  return plataformas.filter((p) => !vistas.has(familia(p.nombre)) && vistas.add(familia(p.nombre)))
}

/** Plataformas del grupo (por familia) donde la película está incluida o gratis. */
export function enLasVuestras(d: Disponibilidad, delGrupo: Set<string>): string[] {
  return [...d.incluida, ...d.gratis].filter((p) => delGrupo.has(familia(p.nombre))).map((p) => p.nombre)
}

interface PeliBuscada {
  id: number
  title: string
  original_title?: string
  release_date?: string
  poster_path?: string | null
  popularity?: number
  vote_count?: number
}

/** GET /api/buscar?q=texto: películas que encajan con el título (en español u original), las más conocidas primero. */
export async function buscarPeliculas(q: string | null, token: string | undefined): Promise<Response> {
  if (!token) return Response.json({ error: 'Falta el token de TMDB en el servidor (.dev.vars).' }, { status: 503 })
  const texto = (q ?? '').trim()
  if (texto.length < 2 || texto.length > 100) {
    return Response.json({ error: 'Escribe al menos dos letras del título.' }, { status: 400 })
  }
  try {
    const datos = await consultarTmdb<{ results?: PeliBuscada[] }>(
      '/search/movie',
      { query: texto, language: 'es-ES', include_adult: 'false' },
      token,
    )
    const peliculas = (datos?.results ?? [])
      .sort((a, b) => (b.vote_count ?? 0) - (a.vote_count ?? 0))
      .slice(0, 8)
      .map((p) => ({
        tmdbId: p.id,
        titulo: p.title,
        tituloOriginal: p.original_title && p.original_title !== p.title ? p.original_title : null,
        anio: Number(p.release_date?.slice(0, 4)) || null,
        poster: p.poster_path ?? null,
      }))
    return Response.json({ peliculas })
  } catch (e) {
    console.error('Fallo al buscar en TMDB:', (e as Error).message)
    return Response.json({ error: 'TMDB no ha respondido bien. Prueba en un rato.' }, { status: 502 })
  }
}

/** GET /api/donde?id=123&mias=Netflix,Filmin: dónde ver esa película en España y si está en tus plataformas. */
export async function dondeVer(id: string | null, mias: string | null, token: string | undefined): Promise<Response> {
  if (!token) return Response.json({ error: 'Falta el token de TMDB en el servidor (.dev.vars).' }, { status: 503 })
  const tmdbId = Number(id)
  if (!Number.isInteger(tmdbId) || tmdbId <= 0) return Response.json({ error: 'Falta la película.' }, { status: 400 })
  const delGrupo = new Set((mias ?? '').split(',').map((n) => familia(n)).filter(Boolean).slice(0, 60))
  try {
    const d = await disponibilidad(tmdbId, token)
    return Response.json({ donde: d, enLasVuestras: enLasVuestras(d, delGrupo) })
  } catch (e) {
    console.error('Fallo al pedir dónde ver:', (e as Error).message)
    return Response.json({ error: 'TMDB no ha respondido bien. Prueba en un rato.' }, { status: 502 })
  }
}
