// Prueba del emparejado con TMDB: busca las películas leídas de Letterboxd y enseña cuántas encuentra y cuáles no.
import { useState } from 'react'
import type { PerfilLetterboxd } from '../lib/letterboxd'
import { emparejarConTmdb, urlPoster, type PeliTmdb } from '../lib/api'
import { personaParaRecomendar } from '../lib/recomendador'
import PruebaRecomendar from './PruebaRecomendar'

type Estado =
  | { tipo: 'vacio' }
  | { tipo: 'cargando'; hechas: number; total: number }
  | { tipo: 'error'; mensaje: string }
  | { tipo: 'hecho'; resultados: PeliTmdb[] }

export default function PruebaTmdb({ perfil }: { perfil: PerfilLetterboxd }) {
  const [estado, setEstado] = useState<Estado>({ tipo: 'vacio' })
  const total = perfil.vistas.length

  async function buscar() {
    setEstado({ tipo: 'cargando', hechas: 0, total })
    try {
      const resultados = await emparejarConTmdb(perfil.vistas, (hechas) => setEstado({ tipo: 'cargando', hechas, total }))
      setEstado({ tipo: 'hecho', resultados })
    } catch (e) {
      setEstado({ tipo: 'error', mensaje: (e as Error).message })
    }
  }

  return (
    <div className="bloque-tmdb">
      <h3>Datos de TMDB</h3>
      <button type="button" onClick={buscar} disabled={estado.tipo === 'cargando'}>
        {estado.tipo === 'cargando' ? `Buscando en TMDB: ${estado.hechas} de ${estado.total}` : 'Buscar mis películas en TMDB'}
      </button>
      <div aria-live="polite">
        {estado.tipo === 'error' && <p className="error" role="alert">{estado.mensaje}</p>}
        {estado.tipo === 'hecho' && <Resultado perfil={perfil} resultados={estado.resultados} />}
      </div>
      {estado.tipo === 'hecho' && <PruebaRecomendar personas={[personaParaRecomendar('Tú', perfil, estado.resultados)]} />}
    </div>
  )
}

function Resultado({ perfil, resultados }: { perfil: PerfilLetterboxd; resultados: PeliTmdb[] }) {
  const encontradas = resultados.filter((r) => r.tmdbId !== null)
  const series = encontradas.filter((r) => r.tipo === 'serie').length
  const perdidas = perfil.vistas.filter((_, i) => resultados[i].tmdbId === null)
  const dudosas = perfil.vistas
    .map((p, i) => ({ p, r: resultados[i] }))
    .filter(({ r }) => r.tmdbId !== null && !r.exacta)
  const conPoster = perfil.vistas
    .map((p, i) => ({ p, r: resultados[i] }))
    .filter(({ p, r }) => r.poster && p.nota !== null)
    .sort((a, b) => b.p.nota! - a.p.nota!)
    .slice(0, 6)

  return (
    <>
      <p>
        <strong>{encontradas.length}</strong> de {resultados.length} encontradas en TMDB
        {series > 0 && <> ({series} como serie o miniserie)</>}.
      </p>
      {conPoster.length > 0 && (
        <ul className="posters">
          {conPoster.map(({ p, r }) => (
            <li key={r.tmdbId}>
              <img src={urlPoster(r.poster!)} alt={`Póster de ${r.titulo ?? p.titulo}`} width={92} height={138} loading="lazy" />
              <span>{r.titulo ?? p.titulo}</span>
            </li>
          ))}
        </ul>
      )}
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
          <p>No encontradas:</p>
          <ul className="lista">
            {perdidas.slice(0, 10).map((p) => (
              <li key={`${p.titulo}-${p.anio}`}>{p.titulo} ({p.anio})</li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}
