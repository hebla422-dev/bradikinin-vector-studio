import React from 'react';
import { loadFont } from '@remotion/google-fonts/Inter';
import { clamp, easeOutCubic, mulberry32 } from '../rigs/interpolation';

const { fontFamily: INTER_FONT } = loadFont('normal', {
  weights: ['300', '400'],
  subsets: ['latin'],
});

export interface CaptionCue {
  lines: string[];
  start_sec: number;
  end_sec: number;
  start_frame: number;
  end_frame: number;
  crimson?: boolean;
}

interface LetterboxCaptionProps {
  captions: readonly CaptionCue[];
  localSec: number;
  globalFrame: number;
  fadeOutBlack?: number;
  /** Optional scene-stamp label ONLY for Gate B contact sheet review (never in final render) */
  debugLabel?: string;
}

export const LetterboxCaption: React.FC<LetterboxCaptionProps> = ({
  captions,
  localSec,
  globalFrame,
  fadeOutBlack = 0,
  debugLabel,
}) => {
  const rng = mulberry32(918273 + globalFrame * 37);
  const gx = Math.floor(rng() * 128);
  const gy = Math.floor(rng() * 128);

  const activeCue = captions.find(
    (c) => localSec >= c.start_sec - 0.04 && localSec <= c.end_sec + 0.04
  );

  let captionOpacity = 0;
  if (activeCue) {
    const fadeIn = easeOutCubic((localSec - (activeCue.start_sec - 0.04)) / 0.28);
    const fadeOut = easeOutCubic(((activeCue.end_sec + 0.04) - localSec) / 0.28);
    captionOpacity = clamp(Math.min(fadeIn, fadeOut), 0, 1);
  }

  const isCrimson = Boolean(activeCue?.crimson);
  const textColor = isCrimson ? '#f87171' : '#e2e9f2';

  return (
    <g>
      <defs>
        <filter id="v7-grain-filter" x="0" y="0" width="128" height="128" filterUnits="userSpaceOnUse">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.72"
            numOctaves="1"
            seed="17"
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
          <feComponentTransfer>
            <feFuncA type="linear" slope="0.03" />
          </feComponentTransfer>
        </filter>
        <pattern
          id="v7-grain-pattern"
          width="128"
          height="128"
          patternUnits="userSpaceOnUse"
          patternTransform={`translate(${gx}, ${gy})`}
        >
          <rect width="128" height="128" filter="url(#v7-grain-filter)" />
        </pattern>
        <radialGradient id="v7-vignette" cx="50%" cy="48%" r="64%">
          <stop offset="50%" stopColor="#020305" stopOpacity="0" />
          <stop offset="100%" stopColor="#020305" stopOpacity="0.64" />
        </radialGradient>
      </defs>

      {/* 128x128 tiled organic micro-grain & subtle cinematic vignette */}
      <rect x="0" y="76" width="1920" height="882" fill="url(#v7-grain-pattern)" />
      <rect x="0" y="76" width="1920" height="882" fill="url(#v7-vignette)" />

      {/* Crisp dark-breath scene transition */}
      {fadeOutBlack > 0.002 && (
        <rect x="0" y="0" width="1920" height="1080" fill="#020305" opacity={clamp(fadeOutBlack, 0, 1)} />
      )}

      {/* 16:9 Cinema Letterbox Bars */}
      <rect x="0" y="0" width="1920" height="76" fill="#020305" />
      <rect x="0" y="958" width="1920" height="122" fill="#020305" />
      <line x1="0" y1="76" x2="1920" y2="76" stroke="#18212c" strokeWidth="1" opacity="0.65" />
      <line x1="0" y1="958" x2="1920" y2="958" stroke="#18212c" strokeWidth="1" opacity="0.65" />

      {/* Bundled Inter Light (300) whisper-quiet captions */}
      {activeCue && captionOpacity > 0.01 && (
        <g opacity={captionOpacity}>
          {activeCue.lines.map((line, i) => {
            const yPos = activeCue.lines.length === 1 ? 1029 : i === 0 ? 1007 : 1052;
            return (
              <text
                key={i}
                x={960}
                y={yPos}
                textAnchor="middle"
                fill={textColor}
                fontSize={37.5}
                fontWeight={300}
                fontFamily={INTER_FONT}
                letterSpacing="3.5px"
                opacity={isCrimson ? 0.94 : 0.90}
              >
                {line}
              </text>
            );
          })}
        </g>
      )}
      {debugLabel && (
        <text x={36} y={48} fill="#7b96b4" fontSize={22} fontWeight={300} fontFamily={INTER_FONT}>
          {debugLabel}
        </text>
      )}
    </g>
  );
};
