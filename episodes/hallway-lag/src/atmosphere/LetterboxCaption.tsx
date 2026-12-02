import React from 'react';
import { clamp, easeOutCubic, mulberry32 } from '../rigs/interpolation';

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
  fadeOutBlack?: number; // 0..1 optional scene transition fade
}

/**
 * Layer 4 Atmospheric Framing:
 * - Ultra-subtle organic tiled SVG grain (256x256 pattern at slope ~0.03, ZERO CRT/VHS/static)
 * - Soft edge vignette
 * - 16:9 cinematic dark letterbox bars
 * - Whisper-quiet wide-tracked sans-serif bottom captions (38px, letter-spacing: 3.6px, max 2 lines, <=42 chars/line)
 */
export const LetterboxCaption: React.FC<LetterboxCaptionProps> = ({
  captions,
  localSec,
  globalFrame,
  fadeOutBlack = 0,
}) => {
  // Deterministic Mulberry32 grain tile shift (strictly deterministic)
  const rng = mulberry32(918273 + globalFrame * 37);
  const gx = Math.floor(rng() * 128);
  const gy = Math.floor(rng() * 128);

  const activeCue = captions.find(
    (c) => localSec >= c.start_sec - 0.05 && localSec <= c.end_sec + 0.05
  );

  let captionOpacity = 0;
  if (activeCue) {
    const fadeIn = easeOutCubic((localSec - (activeCue.start_sec - 0.05)) / 0.28);
    const fadeOut = easeOutCubic(((activeCue.end_sec + 0.05) - localSec) / 0.28);
    captionOpacity = clamp(Math.min(fadeIn, fadeOut), 0, 1);
  }

  const isCrimson = Boolean(activeCue?.crimson);
  const textColor = isCrimson ? '#f87171' : '#dbe4ee';

  return (
    <g>
      <defs>
        {/* Ultra-subtle organic micro-grain tiled cleanly at 256x256 for fast deterministic rendering */}
        <filter id="organic-grain-filter" x="0" y="0" width="128" height="128" filterUnits="userSpaceOnUse">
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
          id="organic-grain-pattern"
          width="256"
          height="256"
          patternUnits="userSpaceOnUse"
          patternTransform={`translate(${gx}, ${gy})`}
        >
          <rect width="128" height="128" filter="url(#organic-grain-filter)" />
        </pattern>
        <radialGradient id="cinematic-vignette" cx="50%" cy="48%" r="64%">
          <stop offset="52%" stopColor="#020305" stopOpacity="0" />
          <stop offset="100%" stopColor="#020305" stopOpacity="0.62" />
        </radialGradient>
      </defs>

      {/* Organic micro-grain & subtle vignette */}
      <rect x="0" y="76" width="1920" height="888" fill="url(#organic-grain-pattern)" />
      <rect x="0" y="76" width="1920" height="888" fill="url(#cinematic-vignette)" />

      {/* Optional clean dark scene transition breath */}
      {fadeOutBlack > 0.002 && (
        <rect x="0" y="0" width="1920" height="1080" fill="#020305" opacity={clamp(fadeOutBlack, 0, 1)} />
      )}

      {/* 16:9 dark letterbox bars */}
      <rect x="0" y="0" width="1920" height="76" fill="#020305" />
      <rect x="0" y="958" width="1920" height="122" fill="#020305" />
      <line x1="0" y1="76" x2="1920" y2="76" stroke="#171c23" strokeWidth="1" opacity="0.6" />
      <line x1="0" y1="958" x2="1920" y2="958" stroke="#171c23" strokeWidth="1" opacity="0.6" />

      {/* Whisper-quiet wide-tracked sans-serif bottom captions (38px, letter-spacing 3.6px) */}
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
                fontSize={38}
                fontWeight={300}
                fontFamily="Inter, 'Helvetica Neue', Arial, sans-serif"
                letterSpacing="3.6px"
                opacity={isCrimson ? 0.94 : 0.88}
              >
                {line}
              </text>
            );
          })}
        </g>
      )}
    </g>
  );
};
