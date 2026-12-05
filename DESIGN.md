# DESIGN.md: Pelis de Barrio

Dirección inicial, escrita antes de construir. Al hacer la interfaz (DN-10) con impeccable, este archivo se
rehace a partir de lo construido, con los tokens definitivos.

## Mundo
Un cine de barrio de toda la vida: la taquilla de cristal, la entrada de papel troquelada, la cartelera con
letras de rótulo y la butaca de terciopelo granate. Cálido, de papel y tinta, nada de pantalla de plataforma.
Referencias reales: entradas de cine de los años 70-80, carteleras de letras intercambiables, programas de mano.
Modo de pantalla: herramienta (el grupo tiene que elegir rápido), con el carácter en los detalles.
Dial: ENERGY 2 / RHYTHM 2 / MOTION 1.

## Motivo propio: la entrada
Cada recomendación es una entrada de papel con borde troquelado y muescas laterales. La primera de la lista es
la grande (la «sesión de hoy») y el resto son más pequeñas: así hay un solo foco por pantalla. Las personas del
grupo aparecen como «Fila 1, Fila 2…». Solo los resultados usan la entrada; el resto de la interfaz es papel liso.

## Color (máx. 3 + acento)
| Token | Claro (papel) | Oscuro (sala) | Uso |
|---|---|---|---|
| `--papel` | `#F3EBDD` | `#1C1311` | fondo |
| `--tinta` | `#2A1A17` | `#F3EBDD` | texto principal (14:1 / 15:1) |
| `--tinta-suave` | `#5E4A44` | `#BFAE9E` | texto secundario (7:1 / 8,5:1) |
| `--granate` | `#7A1E2B` | `#D9707E` | botón principal y enlaces (8,7:1 / 5,7:1) |
| `--dorado` | `#D4AE5C` | `#D4AE5C` | acento: solo relleno de la entrada principal, con texto `--tinta` encima (8:1) |
Por qué: granate de butaca y crema de entrada; el dorado gastado se guarda para la entrada de la «sesión de hoy».
El dorado nunca va como texto sobre crema (no llega al contraste). Claro por defecto y botón para modo «sala a
oscuras», porque se usa mucho de noche.

## Tipografía
- Títulos y números de fila: **Big Shoulders Display** (700-800), condensada como las letras de cartelera, y deja
  caber títulos largos en un móvil.
- Interfaz y textos: **Source Sans 3** (400/600), muy legible en pantallas pequeñas y sin protagonismo.
- Sin mayúsculas con mucho espaciado ni letra de máquina de escribir como adorno.

## Forma y espacio
- Radios: 4 px en tarjetas y campos (papel), 6 px en botones. Nada de píldoras.
- Sombras: solo la entrada principal, una sombra corta como papel apoyado en la mesa.
- Espacios: escala 4 · 8 · 12 · 16 · 24 · 32 · 48 px; márgenes laterales de 16 px en móvil.

## Iconos
Phosphor en trazo normal (no Lucide), solo donde aclaran: subir archivo, añadir persona, quitar, enlace externo.
Nada de emojis, estrellas mágicas ni destellos. Las notas de Letterboxd se muestran como texto («★ 4,5» de Letterboxd es dato, no adorno).

## Componentes clave
- **Entrada** (resultado): póster, título, año, director, y «Por qué a la Fila 1 y a la Fila 2…».
- **Fila** (persona del grupo): nombre o usuario de Letterboxd, cuántas películas vistas, quitar.
- **Subida de ZIP**: zona grande de 44 px mínimo, con estado de carga, error («No es un ZIP de Letterboxd») y hecho.
- **Botón principal** granate, uno por pantalla, con verbo concreto: «Buscar película para la fila», «Otras entradas».

## Movimiento
Solo estados de pulsar y pasar por encima, y la entrada principal que aparece «impresa» al cargar los resultados
(desactivado con movimiento reducido). Nada en bucle.

## Lo que no
Degradados morados, fondos de rejilla, tarjetas idénticas con emoji, cifras inventadas, «Powered by AI».
