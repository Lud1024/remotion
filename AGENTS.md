# SHALÓM · Instrucciones permanentes de producción

Léelo antes de tocar el proyecto. Serie **Conociendo la Biblia**: videos narrados, animados en
Remotion (React + SVG), en 16:9 y 9:16. Respeta los cambios que el usuario haya hecho fuera de
la sesión y revisa `git status` antes de empezar. Skills de Remotion: `.claude/skills/` y
`.agents/skills/` (mismo contenido).

## 1. Reglas que no se negocian

- **La narración grabada manda.** No se cambia velocidad, tono ni contenido; no se genera otra voz.
  Todos los tiempos salen del audio real del episodio. Nunca reutilices marcas de otro audio.
- **Fidelidad al texto.** No añadas hechos que el pasaje no diga. El fruto no se identifica (no es
  una manzana). No se representa a Dios con forma humana. No adelantes la serpiente ni la caída.
  Un diagrama (como el de los cuatro ríos) debe ser claramente estilizado y no usar geografía moderna.
  El usuario pidió **no** poner en pantalla una nota de «diagrama ilustrativo».
  Composición pedida por el usuario (su «Mapa de Edén»): los dos árboles arriba, una corriente que
  baja hasta un pozo central y cuatro ríos en X: Gihón arriba izquierda, Pisón abajo izquierda,
  Hidekel arriba derecha y Éufrates abajo derecha (`Rivers.tsx → MAP`). Sin rosa de los vientos.
- **Desnudez de Génesis 2:** nunca explícita. Cuerpos sin detalle anatómico y siempre con
  vegetación (`Cover`), encuadre alto, contraluz o silueta. `qa:visual` exige cobertura.
- **Determinismo:** todo es función del fotograma. Sin `Math.random`, relojes, transiciones CSS ni
  estado entre fotogramas. Usa `hash`, `fbm` y los helpers de `shared/animation/curves.ts`.
- **El código de episodios anteriores no se borra.** La multimedia pesada o generada no se versiona.
- Sin `force push` ni reescritura de historial. Trabaja en una rama por episodio.

## 2. Identidad de la serie

- Paleta ancla (`shared/tokens.ts`): azul `#07101c`, verde `#244c3e`, dorado `#f4c66f`,
  marfil `#fff5dd`, negro. Cada escena adapta su luz (`LIGHTS` en `GardenSet.tsx`).
- Tipografía Bahnschrift (alternativas en `FONT`). Cierre: fundido a negro y **SHALÓM** blanco.
- Ilustración vectorial con capas de profundidad, parallax, luz ambiental y movimiento con intención.
- Referencia del robot: `docs/referencias/robot-mascota-referencia.png`.

## 3. El robot (mascota oficial)

- `src/core/` es el motor: `CharacterRig.ts` (dibujo SVG), `animator.ts` (función pura
  fotograma → pose), `gestures.ts` (cuatro fases con anticipación y rebote), `pose.ts`
  (poses y expresiones), `motion.ts` (respiración, parpadeo, sacadas), `lipsync.ts` (visemas).
- **No cambies su identidad** (casco, audífonos, rostro, ojos, chaqueta, proporciones, guantes).
  Las ampliaciones deben ser aditivas.
- Gestos: `greeting, talking, explaining, pointing, surprised, happy, thoughtful, celebrating,
  listening, countOne, countTwo, countThree`. Expresiones: además `curious` y `serious`.
- `shared/characters/Presenter.tsx` añade entrada con resorte, salida con anticipación, boca y
  acentos de cejas en palabras destacadas. La dirección de cada episodio va en su `presenter.ts`:
  cada gesto y mirada responde a una frase, y apunta a coordenadas de `layout.ts`.
- No debe estar siempre en pantalla (Episodio 02: ~30 %). Cede el plano a la historia.

## 4. Componentes reutilizables (`src/shared/`)

| Módulo | Contenido |
|---|---|
| `animation/curves.ts` | `ramp`, `track` (keyframes con tangentes continuas), `layer` (parallax), `wind` |
| `characters/Human.tsx`, `humanRig.ts` | Adán y Eva con IK de brazos y piernas, manos, poses mezclables, silueta |
| `characters/CharacterHeads.tsx` | Rostros; `face` controla párpados, mirada, sonrisa, cejas, boca y giro |
| `characters/Animals.tsx`, `gait.ts` | Ciervo, oveja, león, elefante, zorro, conejo, aves, mariposas y marcha por distancia |
| `scenery/` | `Sky`, `Ridge`, `Mist`, árboles, árbol de la vida, árbol del conocimiento, `Cover`, plantas, `River`, `Lake`, partículas |
| `captions/`, `typography/` | Subtítulos, títulos con referencia, firma SHALÓM |
| `transitions/SceneTrack.tsx` | `none, dissolve, light, zoom, rise, sweep` sobre `<Sequence>` |
| `audio/narration.ts` | Visemas estimados para español |

`src/eden/scenes/GardenSet.tsx` es el decorado completo del huerto; muévelo a `shared/` cuando
un segundo episodio lo use.

Notas de uso:

- Todo `id` SVG lleva el prefijo `uid` de la escena: durante una transición hay dos en el DOM.
- Una capa nunca se escala por debajo de 1 (se verían los bordes).
- Lo que deba respetar zonas seguras (tarjetas, resúmenes) va **fuera** de la cámara `<Garden>`.
- En `Human`, con `|turn| > 0.3` el brazo lejano se dibuja **detrás** del torso. Si una mano debe
  cruzar el pecho, usa `turn ≤ 0.3` y da el giro del rostro con `face.turn`.
- IK: `elbowL/elbowR` y `kneeL/kneeR` eligen hacia dónde dobla la articulación (−1…1).
- Marcha: la fase viene de la distancia (`strides × stride × scale`), así no patinan las patas.
  Los planes viven en `blocking.ts` y el sonido calcula con ellos las pisadas.

## 5. Flujo de trabajo basado en el audio

1. Copia el audio a `public/audio/<id>/` y verifícalo (`ffprobe`, SHA-256).
2. `npm run whisper:setup` y `npm run captions:transcribe` (dos lecturas con DTW).
3. Redacta `docs/episodios/NN-<id>/guion.txt` contrastando las dos lecturas. Anota cada
   corrección en `episode.json → corrections` y pide confirmación de oído en las dudosas.
4. En `episode.json`: escenas (frase inicial), marcadores (frase + palabra) y énfasis.
5. `npm run captions:align` genera `alignment.json`, SRT, transcripción e informe.
6. Escribe escenas que **lean marcadores `M.*`**, nunca fotogramas escritos a mano.
7. `npm run audio:build`, luego `npm run qa` y `npm run qa:studio`; revisa las capturas.

El alineador mide las pausas en la señal, las asigna con anclas DTW y reparte cada tramo por
sílabas ajustando a mínimos de energía. **Son estimaciones**, no anotación humana.

## 6. Subtítulos

3–6 palabras (cortes por sentido, nunca tras artículo o preposición cuando se puede evitar),
placa oscura translúcida, texto marfil. El dorado aparece **al pronunciar** la palabra; todas las
palabras tienen el mismo peso para no anticipar ni descuadrar la línea. Menos del 10 % con
énfasis. Se ocultan en pausas largas. Vertical: margen inferior del 17,5 % para redes.

La boca combina formas **estimadas** a partir de la ortografía española y la energía del audio.
No la describas como alineación fonética.

## 7. Diseño sonoro

`tools/<id>/build_sound.mjs` sintetiza música, ambiente y efectos con semillas fijas sobre
`tools/lib/synth.mjs`. Cada efecto se ancla a un marcador o a un plan de movimiento. La voz entra
sin procesar salvo la ganancia y el limitador de picos de la mezcla; el fondo baja mientras habla
y se calibra a 17 dB bajo la voz. Objetivo medido: **−16 LUFS, ≤ −2 dBTP**, sin saturación.
Evita bucles constantes y vocalizaciones sintéticas que suenen cómicas.

## 8. Criterios de calidad

`npm run qa` (tipos, sincronía, todos los fotogramas en Node, audio) y `npm run qa:studio`
(Studio real, transiciones, énfasis y **colisiones** de subtítulos). Además **mira las capturas**
en ambos formatos: manos visibles, cobertura natural, nada tapado, sin marcos en transiciones.
`node tools/eden/stills.mjs` y `node tools/eden/contact-sheet.mjs <dir> h- 2 6 780` agilizan la
revisión. Un control que mide cero cosas no es una aprobación. No declares pruebas no ejecutadas.

Vertical no es un recorte: define posiciones propias (`layout.ts` y `vertical ? … : …`).

## 9. Convenciones de código

TypeScript estricto. Una escena = componente puro `({uid, f, scene, W, H, vertical})`, sin hooks,
para poder renderizarla en Node. `f` es el fotograma absoluto. Coordenadas en píxeles de
composición. Código y nombres técnicos en inglés; textos, marcadores y documentos en español.

## 10. Crear un episodio nuevo

1. Rama `feat/<id>-episodio-NN`. 2. Carpeta `src/<id>/` (`episode.json`, `timing.ts`,
`storyboard.ts`, `presenter.ts`, `layout.ts`, `blocking.ts`, `scenes/`, `<Id>.tsx`).
3. Flujo del apartado 5 (`tools/series/*` ya es genérico). 4. `tools/<id>/` para sonido y
controles (parte de `tools/eden/`; cambia las rutas). 5. Registra las dos composiciones en
`Root.tsx` y los scripts en `package.json`. 6. Actualiza README y este archivo.

## 11. Recursos históricos

Ver [docs/recuperacion.md](docs/recuperacion.md).
