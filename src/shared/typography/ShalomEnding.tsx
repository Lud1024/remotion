import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {BRAND, FONT_SIGNATURE} from '../tokens';
import {ramp} from '../animation/curves';

/** Series signature: fade to pure black, then SHALÓM in white, centred. */
export const ShalomEnding: React.FC<{from: number}> = ({from}) => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  if (frame < from) return null;
  const fade = ramp(frame, from, from + Math.round(0.6 * fps));
  const title = ramp(frame, from + Math.round(0.75 * fps), from + Math.round(1.25 * fps));
  return (
    <AbsoluteFill data-ending="true" style={{background: BRAND.black, opacity: fade, alignItems: 'center', justifyContent: 'center'}}>
      <div
        style={{
          opacity: title, fontFamily: FONT_SIGNATURE, fontWeight: 900,
          fontSize: width * (height > width ? 0.14 : 0.1), letterSpacing: width * 0.004,
          color: '#fff', lineHeight: 1, scale: String(0.985 + 0.015 * ramp(frame, from + 22, from + 3 * fps)),
        }}
      >
        SHALÓM
      </div>
    </AbsoluteFill>
  );
};
