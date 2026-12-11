// Prueba de las recomendaciones: pide 10 películas para la persona y enseña cada una con su porqué. «Otras 10» no repite.
import { useState } from 'react'
import { pedirRecomendaciones, urlPoster, type Recomendacion } from '../lib/api'
import type { PersonaParaRecomendar } from '../lib/recomendador'

type Estado =
  | { tipo: 'vacio' }
  | { tipo: 'cargando' }
  | { tipo: 'error'; mensaje: string }
  | { tipo: 'hecho'; recomendaciones: Recomendacion[]; conIa: boolean }

export default function PruebaRecomendar({ personas }: { personas: PersonaParaRecomendar[] }) {
  const [estado, setEstado] = useState<Estado>({ tipo: 'vacio' })
  const [yaVistas, setYaVistas] = useState<number[]>([])

  async function pedir() {
    setEstado({ tipo: 'cargando' })
    try {
      const { recomendaciones, conIa } = await pedirRecomendaciones(personas, yaVistas)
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
      <button type="button" onClick={pedir} disabled={estado.tipo === 'cargando'}>
        {texto}
      </button>
      <div aria-live="polite">
        {estado.tipo === 'error' && <p className="error" role="alert">{estado.mensaje}</p>}
        {estado.tipo === 'hecho' && (
          <>
            {!estado.conIa && (
              <p className="aviso">Elegidas sin IA (falta la clave de la IA o se ha llegado al límite gratis de hoy), así que el porqué es más sencillo.</p>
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
