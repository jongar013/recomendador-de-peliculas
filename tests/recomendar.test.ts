// Pruebas del motor de recomendaciones con TMDB y Claude simulados (no gasta dinero ni necesita claves reales).
import { afterEach, describe, expect, it, vi } from 'vitest'
import { recomendar } from '../functions/api/recomendar'
import { personaParaRecomendar } from '../src/lib/recomendador'

// TMDB: cada favorita (id) devuelve estas recomendaciones.
const RECOS: Record<number, { id: number; title: string; vote_count?: number; adult?: boolean }[]> = {
  1: [{ id: 101, title: 'Común' }, { id: 102, title: 'Solo de Ana' }, { id: 900, title: 'Ya vista' }],
  2: [{ id: 101, title: 'Común' }, { id: 201, title: 'Solo de Leo' }, { id: 202, title: 'Poco votada', vote_count: 3 }],
}

function simular(claude?: (cuerpo: { messages: { content: string }[] }) => unknown, gemini?: (cuerpo: unknown) => unknown) {
  const llamadas = { tmdb: 0, claude: 0, gemini: 0, cuerpoClaude: null as unknown, cuerpoGemini: null as unknown }
  vi.stubGlobal('fetch', async (url: URL | string, init?: RequestInit) => {
    const u = new URL(String(url))
    if (u.hostname === 'api.themoviedb.org') {
      llamadas.tmdb++
      const id = Number(u.pathname.split('/')[3])
      const results = (RECOS[id] ?? []).map((r) => ({ vote_count: 500, vote_average: 7, release_date: '2010-01-01', genre_ids: [18], overview: 'x', ...r }))
      return Response.json({ results })
    }
    if (u.hostname === 'api.anthropic.com') {
      llamadas.claude++
      const cuerpo = JSON.parse(String(init?.body))
      llamadas.cuerpoClaude = cuerpo
      const salida = claude!(cuerpo)
      return Response.json({
        id: 'msg_1', type: 'message', role: 'assistant', model: 'claude-opus-5-5',
        stop_reason: (salida as { stop?: string }).stop ?? 'end_turn', stop_sequence: null,
        content: [{ type: 'text', text: JSON.stringify(salida) }],
        usage: { input_tokens: 10, output_tokens: 10 },
      })
    }
    if (u.hostname === 'generativelanguage.googleapis.com') {
      llamadas.gemini++
      const cuerpo = JSON.parse(String(init?.body))
      llamadas.cuerpoGemini = { ...cuerpo, url: String(url), clave: (init?.headers as Record<string, string>)['x-goog-api-key'] }
      const salida = gemini!(cuerpo) as { estado?: number }
      if (salida.estado) return new Response('{}', { status: salida.estado })
      return Response.json({ candidates: [{ content: { parts: [{ text: 'pensando', thought: true }, { text: JSON.stringify(salida) }] }, finishReason: 'STOP' }] })
    }
    throw new Error(`Llamada inesperada a ${u}`)
  })
  return llamadas
}

const ana = { nombre: 'Ana', favoritas: [{ tmdbId: 1, titulo: 'Memento', anio: 2000, nota: 5 }], flojas: [], vistas: [1, 900] }
const leo = { nombre: 'Leo', favoritas: [{ tmdbId: 2, titulo: 'Heat', anio: 1995, nota: 4.5 }], flojas: [], vistas: [2] }

const pedir = (personas: unknown, claves: { tmdb?: string; gemini?: string; anthropic?: string } = { tmdb: 'eyJx' }, excluir: number[] = []) =>
  recomendar(new Request('http://x/api/recomendar', { method: 'POST', body: JSON.stringify({ personas, excluir }) }), claves)

afterEach(() => vi.unstubAllGlobals())

describe('recomendar sin Claude', () => {
  it('quita lo visto por cualquiera y lo poco votado, y pone primero lo que encaja con más personas', async () => {
    simular()
    const r = await (await pedir([ana, leo])).json()
    expect(r.conIa).toBe(false)
    const ids = r.recomendaciones.map((x: { tmdbId: number }) => x.tmdbId)
    expect(ids[0]).toBe(101)
    expect(ids).not.toContain(900)
    expect(ids).not.toContain(202)
    expect(r.recomendaciones[0].paraQuien.sort()).toEqual(['Ana', 'Leo'])
    expect(r.recomendaciones[0].porque).toBe('Se parece a «Memento» y a 1 más: encaja con Ana y Leo.')
  })

  it('no repite lo ya enseñado («otras 10»)', async () => {
    simular()
    const r = await (await pedir([ana, leo], { tmdb: 'eyJx' }, [101, 102])).json()
    expect(r.recomendaciones.map((x: { tmdbId: number }) => x.tmdbId)).toEqual([201])
  })

  it('con una sola persona habla de «tus» favoritas', async () => {
    simular()
    const r = await (await pedir([ana])).json()
    expect(r.recomendaciones[0].porque).toBe('Se parece a «Memento», que te gustó.')
  })

  it('explica los errores: sin token, sin favoritas, datos mal formados', async () => {
    expect((await pedir([ana], {})).status).toBe(503)
    expect((await pedir([{ ...ana, favoritas: [] }])).status).toBe(400)
    expect((await pedir([{ nombre: 'X' }])).status).toBe(400)
    expect((await pedir([])).status).toBe(400)
  })
})

describe('recomendar con Claude', () => {
  it('usa el orden y el porqué de Claude, y descarta ids que no estaban en la lista', async () => {
    const llamadas = simular(() => ({
      recomendaciones: [
        { id: 201, porque: 'A Leo le encantó Heat.' },
        { id: 555, porque: 'Inventada' },
        { id: 101, porque: 'Para los dos.' },
        { id: 201, porque: 'Repetida' },
      ],
    }))
    const r = await (await pedir([ana, leo], { tmdb: 'eyJx', anthropic: 'sk-prueba' })).json()
    expect(r.conIa).toBe(true)
    expect(r.recomendaciones.map((x: { tmdbId: number; porque: string }) => [x.tmdbId, x.porque])).toEqual([
      [201, 'A Leo le encantó Heat.'],
      [101, 'Para los dos.'],
    ])
    const cuerpo = llamadas.cuerpoClaude as { model: string; messages: { content: string }[]; fallbacks: string }
    expect(cuerpo.model).toBe('claude-opus-5-5')
    expect(cuerpo.fallbacks).toBe('default')
    expect(cuerpo.messages[0].content).toContain('## Ana')
    expect(cuerpo.messages[0].content).not.toContain('Ya vista')
  })

  it('si Claude falla o rechaza, recomienda igualmente sin IA', async () => {
    simular(() => ({ stop: 'refusal' }))
    const r = await (await pedir([ana], { tmdb: 'eyJx', anthropic: 'sk-prueba' })).json()
    expect(r.conIa).toBe(false)
    expect(r.recomendaciones.length).toBeGreaterThan(0)
  })
})

describe('recomendar con Gemini (gratis)', () => {
  it('usa Gemini antes que Claude, con JSON y sin colar ids inventados', async () => {
    const llamadas = simular(
      () => ({ recomendaciones: [] }),
      () => ({ recomendaciones: [{ id: 102, porque: 'A Ana le gustó Memento.' }, { id: 7, porque: 'Inventada' }] }),
    )
    const r = await (await pedir([ana, leo], { tmdb: 'eyJx', gemini: 'clave-gemini', anthropic: 'sk-prueba' })).json()
    expect(r.conIa).toBe(true)
    expect(r.ia).toBe('gemini')
    expect(r.recomendaciones.map((x: { tmdbId: number; porque: string }) => [x.tmdbId, x.porque])).toEqual([[102, 'A Ana le gustó Memento.']])
    expect(llamadas.claude).toBe(0)
    const cuerpo = llamadas.cuerpoGemini as { url: string; clave: string; generationConfig: { responseMimeType: string } }
    expect(cuerpo.url).toContain('gemini-3.5-flash-lite:generateContent')
    expect(cuerpo.clave).toBe('clave-gemini')
    expect(cuerpo.generationConfig.responseMimeType).toBe('application/json')
  })

  it('si Gemini tiene mucha demanda (503), reintenta una vez', async () => {
    let veces = 0
    simular(undefined, () => (++veces === 1 ? { estado: 503 } : { recomendaciones: [{ id: 102, porque: 'Te gustó Memento.' }] }))
    const r = await (await pedir([ana], { tmdb: 'eyJx', gemini: 'clave-gemini' })).json()
    expect(veces).toBe(2)
    expect(r.conIa).toBe(true)
  })

  it('si se acaba el límite gratis (429), recomienda igualmente sin IA', async () => {
    simular(undefined, () => ({ estado: 429 }))
    const r = await (await pedir([ana], { tmdb: 'eyJx', gemini: 'clave-gemini' })).json()
    expect(r.conIa).toBe(false)
    expect(r.ia).toBe(null)
    expect(r.recomendaciones.length).toBeGreaterThan(0)
  })
})

describe('personaParaRecomendar', () => {
  it('elige favoritas por nota y me gusta, solo películas, y guarda todo lo visto', () => {
    const perfil = {
      vistas: [
        { titulo: 'A', anio: 2000, nota: 5, meGusta: false, tmdbId: null },
        { titulo: 'Serie', anio: 2019, nota: 5, meGusta: false, tmdbId: null },
        { titulo: 'B', anio: 2001, nota: null, meGusta: true, tmdbId: null },
        { titulo: 'C', anio: 2002, nota: 1, meGusta: false, tmdbId: null },
        { titulo: 'D', anio: 2003, nota: null, meGusta: false, tmdbId: null },
        { titulo: 'Perdida', anio: 2004, nota: 5, meGusta: false, tmdbId: null },
      ],
      watchlist: [],
    }
    const r = (id: number | null, tipo: 'pelicula' | 'serie' = 'pelicula') => ({ tmdbId: id, tipo, titulo: null, anio: null, poster: null, generos: [], exacta: true })
    const p = personaParaRecomendar('Ana', perfil, [r(1), r(2, 'serie'), r(3), r(4), r(5), r(null)])
    expect(p.favoritas.map((f) => f.titulo)).toEqual(['A', 'B', 'D'])
    expect(p.flojas.map((f) => f.titulo)).toEqual(['C'])
    expect(p.vistas).toEqual([1, 2, 3, 4, 5])
  })
})
