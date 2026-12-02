import React from 'react';
import { clamp, lerp } from '../rigs/interpolation';

interface CameraRigProps {
  /** Normalized scene progress 0..1 */
  progress: number;
  /** Scene elapsed seconds */
  tSec: number;
  /** Start zoom (default 1.00) */
  startScale?: number;
  /** End zoom (default 1.055) */
  endScale?: number;
  /** Optional subtle pan X from start to end in px */
  panXStart?: number;
  panXEnd?: number;
  /** Focal origin */
  originX?: number;
  originY?: number;
  children: React.ReactNode;
}

export const CameraRig: React.FC<CameraRigProps> = ({
  progress,
  tSec,
  startScale = 1.0,
  endScale = 1.055,
  panXStart = 0,
  panXEnd = 0,
  originX = 960,
  originY = 540,
  children,
}) => {
  const p = clamp(progress, 0, 1);
  // Gentle continuous tension push-in with microscopic organic camera float
  const scale = lerp(startScale, endScale, p);
  const panX = lerp(panXStart, panXEnd, p) + Math.sin(tSec * 0.31) * 2.2;
  const panY = Math.cos(tSec * 0.23) * 1.4;

  const transform = `translate(${originX} ${originY}) scale(${scale.toFixed(5)}) translate(${(-originX + panX).toFixed(2)} ${(-originY + panY).toFixed(2)})`;

  return <g transform={transform}>{children}</g>;
};

interface BackdropProps {
  idPrefix: string;
  mode?: 'night' | 'predawn' | 'morning';
  crimsonWash?: number; // <= 0.26 strictly
  lightOriginX?: number;
  lightOriginY?: number;
}

/**
 * Layer 1 Backlit Environment radial charcoal backdrop + sparse muted crimson tension wash.
 */
export const BacklitBackdrop: React.FC<BackdropProps> = ({
  idPrefix,
  mode = 'night',
  crimsonWash = 0,
  lightOriginX = 960,
  lightOriginY = 380,
}) => {
  const bgId = `${idPrefix}-bg-radial`;
  const crimId = `${idPrefix}-crimson-wash`;
  const clampedCrimson = clamp(crimsonWash, 0, 0.26);

  const stops =
    mode === 'morning'
      ? [
          { off: '0%', c: '#485a6d' },
          { off: '42%', c: '#232f3d' },
          { off: '78%', c: '#10161e' },
          { off: '100%', c: '#06090d' },
        ]
      : mode === 'predawn'
        ? [
            { off: '0%', c: '#334150' },
            { off: '45%', c: '#161e28' },
            { off: '80%', c: '#090c11' },
            { off: '100%', c: '#020305' },
          ]
        : [
            { off: '0%', c: '#3a4552' },
            { off: '36%', c: '#171c23' },
            { off: '74%', c: '#090c10' },
            { off: '100%', c: '#020305' },
          ];

  return (
    <g>
      <defs>
        <radialGradient
          id={bgId}
          cx={lightOriginX}
          cy={lightOriginY}
          r={1180}
          gradientUnits="userSpaceOnUse"
        >
          {stops.map((s) => (
            <stop key={s.off} offset={s.off} stopColor={s.c} />
          ))}
        </radialGradient>
        {clampedCrimson > 0.005 && (
          <radialGradient id={crimId} cx="50%" cy="46%" r="65%">
            <stop offset="0%" stopColor="#991b1b" stopOpacity={clampedCrimson} />
            <stop offset="100%" stopColor="#450a0a" stopOpacity={clampedCrimson * 0.45} />
          </radialGradient>
        )}
      </defs>
      <rect x="0" y="0" width="1920" height="1080" fill={`url(#${bgId})`} />
      {clampedCrimson > 0.005 && (
        <rect x="0" y="0" width="1920" height="1080" fill={`url(#${crimId})`} />
      )}
    </g>
  );
};
