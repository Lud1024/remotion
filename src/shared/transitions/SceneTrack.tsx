import React from 'react';
import {AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig} from 'remotion';
import {easeInOut, ramp} from '../animation/curves';
import {DustSweep} from '../scenery/Particles';

export type TransitionKind =
  | 'none' // continuous set: the next beat keeps choreographing the same world
  | 'dissolve'
  | 'light' // bloom of warm light
  | 'zoom' // the camera travels through the outgoing picture into the next
  | 'rise' // crane up: the old picture shrinks away beneath the new one
  | 'sweep'; // wind and dust carry the picture away

export interface TrackScene<P> {
  id: string;
  name: string;
  start: number;
  end: number;
  transition: TransitionKind;
  /** Transition length in frames, measured from `start`. */
  length: number;
  render: React.FC<P>;
  /** Consecutive scenes with the same key share one component and one Sequence. */
  set?: string;
}

interface Segment<P> extends TrackScene<P> {
  ids: string[];
}

/** Merge continuous scenes so a shared world is mounted once. */
export function segments<P>(scenes: TrackScene<P>[]): Segment<P>[] {
  const out: Segment<P>[] = [];
  for (const s of scenes) {
    const last = out[out.length - 1];
    if (last && s.set && last.set === s.set) {
      last.end = s.end;
      last.name += ' + ' + s.name;
      last.ids.push(s.id);
    } else out.push({...s, ids: [s.id]});
  }
  return out;
}

const Layer: React.FC<{from: number; segment: Segment<unknown>; next?: Segment<unknown>; children: (frame: number) => React.ReactNode}> = ({from, segment, next, children}) => {
  const frame = useCurrentFrame() + from;
  const {width, height} = useVideoConfig();
  const enter = segment.transition === 'none' || segment.start === 0 ? 1 : ramp(frame, segment.start, segment.start + segment.length, easeInOut);
  const leave = next && next.transition !== 'none' ? ramp(frame, next.start, next.start + next.length, easeInOut) : 0;
  let opacity = enter, scale = 1, flash = 0, y = 0;
  if (segment.transition === 'light' && segment.start > 0) {
    opacity = ramp(enter, 0.32, 0.68);
    flash = Math.sin(Math.PI * enter) ** 1.6;
  }
  // A layer is never scaled below 1, so no transition can reveal the edge of the picture.
  if (segment.transition === 'zoom') scale = 1 + 0.045 * (1 - enter);
  if (segment.transition === 'rise') scale = 1 + 0.16 * (1 - enter);
  if (leave > 0 && next) {
    if (next.transition === 'zoom') scale *= 1 + 0.12 * leave;
    if (next.transition === 'rise') {
      // 8 % of extra size covers the 3.5 % downward drift
      scale *= 1 + 0.08 * leave;
      y = leave * height * 0.035;
    }
    if (next.transition === 'sweep') scale *= 1 + 0.03 * leave;
  }
  return (
    <>
      <AbsoluteFill data-scene-layer={segment.id} data-scene-ids={segment.ids.join(' ')} style={{opacity, scale: String(scale), translate: `0px ${y}px`}}>
        {children(frame)}
      </AbsoluteFill>
      {segment.transition === 'sweep' && (
        <svg width={width} height={height} style={{position: 'absolute', inset: 0}}>
          <DustSweep width={width} height={height} progress={(frame - segment.start + 8) / (segment.length + 24)} />
        </svg>
      )}
      {flash > 0.001 && <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 46%, #fffdf2 0%, #ffe9b8 52%, #f4c66f 100%)', opacity: flash * 0.9}} />}
    </>
  );
};

/** Lays the scenes on the Remotion timeline; each one overlaps the next only while it blends. */
export function SceneTrack<P>({scenes, toProps}: {scenes: TrackScene<P>[]; toProps: (segment: TrackScene<P>, frame: number, width: number, height: number) => P}) {
  const {width, height} = useVideoConfig();
  const list = segments(scenes);
  return (
    <>
      {list.map((segment, i) => {
        const next = list[i + 1];
        const until = next ? next.start + (next.transition === 'none' ? 0 : next.length) : segment.end;
        const Component = segment.render as React.FC<any>;
        return (
          <Sequence key={segment.id} name={segment.name} from={segment.start} durationInFrames={until - segment.start} layout="none">
            <Layer from={segment.start} segment={segment as unknown as Segment<unknown>} next={next as unknown as Segment<unknown> | undefined}>
              {(frame) => (
                <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} data-world={segment.id} style={{position: 'absolute', inset: 0, display: 'block'}}>
                  <Component {...(toProps(segment, frame, width, height) as object)} />
                </svg>
              )}
            </Layer>
          </Sequence>
        );
      })}
    </>
  );
}
