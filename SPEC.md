# Pelis de Barrio: qué hace la app

## Para quién
Gente que usa Letterboxd y no sabe qué ver hoy, sola o con más personas (pareja, amigos, familia).

## Funciones
1. **Añadir un Letterboxd**: modo rápido con solo el nombre de usuario (RSS: últimas 50 películas del diario) y,
   para afinar, el ZIP de exportación (Settings → Data → Export your data) con todo el historial. Si hay los dos,
   el RSS suma lo visto después de exportar.
2. **Solo o en grupo**: una persona, o un grupo de dos o más, cada una con su Letterboxd.
3. **Estilos de hoy**: cada persona elige los estilos de película que le apetecen (terror, comedia, Navidad,
   ciencia ficción…): géneros de TMDB y temas buscados por palabras clave de TMDB.
   Es opcional: sin estilos, se recomienda solo por los gustos de Letterboxd.
4. **Recomendaciones**: unas 10 películas que nadie del grupo haya visto, cada una con póster, año,
   director y una frase de por qué encaja con el grupo y qué estilo de quién cumple.
5. **Enlace a la ficha** de cada película en Letterboxd para apuntarla en la watchlist.
6. **Mis plataformas** (DN-21): cada persona marca las plataformas que tiene (lista de España de TMDB/JustWatch).
   Las recomendaciones dicen en cuáles de las del grupo está cada película, con opción de ver solo esas.
7. **Dónde ver** (DN-22): buscar una película por título y ver en qué plataformas de España está y cómo:
   incluida en la suscripción, gratis con anuncios, canal de pago extra dentro de otra plataforma, alquiler o compra.
   TMDB no da precios: se dice el tipo de pago y se enlaza a JustWatch.
8. **Mis votadas** (DN-23): todas tus películas puntuadas en Letterboxd con sus estrellas, filtro por estrellas,
   orden y búsqueda. Se pone al día con el RSS cada vez que abres la web (dónde se guarda: DN-24).

## Pantallas
1. Inicio: qué hace la app y cómo exportar Letterboxd.
2. Añadir personas: subir ZIP / usuario por cada una; lista del grupo con quitar.
3. Estilos: cada persona del grupo marca los estilos que le apetecen hoy (se puede saltar).
4. Resultados: lista de recomendaciones con su por qué y sus plataformas; pedir otras.
5. Mis plataformas: marcar las plataformas de cada persona.
6. Dónde ver: buscador de películas con sus plataformas.
7. Mis votadas: tus estrellas de Letterboxd con filtros.
Cada pantalla con datos tiene estado vacío, de carga y de error.

## Reglas
- Nunca recomendar una película que alguien del grupo ya ha visto.
- Evitar lo que se parece a películas que alguien del grupo puntuó bajo (≤ 2 estrellas).
- Estilos en grupo: primero las películas que cubren los estilos de varias personas a la vez; si no hay cruce,
  repartir la lista para que cada persona tenga películas de su estilo.
- En grupos, repartir el peso para que no gane siempre el gusto de la misma persona.
- La watchlist de cualquiera cuenta como señal a favor.
- Solo películas reales sacadas de TMDB: nada de títulos inventados.
- Las claves de TMDB y de la IA solo en el servidor.

## Roles
No hay cuentas ni roles: todo el grupo usa el mismo móvil y los datos se guardan solo en ese móvil (DN-24).

## Pendiente de decidir
- (Decidido) Motor: TMDB da candidatos reales y la IA elige y explica (DN-6).
- (Decidido) Grupo en el mismo móvil; el enlace de invitación queda para después (DN-17).
- (Decidido) El historial de Letterboxd y las plataformas se guardan en el móvil o navegador, sin servidor y con
  botón de borrar; con las cuentas (DN-18) se podrán pasar a la cuenta (DN-24).

## Fuera de esta versión
- Series y cortos.
- Precios exactos de alquiler o compra (TMDB no los da).
- Escribir en Letterboxd (no hay API pública para ello).
- Cuentas de usuario para guardar Letterboxd, estilos y grupos (DN-18, en el futuro).
- Enlace de invitación para unirse desde otro móvil (DN-17, después).

## Avisos legales
- Citar a TMDB como pide su licencia y a JustWatch como fuente de las plataformas. Aclarar que no es una web
  oficial de Letterboxd.
- Explicar qué se hace con los datos subidos y cuándo se borran.
