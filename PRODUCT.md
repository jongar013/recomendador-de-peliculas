# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack
React + Vite + TypeScript en Cloudflare Workers con archivos estáticos; el servidor guarda las claves de TMDB y de la IA (preferencia habitual de Jon, confirmada en DN-9).

## Users
Gente que usa Letterboxd y, en el sofá o quedando con alguien, no sabe qué ver. A veces sola; a menudo en pareja o en grupo de amigos o familia, desde el móvil.

## Product Purpose
Recomendar películas que nadie del grupo haya visto y que encajen con los gustos de todos, a partir de sus Letterboxd. Éxito: el grupo elige una película de la lista en pocos minutos y sin discutir.

## Positioning
Junta los historiales reales de Letterboxd de varias personas (vistas, notas, watchlist) y explica por qué cada película encaja con el grupo, en vez de recomendar a una sola persona por géneros.

## Operating Context
- Los datos llegan del ZIP de exportación de Letterboxd (Settings → Data) y del RSS público del usuario.
- Los datos de cada película (póster, director, reparto, parecidas) vienen de TMDB.
- Uso típico: por la noche, en el móvil, con otra gente al lado.

## Capabilities and Constraints
- Grupos de 1, 2 o más personas.
- Nunca recomendar algo ya visto por alguien del grupo; solo películas reales de TMDB.
- Sin cuentas de usuario en esta versión. Letterboxd no tiene API pública de escritura.
- Pendiente: motor de recomendaciones (DN-6) y cómo se une el grupo (DN-8).

## Brand Commitments
- Nombre: Pelis de Barrio.
- Ambiente elegido por Jon: cine de barrio clásico (taquilla, entradas de papel, cartelera con letras de rótulo; granate, crema y dorado gastado).
- Textos en español natural, sin tecnicismos.

## Evidence on Hand
Ninguna todavía: no hay usuarios, testimonios ni cifras. No inventarlos. Hay que citar a TMDB y aclarar que no es una web oficial de Letterboxd.

## Product Principles
- Lo que ve el grupo, no lo que ve uno: cada recomendación tiene que poder defenderse ante todos.
- Explicar el porqué de cada película con datos reales de sus Letterboxd.
- Pocos pasos: de abrir la web a tener la lista en un par de minutos.
- Los datos personales se usan para recomendar y nada más.

## Accessibility & Inclusion
Contraste AA, zonas táctiles de al menos 44 px y uso con teclado; pantallas de 360-430 px primero.
