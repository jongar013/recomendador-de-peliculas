// Servidor de Pelis de Barrio en Cloudflare: reparte cada ruta /api a su archivo.
import { leerRssLetterboxd } from './api/rss'
import { emparejarConTmdb } from './api/tmdb'
import { recomendar } from './api/recomendar'
import { buscarPeliculas, dondeVer, listaPlataformas } from './api/plataformas'

interface Claves {
  TMDB_TOKEN?: string
  GEMINI_API_KEY?: string
  ANTHROPIC_API_KEY?: string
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
    if (url.pathname === '/api/buscar' && request.method === 'GET') {
      return buscarPeliculas(url.searchParams.get('q'), env.TMDB_TOKEN)
    }
    if (url.pathname === '/api/donde' && request.method === 'GET') {
      return dondeVer(url.searchParams.get('id'), url.searchParams.get('mias'), env.TMDB_TOKEN)
    }
    if (url.pathname === '/api/plataformas' && request.method === 'GET') {
      return listaPlataformas(env.TMDB_TOKEN)
    }
    if (url.pathname === '/api/recomendar' && request.method === 'POST') {
      return recomendar(request, { tmdb: env.TMDB_TOKEN, gemini: env.GEMINI_API_KEY, anthropic: env.ANTHROPIC_API_KEY })
    }

    return Response.json({ error: 'Esa ruta no existe.' }, { status: 404 })
  },
} satisfies ExportedHandler<Env & Claves>
