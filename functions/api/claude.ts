// Alternativa de pago: Claude elige las películas de entre los candidatos de TMDB y explica por qué.
// Se usa solo si hay ANTHROPIC_API_KEY y no hay clave de Gemini (ver recomendar.ts).
import Anthropic from '@anthropic-ai/sdk'
import { ESQUEMA, INSTRUCCIONES, describir, filtrarElegidas, type Candidato, type Elegida, type Persona } from './ia'

const MODELO = 'claude-opus-5-5'

export async function elegirConClaude(apiKey: string, personas: Persona[], candidatos: Candidato[], cuantas: number): Promise<Elegida[]> {
  const client = new Anthropic({ apiKey, fetch: (url, init) => fetch(url, init) })
  const total = Math.min(cuantas, candidatos.length)

  const respuesta = await client.beta.messages.create({
    model: MODELO,
    max_tokens: 4000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default', // si Claude rechaza la petición, la repite con el modelo de respaldo que recomienda Anthropic
    system: INSTRUCCIONES,
    output_config: {
      effort: 'low', // elegir de una lista corta no necesita pensar mucho: más rápido y más barato
      format: { type: 'json_schema', schema: ESQUEMA },
    },
    messages: [{ role: 'user', content: describir(personas, candidatos, total) }],
  })

  if (respuesta.stop_reason === 'refusal') throw new Error('Claude ha rechazado la petición')
  const texto = respuesta.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('')
  return filtrarElegidas(texto, candidatos, total)
}
