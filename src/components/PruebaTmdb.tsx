// Resumen de tu Letterboxd guardado: cuántas películas, cuántas tienen ficha en TMDB y cuáles conviene revisar.
import type { DatosGuardados } from '../lib/guardado'
import { tmdbEnOrden } from '../lib/guardado'
import { clave } from '../lib/letterboxd'

export default function PruebaTmdb({ datos }: { datos: DatosGuardados }) {
  const { perfil } = datos
  const resultados = tmdbEnOrden(datos)
  const conNota = perfil.vistas.filter((p) => p.nota !== null).length
  const encontradas = resultados.filter((r) => r.tmdbId !== null)
  const series = encontradas.filter((r) => r.tipo === 'serie').length
  // Sin ficha: buscadas en TMDB y no encontradas (las que aún no se han buscado no cuentan).
  const perdidas = perfil.vistas.filter((p) => datos.tmdb[clave(p.titulo, p.anio)]?.tmdbId === null)
  const dudosas = perfil.vistas.map((p, i) => ({ p, r: resultados[i] })).filter(({ r }) => r.tmdbId !== null && !r.exacta)
  const fecha = new Date(datos.actualizado).toLocaleString('es-ES', { dateStyle: 'medium', timeStyle: 'short' })

  return (
    <div className="resumen">
      <p>
        <strong>{perfil.vistas.length}</strong> películas vistas, <strong>{conNota}</strong> con nota y{' '}
        <strong>{perfil.watchlist.length}</strong> pendientes en tu watchlist.
      </p>
      <p className="ayuda">
        {encontradas.length} con ficha en TMDB{series > 0 && ` (${series} como serie o miniserie)`}.
        {datos.usuario ? ` Usuario: ${datos.usuario}.` : ' Sin usuario: no se pone al día solo.'} Última puesta al día: {fecha}.
      </p>
      {dudosas.length > 0 && (
        <>
          <p>Encontradas con otro título (conviene revisarlas):</p>
          <ul className="lista">
            {dudosas.map(({ p, r }) => (
              <li key={`${p.titulo}-${p.anio}`}>
                {p.titulo} ({p.anio}) → {r.titulo} ({r.anio})
              </li>
            ))}
          </ul>
        </>
      )}
      {perdidas.length > 0 && (
        <>
          <p>Sin ficha en TMDB:</p>
          <ul className="lista">
            {perdidas.slice(0, 10).map((p) => (
              <li key={`${p.titulo}-${p.anio}`}>
                {p.titulo} ({p.anio})
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
