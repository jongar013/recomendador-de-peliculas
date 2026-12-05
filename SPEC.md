# Pelis de Barrio: qué hace la app

## Para quién
Gente que usa Letterboxd y no sabe qué ver hoy, sola o con más personas (pareja, amigos, familia).

## Funciones
1. **Añadir un Letterboxd**: subir el ZIP de exportación (Settings → Data → Export your data) y, opcionalmente,
   el nombre de usuario para leer el RSS y sumar lo visto después de exportar.
2. **Solo o en grupo**: una persona, o un grupo de dos o más, cada una con su Letterboxd.
3. **Recomendaciones**: unas 10 películas que nadie del grupo haya visto, cada una con póster, año,
   director y una frase de por qué encaja con el grupo.
4. **Enlace a la ficha** de cada película en Letterboxd para apuntarla en la watchlist.

## Pantallas
1. Inicio: qué hace la app y cómo exportar Letterboxd.
2. Añadir personas: subir ZIP / usuario por cada una; lista del grupo con quitar.
3. Resultados: lista de recomendaciones con su por qué; pedir otras.
Cada pantalla con datos tiene estado vacío, de carga y de error.

## Reglas
- Nunca recomendar una película que alguien del grupo ya ha visto.
- Evitar lo que se parece a películas que alguien del grupo puntuó bajo (≤ 2 estrellas).
- En grupos, repartir el peso para que no gane siempre el gusto de la misma persona.
- La watchlist de cualquiera cuenta como señal a favor.
- Solo películas reales sacadas de TMDB: nada de títulos inventados.
- Las claves de TMDB y de la IA solo en el servidor.

## Roles
No hay cuentas ni roles: cada uso es anónimo (pendiente de DN-8 si se usan enlaces de invitación).

## Pendiente de decidir
- (Decidido) Motor: TMDB da candidatos reales y la IA elige y explica (DN-6).
- Cómo se junta el grupo: mismo móvil o enlace de invitación (DN-8). Si hay enlace, cuánto tiempo se guardan los datos.

## Fuera de esta versión
- Series y cortos.
- Plataformas donde ver cada película (se puede añadir con TMDB más adelante).
- Escribir en Letterboxd (no hay API pública para ello).
- Cuentas de usuario e historial de sesiones.

## Avisos legales
- Citar a TMDB como pide su licencia. Aclarar que no es una web oficial de Letterboxd.
- Explicar qué se hace con los datos subidos y cuándo se borran.
