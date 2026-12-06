import React from 'react';
import { audioMicroJolt, clamp, lerp } from '../rigs/interpolation';

export interface CameraMoveConfig {
  progress: number;
  tSec: number;
  startScale?: number;
  endScale?: number;
  panXStart?: number;
  panXEnd?: number;
  panYStart?: number;
  panYEnd?: number;
  originX?: number;
  originY?: number;
  /** Abrupt peak-beat camera freeze [localStartSec, localEndSec] */
  freezeWindow?: readonly [number, number];
  /** Audio-reactive SFX impact timestamps for damped 1.5px micro-jolt */
  impactTimes?: readonly number[];
}

export function computeCameraState(cfg: CameraMoveConfig) {
  let effSec = cfg.tSec;
  let effProg = clamp(cfg.progress, 0, 1);

  if (cfg.freezeWindow) {
    const [fs, fe] = cfg.freezeWindow;
    if (cfg.tSec >= fs && cfg.tSec <= fe) {
      effSec = fs;
      // Hold progress cleanly at freeze entry!
      const totalApprox = cfg.progress > 0.001 ? cfg.tSec / cfg.progress : 20;
      effProg = clamp(fs / Math.max(1, totalApprox), 0, 1);
    }
  }

  const scale = lerp(cfg.startScale ?? 1.0, cfg.endScale ?? 1.055, effProg);
  const jolt = audioMicroJolt(cfg.tSec, cfg.impactTimes ?? [], 1.6);
  const floatX = cfg.freezeWindow && cfg.tSec >= cfg.freezeWindow[0] && cfg.tSec <= cfg.freezeWindow[1]
    ? 0
    : Math.sin(effSec * 0.31) * 2.0;
  const floatY = cfg.freezeWindow && cfg.tSec >= cfg.freezeWindow[0] && cfg.tSec <= cfg.freezeWindow[1]
    ? 0
    : Math.cos(effSec * 0.24) * 1.2;

  const panX = lerp(cfg.panXStart ?? 0, cfg.panXEnd ?? 0, effProg) + floatX + jolt.x;
  const panY = lerp(cfg.panYStart ?? 0, cfg.panYEnd ?? 0, effProg) + floatY + jolt.y;

  return {
    scale,
    panX,
    panY,
    originX: cfg.originX ?? 960,
    originY: cfg.originY ?? 540,
  };
}

/** Applies 4-plane parallax multiplier (0.7x deep bg, 1.0x midground, 1.32x foreground) */
export const ParallaxPlane: React.FC<{
  cam: ReturnType<typeof computeCameraState>;
  depth?: number;
  children: React.ReactNode;
}> = ({ cam, depth = 1.0, children }) => {
  const s = 1 + (cam.scale - 1) * (0.75 + 0.25 * depth);
  const px = cam.panX * depth;
  const py = cam.panY * depth;
  const transform = `translate(${cam.originX} ${cam.originY}) scale(${s.toFixed(5)}) translate(${(-cam.originX + px).toFixed(2)} ${(-cam.originY + py).toFixed(2)})`;
  return <g transform={transform}>{children}</g>;
};

/** Layer 1 Radial Charcoal Backdrop + sparse muted crimson wash (strictly <= 0.26) */
export const BacklitBackdrop: React.FC<{
  idPrefix: string;
  mode?: 'night' | 'predawn' | 'morning';
  crimsonWash?: number;
  lightOriginX?: number;
  lightOriginY?: number;
}> = ({ idPrefix, mode = 'night', crimsonWash = 0, lightOriginX = 960, lightOriginY = 360 }) => {
  const bgId = `${idPrefix}-bg`;
  const crimId = `${idPrefix}-crim`;
  const cw = clamp(crimsonWash, 0, 0.26);

  const stops =
    mode === 'morning'
      ? [
          { off: '0%', c: '#4d6074' },
          { off: '45%', c: '#253342' },
          { off: '80%', c: '#111922' },
          { off: '100%', c: '#060a0f' },
        ]
      : mode === 'predawn'
        ? [
            { off: '0%', c: '#36485c' },
            { off: '46%', c: '#18222e' },
            { off: '80%', c: '#0a0f16' },
            { off: '100%', c: '#020305' },
          ]
        : [
            { off: '0%', c: '#344252' },
            { off: '38%', c: '#151c25' },
            { off: '74%', c: '#080c11' },
            { off: '100%', c: '#020305' },
          ];

  return (
    <g>
      <defs>
        <radialGradient id={bgId} cx={lightOriginX} cy={lightOriginY} r={1200} gradientUnits="userSpaceOnUse">
          {stops.map((s) => (
            <stop key={s.off} offset={s.off} stopColor={s.c} />
          ))}
        </radialGradient>
        {cw > 0.005 && (
          <radialGradient id={crimId} cx="50%" cy="46%" r="65%">
            <stop offset="0%" stopColor="#991b1b" stopOpacity={cw} />
            <stop offset="100%" stopColor="#450a0a" stopOpacity={cw * 0.45} />
          </radialGradient>
        )}
      </defs>
      <rect x="-40" y="0" width="2000" height="1080" fill={`url(#${bgId})`} />
      {cw > 0.005 && <rect x="-40" y="0" width="2000" height="1080" fill={`url(#${crimId})`} />}
    </g>
  );
};

/** Plane 4 Extreme Foreground Framing (velvety pitch-black blurred edges with tight filterUnits) */
export const ForegroundFrameSilhouettes: React.FC<{
  idPrefix: string;
  leftType?: 'doorframe' | 'curtain' | 'bedpost' | 'stairpost' | 'none';
  rightType?: 'doorframe' | 'curtain' | 'chairback' | 'stairpost' | 'none';
}> = ({ idPrefix, leftType = 'doorframe', rightType = 'none' }) => {
  const fL = `${idPrefix}-fgL`;
  const fR = `${idPrefix}-fgR`;
  return (
    <g>
      <defs>
        {leftType !== 'none' && (
          <filter id={fL} x="-40" y="60" width="260" height="920" filterUnits="userSpaceOnUse">
            <feGaussianBlur stdDeviation="5.5" />
          </filter>
        )}
        {rightType !== 'none' && (
          <filter id={fR} x="1700" y="60" width="260" height="920" filterUnits="userSpaceOnUse">
            <feGaussianBlur stdDeviation="5.5" />
          </filter>
        )}
      </defs>
      {leftType === 'doorframe' && (
        <rect x="-20" y="68" width="118" height="900" fill="#020305" filter={`url(#${fL})`} opacity="0.92" />
      )}
      {leftType === 'curtain' && (
        <path d="M -20 68 L 135 68 Q 92 480 124 964 L -20 964 Z" fill="#020305" filter={`url(#${fL})`} opacity="0.90" />
      )}
      {leftType === 'bedpost' && (
        <g filter={`url(#${fL})`} opacity="0.92">
          <rect x="28" y="420" width="54" height="548" rx="8" fill="#020305" />
          <circle cx="55" cy="404" r="34" fill="#020305" />
        </g>
      )}
      {leftType === 'stairpost' && (
        <g filter={`url(#${fL})`} opacity="0.92">
          <rect x="24" y="340" width="64" height="628" fill="#020305" />
          <rect x="12" y="322" width="88" height="28" rx="6" fill="#020305" />
        </g>
      )}
      {rightType === 'doorframe' && (
        <rect x="1822" y="68" width="118" height="900" fill="#020305" filter={`url(#${fR})`} opacity="0.92" />
      )}
      {rightType === 'curtain' && (
        <path d="M 1940 68 L 1785 68 Q 1826 490 1796 964 L 1940 964 Z" fill="#020305" filter={`url(#${fR})`} opacity="0.90" />
      )}
      {rightType === 'chairback' && (
        <path d="M 1765 560 Q 1845 535 1935 555 L 1935 964 L 1755 964 Z" fill="#020305" filter={`url(#${fR})`} opacity="0.90" />
      )}
      {rightType === 'stairpost' && (
        <g filter={`url(#${fR})`} opacity="0.92">
          <rect x="1828" y="340" width="64" height="628" fill="#020305" />
          <rect x="1816" y="322" width="88" height="28" rx="6" fill="#020305" />
        </g>
      )}
    </g>
  );
};
