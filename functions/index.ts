// Servidor de Pelis de Barrio en Cloudflare: reparte cada ruta /api a su archivo.
import { leerRssLetterboxd } from './api/rss'
import { emparejarConTmdb } from './api/tmdb'

interface Claves {
  TMDB_TOKEN?: string
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)

    if (url.pathname === '/api/rss' && request.method === 'GET') {
      return leerRssLetterboxd(url.searchParams.get('usuario'))
    }
    if (url.pathname === '/api/tmdb/emparejar' && request.method === 'POST') {
      return emparejarConTmdb(request, env.TMDB_TOKEN)
    }

    return Response.json({ error: 'Esa ruta no existe.' }, { status: 404 })
  },
} satisfies ExportedHandler<Env & Claves>
