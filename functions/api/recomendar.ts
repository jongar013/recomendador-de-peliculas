// Recomendaciones para una persona o un grupo: TMDB da los candidatos reales y una IA elige 10 y explica por qué.
// IA: Gemini (gratis) si hay GEMINI_API_KEY; si no, Claude si hay ANTHROPIC_API_KEY. Sin ninguna, o si la IA falla,
// elige por puntuación y da una explicación sencilla.
import { elegirConClaude } from './claude'
import { elegirConGemini } from './gemini'
import type { Candidato, Elegida, Persona } from './ia'
import { consultarTmdb } from './consultaTmdb'
import { disponibilidad, enLasVuestras, familia, type Disponibilidad } from './plataformas'

// Cloudflare (plan gratis) permite 50 llamadas externas por petición:
// 12 favoritas + 30 «dónde ver» + 1 a la IA = 43.
const MAX_FUENTES = 12 // películas favoritas consultadas en TMDB
const MAX_CANDIDATOS = 30 // los que ve la IA, cada uno con sus plataformas
const CUANTAS = 10

interface PeliTmdbCruda {
  id: number
  title: string
  original_title?: string
  release_date?: string
  poster_path?: string | null
  genre_ids?: number[]
  overview?: string
  vote_average?: number
  vote_count?: number
  adult?: boolean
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
  /** Plataformas del grupo donde está incluida o gratis. */
  enLasVuestras: string[]
}

export async function recomendar(request: Request, claves: { tmdb?: string; gemini?: string; anthropic?: string }): Promise<Response> {
  if (!claves.tmdb) return Response.json({ error: 'Falta el token de TMDB en el servidor (.dev.vars).' }, { status: 503 })

  const cuerpo = (await request.json().catch(() => null)) as { personas?: unknown; excluir?: unknown; soloNuestrasPlataformas?: unknown } | null
  const personas = cuerpo?.personas
  const excluir = Array.isArray(cuerpo?.excluir) ? (cuerpo.excluir as unknown[]).filter(Number.isInteger).slice(0, 300) as number[] : []
  if (!Array.isArray(personas) || personas.length === 0 || personas.length > 8 || !personas.every(esPersona)) {
    return Response.json({ error: 'Manda de 1 a 8 personas, cada una con nombre, favoritas y vistas.' }, { status: 400 })
  }
  if (personas.every((p) => p.favoritas.length === 0)) {
    return Response.json({ error: 'Hace falta al menos una película favorita con su id de TMDB.' }, { status: 400 })
  }

  const inicio = Date.now()
  let candidatos: Candidato[]
  try {
    candidatos = await buscarCandidatos(personas, new Set(excluir), claves.tmdb)
    console.info(`TMDB: ${candidatos.length} candidatos en ${Date.now() - inicio} ms`)
  } catch (e) {
    console.error('Fallo al buscar candidatos en TMDB:', (e as Error).message)
    return Response.json({ error: 'TMDB no ha respondido bien. Prueba en un rato.' }, { status: 502 })
  }
  if (candidatos.length === 0) {
    return Response.json({ error: 'No hemos encontrado películas nuevas para vosotros. Prueba con otras favoritas.' }, { status: 404 })
  }

  // Dónde ver cada candidata. Si falla para una, se queda sin datos de plataformas pero sigue en la lista.
  const delGrupo = new Set(personas.flatMap((p) => (p.plataformas ?? []).map(familia)))
  const donde = new Map<number, Disponibilidad>()
  await Promise.all(
    candidatos.map(async (c) => donde.set(c.id, await disponibilidad(c.id, claves.tmdb!).catch(() => SIN_DATOS))),
  )
  if (cuerpo?.soloNuestrasPlataformas === true) {
    if (delGrupo.size === 0) {
      return Response.json({ error: 'Marca antes tus plataformas para ver solo lo que tenéis.' }, { status: 400 })
    }
    candidatos = candidatos.filter((c) => enLasVuestras(donde.get(c.id)!, delGrupo).length > 0)
    if (candidatos.length === 0) {
      return Response.json(
        { error: 'Ahora mismo no hay películas nuevas para vosotros en vuestras plataformas. Prueba a ver también las demás.' },
        { status: 404 },
      )
    }
  }

  let elegidas: Elegida[] | null = null
  let ia: 'gemini' | 'claude' | null = null
  try {
    if (claves.gemini) {
      ia = 'gemini'
      elegidas = await elegirConGemini(claves.gemini, personas, candidatos, CUANTAS)
    } else if (claves.anthropic) {
      ia = 'claude'
      elegidas = await elegirConClaude(claves.anthropic, personas, candidatos, CUANTAS)
    }
    if (ia) console.info(`IA (${ia}): ${elegidas?.length ?? 0} elegidas en ${Date.now() - inicio} ms desde el principio`)
  } catch (e) {
    console.error(`Fallo al elegir con ${ia}; se usa la elección sin IA:`, (e as Error).message)
    elegidas = null
  }
  const conIa = elegidas !== null && elegidas.length > 0
  const porId = new Map(candidatos.map((c) => [c.id, c]))
  const enGrupo = personas.length > 1
  const lista = conIa ? elegidas! : candidatos.slice(0, CUANTAS).map((c) => ({ id: c.id, porque: porqueSencillo(c, enGrupo) }))

  const recomendaciones: Recomendacion[] = lista.flatMap(({ id, porque }) => {
    const c = porId.get(id)
    if (!c) return [] // nunca se devuelve una película que no venga de TMDB
    const d = donde.get(c.id) ?? SIN_DATOS
    return [{
      tmdbId: c.id, titulo: c.titulo, anio: c.anio, poster: c.poster, generos: c.generos, porque,
      paraQuien: [...new Set(c.fuentes.map((f) => f.persona))], donde: d, enLasVuestras: enLasVuestras(d, delGrupo),
    }]
  })
  return Response.json({ recomendaciones, conIa, ia: conIa ? ia : null })
}

/** Pide a TMDB las recomendaciones de las favoritas de cada persona y las junta, sin lo que ya ha visto nadie. */
export async function buscarCandidatos(personas: Persona[], excluir: Set<number>, token: string): Promise<Candidato[]> {
  const vistas = new Set(personas.flatMap((p) => p.vistas))
  // Reparto justo: las mismas fuentes para cada persona, empezando por sus mejor puntuadas.
  const porPersona = Math.max(1, Math.floor(MAX_FUENTES / personas.length))
  const fuentes = personas.flatMap((p) => p.favoritas.slice(0, porPersona).map((f) => ({ persona: p.nombre, peli: f })))

  const respuestas = await Promise.all(
    fuentes.map(async (f) => ({ fuente: f, resultados: await recomendacionesDe(f.peli.tmdbId, token) })),
  )

  const pool = new Map<number, Candidato>()
  for (const { fuente, resultados } of respuestas) {
    for (const r of resultados) {
      if (r.adult || vistas.has(r.id) || excluir.has(r.id) || (r.vote_count ?? 0) < 200) continue
      const c =
        pool.get(r.id) ??
        {
          id: r.id,
          titulo: r.title,
          anio: Number(r.release_date?.slice(0, 4)) || null,
          poster: r.poster_path ?? null,
          generos: r.genre_ids ?? [],
          sinopsis: (r.overview ?? '').slice(0, 220),
          nota: r.vote_average ?? 0,
          votos: r.vote_count ?? 0,
          fuentes: [],
          puntos: 0,
        }
      c.fuentes.push({ persona: fuente.persona, titulo: fuente.peli.titulo })
      pool.set(r.id, c)
    }
  }

  // Puntos: primero lo que encaja con más personas, luego lo que sale de más favoritas, luego nota y cuánta
  // gente la ha valorado en TMDB (para no colar rarezas con cuatro votos).
  for (const c of pool.values()) {
    const personasDistintas = new Set(c.fuentes.map((f) => f.persona)).size
    c.puntos = personasDistintas * 10 + c.fuentes.length * 2 + c.nota + Math.min(Math.log10(c.votos), 4)
  }
  return [...pool.values()].sort((a, b) => b.puntos - a.puntos).slice(0, MAX_CANDIDATOS)
}

async function recomendacionesDe(id: number, token: string): Promise<PeliTmdbCruda[]> {
  const datos = await consultarTmdb<{ results?: PeliTmdbCruda[] }>(`/movie/${id}/recommendations`, { language: 'es-ES', page: '1' }, token)
  return datos?.results ?? []
}

function porqueSencillo(c: Candidato, enGrupo: boolean): string {
  const [primera] = c.fuentes
  const otras = new Set(c.fuentes.map((f) => f.titulo)).size - 1
  if (!enGrupo) {
    return `Se parece a «${primera.titulo}», que te gustó${otras > 0 ? `, y a ${otras} más de tus favoritas` : ''}.`
  }
  const quienes = [...new Set(c.fuentes.map((f) => f.persona))]
  const aQuien = quienes.length > 1 ? `${quienes.slice(0, -1).join(', ')} y ${quienes.at(-1)}` : quienes[0]
  return `Se parece a «${primera.titulo}»${otras > 0 ? ` y a ${otras} más` : ''}: encaja con ${aQuien}.`
}

const SIN_DATOS: Disponibilidad = { enlace: null, incluida: [], gratis: [], alquiler: [], compra: [] }

function esPersona(p: unknown): p is Persona {
  const x = p as Persona
  const esPeli = (f: unknown) => {
    const y = f as Persona['favoritas'][number]
    return typeof y === 'object' && y !== null && Number.isInteger(y.tmdbId) && typeof y.titulo === 'string' && y.titulo.length < 300
  }
  return (
    typeof x === 'object' && x !== null &&
    typeof x.nombre === 'string' && x.nombre.length > 0 && x.nombre.length <= 40 &&
    Array.isArray(x.favoritas) && x.favoritas.length <= 30 && x.favoritas.every(esPeli) &&
    Array.isArray(x.flojas) && x.flojas.length <= 15 && x.flojas.every(esPeli) &&
    Array.isArray(x.vistas) && x.vistas.length <= 5000 && x.vistas.every(Number.isInteger) &&
    (x.plataformas === undefined ||
      (Array.isArray(x.plataformas) && x.plataformas.length <= 60 && x.plataformas.every((n) => typeof n === 'string' && n.length <= 80)))
  )
}
