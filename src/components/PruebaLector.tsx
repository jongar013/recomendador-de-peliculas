// Pantalla de prueba del lector: con el usuario (modo rápido, solo RSS) o con el ZIP de Letterboxd, o con los dos.
// El ZIP se lee en el propio navegador: no se envía a ningún servidor.
import { useState, type FormEvent } from 'react'
import { ErrorLetterboxd, juntar, leerRss, leerZip, type PerfilLetterboxd } from '../lib/letterboxd'
import { pedirRss } from '../lib/api'
import PruebaTmdb from './PruebaTmdb'

type Estado =
  | { tipo: 'vacio' }
  | { tipo: 'cargando' }
  | { tipo: 'error'; mensaje: string }
  | { tipo: 'hecho'; perfil: PerfilLetterboxd; aviso: string | null }

const PERFIL_VACIO: PerfilLetterboxd = { vistas: [], watchlist: [] }

export default function PruebaLector() {
  const [estado, setEstado] = useState<Estado>({ tipo: 'vacio' })

  async function leer(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const datos = new FormData(evento.currentTarget)
    const archivo = datos.get('zip')
    const usuario = String(datos.get('usuario') ?? '').trim()
    const hayZip = archivo instanceof File && archivo.size > 0
    if (!hayZip && !usuario) {
      setEstado({ tipo: 'error', mensaje: 'Escribe tu usuario de Letterboxd o sube el ZIP de tu exportación.' })
      return
    }

    setEstado({ tipo: 'cargando' })

    // Modo rápido: solo el usuario. Se lee el RSS, que trae las últimas 50 entradas del diario.
    if (!hayZip) {
      try {
        const perfil = juntar(PERFIL_VACIO, leerRss(await pedirRss(usuario)))
        if (perfil.vistas.length === 0) {
          setEstado({ tipo: 'error', mensaje: 'Ese usuario no tiene películas en su diario de Letterboxd. Sube su ZIP para leer todo lo que ha visto.' })
          return
        }
        const aviso = `Solo se han leído las últimas películas de tu diario. Si subes tu ZIP, se tiene en cuenta todo lo que has visto y no te recomendaremos películas antiguas que ya conoces.`
        setEstado({ tipo: 'hecho', perfil, aviso })
      } catch (e) {
        setEstado({ tipo: 'error', mensaje: (e as Error).message })
      }
      return
    }

    try {
      let perfil = leerZip(new Uint8Array(await (archivo as File).arrayBuffer()))
      let aviso: string | null = null
      if (usuario) {
        try {
          perfil = juntar(perfil, leerRss(await pedirRss(usuario)))
        } catch (e) {
          aviso = `No se han añadido las últimas películas del RSS: ${(e as Error).message}`
        }
      }
      setEstado({ tipo: 'hecho', perfil, aviso })
    } catch (e) {
      const mensaje = e instanceof ErrorLetterboxd ? e.message : 'No se ha podido leer el archivo. Prueba a descargarlo otra vez.'
      setEstado({ tipo: 'error', mensaje })
    }
  }

  return (
    <section className="tarjeta" aria-labelledby="titulo-lector">
      <h2 id="titulo-lector">Prueba el lector de Letterboxd</h2>
      <p className="ayuda">
        Con tu usuario basta para empezar. Si además subes tu ZIP, se tiene en cuenta todo lo que has visto.
      </p>

      <form onSubmit={leer} className="formulario">
        <label htmlFor="usuario">Tu usuario de Letterboxd</label>
        <p className="ayuda" id="ayuda-usuario">El que sale en letterboxd.com/tu_usuario. Se leen tus últimas películas.</p>
        <input id="usuario" name="usuario" type="text" autoComplete="username" autoCapitalize="none" spellCheck={false} placeholder="tu_usuario" aria-describedby="ayuda-usuario" />

        <label htmlFor="zip">ZIP de Letterboxd (opcional, para afinar)</label>
        <p className="ayuda" id="ayuda-zip">
          En letterboxd.com: Settings, pestaña Data, Export your data. Se lee en tu móvil y no sale de él.
        </p>
        <input id="zip" name="zip" type="file" accept=".zip,application/zip" aria-describedby="ayuda-zip" />

        <button type="submit" disabled={estado.tipo === 'cargando'}>
          {estado.tipo === 'cargando' ? 'Leyendo tu Letterboxd…' : 'Leer mi Letterboxd'}
        </button>
      </form>

      <div aria-live="polite">
        {estado.tipo === 'vacio' && <p className="ayuda">Aún no has subido nada.</p>}
        {estado.tipo === 'error' && <p className="error" role="alert">{estado.mensaje}</p>}
        {estado.tipo === 'hecho' && <Resumen perfil={estado.perfil} aviso={estado.aviso} />}
      </div>
    </section>
  )
}

function Resumen({ perfil, aviso }: { perfil: PerfilLetterboxd; aviso: string | null }) {
  const conNota = perfil.vistas.filter((p) => p.nota !== null)
  const favoritas = [...conNota].sort((a, b) => b.nota! - a.nota!).slice(0, 5)
  return (
    <div className="resumen">
      <p>
        <strong>{perfil.vistas.length}</strong> películas vistas, <strong>{conNota.length}</strong> con nota y{' '}
        <strong>{perfil.watchlist.length}</strong> pendientes en tu watchlist.
      </p>
      {aviso && <p className="aviso">{aviso}</p>}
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
      <PruebaTmdb key={perfil.vistas.length} perfil={perfil} />
    </div>
  )
}
