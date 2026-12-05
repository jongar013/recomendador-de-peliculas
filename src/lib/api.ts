// Llamadas de la web al servidor (functions/). Devuelven datos o lanzan un error con un mensaje para la persona.
export async function pedirRss(usuario: string): Promise<string> {
  const respuesta = await fetch(`/api/rss?usuario=${encodeURIComponent(usuario)}`)
  if (respuesta.ok) return respuesta.text()
  const cuerpo = await respuesta.json().catch(() => null)
  throw new Error(cuerpo?.error ?? 'No se ha podido leer el RSS. Prueba en un rato.')
}
