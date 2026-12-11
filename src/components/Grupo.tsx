// ¿Quién ve la peli hoy?: tú y las personas guardadas en este móvil. Se marca quién está hoy, se añade a alguien con su
// Letterboxd (usuario o ZIP) y sus plataformas, y se le puede quitar. Los cambios los guarda App.
import { useState } from 'react'
import type { PerfilLetterboxd } from '../lib/letterboxd'
import { YO, type DatosGuardados, type Invitado } from '../lib/guardado'
import PruebaLector from './PruebaLector'
import MisPlataformas from './MisPlataformas'

interface Props {
  datos: DatosGuardados
  onCambiar: (datos: DatosGuardados) => void
  onAnadir: (nombre: string, perfil: PerfilLetterboxd, usuario: string | null) => void
}

const MAX_GRUPO = 7 // tú + 7 = 8 personas, lo que acepta el servidor

export default function Grupo({ datos, onCambiar, onAnadir }: Props) {
  const grupo = datos.grupo ?? []
  const activos = datos.activos ?? [YO]
  const [anadiendo, setAnadiendo] = useState(false)
  const [nombre, setNombre] = useState('')
  const [errorNombre, setErrorNombre] = useState<string | null>(null)
  const [quitando, setQuitando] = useState<string | null>(null)

  const alternar = (id: string) =>
    onCambiar({ ...datos, activos: activos.includes(id) ? activos.filter((a) => a !== id) : [...activos, id] })

  const cambiarInvitado = (id: string, cambios: Partial<Invitado>) =>
    onCambiar({ ...datos, grupo: grupo.map((g) => (g.id === id ? { ...g, ...cambios } : g)) })

  const quitar = (id: string) => {
    onCambiar({ ...datos, grupo: grupo.filter((g) => g.id !== id), activos: activos.filter((a) => a !== id) })
    setQuitando(null)
  }

  function leido(perfil: PerfilLetterboxd, usuario: string | null) {
    const limpio = nombre.trim()
    if (!limpio) return setErrorNombre('Ponle un nombre para saber de quién es cada película.')
    if (limpio.toLowerCase() === 'tú' || grupo.some((g) => g.nombre.toLowerCase() === limpio.toLowerCase())) {
      return setErrorNombre('Ya hay alguien con ese nombre en el grupo.')
    }
    onAnadir(limpio, perfil, usuario)
    setNombre('')
    setErrorNombre(null)
    setAnadiendo(false)
  }

  const votadas = (p: PerfilLetterboxd) => p.vistas.filter((v) => v.nota !== null).length

  return (
    <section className="grupo" aria-labelledby="titulo-grupo">
      <h3 id="titulo-grupo">¿Quién ve la peli hoy?</h3>
      <ul className="personas">
        <li>
          <label className="interruptor">
            <input type="checkbox" checked={activos.includes(YO)} onChange={() => alternar(YO)} />
            <span>
              <strong>Tú</strong>
              <span className="ayuda"> · {datos.perfil.vistas.length} vistas, {votadas(datos.perfil)} con nota</span>
            </span>
          </label>
        </li>
        {grupo.map((g) => (
          <li key={g.id}>
            <label className="interruptor">
              <input type="checkbox" checked={activos.includes(g.id)} onChange={() => alternar(g.id)} />
              <span>
                <strong>{g.nombre}</strong>
                <span className="ayuda">
                  {' '}· {g.perfil.vistas.length} vistas{g.usuario ? ` (${g.usuario})` : ''}
                </span>
              </span>
            </label>
            <details className="plataformas-de">
              <summary>
                Plataformas de {g.nombre}
                {(g.plataformas ?? []).length > 0 ? `: ${g.plataformas!.join(', ')}` : ' (sin marcar)'}
              </summary>
              <MisPlataformas elegidas={g.plataformas ?? []} onCambiar={(plataformas) => cambiarInvitado(g.id, { plataformas })} />
            </details>
            {quitando === g.id ? (
              <div className="confirmar">
                <p>¿Quitar a {g.nombre}? Se borra su Letterboxd de este móvil.</p>
                <button type="button" onClick={() => quitar(g.id)}>Sí, quitar</button>
                <button type="button" className="secundario" onClick={() => setQuitando(null)}>Cancelar</button>
              </div>
            ) : (
              <button type="button" className="enlace" onClick={() => setQuitando(g.id)}>
                Quitar a {g.nombre} del grupo
              </button>
            )}
          </li>
        ))}
      </ul>

      {activos.length === 0 && <p className="error" role="alert">Marca al menos a una persona.</p>}

      {anadiendo ? (
        <div className="tarjeta anadir">
          <h4>Añadir a otra persona</h4>
          <div className="formulario">
            <label htmlFor="nombre-persona">Nombre</label>
            <input
              id="nombre-persona"
              type="text"
              value={nombre}
              maxLength={20}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Por ejemplo, Ane"
              autoComplete="off"
              aria-describedby={errorNombre ? 'error-nombre' : undefined}
            />
            {errorNombre && <p className="error" id="error-nombre" role="alert">{errorNombre}</p>}
          </div>
          <PruebaLector deOtro onLeido={leido} />
          <button type="button" className="secundario" onClick={() => { setAnadiendo(false); setErrorNombre(null) }}>
            Cancelar
          </button>
        </div>
      ) : (
        grupo.length < MAX_GRUPO && (
          <button type="button" className="secundario" onClick={() => setAnadiendo(true)}>
            Añadir a otra persona
          </button>
        )
      )}
    </section>
  )
}
