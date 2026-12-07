// Pruebas de las tandas hacia /api/tmdb/emparejar: orden de los resultados y que un fallo pare el resto.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { emparejarConTmdb } from '../src/lib/api'
import type { Pelicula } from '../src/lib/letterboxd'

const pelis = (n: number): Pelicula[] =>
  Array.from({ length: n }, (_, i) => ({ titulo: `Peli ${i}`, anio: 2000, nota: null, meGusta: false, tmdbId: null }))

afterEach(() => vi.unstubAllGlobals())

describe('emparejarConTmdb (web)', () => {
  it('manda tandas de 12 y devuelve los resultados en el mismo orden', async () => {
    const tamanos: number[] = []
    vi.stubGlobal('fetch', async (_: string, init: RequestInit) => {
      const { peliculas } = JSON.parse(init.body as string) as { peliculas: { titulo: string }[] }
      tamanos.push(peliculas.length)
      await new Promise((r) => setTimeout(r, Math.random() * 5))
      return Response.json({ peliculas: peliculas.map((p) => ({ titulo: p.titulo })) })
    })
    const avances: number[] = []
    const r = await emparejarConTmdb(pelis(30), (hechas) => avances.push(hechas))
    expect(tamanos.sort()).toEqual([12, 12, 6].sort())
    expect(r.map((x) => x.titulo)).toEqual(pelis(30).map((p) => p.titulo))
    expect(avances.at(-1)).toBe(30)
  })

  it('si una tanda falla, da el error y no sigue avisando de avances', async () => {
    let llamada = 0
    vi.stubGlobal('fetch', async () => {
      llamada++
      if (llamada === 1) return Response.json({ error: 'TMDB no ha respondido bien.' }, { status: 502 })
      await new Promise((r) => setTimeout(r, 5))
      return Response.json({ peliculas: [] })
    })
    const avances: number[] = []
    await expect(emparejarConTmdb(pelis(60), (h) => avances.push(h))).rejects.toThrow('TMDB no ha respondido bien.')
    await new Promise((r) => setTimeout(r, 20))
    expect(avances).toEqual([])
  })
})
