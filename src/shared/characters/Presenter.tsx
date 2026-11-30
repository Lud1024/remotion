import React, {useMemo} from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {animate, type CharacterScript} from '../../core/animator';
import {renderCharacter, type CharacterLighting} from '../../core/CharacterRig';
import type {VisemeTrack} from '../../core/lipsync';
import {easeInOut, springStep} from '../../core/motion';
import {clamp} from '../../core/util';
import {mouthForTime} from '../audio/narration';
import type {TimedWord} from '../captions/Captions';

export interface Appearance {
  from: number;
  to: number;
  /** 'rise' hops in from below; 'none' is already on stage (first frame of an episode). */
  enter?: 'rise' | 'none';
}

export interface PresenterProps {
  script: CharacterScript;
  appearances: Appearance[];
  track: VisemeTrack;
  words: TimedWord[];
  envelope: number[];
  envelopeHz: number;
  lighting: (frame: number) => CharacterLighting;
}

/**
 * The SHALÓM robot as host: entrances with a spring hop, exits with anticipation, narration
 * lip-sync, and brow / head accents on emphasised words. The drawing is the unchanged core rig.
 */
export const Presenter: React.FC<PresenterProps> = ({script, appearances, track, words, envelope, envelopeHz, lighting}) => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const emphasised = useMemo(() => words.filter((w) => w.emphasis), [words]);
  const stage = appearances.find((a) => frame >= a.from && frame < a.to);
  if (!stage) return null;
  const rig = animate(frame, script);
  const enter = stage.enter === 'none' ? 1 : springStep((frame - stage.from) / 22, 0.09);
  const exit = easeInOut((frame - (stage.to - 18)) / 18);
  const dip = Math.sin(Math.PI * clamp((frame - (stage.to - 24)) / 10));
  rig.atY += (1 - enter) * 150 * rig.scale + dip * 14 * rig.scale;
  rig.atX -= exit * exit * width * 0.14;
  rig.lean += -exit * 7 + dip * 1.4;
  rig.shift += -exit * 10;
  const opacity = (stage.enter === 'none' ? 1 : clamp((frame - stage.from) / 8)) * (1 - clamp((exit - 0.35) / 0.65));
  const seconds = frame / fps;
  const mouth = mouthForTime(track, envelope, envelopeHz, seconds);
  rig.mouth = {...rig.mouth, ...mouth, smile: rig.mouth.smile * (1 - 0.22 * mouth.press)};
  const accent = emphasised.find((w) => seconds * 1000 >= w.startMs - 60 && seconds * 1000 <= w.endMs + 180);
  if (accent) {
    const u = clamp((seconds * 1000 - accent.startMs + 60) / (accent.endMs - accent.startMs + 240));
    const beat = Math.sin(Math.PI * u);
    rig.headTilt += beat * 1.6;
    rig.pitch += beat * 0.08;
    rig.browL += beat * 2.4;
    rig.browR += beat * 1.5;
  }
  const markup = renderCharacter(rig, lighting(frame));
  return (
    <svg data-presenter="true" width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{position: 'absolute', inset: 0, opacity, filter: 'drop-shadow(0 8px 11px rgba(2,9,17,.38))'}}>
      <g dangerouslySetInnerHTML={{__html: markup}} />
    </svg>
  );
};
