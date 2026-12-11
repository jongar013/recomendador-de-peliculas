// Guarda en este navegador (localStorage) tu Letterboxd ya leído y emparejado con TMDB, y el de las personas de tu grupo,
// para no subirlo cada vez. Nada sale del móvil. Con las cuentas (DN-18) se podrá pasar a la cuenta.
// Si el navegador no deja guardar, la web sigue funcionando sin recordar.
import { clave, juntar, leerRss, type Pelicula, type PerfilLetterboxd } from './letterboxd'
import { emparejarConTmdb, pedirRss, type PeliTmdb } from './api'

const LLAVE = 'pelis-de-barrio:datos:v1'

/** Lo guardado de una persona: su Letterboxd, sus fichas de TMDB y sus plataformas. */
export interface PerfilGuardado {
  usuario: string | null
  perfil: PerfilLetterboxd
  /** Ficha de TMDB de cada película vista, por clave (título + año). */
  tmdb: Record<string, PeliTmdb>
  /** Fecha de la última puesta al día (ISO). */
  actualizado: string
  /** Nombres de las plataformas que tiene (DN-21). */
  plataformas?: string[]
}

/** Otra persona del grupo, guardada en este mismo móvil (DN-7). */
export interface Invitado extends PerfilGuardado {
  id: string
  nombre: string
}

/** Lo tuyo más tu grupo. */
export interface DatosGuardados extends PerfilGuardado {
  version: 1
  grupo?: Invitado[]
  /** Quién ve la peli hoy: 'yo' y/o ids del grupo. Si no hay, solo tú. */
  activos?: string[]
}

export const YO = 'yo'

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
  // Se conserva lo ya emparejado con TMDB (para no volver a buscarlo), las plataformas y el grupo.
  return {
    version: 1, usuario, perfil, tmdb: anteriores?.tmdb ?? {}, actualizado: new Date().toISOString(),
    plataformas: anteriores?.plataformas ?? [], grupo: anteriores?.grupo ?? [], activos: anteriores?.activos ?? [YO],
  }
}

export function nuevoInvitado(nombre: string, perfil: PerfilLetterboxd, usuario: string | null): Invitado {
  const id = `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
  return { id, nombre, usuario, perfil, tmdb: {}, actualizado: new Date().toISOString(), plataformas: [] }
}

/** Fichas de TMDB en el mismo orden que perfil.vistas (lo que espera personaParaRecomendar). */
export function tmdbEnOrden(datos: PerfilGuardado): PeliTmdb[] {
  return datos.perfil.vistas.map((p) => datos.tmdb[clave(p.titulo, p.anio)] ?? sinFicha)
}

const sinFicha: PeliTmdb = { tmdbId: null, tipo: null, titulo: null, anio: null, poster: null, generos: [], exacta: false }

export function pendientesDeTmdb(datos: PerfilGuardado): Pelicula[] {
  return datos.perfil.vistas.filter((p) => !(clave(p.titulo, p.anio) in datos.tmdb))
}

/** Busca en TMDB solo las películas que aún no tienen ficha y devuelve los datos completos. */
export async function completarTmdb<T extends PerfilGuardado>(
  datos: T,
  alAvanzar?: (hechas: number, total: number) => void,
): Promise<T> {
  const pendientes = pendientesDeTmdb(datos)
  if (pendientes.length === 0) return datos
  const resultados = await emparejarConTmdb(pendientes, alAvanzar)
  const tmdb = { ...datos.tmdb }
  pendientes.forEach((p, i) => (tmdb[clave(p.titulo, p.anio)] = resultados[i]))
  return { ...datos, tmdb }
}

/** Suma lo nuevo del RSS del usuario guardado. Devuelve cuántas películas nuevas había. */
export async function ponerAlDia<T extends PerfilGuardado>(datos: T): Promise<{ datos: T; nuevas: number }> {
  if (!datos.usuario) return { datos, nuevas: 0 }
  const perfil = juntar(datos.perfil, leerRss(await pedirRss(datos.usuario)))
  const nuevas = perfil.vistas.length - datos.perfil.vistas.length
  return { datos: { ...datos, perfil, actualizado: new Date().toISOString() }, nuevas }
}
