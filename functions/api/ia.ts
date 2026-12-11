// Piezas comunes de la IA que elige las recomendaciones (Gemini o Claude): datos, instrucciones, esquema y validación.
// La IA solo puede elegir ids de la lista de candidatos: lo que no esté en ella se descarta, así nunca se inventa una película.

export interface PeliPersona {
  tmdbId: number
  titulo: string
  anio: number | null
  nota: number | null
}

export interface Persona {
  nombre: string
  favoritas: PeliPersona[]
  flojas: PeliPersona[]
  vistas: number[]
  /** Nombres de las plataformas que tiene (opcional). */
  plataformas?: string[]
}

export interface Candidato {
  id: number
  titulo: string
  anio: number | null
  poster: string | null
  generos: number[]
  sinopsis: string
  nota: number
  votos: number
  fuentes: { persona: string; titulo: string }[]
  puntos: number
}

// Géneros de película de TMDB, para que Claude los lea en español.
export const GENEROS: Record<number, string> = {
  28: 'acción', 12: 'aventura', 16: 'animación', 35: 'comedia', 80: 'crimen', 99: 'documental', 18: 'drama',
  10751: 'familia', 14: 'fantasía', 36: 'historia', 27: 'terror', 10402: 'música', 9648: 'misterio',
  10749: 'romance', 878: 'ciencia ficción', 10770: 'película de TV', 53: 'suspense', 10752: 'bélica', 37: 'western',
}

export const INSTRUCCIONES = `Eres el programador de un cine de barrio. Te paso los gustos de Letterboxd de una persona o de un grupo
que va a ver una película junto, y una lista de candidatas sacadas de TMDB que nadie del grupo ha visto.

Elige las mejores para ellos y escribe por qué, siguiendo estas reglas:
- Elige solo entre las candidatas, por su id. Nunca propongas otra película.
- Si es un grupo, prioriza las que encajan con varias personas y reparte para que todas tengan algo suyo.
- Evita lo que se parece a lo que alguien puntuó bajo.
- Varía: no pongas todas del mismo género ni de la misma saga.
- El porqué va en español natural, en una o dos frases y como mucho 30 palabras. Nombra a la persona o personas
  y una película concreta suya que lo justifique (por ejemplo: «A Ana le encantó Memento y esta juega igual con el tiempo»).
  Habla de la película, no del algoritmo.
- Si en el grupo hay alguien llamado «Tú», es quien usa el móvil: a esa persona háblale de tú («te gustó…»), y a las
  demás por su nombre (por ejemplo: «Te encantó Memento y a Ane le gustó Amélie: esta junta las dos cosas»).
- Si es una sola persona, háblale de tú y no digas su nombre (por ejemplo: «Te encantó Memento y esta juega igual con el tiempo»).
- Tono de amigo que recomienda, no de anuncio: nada de «obra maestra», «imprescindible», «brillante», «magistral»,
  «insuperable», «perfecta» ni «fascinante». Di algo concreto de la película: de qué va, cómo se cuenta o qué se siente.`

/** Forma de la respuesta que se pide a la IA (JSON). */
export const ESQUEMA = {
  type: 'object',
  properties: {
    recomendaciones: {
      type: 'array',
      items: {
        type: 'object',
        properties: { id: { type: 'integer' }, porque: { type: 'string' } },
        required: ['id', 'porque'],
        additionalProperties: false,
      },
    },
  },
  required: ['recomendaciones'],
  additionalProperties: false,
}

export type Elegida = { id: number; porque: string }

/** Lee el JSON de la IA y se queda solo con ids de la lista, sin repetir y con porqué. */
export function filtrarElegidas(texto: string, candidatos: Candidato[], total: number): Elegida[] {
  const datos = JSON.parse(texto) as { recomendaciones?: Elegida[] }
  const validos = new Set(candidatos.map((c) => c.id))
  const vistos = new Set<number>()
  return (datos.recomendaciones ?? [])
    .filter((r) => validos.has(r.id) && !vistos.has(r.id) && vistos.add(r.id) && typeof r.porque === 'string' && r.porque.trim().length > 0)
    .slice(0, total)
}

export function describir(personas: Persona[], candidatos: Candidato[], total: number): string {
  const peli = (p: PeliPersona) => `${p.titulo}${p.anio ? ` (${p.anio})` : ''}${p.nota !== null ? `, ${p.nota}/5` : ''}`
  const gustos = personas
    .map((p) =>
      [
        `## ${p.nombre}`,
        `Le gustaron: ${p.favoritas.map(peli).join('; ') || 'sin datos'}`,
        p.flojas.length > 0 ? `Puntuó bajo: ${p.flojas.map(peli).join('; ')}` : '',
      ]
        .filter(Boolean)
        .join('\n'),
    )
    .join('\n\n')

  const lista = candidatos
    .map((c) => {
      const generos = c.generos.map((g) => GENEROS[g]).filter(Boolean).join(', ')
      const parecidas = c.fuentes.map((f) => `${f.titulo} (${f.persona})`).join(', ')
      return `- id ${c.id}: ${c.titulo}${c.anio ? ` (${c.anio})` : ''} | ${generos} | nota TMDB ${c.nota.toFixed(1)} | parecida a: ${parecidas} | ${c.sinopsis}`
    })
    .join('\n')

  const quien = personas.length === 1 ? `para ${personas[0].nombre}` : `para el grupo (${personas.map((p) => p.nombre).join(', ')})`
  return `# Gustos\n\n${gustos}\n\n# Candidatas\n\n${lista}\n\nElige ${total} películas ${quien}, de mejor a peor.`
}
