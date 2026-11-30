import React, {useMemo} from 'react';
import {AbsoluteFill, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Audio} from '@remotion/media';
import {Captions} from '../shared/captions/Captions';
import {Presenter} from '../shared/characters/Presenter';
import {SceneTitle} from '../shared/typography/SceneTitle';
import {ShalomEnding} from '../shared/typography/ShalomEnding';
import {SceneTrack} from '../shared/transitions/SceneTrack';
import {buildNarrationTrack} from '../shared/audio/narration';
import {BRAND} from '../shared/tokens';
import {APPEARANCES, presenterLight, presenterScript} from './presenter';
import {TITLES, TRACK} from './storyboard';
import {sceneAt, M, PAGES, STORY, WORDS, SCENES} from './timing';
import {AUDIO_MASTER} from './audio';

export type EdenProps = {captions: boolean; withAudio: boolean};

const NARRATION = buildNarrationTrack(WORDS);

const Host: React.FC = () => {
  const {width, height} = useVideoConfig();
  const script = useMemo(() => presenterScript(width, height), [width, height]);
  return <Presenter script={script} appearances={APPEARANCES} track={NARRATION} words={WORDS} envelope={STORY.envelope} envelopeHz={STORY.envelopeHz} lighting={presenterLight} />;
};

/** Series finish: a gentle vignette plus top and bottom shade that keep type readable. */
const Finish: React.FC = () => (
  <>
    <AbsoluteFill style={{pointerEvents: 'none', background: 'linear-gradient(180deg, rgba(3,10,20,.36), rgba(3,10,20,0) 31%, rgba(3,10,20,0) 70%, rgba(3,10,20,.42))'}} />
    <AbsoluteFill style={{pointerEvents: 'none', background: 'radial-gradient(ellipse at 50% 48%, rgba(3,10,20,0) 52%, rgba(3,10,20,.34) 100%)'}} />
  </>
);

const FrameProbe: React.FC<{children: React.ReactNode}> = ({children}) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill data-episode="eden" data-episode-frame={frame} data-scene={sceneAt(frame).id} style={{background: BRAND.deepBlue, overflow: 'hidden'}}>
      {children}
    </AbsoluteFill>
  );
};

/** SHALÓM · Conociendo la Biblia · Episodio 02 · El huerto de Edén (Génesis 2:4–25). */
export const Eden: React.FC<EdenProps> = ({captions, withAudio}) => (
  <FrameProbe>
    <SceneTrack scenes={TRACK} toProps={(segment, frame, width, height) => ({uid: 'ed-' + segment.id, f: frame, scene: SCENES.find((s) => s.id === segment.id)!, W: width, H: height, vertical: height > width})} />
    <Finish />
    <Host />
    <SceneTitle cues={TITLES} />
    <ShalomEnding from={M.close} />
    {captions && <Captions words={WORDS} pages={PAGES} hideFrom={M.close + 3} />}
    {withAudio && <Audio name="Mezcla final · voz original + ambiente" src={staticFile(AUDIO_MASTER)} />}
  </FrameProbe>
);
