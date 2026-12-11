// Plataformas de España (datos de JustWatch a través de TMDB): la lista para que cada persona marque las suyas,
// y dónde ver una película: incluida en la suscripción, gratis, en un canal de pago extra, de alquiler o de compra.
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
