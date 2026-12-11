// Recomendaciones: pide 10 películas para la persona o el grupo y enseña cada una con su porqué y dónde verla.
// «Otras 10» no repite. Con plataformas marcadas se puede pedir solo lo que se puede ver en ellas.
import { useState } from 'react'
import { pedirRecomendaciones, urlPoster, type Recomendacion } from '../lib/api'
import type { PersonaParaRecomendar } from '../lib/recomendador'
import DondeVer from './DondeVer'

type Estado =
  | { tipo: 'vacio' }
  | { tipo: 'cargando' }
  | { tipo: 'error'; mensaje: string }
  | { tipo: 'hecho'; recomendaciones: Recomendacion[]; conIa: boolean }

export default function PruebaRecomendar({ personas }: { personas: PersonaParaRecomendar[] }) {
  const [estado, setEstado] = useState<Estado>({ tipo: 'vacio' })
  const [yaVistas, setYaVistas] = useState<number[]>([])
  const [soloNuestras, setSoloNuestras] = useState(false)
  const hayPlataformas = personas.some((p) => (p.plataformas ?? []).length > 0)
  const enGrupo = personas.length > 1
  const soloOtra = !enGrupo && personas[0]?.nombre !== 'Tú' ? personas[0]?.nombre : null
  const textoInterruptor = enGrupo
    ? 'Solo lo que podemos ver en nuestras plataformas'
    : soloOtra
      ? `Solo lo que ${soloOtra} puede ver en sus plataformas`
      : 'Solo lo que puedo ver en mis plataformas'

  async function pedir() {
    setEstado({ tipo: 'cargando' })
    try {
      const { recomendaciones, conIa } = await pedirRecomendaciones(personas, yaVistas, soloNuestras && hayPlataformas)
      setYaVistas((antes) => [...antes, ...recomendaciones.map((r) => r.tmdbId)])
      setEstado({ tipo: 'hecho', recomendaciones, conIa })
    } catch (e) {
      setEstado({ tipo: 'error', mensaje: (e as Error).message })
    }
  }

  const texto =
    estado.tipo === 'cargando' ? 'Eligiendo películas…' : yaVistas.length > 0 ? 'Otras 10 películas' : 'Recomiéndame 10 películas'

  return (
    <div className="bloque-tmdb">
      <h3>Recomendaciones</h3>
      <label className="interruptor">
        <input
          type="checkbox"
          checked={soloNuestras && hayPlataformas}
          disabled={!hayPlataformas}
          onChange={(e) => setSoloNuestras(e.target.checked)}
        />
        <span>
          {textoInterruptor}
          {!hayPlataformas && <span className="ayuda"> (marca antes las plataformas)</span>}
        </span>
      </label>
      <button type="button" onClick={pedir} disabled={estado.tipo === 'cargando'}>
        {texto}
      </button>
      <div aria-live="polite">
        {estado.tipo === 'error' && <p className="error" role="alert">{estado.mensaje}</p>}
        {estado.tipo === 'hecho' && (
          <>
            {!estado.conIa && (
              <p className="aviso">Esta vez elegidas sin IA (la IA no ha respondido o se ha llegado al límite gratis de hoy), así que el porqué es más sencillo.</p>
            )}
            <ol className="recomendaciones">
              {estado.recomendaciones.map((r) => (
                <li key={r.tmdbId}>
                  {r.poster ? (
                    <img src={urlPoster(r.poster)} alt={`Póster de ${r.titulo}`} width={92} height={138} loading="lazy" />
                  ) : (
                    <span className="sin-poster" aria-hidden="true" />
                  )}
                  <div>
                    <strong>
                      {r.titulo}
                      {r.anio && ` (${r.anio})`}
                    </strong>
                    <p>{r.porque}</p>
                    <DondeVer donde={r.donde} enLasVuestras={r.enLasVuestras} enGrupo={enGrupo} de={soloOtra} />
                  </div>
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
    </div>
  )
}
