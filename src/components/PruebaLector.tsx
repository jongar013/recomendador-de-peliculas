// Formulario para conectar tu Letterboxd: con el usuario (modo rápido, solo RSS), con el ZIP o con los dos.
// El ZIP se lee en el propio navegador: no se envía a ningún servidor. Al terminar, avisa a App con lo leído.
import { useState, type FormEvent } from 'react'
import { ErrorLetterboxd, juntar, leerRss, leerZip, type PerfilLetterboxd } from '../lib/letterboxd'
import { pedirRss } from '../lib/api'

type Estado = { tipo: 'vacio' } | { tipo: 'cargando' } | { tipo: 'error'; mensaje: string }

const PERFIL_VACIO: PerfilLetterboxd = { vistas: [], watchlist: [] }
const AVISO_RAPIDO =
  'Solo se han leído las últimas películas de tu diario. Si subes tu ZIP, se tiene en cuenta todo lo que has visto y no te recomendaremos películas antiguas que ya conoces.'

interface Props {
  onLeido: (perfil: PerfilLetterboxd, usuario: string | null, aviso: string | null) => void
  usuarioInicial?: string | null
  /** Para añadir a otra persona del grupo: textos en tercera persona y sin título propio. */
  deOtro?: boolean
}

export default function PruebaLector({ onLeido, usuarioInicial, deOtro = false }: Props) {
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
        setEstado({ tipo: 'vacio' })
        onLeido(perfil, usuario, AVISO_RAPIDO)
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
      setEstado({ tipo: 'vacio' })
      onLeido(perfil, usuario || null, aviso)
    } catch (e) {
      const mensaje = e instanceof ErrorLetterboxd ? e.message : 'No se ha podido leer el archivo. Prueba a descargarlo otra vez.'
      setEstado({ tipo: 'error', mensaje })
    }
  }

  const formulario = (
    <>
      <form onSubmit={leer} className="formulario">
        <label htmlFor="usuario">{deOtro ? 'Su usuario de Letterboxd' : 'Tu usuario de Letterboxd'}</label>
        <p className="ayuda" id="ayuda-usuario">
          {deOtro
            ? 'El que sale en letterboxd.com/su_usuario. Se leen sus últimas películas.'
            : 'El que sale en letterboxd.com/tu_usuario. Se leen tus últimas películas.'}
        </p>
        <input
          id="usuario"
          name="usuario"
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="tu_usuario"
          defaultValue={usuarioInicial ?? ''}
          aria-describedby="ayuda-usuario"
        />

        <label htmlFor="zip">ZIP de Letterboxd (opcional, para afinar)</label>
        <p className="ayuda" id="ayuda-zip">
          En letterboxd.com: Settings, pestaña Data, Export your data. Se lee en este móvil y no sale de él.
        </p>
        <input id="zip" name="zip" type="file" accept=".zip,application/zip" aria-describedby="ayuda-zip" />

        <button type="submit" disabled={estado.tipo === 'cargando'}>
          {estado.tipo === 'cargando' ? 'Leyendo Letterboxd…' : deOtro ? 'Añadir al grupo' : 'Leer mi Letterboxd'}
        </button>
      </form>

      <div aria-live="polite">{estado.tipo === 'error' && <p className="error" role="alert">{estado.mensaje}</p>}</div>
    </>
  )

  if (deOtro) return formulario
  return (
    <section className="tarjeta" aria-labelledby="titulo-lector">
      <h2 id="titulo-lector">Conecta tu Letterboxd</h2>
      <p className="ayuda">
        Con tu usuario basta para empezar. Si además subes tu ZIP, se tiene en cuenta todo lo que has visto. Se guarda
        solo en este móvil.
      </p>
      {formulario}
    </section>
  )
}
