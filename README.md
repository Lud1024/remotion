# SHALÓM · Conociendo la Biblia

Plataforma de producción de la serie, hecha con Remotion. Las instrucciones permanentes
(identidad, robot, componentes, flujo de trabajo y criterios de calidad) están en
[AGENTS.md](AGENTS.md).

| Episodio | Composiciones | Estado |
|---|---|---|
| 02 · **El huerto de Edén** (Génesis 2:4–25) | `ElHuertoDeEden`, `ElHuertoDeEdenVertical` | Producción activa |
| 01 · La Creación (Génesis 1) | `LaCreacion`, `LaCreacionVertical` | Archivado: código completo, [multimedia recuperable](docs/recuperacion.md) |

## Episodio 02

- Narración: `public/audio/eden/AUDIO EDIDODIO 2.mp3`, **130,194250 s**, sin cambios.
- Composición: **3996 fotogramas, 133,2 s a 30 fps**; incluye 3 s para el cierre con SHALÓM.
- 1920 × 1080 y 1080 × 1920, con la misma narrativa y encuadres propios para cada formato.
- 15 escenas, 359 palabras, 84 grupos de subtítulos y 32 palabras con énfasis dorado.

| # | Escena | Inicio | Referencia |
|---|---|---|---|
| 1 | Dos árboles especiales | 0:00 | Génesis 2 |
| 2 | Antes del huerto | 0:09 | 2:4–6 |
| 3 | La formación de Adán | 0:14 | 2:7 |
| 4 | El huerto de Edén | 0:24 | 2:8–9 |
| 5 | Los dos árboles | 0:33 | 2:9 |
| 6 | Un río, cuatro brazos | 0:41 | 2:10–14 |
| 7 | Labrar y guardar | 0:50 | 2:15 |
| 8 | La instrucción | 1:00 | 2:16–17 |
| 9 | No es bueno que esté solo | 1:12 | 2:18 |
| 10 | Los animales y las aves | 1:21 | 2:19–20 |
| 11 | El sueño y la formación de Eva | 1:31 | 2:21–22 |
| 12 | Hueso de mis huesos | 1:39 | 2:23 |
| 13 | Una sola carne | 1:45 | 2:24–25 |
| 14 | Resumen en tres puntos | 1:53 | Génesis 2 |
| 15 | Hacia Génesis 3 | 2:02 | sin serpiente ni caída |

## Empezar

```bash
npm install
npm run studio          # genera el audio si falta y abre Studio
```

Abre `http://localhost:3000/ElHuertoDeEden` o `/ElHuertoDeEdenVertical`
(`npm run preview` y `npm run preview:vertical` hacen lo mismo).
Las props `captions` y `withAudio` activan subtítulos y sonido.

## Exportar (H.264 + AAC, en `out/`, fuera de Git)

```bash
npm run render             # out/el-huerto-de-eden.mp4
npm run render:vertical    # out/el-huerto-de-eden-vertical.mp4
npm run render:all
npm run qa:render          # mide el audio y verifica los dos MP4
```

## Verificar

```bash
npm run qa            # tipos + núcleo + sincronía + todos los fotogramas + audio
npm run qa:studio     # Studio real en ambos formatos (inicia el servidor si hace falta)
npm run qa:stills     # capturas de revisión en qa/eden/stills/
```

Los informes quedan en `docs/episodios/02-eden/reporte-*.json`.

## Sonido y sincronización

```bash
npm run audio:build            # música, ambiente, efectos y mezcla maestra
npm run whisper:setup          # whisper.cpp + modelo small (en node_modules/.cache)
npm run captions:transcribe    # dos lecturas con marcas DTW
npm run captions:align         # alignment.json, SRT, transcripción e informe
```

`captions:align` funciona sin Whisper porque las lecturas están guardadas en
`docs/episodios/02-eden/whisper/`. Una grabación distinta exige transcribir de nuevo.

Los tiempos por palabra son **estimaciones automáticas** y las formas de boca se **estiman**
a partir de la ortografía y la energía del audio. No son una anotación fonética.

## Documentos del episodio

[Guion limpio](docs/episodios/02-eden/guion.txt) ·
[Transcripción sincronizada](docs/episodios/02-eden/transcripcion-sincronizada.md) ·
[Subtítulos SRT](docs/episodios/02-eden/subtitulos.srt) ·
[Producción y control de calidad](docs/episodios/02-eden/produccion.md)

## Estructura

```
src/core/       motor del robot (identidad de la serie)
src/shared/     personajes, animales, escenografía, subtítulos, títulos, transiciones, audio
src/eden/       Episodio 02: guion técnico, dirección, escenas y sonido
src/creation/   Episodio 01 (se conserva)
tools/series/   transcripción y alineación para cualquier episodio
tools/eden/     sonido y controles del Episodio 02
tools/creation/ herramientas del Episodio 01
```
