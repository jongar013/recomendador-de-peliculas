// Servidor de Pelis de Barrio en Cloudflare: reparte cada ruta /api a su archivo.
import { leerRssLetterboxd } from './api/rss'

export default {
  async fetch(request) {
    const url = new URL(request.url)

    if (url.pathname === '/api/rss' && request.method === 'GET') {
      return leerRssLetterboxd(url.searchParams.get('usuario'))
    }

    return Response.json({ error: 'Esa ruta no existe.' }, { status: 404 })
  },
} satisfies ExportedHandler<Env>
