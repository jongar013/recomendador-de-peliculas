// Guarda en este navegador (localStorage) tu Letterboxd ya leído y emparejado con TMDB, para no subirlo cada vez.
// Nada sale del móvil. Con las cuentas (DN-18) se podrá pasar a la cuenta. Si el navegador no deja guardar, sigue sin guardar.
import { clave, juntar, leerRss, type Pelicula, type PerfilLetterboxd } from './letterboxd'
import { emparejarConTmdb, pedirRss, type PeliTmdb } from './api'

const LLAVE = 'pelis-de-barrio:datos:v1'

export interface DatosGuardados {
  version: 1
  usuario: string | null
  perfil: PerfilLetterboxd
  /** Ficha de TMDB de cada película vista, por clave (título + año). */
  tmdb: Record<string, PeliTmdb>
  /** Fecha de la última puesta al día (ISO). */
  actualizado: string
  /** Nombres de las plataformas que tienes (DN-21). */
  plataformas?: string[]
}

export function cargarDatos(): DatosGuardados | null {
  try {
    const texto = localStorage.getItem(LLAVE)
    if (!texto) return null
    const datos = JSON.parse(texto) as DatosGuardados
    return datos?.version === 1 && Array.isArray(datos.perfil?.vistas) ? datos : null
  } catch {
    return null
  }
}

export function guardarDatos(datos: DatosGuardados): void {
  try {
    localStorage.setItem(LLAVE, JSON.stringify(datos))
  } catch {
    // Navegador en modo privado o sin espacio: la web sigue funcionando, solo que no recuerda.
  }
}

export function borrarDatos(): void {
  try {
    localStorage.removeItem(LLAVE)
  } catch {
    // nada que borrar
  }
}

export function nuevosDatos(perfil: PerfilLetterboxd, usuario: string | null, anteriores: DatosGuardados | null): DatosGuardados {
  // Se conserva lo ya emparejado con TMDB (para no volver a buscarlo) y las plataformas marcadas.
  return {
    version: 1, usuario, perfil, tmdb: anteriores?.tmdb ?? {}, actualizado: new Date().toISOString(),
    plataformas: anteriores?.plataformas ?? [],
  }
}

/** Fichas de TMDB en el mismo orden que perfil.vistas (lo que espera personaParaRecomendar). */
export function tmdbEnOrden(datos: DatosGuardados): PeliTmdb[] {
  return datos.perfil.vistas.map((p) => datos.tmdb[clave(p.titulo, p.anio)] ?? sinFicha)
}

const sinFicha: PeliTmdb = { tmdbId: null, tipo: null, titulo: null, anio: null, poster: null, generos: [], exacta: false }

export function pendientesDeTmdb(datos: DatosGuardados): Pelicula[] {
  return datos.perfil.vistas.filter((p) => !(clave(p.titulo, p.anio) in datos.tmdb))
}

/** Busca en TMDB solo las películas que aún no tienen ficha y devuelve los datos completos. */
export async function completarTmdb(
  datos: DatosGuardados,
  alAvanzar?: (hechas: number, total: number) => void,
): Promise<DatosGuardados> {
  const pendientes = pendientesDeTmdb(datos)
  if (pendientes.length === 0) return datos
  const resultados = await emparejarConTmdb(pendientes, alAvanzar)
  const tmdb = { ...datos.tmdb }
  pendientes.forEach((p, i) => (tmdb[clave(p.titulo, p.anio)] = resultados[i]))
  return { ...datos, tmdb }
}

/** Suma lo nuevo del RSS del usuario guardado. Devuelve cuántas películas nuevas había. */
export async function ponerAlDia(datos: DatosGuardados): Promise<{ datos: DatosGuardados; nuevas: number }> {
  if (!datos.usuario) return { datos, nuevas: 0 }
  const perfil = juntar(datos.perfil, leerRss(await pedirRss(datos.usuario)))
  const nuevas = perfil.vistas.length - datos.perfil.vistas.length
  return { datos: { ...datos, perfil, actualizado: new Date().toISOString() }, nuevas }
}
