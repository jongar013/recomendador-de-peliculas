// Dónde ver una película en España: primero en vuestras plataformas; si no, incluida, gratis, canal extra o alquiler/compra.
// Datos de JustWatch a través de TMDB (sin precios). También lo usará el buscador «Dónde ver» (DN-22).
import type { Disponibilidad, Plataforma } from '../lib/api'

interface Props {
  donde: Disponibilidad
  enLasVuestras: string[]
  enGrupo?: boolean
  /** true: enseña todas las opciones aunque esté en tus plataformas (buscador). false: corto (recomendaciones). */
  completo?: boolean
  /** Si las plataformas son de otra persona (no tú): su nombre. */
  de?: string | null
}

const nombres = (lista: Plataforma[]) => lista.map((p) => p.nombre).join(', ')

export default function DondeVer({ donde, enLasVuestras, enGrupo = false, completo = false, de = null }: Props) {
  const suscripcion = donde.incluida.filter((p) => !p.canal)
  const canales = donde.incluida.filter((p) => p.canal)
  const deAlquiler = [...donde.alquiler, ...donde.compra].filter((p, i, todas) => todas.findIndex((q) => q.nombre === p.nombre) === i)
  const nada = !suscripcion.length && !canales.length && !donde.gratis.length && !deAlquiler.length

  return (
    <div className="donde">
      {enLasVuestras.length > 0 && (
        <p className="en-las-vuestras">
          {enGrupo ? 'En vuestras plataformas' : de ? `En las plataformas de ${de}` : 'En tus plataformas'}:{' '}
          <strong>{enLasVuestras.join(', ')}</strong>
        </p>
      )}
      {nada ? (
        <p>Ahora no está en ninguna plataforma de España.</p>
      ) : (
        (completo || enLasVuestras.length === 0) && (
          <ul className="donde-lista">
            {suscripcion.length > 0 && <li>Incluida en: {nombres(suscripcion)}</li>}
            {donde.gratis.length > 0 && <li>Gratis en: {nombres(donde.gratis)}</li>}
            {canales.length > 0 && <li>Con un canal de pago extra: {nombres(canales)}</li>}
            {deAlquiler.length > 0 && <li>De alquiler o compra: {nombres(deAlquiler)}</li>}
          </ul>
        )
      )}
      {donde.enlace && (
        <a href={donde.enlace} target="_blank" rel="noopener noreferrer">
          Todas las opciones para verla
        </a>
      )}
    </div>
  )
}
