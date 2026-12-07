// Pruebas del emparejado con TMDB, con TMDB simulado (no hace falta token real).
import { afterEach, describe, expect, it, vi } from 'vitest'
import { emparejarConTmdb } from '../functions/api/tmdb'

type Respuestas = Record<string, unknown>

/** Simula TMDB: cada clave es ruta + parámetros relevantes; lo que no está, devuelve sin resultados. */
function simularTmdb(respuestas: Respuestas, estado = 200) {
  const llamadas: string[] = []
  vi.stubGlobal('fetch', async (url: URL, init: RequestInit) => {
    const u = new URL(url)
    const cabecera = (init.headers as Record<string, string>).Authorization
    expect(cabecera === 'Bearer eyJ-token-de-prueba' || u.searchParams.get('api_key') === 'clavecorta123').toBe(true)
    const clave = `${u.pathname.replace('/3', '')}?${['query', 'primary_release_year', 'first_air_date_year']
      .map((k) => u.searchParams.get(k) ?? '')
      .join('|')}`
    llamadas.push(clave)
    if (estado !== 200) return new Response('{}', { status: estado })
    if (u.pathname.startsWith('/3/movie/')) {
      const r = respuestas[u.pathname.replace('/3', '')]
      return r ? Response.json(r) : new Response('{}', { status: 404 })
    }
    return Response.json({ results: respuestas[clave] ?? [] })
  })
  return llamadas
}

const pedir = (peliculas: unknown, token: string | undefined = 'eyJ-token-de-prueba') =>
  emparejarConTmdb(new Request('http://x/api/tmdb/emparejar', { method: 'POST', body: JSON.stringify({ peliculas }) }), token)

afterEach(() => vi.unstubAllGlobals())

describe('emparejarConTmdb', () => {
  it('usa el id del RSS sin buscar por título', async () => {
    const llamadas = simularTmdb({
      '/movie/27205': { id: 27205, title: 'Origen', release_date: '2010-07-15', poster_path: '/o.jpg', genres: [{ id: 28 }, { id: 878 }] },
    })
    const r = await (await pedir([{ titulo: 'Inception', anio: 2010, tmdbId: 27205 }])).json()
    expect(r.peliculas[0]).toEqual({ exacta: true, tmdbId: 27205, tipo: 'pelicula', titulo: 'Origen', anio: 2010, poster: '/o.jpg', generos: [28, 878] })
    expect(llamadas).toHaveLength(1)
  })

  it('busca por título y año y prefiere el título que coincide', async () => {
    simularTmdb({
      '/search/movie?Memento|2000|': [
        { id: 1, title: 'Memento Mori', original_title: 'Memento Mori', release_date: '2000-01-01', genre_ids: [] },
        { id: 77, title: 'Memento', original_title: 'Memento', release_date: '2000-10-11', poster_path: '/m.jpg', genre_ids: [9648, 53] },
      ],
    })
    const r = await (await pedir([{ titulo: 'Memento', anio: 2000, tmdbId: null }])).json()
    expect(r.peliculas[0]).toMatchObject({ tmdbId: 77, tipo: 'pelicula', generos: [9648, 53] })
  })

  it('acepta un año de diferencia y, si no es película, la busca como serie (miniseries)', async () => {
    simularTmdb({
      '/search/movie?Arrival||': [{ id: 329865, title: 'La llegada', original_title: 'Arrival', release_date: '2016-11-10', genre_ids: [18] }],
      '/search/movie?Chernobyl|2019|': [{ id: 600000, title: 'Mother of Chernobyl', original_title: 'Mother of Chernobyl', release_date: '2019-04-01' }],
      '/search/tv?Chernobyl||2019': [{ id: 87108, name: 'Chernobyl', first_air_date: '2019-05-06', genre_ids: [18] }],
      '/search/movie?Origen raro|2001|': [{ id: 5, title: 'Algo parecido', original_title: 'Something', release_date: '2001-01-01' }],
    })
    const r = await (
      await pedir([
        { titulo: 'Arrival', anio: 2017, tmdbId: null },
        { titulo: 'Chernobyl', anio: 2019, tmdbId: null },
        { titulo: 'Origen raro', anio: 2001, tmdbId: null },
      ])
    ).json()
    expect(r.peliculas[0]).toMatchObject({ tmdbId: 329865, tipo: 'pelicula' })
    // la serie con el título exacto gana a una película de ese año con otro título
    expect(r.peliculas[1]).toMatchObject({ tmdbId: 87108, tipo: 'serie', titulo: 'Chernobyl', anio: 2019, exacta: true })
    // si nada coincide exacto, se queda con lo más parecido pero lo marca para revisar
    expect(r.peliculas[2]).toMatchObject({ tmdbId: 5, exacta: false })
  })

  it('también funciona con la clave corta de TMDB, que va en la dirección', async () => {
    simularTmdb({ '/movie/77': { id: 77, title: 'Memento', release_date: '2000-10-11', genres: [] } })
    const r = await (await pedir([{ titulo: 'Memento', anio: 2000, tmdbId: 77 }], 'clavecorta123')).json()
    expect(r.peliculas[0]).toMatchObject({ tmdbId: 77, titulo: 'Memento' })
  })

  it('devuelve vacío lo que no encuentra, sin romper el resto', async () => {
    simularTmdb({})
    const r = await (await pedir([{ titulo: 'Película inexistente', anio: 1999, tmdbId: null }])).json()
    expect(r.peliculas[0]).toEqual({ tmdbId: null, tipo: null, titulo: null, anio: null, poster: null, generos: [], exacta: false })
  })

  it('si TMDB frena (429), espera y reintenta una vez', async () => {
    let veces = 0
    vi.stubGlobal('fetch', async () => {
      veces++
      return veces === 1
        ? new Response('{}', { status: 429, headers: { 'Retry-After': '0' } })
        : Response.json({ id: 77, title: 'Memento', release_date: '2000-10-11', genres: [] })
    })
    const r = await (await pedir([{ titulo: 'Memento', anio: 2000, tmdbId: 77 }])).json()
    expect(veces).toBe(2)
    expect(r.peliculas[0]).toMatchObject({ tmdbId: 77 })
  })

  it('explica los errores: sin token, token malo y peticiones mal formadas', async () => {
    expect((await pedir([{ titulo: 'X', anio: 2000, tmdbId: null }], '')).status).toBe(503)
    expect((await pedir([])).status).toBe(400)
    expect((await pedir([{ titulo: 'X' }])).status).toBe(400)
    expect((await pedir(Array.from({ length: 13 }, () => ({ titulo: 'X', anio: 2000, tmdbId: null })))).status).toBe(400)
    simularTmdb({}, 401)
    const malo = await pedir([{ titulo: 'X', anio: 2000, tmdbId: null }])
    expect(malo.status).toBe(502)
    expect((await malo.json()).error).toContain('token de TMDB no es válido')
  })
})
