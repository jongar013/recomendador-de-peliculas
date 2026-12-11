// Lector de Letterboxd: saca vistas, notas, me gusta y watchlist del ZIP de exportación y del RSS, sin duplicados.
// Solo abre los CSV que hacen falta: nunca lee profile.csv (trae el correo y otros datos personales).
import { unzipSync, strFromU8 } from 'fflate'

export interface Pelicula {
  titulo: string
  anio: number | null
  /** Nota de 0,5 a 5, o null si no la puntuó. */
  nota: number | null
  meGusta: boolean
  /** Id de TMDB cuando lo sabemos (el RSS lo trae). */
  tmdbId: number | null
}

export interface PerfilLetterboxd {
  vistas: Pelicula[]
  watchlist: Pelicula[]
}

const ARCHIVOS = ['watched.csv', 'ratings.csv', 'watchlist.csv', 'likes/films.csv']

export class ErrorLetterboxd extends Error {}

export function clave(titulo: string, anio: number | null): string {
  return `${titulo.trim().toLowerCase()}|${anio ?? ''}`
}

/** Lee el ZIP que da Letterboxd en Settings → Data → Export your data. */
export function leerZip(datos: Uint8Array): PerfilLetterboxd {
  let archivos: Record<string, Uint8Array>
  try {
    archivos = unzipSync(datos, { filter: (f) => ARCHIVOS.includes(f.name) })
  } catch {
    throw new ErrorLetterboxd('Este archivo no es un ZIP o está dañado.')
  }
  if (!archivos['watched.csv']) {
    throw new ErrorLetterboxd('Este ZIP no parece una exportación de Letterboxd: falta watched.csv.')
  }

  const filas = (nombre: string) => (archivos[nombre] ? leerCsv(strFromU8(archivos[nombre])) : [])
  const notas = new Map(filas('ratings.csv').map((f) => [clave(f.Name, anio(f.Year)), Number(f.Rating)]))
  const gustan = new Set(filas('likes/films.csv').map((f) => clave(f.Name, anio(f.Year))))

  const vistas = new Map<string, Pelicula>()
  for (const f of filas('watched.csv')) {
    const k = clave(f.Name, anio(f.Year))
    vistas.set(k, { titulo: f.Name, anio: anio(f.Year), nota: notas.get(k) ?? null, meGusta: gustan.has(k), tmdbId: null })
  }
  const watchlist = filas('watchlist.csv')
    .map((f) => ({ titulo: f.Name, anio: anio(f.Year), nota: null, meGusta: false, tmdbId: null }))
    .filter((p) => !vistas.has(clave(p.titulo, p.anio)))

  return { vistas: [...vistas.values()], watchlist }
}

/** Lee el RSS público (letterboxd.com/<usuario>/rss/): las últimas 50 entradas del diario. */
export function leerRss(xml: string): Pelicula[] {
  const pelis: Pelicula[] = []
  for (const item of xml.split('<item>').slice(1)) {
    const titulo = etiqueta(item, 'letterboxd:filmTitle')
    if (!titulo) continue // entradas de listas, no de películas
    const nota = etiqueta(item, 'letterboxd:memberRating')
    const tmdb = etiqueta(item, 'tmdb:movieId')
    pelis.push({
      titulo,
      anio: anio(etiqueta(item, 'letterboxd:filmYear')),
      nota: nota ? Number(nota) : null,
      meGusta: etiqueta(item, 'letterboxd:memberLike') === 'Yes',
      tmdbId: tmdb ? Number(tmdb) : null,
    })
  }
  return pelis
}

/** Suma al perfil del ZIP lo que trae el RSS: películas nuevas, notas más recientes e ids de TMDB. */
export function juntar(perfil: PerfilLetterboxd, rss: Pelicula[]): PerfilLetterboxd {
  const vistas = new Map(perfil.vistas.map((p) => [clave(p.titulo, p.anio), { ...p }]))
  // El RSS viene de más nueva a más antigua; se recorre al revés para que las nuevas queden al final, como en el ZIP.
  for (const r of [...rss].reverse()) {
    const k = clave(r.titulo, r.anio)
    const ya = vistas.get(k)
    if (!ya) {
      vistas.set(k, { ...r })
      continue
    }
    ya.tmdbId ??= r.tmdbId
    if (r.nota !== null) ya.nota = r.nota
    ya.meGusta ||= r.meGusta
  }
  return {
    vistas: [...vistas.values()],
    watchlist: perfil.watchlist.filter((p) => !vistas.has(clave(p.titulo, p.anio))),
  }
}

function anio(texto: string | null | undefined): number | null {
  const n = Number(texto)
  return texto && Number.isInteger(n) ? n : null
}

function etiqueta(xml: string, nombre: string): string | null {
  const m = xml.match(new RegExp(`<${nombre}>([\\s\\S]*?)</${nombre}>`))
  if (!m) return null
  return m[1]
    .replace(/^<!\[CDATA\[|\]\]>$/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .trim()
}

/** CSV con comillas, comas y saltos de línea dentro de los campos. Devuelve una fila por objeto. */
export function leerCsv(texto: string): Record<string, string>[] {
  const filas: string[][] = []
  let fila: string[] = []
  let campo = ''
  let entreComillas = false
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i]
    if (entreComillas) {
      if (c === '"' && texto[i + 1] === '"') { campo += '"'; i++ }
      else if (c === '"') entreComillas = false
      else campo += c
    } else if (c === '"') entreComillas = true
    else if (c === ',') { fila.push(campo); campo = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && texto[i + 1] === '\n') i++
      fila.push(campo); filas.push(fila); fila = []; campo = ''
    } else campo += c
  }
  if (campo || fila.length) { fila.push(campo); filas.push(fila) }

  const [cabecera, ...resto] = filas
  if (!cabecera) return []
  const nombres = cabecera.map((n) => n.replace(/^﻿/, ''))
  return resto
    .filter((f) => f.some((v) => v !== ''))
    .map((f) => Object.fromEntries(nombres.map((n, i) => [n, f[i] ?? ''])))
}
