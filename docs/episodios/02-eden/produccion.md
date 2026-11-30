# Producción · Episodio 02 · El huerto de Edén

## Dirección por escena

Los inicios exactos están en [transcripcion-sincronizada.md](transcripcion-sincronizada.md).

| # | Intención visual | Entrada |
|---|---|---|
| 1 | Dos árboles salen de la penumbra, uno por cada frase; el robot cuenta «dos» con los dedos | inicio |
| 2 | Tierra sin huerto y vapor que sube del suelo (Gn 2:6, solo en imagen) | ráfaga de polvo |
| 3 | Polvo que forma una silueta; aliento de vida como luz, sin figura de Dios; abre los ojos | continuidad |
| 4 | Las hojas se abren, el sol sale al oriente, aparece el hombre y crecen árboles | destello cálido |
| 5 | Árbol de la vida (simétrico, dorado) y árbol del conocimiento (troncos trenzados, frutos sin especie) | avance de cámara |
| 6 | Mapa ilustrado (referencia del usuario): la corriente baja entre los dos árboles a un pozo y se abre en cuatro ríos en X | la cámara asciende |
| 7 | Descansa, cava, brota una planta y la protege | avance de cámara |
| 8 | Toma un fruto cualquiera; la luz se enfría hacia el otro árbol; una hoja cae y se marchita | continuidad |
| 9 | Orilla al atardecer: aves y ciervos de dos en dos; la cámara se aleja y lo deja pequeño | fundido |
| 10 | Animales que caminan, saltan y vuelan; anillos al recibir nombre; él baja la mirada | fundido |
| 11 | Sueño, cinta de luz, silueta de luz que se vuelve Eva, amanecer | fundido |
| 12 | Plano de pecho entre hojas altas; actuación frase a frase | destello cálido |
| 13 | Siluetas a contraluz de la mano; dos hilos de luz se vuelven uno | fundido |
| 14 | Resumen en tres puntos contados por el robot | fundido |
| 15 | Viento, hojas y penumbra junto al árbol; tarjeta «Génesis 3» | avance de cámara |

## Componentes

**Reciclados del Episodio 01:** motor completo del robot (`src/core/`), cabezas y cabello de
Adán y Eva (con controles de expresión opcionales), la llama `LlamaLikeAnimal` adulta y juvenil,
el sistema de subtítulos, la tipografía de títulos y referencias, la firma final, el método de
alineación y de síntesis sonora, y el enfoque de pruebas en Studio.

**Nuevos:** rig humano con cinemática inversa, cinco cuadrúpedos con marcha por distancia, conejo,
aves en vuelo y posadas, mariposas, flora por capas, los dos árboles especiales, vegetación de
cobertura, ríos y lago animados, cielo, cordilleras y bruma, partículas, pista de escenas con
transiciones, visemas para español, sintetizador con reverberación y limitador, y controles de
colisiones.

**Robot:** gestos de contar (uno, dos, tres), expresiones «curioso» y «serio», entrada con
resorte y salida con anticipación, miradas y señalamientos hacia los objetos de cada formato,
luz ambiental por escena y boca calculada según la ortografía española (la «v» es bilabial; la
«h» y la «u» de «que» son mudas).

## Correcciones editoriales de la transcripción

Ver `reporte-alineacion.json → editorialCorrections`. La única que conviene **confirmar de oído**
es «para que les **pusiera nombre**» (Whisper escribió «pusieran hombre»).

## Control de calidad

Los resultados medidos están en `reporte-sincronizacion.json`, `reporte-visual.json`,
`reporte-audio.json` y `reporte-studio.json`.

## Limitaciones conocidas

- Tiempos por palabra y visemas son estimaciones automáticas.
- La prueba de banda de teléfono es una simulación; falta escucha en un teléfono físico.
- Música, ambiente, pisadas, aleteos y balido son síntesis; no son grabaciones de campo.
- Ilustración 2D: los rostros mantienen vista de tres cuartos (no hay perfil completo) y las
  transiciones entre poses son interpolaciones de objetivos, no captura de movimiento.
- En Studio, Remotion 4.0.539 con React 18 emite avisos de consola sobre `ref` en componentes
  internos (`AbsoluteFill`); no afectan al render.
- El mapa de ríos sigue la composición del «Mapa de Edén» que aportó el usuario. Es una ilustración,
  no geografía: la disposición de los cuatro ríos no la da el texto. A petición del usuario no lleva
  rótulo de «diagrama ilustrativo». Se mantiene el árbol de la vida a la izquierda, como en la escena
  anterior (en la referencia está a la derecha).
