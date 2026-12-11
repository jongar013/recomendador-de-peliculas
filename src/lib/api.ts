// Llamadas de la web al servidor (functions/). Devuelven datos o lanzan un error con un mensaje para la persona.
import type { Pelicula } from './letterboxd'
import type { PersonaParaRecomendar } from './recomendador'

export async function pedirRss(usuario: string): Promise<string> {
  const respuesta = await fetch(`/api/rss?usuario=${encodeURIComponent(usuario)}`)
  if (respuesta.ok) return respuesta.text()
  throw new Error(await mensajeDeError(respuesta, 'No se ha podido leer el RSS. Prueba en un rato.'))
}

export interface PeliTmdb {
  tmdbId: number | null
  tipo: 'pelicula' | 'serie' | null
  titulo: string | null
  anio: number | null
  poster: string | null
  generos: number[]
  /** false si el título no coincidía y se cogió lo más parecido. */
  exacta: boolean
}

const TANDA = 12 // lo máximo que acepta el servidor por petición (ver functions/api/tmdb.ts)
const A_LA_VEZ = 2

/** Empareja las películas con TMDB en tandas. Devuelve los resultados en el mismo orden. */
export async function emparejarConTmdb(
  pelis: Pelicula[],
  alAvanzar?: (hechas: number, total: number) => void,
): Promise<PeliTmdb[]> {
  const tandas: Pelicula[][] = []
  for (let i = 0; i < pelis.length; i += TANDA) tandas.push(pelis.slice(i, i + TANDA))

  const resultados: PeliTmdb[][] = new Array(tandas.length)
  let hechas = 0
  let siguiente = 0
  let fallo = false // si una tanda falla, las demás paran y no vuelven a pintar «Buscando…» encima del error
  const trabajar = async () => {
    while (!fallo && siguiente < tandas.length) {
      const n = siguiente++
      const respuesta = await fetch('/api/tmdb/emparejar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ peliculas: tandas[n].map(({ titulo, anio, tmdbId }) => ({ titulo, anio, tmdbId })) }),
      })
      if (fallo) return
      if (!respuesta.ok) {
        fallo = true
        throw new Error(await mensajeDeError(respuesta, 'No se ha podido consultar TMDB.'))
      }
      resultados[n] = ((await respuesta.json()) as { peliculas: PeliTmdb[] }).peliculas
      hechas += tandas[n].length
      alAvanzar?.(hechas, pelis.length)
    }
  }
  await Promise.all(Array.from({ length: Math.min(A_LA_VEZ, tandas.length) }, trabajar))
  return resultados.flat()
}

export interface Plataforma {
  id: number
  nombre: string
  logo: string | null
  /** Canal de pago extra dentro de otra plataforma. */
  canal: boolean
}

export interface Disponibilidad {
  enlace: string | null
  incluida: Plataforma[]
  gratis: Plataforma[]
  alquiler: Plataforma[]
  compra: Plataforma[]
}

export interface Recomendacion {
  tmdbId: number
  titulo: string
  anio: number | null
  poster: string | null
  generos: number[]
  porque: string
  paraQuien: string[]
  donde: Disponibilidad
  enLasVuestras: string[]
}

/** Lista de plataformas de España para marcar las tuyas (sin tiendas de alquiler o compra). */
export async function pedirPlataformas(): Promise<Plataforma[]> {
  const respuesta = await fetch('/api/plataformas')
  if (!respuesta.ok) throw new Error(await mensajeDeError(respuesta, 'No se ha podido cargar la lista de plataformas.'))
  return ((await respuesta.json()) as { plataformas: Plataforma[] }).plataformas
}

/** Pide al servidor 10 películas para el grupo. `excluir`: ids ya enseñados, para «otras 10». */
export async function pedirRecomendaciones(
  personas: PersonaParaRecomendar[],
  excluir: number[] = [],
  soloNuestrasPlataformas = false,
): Promise<{ recomendaciones: Recomendacion[]; conIa: boolean }> {
  const respuesta = await fetch('/api/recomendar', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ personas, excluir, soloNuestrasPlataformas }),
  })
  if (!respuesta.ok) throw new Error(await mensajeDeError(respuesta, 'No se han podido preparar las recomendaciones.'))
  return respuesta.json()
}

export interface PeliBuscada {
  tmdbId: number
  titulo: string
  tituloOriginal: string | null
  anio: number | null
  poster: string | null
}

/** Busca películas por título (en español u original). */
export async function buscarPeliculas(texto: string): Promise<PeliBuscada[]> {
  const respuesta = await fetch(`/api/buscar?q=${encodeURIComponent(texto)}`)
  if (!respuesta.ok) throw new Error(await mensajeDeError(respuesta, 'No se ha podido buscar. Prueba en un rato.'))
  return ((await respuesta.json()) as { peliculas: PeliBuscada[] }).peliculas
}

/** Dónde ver una película en España y en cuáles de tus plataformas está. */
export async function pedirDondeVer(tmdbId: number, mias: string[]): Promise<{ donde: Disponibilidad; enLasVuestras: string[] }> {
  const respuesta = await fetch(`/api/donde?id=${tmdbId}&mias=${encodeURIComponent(mias.join(','))}`)
  if (!respuesta.ok) throw new Error(await mensajeDeError(respuesta, 'No se ha podido saber dónde verla.'))
  return respuesta.json()
}

export const urlPoster = (ruta: string) => `https://image.tmdb.org/t/p/w185${ruta}`
export const urlLogo = (ruta: string) => `https://image.tmdb.org/t/p/w92${ruta}`

async function mensajeDeError(respuesta: Response, porDefecto: string): Promise<string> {
  const cuerpo = (await respuesta.json().catch(() => null)) as { error?: string } | null
  return cuerpo?.error ?? porDefecto
}
