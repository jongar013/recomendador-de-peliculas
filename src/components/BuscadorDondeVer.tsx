// Dónde ver: buscas una película por título, eliges la buena entre los resultados y sale en qué plataformas de España
// está y cómo (incluida, gratis, canal extra, alquiler o compra). Si ya la viste en Letterboxd, lo dice con tus estrellas.
import { useState, type FormEvent } from 'react'
import { buscarPeliculas, pedirDondeVer, urlPoster, type Disponibilidad, type PeliBuscada } from '../lib/api'
import type { DatosGuardados } from '../lib/guardado'
import { clave } from '../lib/letterboxd'
import DondeVer from './DondeVer'
import { estrellas, notaEnTexto } from './MisVotadas'

type Busqueda =
  | { tipo: 'vacio' }
  | { tipo: 'cargando' }
  | { tipo: 'error'; mensaje: string }
  | { tipo: 'hecho'; texto: string; peliculas: PeliBuscada[] }

type Ficha =
  | { tipo: 'nada' }
  | { tipo: 'cargando'; peli: PeliBuscada }
  | { tipo: 'error'; peli: PeliBuscada; mensaje: string }
  | { tipo: 'hecho'; peli: PeliBuscada; donde: Disponibilidad; enLasVuestras: string[] }

export default function BuscadorDondeVer({ datos }: { datos: DatosGuardados }) {
  const [busqueda, setBusqueda] = useState<Busqueda>({ tipo: 'vacio' })
  const [ficha, setFicha] = useState<Ficha>({ tipo: 'nada' })
  const mias = datos.plataformas ?? []

  // Si la película está en tu Letterboxd (por su id de TMDB), su nota.
  const tuNota = (tmdbId: number) => {
    const vista = datos.perfil.vistas.find((p) => datos.tmdb[clave(p.titulo, p.anio)]?.tmdbId === tmdbId)
    return vista ? { nota: vista.nota } : null
  }

  async function buscar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const texto = String(new FormData(evento.currentTarget).get('titulo') ?? '').trim()
    if (texto.length < 2) {
      setBusqueda({ tipo: 'error', mensaje: 'Escribe al menos dos letras del título.' })
      return
    }
    setBusqueda({ tipo: 'cargando' })
    setFicha({ tipo: 'nada' })
    try {
      setBusqueda({ tipo: 'hecho', texto, peliculas: await buscarPeliculas(texto) })
    } catch (e) {
      setBusqueda({ tipo: 'error', mensaje: (e as Error).message })
    }
  }

  async function elegir(peli: PeliBuscada) {
    setFicha({ tipo: 'cargando', peli })
    try {
      const { donde, enLasVuestras } = await pedirDondeVer(peli.tmdbId, mias)
      setFicha({ tipo: 'hecho', peli, donde, enLasVuestras })
    } catch (e) {
      setFicha({ tipo: 'error', peli, mensaje: (e as Error).message })
    }
  }

  return (
    <section aria-labelledby="titulo-donde">
      <h2 id="titulo-donde">Dónde ver</h2>
      <p className="ayuda">Busca una película y te decimos en qué plataformas de España está y cómo se ve.</p>

      <form onSubmit={buscar} className="buscador" role="search">
        <label htmlFor="buscar-titulo" className="oculto">Título de la película</label>
        <input id="buscar-titulo" name="titulo" type="search" placeholder="Título de la película" autoComplete="off" />
        <button type="submit" disabled={busqueda.tipo === 'cargando'}>
          {busqueda.tipo === 'cargando' ? 'Buscando…' : 'Buscar'}
        </button>
      </form>

      <div aria-live="polite">
        {busqueda.tipo === 'error' && <p className="error" role="alert">{busqueda.mensaje}</p>}
        {busqueda.tipo === 'hecho' && busqueda.peliculas.length === 0 && (
          <p>No hemos encontrado ninguna película con «{busqueda.texto}». Prueba con el título original o con menos palabras.</p>
        )}
      </div>

      {ficha.tipo !== 'nada' && (
        <article className="ficha" aria-live="polite">
          {ficha.peli.poster ? (
            <img src={urlPoster(ficha.peli.poster)} alt={`Póster de ${ficha.peli.titulo}`} width={92} height={138} />
          ) : (
            <span className="sin-poster" aria-hidden="true" />
          )}
          <div>
            <h3>
              {ficha.peli.titulo}
              {ficha.peli.anio && <span className="anio"> ({ficha.peli.anio})</span>}
            </h3>
            {ficha.peli.tituloOriginal && <p className="ayuda">{ficha.peli.tituloOriginal}</p>}
            <TuVisionado resultado={tuNota(ficha.peli.tmdbId)} />
            {ficha.tipo === 'cargando' && <p className="ayuda">Mirando dónde verla…</p>}
            {ficha.tipo === 'error' && <p className="error" role="alert">{ficha.mensaje}</p>}
            {ficha.tipo === 'hecho' && <DondeVer donde={ficha.donde} enLasVuestras={ficha.enLasVuestras} completo />}
            {ficha.tipo === 'hecho' && mias.length === 0 && (
              <p className="ayuda">Marca tus plataformas en Recomendar y aquí te diremos si la tienes.</p>
            )}
          </div>
        </article>
      )}

      {busqueda.tipo === 'hecho' && busqueda.peliculas.length > 0 && (
        <>
          <h3>{ficha.tipo === 'nada' ? '¿Cuál es?' : 'Otros resultados'}</h3>
          <ul className="resultados">
            {busqueda.peliculas.map((p) => (
              <li key={p.tmdbId}>
                <button type="button" className="resultado" onClick={() => elegir(p)} aria-pressed={ficha.tipo !== 'nada' && ficha.peli.tmdbId === p.tmdbId}>
                  {p.poster ? (
                    <img src={urlPoster(p.poster)} alt="" width={40} height={60} loading="lazy" />
                  ) : (
                    <span className="sin-poster" aria-hidden="true" />
                  )}
                  <span>
                    <strong>{p.titulo}</strong>
                    {p.anio && <span className="anio"> ({p.anio})</span>}
                    {p.tituloOriginal && <span className="original">{p.tituloOriginal}</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

function TuVisionado({ resultado }: { resultado: { nota: number | null } | null }) {
  if (!resultado) return null
  return (
    <p className="ya-vista">
      Ya la viste
      {resultado.nota !== null && (
        <>
          {' '}y le diste <span className="estrellas" aria-label={notaEnTexto(resultado.nota)}>{estrellas(resultado.nota)}</span>
        </>
      )}
      .
    </p>
  )
}
