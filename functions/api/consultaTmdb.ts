// Una sola forma de llamar a TMDB desde el servidor: credencial (token largo o clave corta), reintento si frena y errores.
const API = 'https://api.themoviedb.org/3'

export class TokenNoValido extends Error {}

/** Devuelve el JSON de TMDB, o null si no existe (404). Lanza TokenNoValido si la credencial falla. */
export async function consultarTmdb<T>(ruta: string, parametros: Record<string, string>, token: string): Promise<T | null> {
  // TMDB da dos credenciales con el mismo acceso: el token largo (va en la cabecera) y la clave corta (va en la URL).
  const esTokenLargo = token.startsWith('eyJ')
  const url = new URL(API + ruta)
  url.search = new URLSearchParams({ ...parametros, ...(esTokenLargo ? {} : { api_key: token }) }).toString()
  const cabeceras: Record<string, string> = { Accept: 'application/json' }
  if (esTokenLargo) cabeceras.Authorization = `Bearer ${token}`

  let respuesta = await fetch(url, { headers: cabeceras })
  if (respuesta.status === 429) {
    // TMDB frena si van muchas consultas seguidas: espera lo que pide (máx. 3 s) y reintenta una vez.
    const espera = Math.min(Number(respuesta.headers.get('Retry-After')) || 1, 3)
    await new Promise((r) => setTimeout(r, espera * 1000))
    respuesta = await fetch(url, { headers: cabeceras })
  }
  if (respuesta.status === 401) throw new TokenNoValido()
  if (respuesta.status === 404) return null
  if (!respuesta.ok) throw new Error(`TMDB ${respuesta.status}`)
  return (await respuesta.json()) as T
}
