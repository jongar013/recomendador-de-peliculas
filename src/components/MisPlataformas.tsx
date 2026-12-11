// Mis plataformas: marcar las plataformas que tienes (lista de España de TMDB/JustWatch, sin tiendas de alquiler).
// Se enseñan primero las más conocidas; «Ver todas» abre el resto. Se guarda en el móvil desde App.
import { useEffect, useState } from 'react'
import { pedirPlataformas, urlLogo, type Plataforma } from '../lib/api'

const PRINCIPALES = 14

type Estado = { tipo: 'cargando' } | { tipo: 'error'; mensaje: string } | { tipo: 'hecho'; plataformas: Plataforma[] }

interface Props {
  elegidas: string[]
  onCambiar: (nombres: string[]) => void
}

export default function MisPlataformas({ elegidas, onCambiar }: Props) {
  const [estado, setEstado] = useState<Estado>({ tipo: 'cargando' })
  const [todas, setTodas] = useState(false)

  const cargar = () => {
    setEstado({ tipo: 'cargando' })
    pedirPlataformas()
      .then((plataformas) => setEstado({ tipo: 'hecho', plataformas }))
      .catch((e: Error) => setEstado({ tipo: 'error', mensaje: e.message }))
  }
  useEffect(cargar, [])

  if (estado.tipo === 'cargando') return <p className="ayuda">Cargando plataformas…</p>
  if (estado.tipo === 'error') {
    return (
      <div>
        <p className="error" role="alert">{estado.mensaje}</p>
        <button type="button" className="secundario" onClick={cargar}>Reintentar</button>
      </div>
    )
  }

  const marcada = (nombre: string) => elegidas.includes(nombre)
  const alternar = (nombre: string) => onCambiar(marcada(nombre) ? elegidas.filter((n) => n !== nombre) : [...elegidas, nombre])
  // Las marcadas siempre a la vista, aunque estén al final de la lista.
  const visibles = todas
    ? estado.plataformas
    : estado.plataformas.filter((p, i) => i < PRINCIPALES || marcada(p.nombre))

  return (
    <fieldset className="plataformas">
      <legend>Marca las que tienes</legend>
      <div className="chips">
        {visibles.map((p) => (
          <button key={p.id} type="button" className="chip plataforma" aria-pressed={marcada(p.nombre)} onClick={() => alternar(p.nombre)}>
            {p.logo && <img src={urlLogo(p.logo)} alt="" width={28} height={28} loading="lazy" />}
            <span>{p.nombre}</span>
          </button>
        ))}
      </div>
      {estado.plataformas.length > PRINCIPALES && (
        <button type="button" className="secundario" aria-expanded={todas} onClick={() => setTodas(!todas)}>
          {todas ? 'Ver solo las principales' : `Ver todas (${estado.plataformas.length})`}
        </button>
      )}
    </fieldset>
  )
}
