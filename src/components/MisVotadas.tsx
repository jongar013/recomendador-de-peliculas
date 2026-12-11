// Mis votadas: todas tus películas puntuadas en Letterboxd con sus estrellas y póster, con filtro por estrellas,
// orden y búsqueda por título. Los datos vienen de lo guardado en este móvil.
import { useMemo, useState } from 'react'
import { clave } from '../lib/letterboxd'
import { urlPoster } from '../lib/api'
import type { DatosGuardados } from '../lib/guardado'

type Orden = 'mejor' | 'peor' | 'recientes' | 'titulo'

const ORDENES: { valor: Orden; texto: string }[] = [
  { valor: 'mejor', texto: 'Mejor puntuadas' },
  { valor: 'peor', texto: 'Peor puntuadas' },
  { valor: 'recientes', texto: 'Vistas más recientes' },
  { valor: 'titulo', texto: 'Título (A-Z)' },
]

/** Estrellas al estilo Letterboxd: ★★★★½ */
export function estrellas(nota: number): string {
  return '★'.repeat(Math.floor(nota)) + (nota % 1 ? '½' : '')
}

export const notaEnTexto = (nota: number) => `${String(nota).replace('.', ',')} ${nota === 1 ? 'estrella' : 'estrellas'}`

export default function MisVotadas({ datos }: { datos: DatosGuardados }) {
  const [elegidas, setElegidas] = useState<number[]>([])
  const [orden, setOrden] = useState<Orden>('mejor')
  const [busqueda, setBusqueda] = useState('')

  const votadas = useMemo(
    () =>
      datos.perfil.vistas
        .map((p, posicion) => ({ ...p, posicion, ficha: datos.tmdb[clave(p.titulo, p.anio)] }))
        .filter((p): p is typeof p & { nota: number } => p.nota !== null),
    [datos],
  )

  const cuentas = useMemo(() => {
    const mapa = new Map<number, number>()
    for (const p of votadas) mapa.set(p.nota, (mapa.get(p.nota) ?? 0) + 1)
    return [...mapa.entries()].sort((a, b) => b[0] - a[0])
  }, [votadas])

  const texto = busqueda.trim().toLowerCase()
  const lista = votadas
    .filter((p) => elegidas.length === 0 || elegidas.includes(p.nota))
    .filter((p) => !texto || p.titulo.toLowerCase().includes(texto) || p.ficha?.titulo?.toLowerCase().includes(texto))
    .sort((a, b) => {
      if (orden === 'mejor') return b.nota - a.nota || b.posicion - a.posicion
      if (orden === 'peor') return a.nota - b.nota || b.posicion - a.posicion
      if (orden === 'recientes') return b.posicion - a.posicion
      return a.titulo.localeCompare(b.titulo, 'es')
    })

  const alternar = (nota: number) =>
    setElegidas((antes) => (antes.includes(nota) ? antes.filter((n) => n !== nota) : [...antes, nota]))

  if (votadas.length === 0) {
    return (
      <section aria-labelledby="titulo-votadas">
        <h2 id="titulo-votadas">Mis votadas</h2>
        <p>Aún no hay películas puntuadas en tu Letterboxd.</p>
        <p className="ayuda">
          {datos.usuario
            ? 'Cuando puntúes alguna, aparecerá aquí la próxima vez que abras la web.'
            : 'Si subes tu ZIP de Letterboxd en «Mi Letterboxd», aparecerán todas las que has puntuado.'}
        </p>
      </section>
    )
  }

  return (
    <section aria-labelledby="titulo-votadas">
      <h2 id="titulo-votadas">Mis votadas</h2>

      <fieldset className="filtro-estrellas">
        <legend>Filtrar por estrellas</legend>
        <div className="chips">
          <button type="button" className="chip" aria-pressed={elegidas.length === 0} onClick={() => setElegidas([])}>
            Todas <span className="cuenta">{votadas.length}</span>
          </button>
          {cuentas.map(([nota, cuantas]) => (
            <button
              key={nota}
              type="button"
              className="chip"
              aria-pressed={elegidas.includes(nota)}
              aria-label={`${notaEnTexto(nota)}: ${cuantas}`}
              onClick={() => alternar(nota)}
            >
              <span className="estrellas" aria-hidden="true">{estrellas(nota)}</span>
              <span className="cuenta" aria-hidden="true">{cuantas}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <div className="controles">
        <div className="campo">
          <label htmlFor="buscar-votadas">Buscar</label>
          <input
            id="buscar-votadas"
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Título de la película"
            autoComplete="off"
          />
        </div>
        <div className="campo">
          <label htmlFor="orden-votadas">Ordenar</label>
          <select id="orden-votadas" value={orden} onChange={(e) => setOrden(e.target.value as Orden)}>
            {ORDENES.map((o) => (
              <option key={o.valor} value={o.valor}>
                {o.texto}
              </option>
            ))}
          </select>
        </div>
      </div>

      <p className="ayuda" aria-live="polite">
        {lista.length === votadas.length ? `${lista.length} películas puntuadas` : `${lista.length} de ${votadas.length} películas`}
      </p>

      {lista.length === 0 ? (
        <div>
          <p>Ninguna película con esos filtros.</p>
          <button type="button" className="secundario" onClick={() => { setElegidas([]); setBusqueda('') }}>
            Quitar filtros
          </button>
        </div>
      ) : (
        <ul className="votadas">
          {lista.map((p) => (
            <li key={`${p.titulo}-${p.anio}`}>
              {p.ficha?.poster ? (
                <img src={urlPoster(p.ficha.poster)} alt="" width={48} height={72} loading="lazy" />
              ) : (
                <span className="sin-poster" aria-hidden="true" />
              )}
              <div>
                <strong>{p.titulo}</strong>
                {p.anio && <span className="anio"> ({p.anio})</span>}
                <p>
                  <span className="estrellas" aria-label={notaEnTexto(p.nota)}>{estrellas(p.nota)}</span>
                  {p.meGusta && <span className="me-gusta"> · Te gustó</span>}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
