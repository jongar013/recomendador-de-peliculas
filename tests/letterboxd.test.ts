// Pruebas del lector de Letterboxd: CSV, ZIP, RSS y la mezcla de los dos, más la exportación real si está en la carpeta.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { strToU8, zipSync } from 'fflate'
import { juntar, leerCsv, leerRss, leerZip } from '../src/lib/letterboxd'

const zipDePrueba = () =>
  zipSync({
    'profile.csv': strToU8('Username,Email Address\nfulano,fulano@correo.es\n'),
    'watched.csv': strToU8(
      'Date,Name,Year,Letterboxd URI\n2026-01-01,Memento,2000,https://boxd.it/a\n2026-01-02,"Crouching Tiger, Hidden Dragon",2000,https://boxd.it/b\n',
    ),
    'ratings.csv': strToU8('Date,Name,Year,Letterboxd URI,Rating\n2026-01-01,Memento,2000,https://boxd.it/a,4.5\n'),
    'watchlist.csv': strToU8('Date,Name,Year,Letterboxd URI\n2026-01-03,Memento,2000,x\n2026-01-03,Paddington 2,2017,y\n'),
    'likes/films.csv': strToU8('Date,Name,Year,Letterboxd URI\n2026-01-01,Memento,2000,x\n'),
  })

const rss = `<rss><channel>
<item><title>Inception, 2010 - ★★★★</title><letterboxd:filmTitle>Inception</letterboxd:filmTitle>
<letterboxd:filmYear>2010</letterboxd:filmYear><letterboxd:memberRating>4.0</letterboxd:memberRating>
<letterboxd:memberLike>Yes</letterboxd:memberLike><tmdb:movieId>27205</tmdb:movieId></item>
<item><title>Memento</title><letterboxd:filmTitle>Memento</letterboxd:filmTitle>
<letterboxd:filmYear>2000</letterboxd:filmYear><tmdb:movieId>77</tmdb:movieId></item>
<item><title>Una lista</title></item>
<item><letterboxd:filmTitle>Paddington 2</letterboxd:filmTitle><letterboxd:filmYear>2017</letterboxd:filmYear></item>
<item><letterboxd:filmTitle>Tom &amp; Jerry</letterboxd:filmTitle><letterboxd:filmYear>2021</letterboxd:filmYear></item>
</channel></rss>`

describe('leerCsv', () => {
  it('respeta comas, comillas dobles y saltos de línea dentro de un campo', () => {
    const filas = leerCsv('﻿Name,Review\r\n"A, B","dijo ""hola""\notra línea"\r\n')
    expect(filas).toEqual([{ Name: 'A, B', Review: 'dijo "hola"\notra línea' }])
  })
})

describe('leerZip', () => {
  const perfil = leerZip(zipDePrueba())

  it('saca vistas con su nota y si le gustó', () => {
    expect(perfil.vistas).toHaveLength(2)
    expect(perfil.vistas[0]).toEqual({ titulo: 'Memento', anio: 2000, nota: 4.5, meGusta: true, tmdbId: null })
    expect(perfil.vistas[1].titulo).toBe('Crouching Tiger, Hidden Dragon')
  })

  it('quita de la watchlist lo que ya ha visto', () => {
    expect(perfil.watchlist.map((p) => p.titulo)).toEqual(['Paddington 2'])
  })

  it('no lee los datos personales de profile.csv', () => {
    expect(JSON.stringify(perfil)).not.toContain('@')
  })

  it('avisa si el archivo no es una exportación de Letterboxd', () => {
    expect(() => leerZip(new Uint8Array([1, 2, 3]))).toThrow('no es un ZIP')
    expect(() => leerZip(zipSync({ 'otra.csv': strToU8('a\n1') }))).toThrow('falta watched.csv')
  })
})

describe('leerRss y juntar', () => {
  const recientes = leerRss(rss)

  it('lee solo las entradas de películas y descodifica el texto', () => {
    expect(recientes.map((p) => p.titulo)).toEqual(['Inception', 'Memento', 'Paddington 2', 'Tom & Jerry'])
    expect(recientes[0]).toEqual({ titulo: 'Inception', anio: 2010, nota: 4, meGusta: true, tmdbId: 27205 })
  })

  it('modo rápido: solo con el RSS, sin repetir películas vistas dos veces', () => {
    const conRepetida = leerRss(rss + rss.split('</channel>')[0].split('<channel>')[1])
    const perfil = juntar({ vistas: [], watchlist: [] }, conRepetida)
    expect(perfil.vistas).toHaveLength(4)
    expect(perfil.watchlist).toEqual([])
  })

  it('suma lo nuevo, completa el id de TMDB y saca de la watchlist lo ya visto', () => {
    const todo = juntar(leerZip(zipDePrueba()), recientes)
    expect(todo.vistas).toHaveLength(5)
    const memento = todo.vistas.find((p) => p.titulo === 'Memento')
    expect(memento).toMatchObject({ nota: 4.5, tmdbId: 77, meGusta: true })
    expect(todo.watchlist).toEqual([])
  })
})

const carpeta = new URL('..', import.meta.url)
const exportacionReal = readdirSync(carpeta).find((f) => /^letterboxd-.*\.zip$/.test(f))

describe.skipIf(!exportacionReal)('exportación real de la carpeta', () => {
  it('se lee entera sin datos personales', () => {
    const ruta = new URL(exportacionReal!, carpeta)
    expect(existsSync(ruta)).toBe(true)
    const perfil = leerZip(new Uint8Array(readFileSync(ruta)))
    expect(perfil.vistas.length).toBeGreaterThan(0)
    expect(perfil.vistas.every((p) => p.titulo && p.anio)).toBe(true)
    expect(JSON.stringify(perfil)).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/)
    console.log(
      `Exportación real: ${perfil.vistas.length} vistas, ${perfil.vistas.filter((p) => p.nota).length} con nota, ` +
        `${perfil.vistas.filter((p) => p.meGusta).length} con me gusta, ${perfil.watchlist.length} en la watchlist`,
    )
  })
})
