// Trae el RSS público de un usuario de Letterboxd (el navegador no puede leerlo directamente).
const USUARIO_VALIDO = /^[A-Za-z0-9_]{1,40}$/

export async function leerRssLetterboxd(usuario: string | null): Promise<Response> {
  if (!usuario || !USUARIO_VALIDO.test(usuario)) {
    return Response.json({ error: 'Ese nombre de usuario no es válido.' }, { status: 400 })
  }

  let respuesta: Response
  try {
    respuesta = await fetch(`https://letterboxd.com/${usuario}/rss/`, {
      headers: { 'User-Agent': 'PelisDeBarrio/0.1', Accept: 'application/rss+xml' },
      cf: { cacheTtl: 900, cacheEverything: true },
    })
  } catch {
    return Response.json({ error: 'No se ha podido conectar con Letterboxd.' }, { status: 502 })
  }

  if (respuesta.status === 404) {
    return Response.json({ error: 'Ese usuario no existe en Letterboxd.' }, { status: 404 })
  }
  if (!respuesta.ok) {
    return Response.json({ error: 'Letterboxd no ha respondido bien. Prueba en un rato.' }, { status: 502 })
  }

  return new Response(await respuesta.text(), {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=900',
    },
  })
}
