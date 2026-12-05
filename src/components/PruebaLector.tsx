// Pantalla de prueba del lector: sube el ZIP de Letterboxd (y opcionalmente el usuario) y muestra lo que se ha leído.
// El ZIP se lee en el propio navegador: no se envía a ningún servidor.
import { useState, type FormEvent } from 'react'
import { ErrorLetterboxd, juntar, leerRss, leerZip, type PerfilLetterboxd } from '../lib/letterboxd'
import { pedirRss } from '../lib/api'

type Estado =
  | { tipo: 'vacio' }
  | { tipo: 'cargando' }
  | { tipo: 'error'; mensaje: string }
  | { tipo: 'hecho'; perfil: PerfilLetterboxd; avisoRss: string | null }

export default function PruebaLector() {
  const [estado, setEstado] = useState<Estado>({ tipo: 'vacio' })

  async function leer(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const datos = new FormData(evento.currentTarget)
    const archivo = datos.get('zip')
    const usuario = String(datos.get('usuario') ?? '').trim()
    if (!(archivo instanceof File) || archivo.size === 0) {
      setEstado({ tipo: 'error', mensaje: 'Elige primero el ZIP que descargaste de Letterboxd.' })
      return
    }

    setEstado({ tipo: 'cargando' })
    try {
      let perfil = leerZip(new Uint8Array(await archivo.arrayBuffer()))
      let avisoRss: string | null = null
      if (usuario) {
        try {
          perfil = juntar(perfil, leerRss(await pedirRss(usuario)))
        } catch (e) {
          avisoRss = `No se han añadido las últimas películas del RSS: ${(e as Error).message}`
        }
      }
      setEstado({ tipo: 'hecho', perfil, avisoRss })
    } catch (e) {
      const mensaje = e instanceof ErrorLetterboxd ? e.message : 'No se ha podido leer el archivo. Prueba a descargarlo otra vez.'
      setEstado({ tipo: 'error', mensaje })
    }
  }

  return (
    <section className="tarjeta" aria-labelledby="titulo-lector">
      <h2 id="titulo-lector">Prueba el lector de Letterboxd</h2>
      <p className="ayuda">
        En letterboxd.com entra en Settings, pestaña Data, y pulsa Export your data. Sube aquí ese ZIP: se lee en tu
        móvil y no sale de él.
      </p>

      <form onSubmit={leer} className="formulario">
        <label htmlFor="zip">ZIP de Letterboxd</label>
        <input id="zip" name="zip" type="file" accept=".zip,application/zip" />

        <label htmlFor="usuario">Tu usuario de Letterboxd (opcional)</label>
        <p className="ayuda" id="ayuda-usuario">Sirve para sumar lo que has visto después de exportar.</p>
        <input id="usuario" name="usuario" type="text" autoComplete="username" placeholder="tu_usuario" aria-describedby="ayuda-usuario" />

        <button type="submit" disabled={estado.tipo === 'cargando'}>
          {estado.tipo === 'cargando' ? 'Leyendo tu Letterboxd…' : 'Leer mi Letterboxd'}
        </button>
      </form>

      <div aria-live="polite">
        {estado.tipo === 'vacio' && <p className="ayuda">Aún no has subido nada.</p>}
        {estado.tipo === 'error' && <p className="error" role="alert">{estado.mensaje}</p>}
        {estado.tipo === 'hecho' && <Resumen perfil={estado.perfil} avisoRss={estado.avisoRss} />}
      </div>
    </section>
  )
}

function Resumen({ perfil, avisoRss }: { perfil: PerfilLetterboxd; avisoRss: string | null }) {
  const conNota = perfil.vistas.filter((p) => p.nota !== null)
  const favoritas = [...conNota].sort((a, b) => b.nota! - a.nota!).slice(0, 5)
  return (
    <div className="resumen">
      <p>
        <strong>{perfil.vistas.length}</strong> películas vistas, <strong>{conNota.length}</strong> con nota y{' '}
        <strong>{perfil.watchlist.length}</strong> pendientes en tu watchlist.
      </p>
      {avisoRss && <p className="error">{avisoRss}</p>}
      {favoritas.length > 0 && (
        <>
          <h3>Tus mejor puntuadas</h3>
          <ol className="lista">
            {favoritas.map((p) => (
              <li key={`${p.titulo}-${p.anio}`}>
                {p.titulo} ({p.anio}) · {String(p.nota).replace('.', ',')} de 5
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  )
}
