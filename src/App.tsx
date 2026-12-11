// Une las pantallas: conectar Letterboxd y, una vez guardado en el móvil, las pestañas Mis votadas, Recomendar (con el
// grupo), Dónde ver y Mi Letterboxd. Al abrir se pone al día con el RSS (tuyo y del grupo) y se buscan en TMDB solo
// las películas nuevas. Los cambios se guardan sobre lo último guardado, para no pisar lo que se toque mientras tanto.
import { useEffect, useRef, useState } from 'react'
import PruebaLector from './components/PruebaLector'
import PruebaTmdb from './components/PruebaTmdb'
import PruebaRecomendar from './components/PruebaRecomendar'
import MisVotadas from './components/MisVotadas'
import MisPlataformas from './components/MisPlataformas'
import BuscadorDondeVer from './components/BuscadorDondeVer'
import Grupo from './components/Grupo'
import type { PerfilLetterboxd } from './lib/letterboxd'
import { personasDeHoy } from './lib/recomendador'
import {
  YO, borrarDatos, cargarDatos, completarTmdb, guardarDatos, nuevoInvitado, nuevosDatos, pendientesDeTmdb, ponerAlDia,
  type DatosGuardados, type Invitado,
} from './lib/guardado'

type Pestana = 'votadas' | 'recomendar' | 'donde' | 'cuenta'
type Proceso =
  | { tipo: 'libre' }
  | { tipo: 'rss' }
  | { tipo: 'tmdb'; hechas: number; total: number; quien: string | null }
  | { tipo: 'aviso'; texto: string }
  | { tipo: 'error'; texto: string }

const PESTANAS: { id: Pestana; texto: string }[] = [
  { id: 'votadas', texto: 'Mis votadas' },
  { id: 'recomendar', texto: 'Recomendar' },
  { id: 'donde', texto: 'Dónde ver' },
  { id: 'cuenta', texto: 'Mi Letterboxd' },
]

export default function App() {
  const [datos, setDatos] = useState<DatosGuardados | null>(cargarDatos)
  const [pestana, setPestana] = useState<Pestana>('votadas')
  const [proceso, setProceso] = useState<Proceso>({ tipo: 'libre' })
  const [confirmarBorrado, setConfirmarBorrado] = useState(false)
  // El panel de plataformas empieza abierto si aún no hay ninguna marcada, y luego lo abre o cierra la persona.
  const [plataformasAbiertas, setPlataformasAbiertas] = useState(() => (cargarDatos()?.plataformas ?? []).length === 0)
  const yaPuesto = useRef(false)

  const guardar = (d: DatosGuardados) => {
    guardarDatos(d)
    setDatos(d)
  }
  /** Cambia lo guardado partiendo de lo último que hay (no de una copia vieja). */
  const actualizar = (cambio: (d: DatosGuardados) => DatosGuardados) =>
    setDatos((antes) => {
      if (!antes) return antes
      const despues = cambio(antes)
      guardarDatos(despues)
      return despues
    })

  /** Busca en TMDB lo que te falte, enseñando el avance, y guarda tu historial. */
  async function completar(d: DatosGuardados, avisoFinal: string | null) {
    const tuyo = (x: DatosGuardados) => (antes: DatosGuardados) => ({ ...antes, perfil: x.perfil, tmdb: x.tmdb, actualizado: x.actualizado })
    try {
      const total = pendientesDeTmdb(d).length
      if (total > 0) setProceso({ tipo: 'tmdb', hechas: 0, total, quien: null })
      const completos = await completarTmdb(d, (hechas) => setProceso({ tipo: 'tmdb', hechas, total, quien: null }))
      actualizar(tuyo(completos))
      setProceso(avisoFinal ? { tipo: 'aviso', texto: avisoFinal } : { tipo: 'libre' })
    } catch (e) {
      actualizar(tuyo(d))
      setProceso({ tipo: 'error', texto: `No se han podido buscar los pósters en TMDB: ${(e as Error).message}` })
    }
  }

  /** Lo mismo para una persona del grupo. */
  async function completarInvitado(inv: Invitado) {
    const suyo = (x: Invitado) => (antes: DatosGuardados) => ({
      ...antes,
      grupo: (antes.grupo ?? []).map((g) => (g.id === x.id ? { ...g, perfil: x.perfil, tmdb: x.tmdb, actualizado: x.actualizado } : g)),
    })
    try {
      const total = pendientesDeTmdb(inv).length
      if (total > 0) setProceso({ tipo: 'tmdb', hechas: 0, total, quien: inv.nombre })
      const completo = await completarTmdb(inv, (hechas) => setProceso({ tipo: 'tmdb', hechas, total, quien: inv.nombre }))
      actualizar(suyo(completo))
      setProceso({ tipo: 'libre' })
    } catch (e) {
      actualizar(suyo(inv))
      setProceso({ tipo: 'error', texto: `No se han podido buscar las películas de ${inv.nombre} en TMDB: ${(e as Error).message}` })
    }
  }

  // Al abrir: poner al día con el RSS (si hay usuario) y completar TMDB. Una sola vez.
  useEffect(() => {
    if (!datos || yaPuesto.current) return
    yaPuesto.current = true
    ;(async () => {
      let d = datos
      let aviso: string | null = null
      if (d.usuario) {
        setProceso({ tipo: 'rss' })
        try {
          const r = await ponerAlDia(d)
          d = r.datos
          if (r.nuevas > 0) aviso = `Puesto al día con tu Letterboxd: ${r.nuevas} ${r.nuevas === 1 ? 'película nueva' : 'películas nuevas'}.`
        } catch (e) {
          aviso = `No se ha podido poner al día con tu RSS (${(e as Error).message}). Ves lo último guardado.`
        }
      }
      await completar(d, aviso)
      // Después, el grupo: cada persona con usuario se pone al día con su RSS.
      for (const inv of d.grupo ?? []) {
        try {
          await completarInvitado((await ponerAlDia(inv)).datos)
        } catch {
          // Si su RSS falla, se queda con lo último guardado.
        }
      }
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function conectar(perfil: PerfilLetterboxd, usuario: string | null, aviso: string | null) {
    yaPuesto.current = true
    const d = nuevosDatos(perfil, usuario, datos)
    guardar(d)
    setPestana('votadas')
    void completar(d, aviso)
  }

  function anadirInvitado(nombre: string, perfil: PerfilLetterboxd, usuario: string | null) {
    const inv = nuevoInvitado(nombre, perfil, usuario)
    actualizar((antes) => ({ ...antes, grupo: [...(antes.grupo ?? []), inv], activos: [...(antes.activos ?? [YO]), inv.id] }))
    void completarInvitado(inv)
  }

  function borrar() {
    borrarDatos()
    setDatos(null)
    setConfirmarBorrado(false)
    setProceso({ tipo: 'libre' })
  }

  const ocupado = proceso.tipo === 'rss' || proceso.tipo === 'tmdb'

  return (
    <main className="pagina">
      <header className="cabecera">
        <h1>Pelis de Barrio</h1>
        <p>Películas para ver hoy, a partir de tu Letterboxd. Solo o en grupo.</p>
      </header>

      {!datos ? (
        <PruebaLector onLeido={conectar} />
      ) : (
        <>
          <nav className="pestanas" aria-label="Secciones">
            {PESTANAS.map((p) => (
              <button
                key={p.id}
                type="button"
                className="pestana"
                aria-current={pestana === p.id ? 'page' : undefined}
                onClick={() => setPestana(p.id)}
              >
                {p.texto}
              </button>
            ))}
          </nav>

          <div aria-live="polite" className="estado">
            {proceso.tipo === 'rss' && <p className="ayuda">Poniéndote al día con tu Letterboxd…</p>}
            {proceso.tipo === 'tmdb' && (
              <p className="ayuda">
                Buscando {proceso.quien ? `las películas de ${proceso.quien}` : 'tus películas'} en TMDB: {proceso.hechas} de{' '}
                {proceso.total}
              </p>
            )}
            {proceso.tipo === 'aviso' && <p className="ayuda">{proceso.texto}</p>}
            {proceso.tipo === 'error' && <p className="error" role="alert">{proceso.texto}</p>}
          </div>

          {pestana === 'votadas' && <MisVotadas datos={datos} />}

          {pestana === 'recomendar' &&
            (ocupado ? (
              <p className="ayuda">Espera un momento: estamos terminando de leer tus películas.</p>
            ) : (
              <>
                <details
                  className="tus-plataformas"
                  open={plataformasAbiertas}
                  onToggle={(e) => setPlataformasAbiertas(e.currentTarget.open)}
                >
                  <summary>
                    Tus plataformas
                    {(datos.plataformas ?? []).length > 0 ? `: ${datos.plataformas!.join(', ')}` : ' (sin marcar)'}
                  </summary>
                  <MisPlataformas elegidas={datos.plataformas ?? []} onCambiar={(plataformas) => guardar({ ...datos, plataformas })} />
                </details>
                <Grupo datos={datos} onCambiar={guardar} onAnadir={anadirInvitado} />
                {personasDeHoy(datos).length > 0 && (
                  <PruebaRecomendar key={(datos.activos ?? [YO]).join()} personas={personasDeHoy(datos)} />
                )}
              </>
            ))}

          {pestana === 'donde' && <BuscadorDondeVer datos={datos} />}

          {pestana === 'cuenta' && (
            <section aria-labelledby="titulo-cuenta">
              <h2 id="titulo-cuenta">Mi Letterboxd</h2>
              <PruebaTmdb datos={datos} />
              <h3>Volver a leer</h3>
              <p className="ayuda">Sube un ZIP nuevo o cambia de usuario. Se conservan las fichas de TMDB ya buscadas.</p>
              <PruebaLector onLeido={conectar} usuarioInicial={datos.usuario} />
              <h3>Borrar mis datos</h3>
              <p className="ayuda">Tu Letterboxd está guardado solo en este móvil. Si lo borras, tendrás que volver a conectarlo.</p>
              {confirmarBorrado ? (
                <div className="confirmar">
                  <p>¿Seguro? Se borra tu historial de este móvil.</p>
                  <button type="button" onClick={borrar}>Sí, borrar</button>
                  <button type="button" className="secundario" onClick={() => setConfirmarBorrado(false)}>
                    Cancelar
                  </button>
                </div>
              ) : (
                <button type="button" className="secundario" onClick={() => setConfirmarBorrado(true)}>
                  Borrar mis datos de este móvil
                </button>
              )}
            </section>
          )}
        </>
      )}

      <footer className="pie">
        <p>Versión en obras: el diseño definitivo llega en los próximos pasos.</p>
        <p>Pelis de Barrio no es una web oficial de Letterboxd.</p>
        <p>
          Datos y pósters de películas: <a href="https://www.themoviedb.org/">TMDB</a>. Este producto usa la API de TMDB,
          pero TMDB no lo respalda ni lo certifica.
        </p>
        <p>
          Plataformas donde ver cada película: <a href="https://www.justwatch.com/es">JustWatch</a>.
        </p>
      </footer>
    </main>
  )
}

