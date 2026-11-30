# Recuperar recursos retirados del árbol activo

Los archivos pesados del Episodio 01 se retiraron del árbol de trabajo, **no del historial**.
El commit `b45d9583b2425ff903b469fb41f0a10af3f2229e` (en `main`) los contiene todos.
No se reescribió el historial, así que el tamaño de `.git` no disminuye.

## Volver a renderizar el Episodio 01 · La Creación

El código sigue en `src/creation/` y las composiciones `LaCreacion` y `LaCreacionVertical`
aparecen en la carpeta **Archivo-Episodio-01** de Studio. Sin los audios se ven sin sonido.
`src/Root.tsx` reactiva el sonido automáticamente cuando encuentra los tres archivos.

1. Restaura la narración original (solo en el árbol de trabajo; `.gitignore` la excluye):

   ```bash
   git restore --source=b45d9583b2425ff903b469fb41f0a10af3f2229e --worktree -- "public/audio/ElevenLabs_2026-11-18T19_19_24__s50_sim75_cs15_v4.mp3"
   ```

2. Regenera música y efectos (síntesis determinista) **o** restáuralos del historial:

   ```bash
   npm run creation:audio:build
   # alternativa, bytes exactos:
   git restore --source=b45d9583b2425ff903b469fb41f0a10af3f2229e --worktree -- public/audio/creation/music.wav public/audio/creation/effects.wav
   ```

   `creation:audio:build` reescribe `src/creation/sound.json` con el mismo contenido.

3. Comprueba y exporta:

   ```bash
   npm run creation:qa:timing
   npm run creation:qa:visual
   npm run creation:render
   npm run creation:render:vertical
   ```

`creation:qa:audio` y `creation:captions:*` necesitan además un WAV de la narración en
`qa/creation/narration.wav` y, para volver a transcribir, el Whisper que usan los scripts.

## Qué se retiró y dónde está lo que se conservó

| Retirado del árbol | Cómo recuperarlo |
|---|---|
| Narración MP3 del Episodio 01 | `git restore` (arriba) |
| `public/audio/creation/music.wav`, `effects.wav` | `creation:audio:build` o `git restore` |
| `qa/rebuild/*.wav` (mezcla de revisión, banda de teléfono, narración PCM) | los regeneran las herramientas; o `git restore` |
| `qa/rebuild/studio/*.png`, `escena.png`, `rostros.png`, `transcription.log` | `git restore --source=<commit> --worktree -- qa/rebuild` |
| `out/LaCreacion.mp4` (render local, nunca estuvo en Git) | solo se puede **volver a renderizar** |

| Conservado (movido) | Nueva ubicación |
|---|---|
| Transcripciones y reportes JSON | `docs/episodios/01-creacion/historico/` |
| Guion, SRT y revisión de sincronización | `docs/episodios/01-creacion/` |
| Herramientas del Episodio 01 | `tools/creation/` |
| Referencia visual del robot | `docs/referencias/robot-mascota-referencia.png` |

## Audio generado del Episodio 02

`public/audio/eden/generated/` no se versiona. `npm run studio`, `render`, `render:vertical`,
`qa:audio` y `qa:studio` lo reconstruyen solos si falta o si cambió alguna de sus fuentes.
Si abres Studio con `npx remotion studio` directamente, ejecuta antes `npm run audio:build`.
