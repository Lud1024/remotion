import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import type {Caption} from '@remotion/captions';
import {BRAND, FONT, safeArea} from '../tokens';
import {ramp} from '../animation/curves';

export type TimedWord = Pick<Caption, 'text' | 'startMs' | 'endMs'> & {emphasis: boolean};
export interface CaptionPage {
  text: string;
  startMs: number;
  endMs: number;
  wordIndices: number[];
}

/**
 * Series captions: short pages, dark translucent plate, gold only from the instant an
 * emphasised word is spoken. Every word keeps the same weight, so nothing hints early and
 * the line never reflows when the colour changes.
 */
export const Captions: React.FC<{words: TimedWord[]; pages: CaptionPage[]; hideFrom?: number}> = ({words, pages, hideFrom}) => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const ms = (frame / fps) * 1000;
  if (hideFrom !== undefined && frame >= hideFrom) return null;
  const page = pages.find((p) => ms >= p.startMs && ms < p.endMs);
  if (!page) return null;
  const vertical = height > width;
  const safe = safeArea(width, height);
  const enter = ramp(frame, (page.startMs / 1000) * fps - 1, (page.startMs / 1000) * fps + 3);
  return (
    <div
      data-subtitles="true"
      data-page-start={page.startMs}
      style={{
        position: 'absolute', left: safe.side, right: safe.side, bottom: safe.captionBottom,
        display: 'flex', justifyContent: 'center', fontFamily: FONT,
        fontSize: vertical ? 56 : 46, fontWeight: 600, lineHeight: 1.2,
        color: BRAND.ivory, textAlign: 'center', opacity: 0.6 + enter * 0.4,
        translate: `0px ${(1 - enter) * 7}px`,
      }}
    >
      <div
        data-caption-plate="true"
        style={{
          maxWidth: vertical ? width - safe.side * 2 : 1300, padding: vertical ? '16px 28px' : '12px 26px',
          borderRadius: 14, background: 'rgba(3,12,22,.76)', boxShadow: '0 6px 26px rgba(2,9,18,.28)',
          textWrap: 'balance',
        }}
      >
        {page.wordIndices.map((index, i) => {
          const word = words[index];
          const lit = word.emphasis && ms >= word.startMs;
          return (
            <React.Fragment key={index}>
              {i > 0 ? ' ' : null}
              <span
                data-word={index}
                data-emphasized={lit ? 'true' : 'false'}
                style={{color: lit ? BRAND.gold : BRAND.ivory, textShadow: lit ? '0 0 18px rgba(244,198,111,.34)' : 'none'}}
              >
                {word.text}
              </span>
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
