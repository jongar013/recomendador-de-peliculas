// Pruebas de plataformas: agrupar variantes, quitar tiendas, clasificar dónde ver y filtrar por las del grupo.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { buscarPeliculas, disponibilidad, dondeVer, enLasVuestras, familia, listaPlataformas } from '../functions/api/plataformas'
import { recomendar } from '../functions/api/recomendar'

const prov = (id: number, nombre: string, prioridad = 0) => ({ provider_id: id, provider_name: nombre, logo_path: `/l${id}.png`, display_priorities: { ES: prioridad } })

afterEach(() => vi.unstubAllGlobals())

describe('familia', () => {
  it('junta las variantes con anuncios con su plataforma', () => {
    expect(familia('Netflix Standard with Ads')).toBe('netflix')
    expect(familia('Amazon Prime Video with Ads')).toBe('amazon prime video')
    expect(familia('Movistar Plus+ Ficción Total ')).toBe('movistar plus+ ficción total')
  })
})

describe('listaPlataformas', () => {
  it('ordena por popularidad en España, quita tiendas y variantes repetidas', async () => {
    vi.stubGlobal('fetch', async () =>
      Response.json({
        results: [prov(63, 'Filmin', 9), prov(2, 'Apple TV Store', 6), prov(8, 'Netflix', 0), prov(1796, 'Netflix basic with Ads', 1), prov(35, 'Rakuten TV', 10), prov(201, 'MUBI Amazon Channel', 38)],
      }),
    )
    const r = await (await listaPlataformas('eyJx')).json()
    expect(r.plataformas.map((p: { nombre: string }) => p.nombre)).toEqual(['Netflix', 'Filmin', 'MUBI Amazon Channel'])
    // las habituales en España van primero aunque TMDB las ponga más abajo
    expect(r.plataformas[2].canal).toBe(true)
  })

  it('pone primero las habituales en España (HBO Max antes que fuboTV)', async () => {
    vi.stubGlobal('fetch', async () => Response.json({ results: [prov(257, 'fuboTV', 12), prov(1899, 'HBO Max', 18), prov(8, 'Netflix', 0)] }))
    const r = await (await listaPlataformas('eyJx')).json()
    expect(r.plataformas.map((p: { nombre: string }) => p.nombre)).toEqual(['Netflix', 'HBO Max', 'fuboTV'])
  })

  it('sin token avisa', async () => {
    expect((await listaPlataformas(undefined)).status).toBe(503)
  })
})

describe('disponibilidad', () => {
  it('clasifica en incluida, gratis, alquiler y compra, sin repetir variantes', async () => {
    vi.stubGlobal('fetch', async () =>
      Response.json({
        results: {
          ES: {
            link: 'https://www.themoviedb.org/movie/11324/watch?locale=ES',
            flatrate: [prov(8, 'Netflix'), prov(1796, 'Netflix Standard with Ads'), prov(201, 'MUBI Amazon Channel')],
            ads: [prov(300, 'Pluto TV')],
            rent: [prov(2, 'Apple TV Store')],
            buy: [prov(35, 'Rakuten TV')],
          },
          US: { flatrate: [prov(15, 'Hulu')] },
        },
      }),
    )
    const d = await disponibilidad(11324, 'eyJx')
    expect(d.incluida.map((p) => p.nombre)).toEqual(['Netflix', 'MUBI Amazon Channel'])
    expect(d.gratis.map((p) => p.nombre)).toEqual(['Pluto TV'])
    expect(d.alquiler.map((p) => p.nombre)).toEqual(['Apple TV Store'])
    expect(d.compra.map((p) => p.nombre)).toEqual(['Rakuten TV'])
    expect(d.enlace).toContain('/watch')
    expect(enLasVuestras(d, new Set(['netflix', 'filmin']))).toEqual(['Netflix'])
  })

  it('sin datos para España devuelve todo vacío', async () => {
    vi.stubGlobal('fetch', async () => Response.json({ results: {} }))
    expect(await disponibilidad(1, 'eyJx')).toEqual({ enlace: null, incluida: [], gratis: [], alquiler: [], compra: [] })
  })
})

describe('recomendar con plataformas', () => {
  // TMDB simulado: la favorita 1 recomienda 101 (en Netflix) y 102 (solo de alquiler).
  function simular() {
    vi.stubGlobal('fetch', async (url: URL | string) => {
      const u = new URL(String(url))
      if (u.pathname.endsWith('/watch/providers')) {
        const id = Number(u.pathname.split('/')[3])
        const ES = id === 101 ? { flatrate: [prov(8, 'Netflix')] } : { rent: [prov(2, 'Apple TV Store')] }
        return Response.json({ results: { ES } })
      }
      return Response.json({
        results: [101, 102].map((id) => ({ id, title: `Peli ${id}`, vote_count: 500, vote_average: 7, release_date: '2010-01-01', genre_ids: [18] })),
      })
    })
  }
  const yo = (plataformas: string[]) => ({ nombre: 'Tú', favoritas: [{ tmdbId: 1, titulo: 'Memento', anio: 2000, nota: 5 }], flojas: [], vistas: [1], plataformas })
  const pedir = (cuerpo: unknown) => recomendar(new Request('http://x', { method: 'POST', body: JSON.stringify(cuerpo) }), { tmdb: 'eyJx' })

  it('cada recomendación dice dónde verla y si está en las tuyas', async () => {
    simular()
    const r = await (await pedir({ personas: [yo(['Netflix'])] })).json()
    const porId = Object.fromEntries(r.recomendaciones.map((x: { tmdbId: number }) => [x.tmdbId, x]))
    expect(porId[101].enLasVuestras).toEqual(['Netflix'])
    expect(porId[102].enLasVuestras).toEqual([])
    expect(porId[102].donde.alquiler[0].nombre).toBe('Apple TV Store')
  })

  it('«solo nuestras plataformas» deja solo lo que se puede ver', async () => {
    simular()
    const r = await (await pedir({ personas: [yo(['Netflix'])], soloNuestrasPlataformas: true })).json()
    expect(r.recomendaciones.map((x: { tmdbId: number }) => x.tmdbId)).toEqual([101])
  })

  it('avisa si se pide solo las nuestras sin haber marcado ninguna, o si no hay nada en ellas', async () => {
    simular()
    expect((await pedir({ personas: [yo([])], soloNuestrasPlataformas: true })).status).toBe(400)
    const r = await pedir({ personas: [yo(['Filmin'])], soloNuestrasPlataformas: true })
    expect(r.status).toBe(404)
  })
})

describe('buscador «Dónde ver»', () => {
  it('busca en español, pone primero las más conocidas y da el título original si es distinto', async () => {
    let url = ''
    vi.stubGlobal('fetch', async (u: URL) => {
      url = String(u)
      return Response.json({
        results: [
          { id: 2, title: 'El hoyo 2', original_title: 'El hoyo 2', release_date: '2024-10-04', vote_count: 900 },
          { id: 1, title: 'El hoyo', original_title: 'El hoyo', release_date: '2019-11-08', vote_count: 5000, poster_path: '/h.jpg' },
          { id: 3, title: 'Origen', original_title: 'Inception', release_date: '2010-07-15', vote_count: 9000 },
        ],
      })
    })
    const r = await (await buscarPeliculas('el hoyo', 'eyJx')).json()
    expect(url).toContain('/search/movie')
    expect(url).toContain('language=es-ES')
    expect(r.peliculas.map((p: { tmdbId: number }) => p.tmdbId)).toEqual([3, 1, 2])
    expect(r.peliculas[0]).toEqual({ tmdbId: 3, titulo: 'Origen', tituloOriginal: 'Inception', anio: 2010, poster: null })
    expect(r.peliculas[1].tituloOriginal).toBeNull()
  })

  it('pide al menos dos letras y avisa sin token', async () => {
    expect((await buscarPeliculas('a', 'eyJx')).status).toBe(400)
    expect((await buscarPeliculas(null, 'eyJx')).status).toBe(400)
    expect((await buscarPeliculas('el hoyo', undefined)).status).toBe(503)
  })

  it('dónde ver una película y si está en tus plataformas', async () => {
    vi.stubGlobal('fetch', async () => Response.json({ results: { ES: { flatrate: [prov(8, 'Netflix Standard with Ads')] } } }))
    const r = await (await dondeVer('619264', 'Netflix,Filmin', 'eyJx')).json()
    expect(r.donde.incluida[0].nombre).toBe('Netflix')
    expect(r.enLasVuestras).toEqual(['Netflix'])
    expect((await dondeVer('abc', null, 'eyJx')).status).toBe(400)
  })
})
