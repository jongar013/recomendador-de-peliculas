// Prepara los gustos de una persona para pedir recomendaciones: favoritas, las que puntuó bajo y todo lo que ha visto.
import type { PerfilLetterboxd } from './letterboxd'
import type { PeliTmdb } from './api'
import { YO, tmdbEnOrden, type DatosGuardados } from './guardado'

export interface PeliPersona {
  tmdbId: number
  titulo: string
  anio: number | null
  nota: number | null
}

export interface PersonaParaRecomendar {
  nombre: string
  favoritas: PeliPersona[]
  flojas: PeliPersona[]
  vistas: number[]
  plataformas?: string[]
}

const MAX_FAVORITAS = 20
const MAX_FLOJAS = 10

/** `resultados` va en el mismo orden que `perfil.vistas` (es lo que devuelve emparejarConTmdb). */
export function personaParaRecomendar(
  nombre: string,
  perfil: PerfilLetterboxd,
  resultados: PeliTmdb[],
  plataformas: string[] = [],
): PersonaParaRecomendar {
  const emparejadas = perfil.vistas
    .map((p, i) => ({ p, r: resultados[i], orden: i }))
    .filter(({ r }) => r?.tmdbId !== null && r?.tmdbId !== undefined)

  const comoPeli = ({ p, r }: (typeof emparejadas)[number]): PeliPersona => ({ tmdbId: r.tmdbId!, titulo: p.titulo, anio: p.anio, nota: p.nota })
  const soloPeliculas = emparejadas.filter(({ r }) => r.tipo === 'pelicula') // TMDB solo recomienda a partir de películas

  // Favoritas: las mejor puntuadas o con me gusta (3,5 o más); si hay pocas, se completa con las más recientes.
  const puntuacion = (x: (typeof emparejadas)[number]) => (x.p.nota ?? (x.p.meGusta ? 4 : 0)) + (x.p.meGusta ? 0.5 : 0)
  const buenas = soloPeliculas.filter((x) => puntuacion(x) >= 3.5).sort((a, b) => puntuacion(b) - puntuacion(a) || b.orden - a.orden)
  const recientes = soloPeliculas.filter((x) => x.p.nota === null && !x.p.meGusta).sort((a, b) => b.orden - a.orden)
  const favoritas = [...buenas, ...recientes].slice(0, MAX_FAVORITAS).map(comoPeli)

  const flojas = emparejadas
    .filter(({ p }) => p.nota !== null && p.nota <= 2)
    .sort((a, b) => a.p.nota! - b.p.nota!)
    .slice(0, MAX_FLOJAS)
    .map(comoPeli)

  return { nombre, favoritas, flojas, vistas: emparejadas.map(({ r }) => r.tmdbId!), plataformas }
}

/** Las personas marcadas para hoy (tú y/o las del grupo), listas para pedir recomendaciones. */
export function personasDeHoy(datos: DatosGuardados): PersonaParaRecomendar[] {
  const activos = datos.activos ?? [YO]
  const yo = activos.includes(YO) ? [personaParaRecomendar('Tú', datos.perfil, tmdbEnOrden(datos), datos.plataformas ?? [])] : []
  const otros = (datos.grupo ?? [])
    .filter((g) => activos.includes(g.id))
    .map((g) => personaParaRecomendar(g.nombre, g.perfil, tmdbEnOrden(g), g.plataformas ?? []))
  return [...yo, ...otros]
}
