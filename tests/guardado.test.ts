// Pruebas del guardado en el móvil, la puesta al día con el RSS y las estrellas de Mis votadas.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  borrarDatos, cargarDatos, completarTmdb, guardarDatos, nuevosDatos, pendientesDeTmdb, ponerAlDia, tmdbEnOrden,
  type DatosGuardados,
} from '../src/lib/guardado'
import { estrellas, notaEnTexto } from '../src/components/MisVotadas'
import type { PerfilLetterboxd } from '../src/lib/letterboxd'

const peli = (titulo: string, anio: number, nota: number | null = null) => ({ titulo, anio, nota, meGusta: false, tmdbId: null })
const perfil: PerfilLetterboxd = { vistas: [peli('Memento', 2000, 4.5), peli('Heat', 1995)], watchlist: [] }
const ficha = (id: number) => ({ tmdbId: id, tipo: 'pelicula' as const, titulo: `T${id}`, anio: 2000, poster: `/p${id}.jpg`, generos: [], exacta: true })

function almacenFalso() {
  const datos = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => datos.get(k) ?? null,
    setItem: (k: string, v: string) => void datos.set(k, v),
    removeItem: (k: string) => void datos.delete(k),
  })
  return datos
}

beforeEach(() => almacenFalso())
afterEach(() => vi.unstubAllGlobals())

describe('guardado en el móvil', () => {
  it('guarda, carga y borra', () => {
    expect(cargarDatos()).toBeNull()
    const d = nuevosDatos(perfil, 'jon', null)
    guardarDatos(d)
    expect(cargarDatos()).toEqual(d)
    borrarDatos()
    expect(cargarDatos()).toBeNull()
  })

  it('si el navegador no deja guardar, no rompe la web', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => { throw new Error('bloqueado') },
      setItem: () => { throw new Error('lleno') },
      removeItem: () => { throw new Error('bloqueado') },
    })
    expect(() => guardarDatos(nuevosDatos(perfil, null, null))).not.toThrow()
    expect(cargarDatos()).toBeNull()
    expect(() => borrarDatos()).not.toThrow()
  })

  it('ignora datos guardados rotos o de otra versión', () => {
    localStorage.setItem('pelis-de-barrio:datos:v1', '{roto')
    expect(cargarDatos()).toBeNull()
    localStorage.setItem('pelis-de-barrio:datos:v1', JSON.stringify({ version: 2 }))
    expect(cargarDatos()).toBeNull()
  })

  it('al volver a conectar conserva las fichas de TMDB ya buscadas', () => {
    const antes = { ...nuevosDatos(perfil, 'jon', null), tmdb: { 'memento|2000': ficha(77) } }
    const despues = nuevosDatos(perfil, 'jon', antes)
    expect(despues.tmdb['memento|2000'].tmdbId).toBe(77)
    expect(pendientesDeTmdb(despues).map((p) => p.titulo)).toEqual(['Heat'])
    expect(tmdbEnOrden(despues).map((f) => f.tmdbId)).toEqual([77, null])
  })
})

describe('puesta al día', () => {
  it('busca en TMDB solo las películas que faltan', async () => {
    const pedidas: string[] = []
    vi.stubGlobal('fetch', async (_: string, init: RequestInit) => {
      const { peliculas } = JSON.parse(String(init.body)) as { peliculas: { titulo: string }[] }
      pedidas.push(...peliculas.map((p) => p.titulo))
      return Response.json({ peliculas: peliculas.map(() => ficha(949)) })
    })
    const d = await completarTmdb<DatosGuardados>({ ...nuevosDatos(perfil, 'jon', null), tmdb: { 'memento|2000': ficha(77) } })
    expect(pedidas).toEqual(['Heat'])
    expect(d.tmdb['heat|1995'].tmdbId).toBe(949)
  })

  it('suma lo nuevo del RSS y actualiza notas', async () => {
    const rss = `<rss><item><letterboxd:filmTitle>Alien</letterboxd:filmTitle><letterboxd:filmYear>1979</letterboxd:filmYear>
      <letterboxd:memberRating>5.0</letterboxd:memberRating></item>
      <item><letterboxd:filmTitle>Heat</letterboxd:filmTitle><letterboxd:filmYear>1995</letterboxd:filmYear>
      <letterboxd:memberRating>4.0</letterboxd:memberRating></item></rss>`
    vi.stubGlobal('fetch', async () => new Response(rss))
    const { datos, nuevas } = await ponerAlDia(nuevosDatos(perfil, 'jon', null))
    expect(nuevas).toBe(1)
    expect(datos.perfil.vistas.map((p) => [p.titulo, p.nota])).toEqual([['Memento', 4.5], ['Heat', 4], ['Alien', 5]])
  })

  it('sin usuario no intenta leer el RSS', async () => {
    const fetchEspia = vi.fn()
    vi.stubGlobal('fetch', fetchEspia)
    const { nuevas } = await ponerAlDia(nuevosDatos(perfil, null, null))
    expect(nuevas).toBe(0)
    expect(fetchEspia).not.toHaveBeenCalled()
  })
})

describe('estrellas', () => {
  it('se pintan como en Letterboxd y se leen en voz alta', () => {
    expect(estrellas(5)).toBe('★★★★★')
    expect(estrellas(3.5)).toBe('★★★½')
    expect(estrellas(0.5)).toBe('½')
    expect(notaEnTexto(4.5)).toBe('4,5 estrellas')
    expect(notaEnTexto(1)).toBe('1 estrella')
  })
})
