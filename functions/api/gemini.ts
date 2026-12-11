// IA gratuita: Gemini Flash-Lite (plan gratis de Google AI Studio) elige las películas de entre los candidatos de TMDB
// y explica por qué. En el plan gratis Google puede usar lo que se le manda para mejorar sus productos.
// Flash-Lite y no 3.8 Flash: medido el 11/12/2026, en el plan gratis 3.8 Flash tardaba 45-75 s y Flash-Lite unos 2 s.
import { ESQUEMA, INSTRUCCIONES, describir, filtrarElegidas, type Candidato, type Elegida, type Persona } from './ia'

const MODELO = 'gemini-3.5-flash-lite'
const URL_GEMINI = `https://generativelanguage.googleapis.com/v1beta/models/${MODELO}:generateContent`

interface RespuestaGemini {
  candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[]
  promptFeedback?: { blockReason?: string }
}

export async function elegirConGemini(apiKey: string, personas: Persona[], candidatos: Candidato[], cuantas: number): Promise<Elegida[]> {
  const total = Math.min(cuantas, candidatos.length)

  const peticion = {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: INSTRUCCIONES }] },
      contents: [{ role: 'user', parts: [{ text: describir(personas, candidatos, total) }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        responseJsonSchema: ESQUEMA,
      },
    }),
  }
  let respuesta = await fetch(URL_GEMINI, peticion)
  if (respuesta.status === 503 || respuesta.status === 500) {
    // «Mucha demanda» suele ser pasajero: un segundo de espera y un reintento.
    await new Promise((r) => setTimeout(r, 1000))
    respuesta = await fetch(URL_GEMINI, peticion)
  }

  if (respuesta.status === 429) throw new Error('Gemini: se ha llegado al límite gratuito de consultas por ahora')
  if (!respuesta.ok) throw new Error(`Gemini ${respuesta.status}: ${(await respuesta.text()).slice(0, 300)}`)

  const datos = (await respuesta.json()) as RespuestaGemini
  if (datos.promptFeedback?.blockReason) throw new Error(`Gemini ha bloqueado la petición: ${datos.promptFeedback.blockReason}`)
  const texto = (datos.candidates?.[0]?.content?.parts ?? [])
    .filter((p) => !p.thought && p.text)
    .map((p) => p.text)
    .join('')
  if (!texto) throw new Error(`Gemini no ha devuelto texto (${datos.candidates?.[0]?.finishReason ?? 'sin motivo'})`)
  return filtrarElegidas(texto, candidatos, total)
}
