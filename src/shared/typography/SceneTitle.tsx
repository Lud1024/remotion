import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {BRAND, FONT, safeArea} from '../tokens';
import {easeOut, ramp} from '../animation/curves';

export interface TitleCue {
  from: number;
  to: number;
  kicker: string;
  lines: string[];
  /** Optional absolute frame per line, so a line can arrive exactly with its spoken word. */
  lineAt?: number[];
  align?: 'left' | 'center';
  size?: number;
}

/** Biblical reference + headline in the series typography, with a gold rule that draws itself. */
export const SceneTitle: React.FC<{cues: TitleCue[]}> = ({cues}) => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const cue = cues.find((c) => frame >= c.from && frame < c.to);
  if (!cue) return null;
  const vertical = height > width;
  const safe = safeArea(width, height);
  const opacity = ramp(frame, cue.from, cue.from + 10) * (1 - ramp(frame, cue.to - 14, cue.to));
  const align = cue.align ?? (vertical ? 'center' : 'left');
  const size = (cue.size ?? 1) * (vertical ? 86 : 78);
  return (
    <div
      data-title="true"
      style={{
        position: 'absolute', left: safe.side, right: safe.side, top: safe.top, opacity,
        fontFamily: FONT, color: BRAND.ivory, textAlign: align,
        display: 'flex', flexDirection: 'column', alignItems: align === 'center' ? 'center' : 'flex-start',
      }}
    >
      <div
        style={{
          fontSize: vertical ? 27 : 22, fontWeight: 600, letterSpacing: 5, color: BRAND.gold,
          textShadow: '0 2px 12px rgba(3,12,22,.9)', translate: `0px ${(1 - ramp(frame, cue.from, cue.from + 16, easeOut)) * 14}px`,
        }}
      >
        {cue.kicker.toUpperCase()}
      </div>
      <div style={{width: 110 * ramp(frame, cue.from + 4, cue.from + 24, easeOut), height: 3, background: BRAND.gold, borderRadius: 2, margin: '14px 0 16px', opacity: 0.85}} />
      {cue.lines.map((line, i) => {
        const at = cue.lineAt?.[i] ?? cue.from + 3 + i * 5;
        const p = ramp(frame, at, at + 16, easeOut);
        return (
          <div
            key={line}
            style={{
              fontWeight: 700, fontSize: size, lineHeight: 1.04, letterSpacing: -1, whiteSpace: 'nowrap',
              textShadow: '0 3px 22px rgba(3,12,22,.75)', opacity: p, translate: `0px ${(1 - p) * 22}px`,
            }}
          >
            {line}
          </div>
        );
      })}
    </div>
  );
};
