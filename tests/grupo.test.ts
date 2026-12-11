// Pruebas del modo grupo: guardar personas en el móvil, marcar quién está hoy y prepararlas para recomendar.
import { describe, expect, it, vi, afterEach } from 'vitest'
import { YO, completarTmdb, nuevoInvitado, nuevosDatos, type DatosGuardados } from '../src/lib/guardado'
import { personasDeHoy } from '../src/lib/recomendador'
import type { PerfilLetterboxd } from '../src/lib/letterboxd'

const peli = (titulo: string, anio: number, nota: number | null) => ({ titulo, anio, nota, meGusta: false, tmdbId: null })
const ficha = (id: number) => ({ tmdbId: id, tipo: 'pelicula' as const, titulo: null, anio: null, poster: null, generos: [], exacta: true })
const mio: PerfilLetterboxd = { vistas: [peli('Memento', 2000, 5)], watchlist: [] }
const suyo: PerfilLetterboxd = { vistas: [peli('Amélie', 2001, 4.5), peli('Cats', 2019, 1)], watchlist: [] }

function conGrupo(): DatosGuardados {
  const d = { ...nuevosDatos(mio, 'jon', null), tmdb: { 'memento|2000': ficha(77) }, plataformas: ['Netflix'] }
  const ane = { ...nuevoInvitado('Ane', suyo, 'ane_lb'), tmdb: { 'amélie|2001': ficha(194), 'cats|2019': ficha(536869) }, plataformas: ['Filmin'] }
  return { ...d, grupo: [ane], activos: [YO, ane.id] }
}

afterEach(() => vi.unstubAllGlobals())

describe('modo grupo', () => {
  it('al volver a conectar tu Letterboxd no se pierde el grupo ni quién está hoy', () => {
    const antes = conGrupo()
    const despues = nuevosDatos(mio, 'jon', antes)
    expect(despues.grupo).toEqual(antes.grupo)
    expect(despues.activos).toEqual(antes.activos)
  })

  it('cada persona nueva tiene su id, sin fichas de TMDB y sin plataformas', () => {
    const a = nuevoInvitado('Ane', suyo, null)
    const b = nuevoInvitado('Leo', suyo, null)
    expect(a.id).not.toBe(b.id)
    expect(a).toMatchObject({ nombre: 'Ane', usuario: null, tmdb: {}, plataformas: [] })
  })

  it('prepara a todas las personas marcadas con sus gustos y plataformas', () => {
    const personas = personasDeHoy(conGrupo())
    expect(personas.map((p) => p.nombre)).toEqual(['Tú', 'Ane'])
    expect(personas[0]).toMatchObject({ plataformas: ['Netflix'], vistas: [77] })
    expect(personas[1].favoritas.map((f) => f.titulo)).toEqual(['Amélie'])
    expect(personas[1].flojas.map((f) => f.titulo)).toEqual(['Cats'])
    expect(personas[1].plataformas).toEqual(['Filmin'])
  })

  it('si hoy no estás tú, solo van las demás; sin nadie marcado, no va nadie', () => {
    const d = conGrupo()
    const ane = d.grupo![0].id
    expect(personasDeHoy({ ...d, activos: [ane] }).map((p) => p.nombre)).toEqual(['Ane'])
    expect(personasDeHoy({ ...d, activos: [] })).toEqual([])
  })

  it('sin grupo guardado (datos antiguos) eres solo tú', () => {
    const { grupo: _grupo, activos: _activos, ...antiguos } = conGrupo()
    expect(personasDeHoy(antiguos as DatosGuardados).map((p) => p.nombre)).toEqual(['Tú'])
  })

  it('busca en TMDB las películas de una persona del grupo', async () => {
    vi.stubGlobal('fetch', async (_: string, init: RequestInit) => {
      const { peliculas } = JSON.parse(String(init.body)) as { peliculas: unknown[] }
      return Response.json({ peliculas: peliculas.map(() => ficha(194)) })
    })
    const inv = await completarTmdb(nuevoInvitado('Ane', suyo, null))
    expect(Object.keys(inv.tmdb)).toEqual(['amélie|2001', 'cats|2019'])
    expect(inv.nombre).toBe('Ane')
  })
})
