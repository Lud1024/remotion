import React from 'react';
import {Composition, Folder, getStaticFiles} from 'remotion';
import {Eden} from './eden/Eden';
import {TOTAL as EDEN_TOTAL, FPS as EDEN_FPS} from './eden/timing';
import {Creation} from './creation/Creation';
import {TOTAL as CREATION_TOTAL} from './creation/timing';
import creation from './creation/alignment.json';

export const RemotionRoot: React.FC = () => {
  // Episode 01 media is no longer tracked. Its sources stay renderable without sound, and the
  // audio switches back on by itself once the files are restored (see docs/recuperacion.md).
  const files = new Set(getStaticFiles().map((f) => f.name));
  const creationAudio = [creation.file, 'audio/creation/music.wav', 'audio/creation/effects.wav'].every((f) => files.has(f));
  return (
    <>
      <Folder name="Episodio-02-El-huerto-de-Eden">
        <Composition id="ElHuertoDeEden" component={Eden} durationInFrames={EDEN_TOTAL} fps={EDEN_FPS} width={1920} height={1080} defaultProps={{captions: true, withAudio: true}} />
        <Composition id="ElHuertoDeEdenVertical" component={Eden} durationInFrames={EDEN_TOTAL} fps={EDEN_FPS} width={1080} height={1920} defaultProps={{captions: true, withAudio: true}} />
      </Folder>
      <Folder name="Archivo-Episodio-01-La-Creacion">
        <Composition id="LaCreacion" component={Creation} durationInFrames={CREATION_TOTAL} fps={30} width={1920} height={1080} defaultProps={{captions: true, withAudio: creationAudio}} />
        <Composition id="LaCreacionVertical" component={Creation} durationInFrames={CREATION_TOTAL} fps={30} width={1080} height={1920} defaultProps={{captions: true, withAudio: creationAudio}} />
      </Folder>
    </>
  );
};
