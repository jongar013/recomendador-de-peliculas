// Une las pantallas de la web. De momento solo está la prueba del lector de Letterboxd.
import PruebaLector from './components/PruebaLector'

export default function App() {
  return (
    <main className="pagina">
      <header className="cabecera">
        <h1>Pelis de Barrio</h1>
        <p>Películas para ver hoy, a partir de tu Letterboxd. Solo o en grupo.</p>
      </header>
      <PruebaLector />
      <footer className="pie">
        <p>Versión en obras: el diseño definitivo y las recomendaciones llegan en los próximos pasos.</p>
        <p>Pelis de Barrio no es una web oficial de Letterboxd.</p>
        <p>
          Datos y pósters de películas: <a href="https://www.themoviedb.org/">TMDB</a>. Este producto usa la API de TMDB,
          pero TMDB no lo respalda ni lo certifica.
        </p>
      </footer>
    </main>
  )
}
