// Une las pantallas: conectar Letterboxd y, una vez guardado en el móvil, las pestañas Mis votadas, Recomendar y
// Mi Letterboxd. Al abrir la web se pone al día con el RSS y se buscan en TMDB solo las películas nuevas.
import { useEffect, useRef, useState } from 'react'
import PruebaLector from './components/PruebaLector'
import PruebaTmdb from './components/PruebaTmdb'
import PruebaRecomendar from './components/PruebaRecomendar'
import MisVotadas from './components/MisVotadas'
import MisPlataformas from './components/MisPlataformas'
import BuscadorDondeVer from './components/BuscadorDondeVer'
import type { PerfilLetterboxd } from './lib/letterboxd'
import { personaParaRecomendar } from './lib/recomendador'
import {
  borrarDatos, cargarDatos, completarTmdb, guardarDatos, nuevosDatos, pendientesDeTmdb, ponerAlDia, tmdbEnOrden,
  type DatosGuardados,
} from './lib/guardado'

type Pestana = 'votadas' | 'recomendar' | 'donde' | 'cuenta'
type Proceso =
  | { tipo: 'libre' }
  | { tipo: 'rss' }
  | { tipo: 'tmdb'; hechas: number; total: number }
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

  /** Busca en TMDB lo que falte, enseñando el avance, y guarda. */
  async function completar(d: DatosGuardados, avisoFinal: string | null) {
    try {
      const total = pendientesDeTmdb(d).length
      if (total > 0) setProceso({ tipo: 'tmdb', hechas: 0, total })
      const completos = await completarTmdb(d, (hechas) => setProceso({ tipo: 'tmdb', hechas, total }))
      guardar(completos)
      setProceso(avisoFinal ? { tipo: 'aviso', texto: avisoFinal } : { tipo: 'libre' })
    } catch (e) {
      guardar(d)
      setProceso({ tipo: 'error', texto: `No se han podido buscar los pósters en TMDB: ${(e as Error).message}` })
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
                Buscando tus películas en TMDB: {proceso.hechas} de {proceso.total}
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
                <PruebaRecomendar
                  personas={[personaParaRecomendar('Tú', datos.perfil, tmdbEnOrden(datos), datos.plataformas ?? [])]}
                />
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
