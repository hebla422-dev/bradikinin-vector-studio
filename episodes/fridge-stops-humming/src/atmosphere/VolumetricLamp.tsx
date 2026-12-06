import React from 'react';
import { clamp, dampedSpring } from '../rigs/interpolation';

export interface ElectricalDipWindow {
  startSec: number;
  endSec: number;
  minOpacity: number;
}

export interface LightConeGeometry {
  originX: number;
  originY: number;
  bottomLeftX: number;
  bottomRightX: number;
  floorY: number;
}

export function computeLampOpacity(
  tSec: number,
  dips: readonly ElectricalDipWindow[] = [],
  baseOpacity = 1
): number {
  // Subtle incandescent filament breathing (±2.5%)
  const filamentBreath = 1 + Math.sin(tSec * 2.7) * 0.02 + Math.sin(tSec * 6.1) * 0.006;
  let mult = baseOpacity * filamentBreath;

  for (const d of dips) {
    if (tSec >= d.startSec && tSec <= d.endSec) {
      const span = Math.max(0.01, d.endSec - d.startSec);
      const u = (tSec - d.startSec) / span;
      const env = u < 0.07 ? u / 0.07 : u > 0.88 ? (1 - u) / 0.12 : 1;
      const tremor = (Math.sin(tSec * 49.0) * 0.032 + Math.sin(tSec * 31.0) * 0.022) * env;
      const target = 1 - (1 - d.minOpacity) * env + tremor;
      mult = Math.min(mult, clamp(target, d.minOpacity - 0.04, 1));
    }
  }
  return clamp(mult, 0.04, 1.3);
}

export function getPendulumConeGeometry(
  anchorX: number,
  anchorY: number,
  cordLength: number,
  floorY: number,
  tSec: number,
  swayAmpDeg = 1.6,
  halfSpreadPx = 410,
  impulseTimes: readonly number[] = []
): { angleDeg: number; bulbX: number; bulbY: number; cone: LightConeGeometry } {
  const angleDeg = dampedSpring(tSec, impulseTimes, 0.14, swayAmpDeg, 3.2, 0.75);
  const rad = (angleDeg * Math.PI) / 180;
  const bulbX = anchorX + Math.sin(rad) * cordLength;
  const bulbY = anchorY + Math.cos(rad) * cordLength;
  const drop = Math.max(80, floorY - bulbY);
  const centerFloorX = bulbX + Math.tan(rad) * drop;
  return {
    angleDeg,
    bulbX,
    bulbY,
    cone: {
      originX: bulbX,
      originY: bulbY + 8,
      bottomLeftX: centerFloorX - halfSpreadPx,
      bottomRightX: centerFloorX + halfSpreadPx,
      floorY,
    },
  };
}

interface VolumetricLampProps {
  idPrefix: string;
  anchorX: number;
  anchorY?: number;
  cordLength?: number;
  floorY?: number;
  tSec: number;
  swayAmpDeg?: number;
  halfSpreadPx?: number;
  intensity?: number;
  dips?: readonly ElectricalDipWindow[];
  impulseTimes?: readonly number[];
  temp?: 'cold' | 'tungsten' | 'crimson';
}

/**
 * 3-Layer Feathered Volumetric Overhead Lamp (0.05 / 0.11 / 0.20 nested cones)
 * with incandescent filament breathing, audio-reactive swing impulses, and electrical dips.
 */
export const VolumetricLamp: React.FC<VolumetricLampProps> = ({
  idPrefix,
  anchorX,
  anchorY = 76,
  cordLength = 158,
  floorY = 888,
  tSec,
  swayAmpDeg = 1.5,
  halfSpreadPx = 415,
  intensity = 1,
  dips = [],
  impulseTimes = [],
  temp = 'tungsten',
}) => {
  const { bulbX, bulbY, cone } = getPendulumConeGeometry(
    anchorX,
    anchorY,
    cordLength,
    floorY,
    tSec,
    swayAmpDeg,
    halfSpreadPx,
    impulseTimes
  );

  const op = clamp(intensity * computeLampOpacity(tSec, dips, 1), 0, 1.3);
  const floorCenterX = (cone.bottomLeftX + cone.bottomRightX) * 0.5;

  const palette =
    temp === 'tungsten'
      ? { core: '#faf0de', mid: '#e5d1b0', outer: '#bfa57d', bulb: '#fff7e8' }
      : temp === 'crimson'
        ? { core: '#fbd3d3', mid: '#df9c9c', outer: '#a85a5a', bulb: '#ffe6e6' }
        : { core: '#eef5fc', mid: '#bdd1e6', outer: '#7b96b4', bulb: '#ffffff' };

  const gWide = `${idPrefix}-cone-w`;
  const gMid = `${idPrefix}-cone-m`;
  const gCore = `${idPrefix}-cone-c`;
  const gPool = `${idPrefix}-pool`;
  const gHalo = `${idPrefix}-halo`;

  const wHalf = halfSpreadPx * 1.24;
  const mHalf = halfSpreadPx * 0.84;
  const cHalf = halfSpreadPx * 0.42;

  return (
    <g opacity={op}>
      <defs>
        <linearGradient id={gWide} x1={bulbX} y1={bulbY} x2={floorCenterX} y2={floorY} gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={palette.outer} stopOpacity="0.09" />
          <stop offset="55%" stopColor={palette.outer} stopOpacity="0.045" />
          <stop offset="100%" stopColor={palette.outer} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={gMid} x1={bulbX} y1={bulbY} x2={floorCenterX} y2={floorY} gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={palette.mid} stopOpacity="0.18" />
          <stop offset="58%" stopColor={palette.mid} stopOpacity="0.08" />
          <stop offset="100%" stopColor={palette.mid} stopOpacity="0.008" />
        </linearGradient>
        <linearGradient id={gCore} x1={bulbX} y1={bulbY} x2={floorCenterX} y2={floorY} gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={palette.core} stopOpacity="0.30" />
          <stop offset="50%" stopColor={palette.core} stopOpacity="0.12" />
          <stop offset="100%" stopColor={palette.core} stopOpacity="0.015" />
        </linearGradient>
        <radialGradient id={gPool} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={palette.core} stopOpacity="0.32" />
          <stop offset="55%" stopColor={palette.mid} stopOpacity="0.11" />
          <stop offset="100%" stopColor="#06090e" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={gHalo} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={palette.bulb} stopOpacity="0.90" />
          <stop offset="30%" stopColor={palette.mid} stopOpacity="0.38" />
          <stop offset="100%" stopColor={palette.outer} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* 3 nested feathered cones (0.05 / 0.11 / 0.20 velvety light falloff) */}
      <polygon
        points={`${bulbX - 32},${bulbY + 4} ${bulbX + 32},${bulbY + 4} ${floorCenterX + wHalf},${floorY + 20} ${floorCenterX - wHalf},${floorY + 20}`}
        fill={`url(#${gWide})`}
      />
      <polygon
        points={`${bulbX - 20},${bulbY + 6} ${bulbX + 20},${bulbY + 6} ${floorCenterX + mHalf},${floorY + 14} ${floorCenterX - mHalf},${floorY + 14}`}
        fill={`url(#${gMid})`}
      />
      <polygon
        points={`${bulbX - 9},${bulbY + 8} ${bulbX + 9},${bulbY + 8} ${floorCenterX + cHalf},${floorY + 8} ${floorCenterX - cHalf},${floorY + 8}`}
        fill={`url(#${gCore})`}
      />

      {/* Floor pool */}
      <ellipse cx={floorCenterX} cy={floorY + 8} rx={halfSpreadPx * 0.88} ry={30} fill={`url(#${gPool})`} />

      {/* Cord, shade, glowing bulb */}
      <line x1={anchorX} y1={anchorY} x2={bulbX} y2={bulbY - 14} stroke="#232c37" strokeWidth="3" />
      <circle cx={bulbX} cy={bulbY + 4} r={74} fill={`url(#${gHalo})`} />
      <path
        d={`M ${bulbX - 8} ${bulbY - 16} L ${bulbX + 8} ${bulbY - 16} L ${bulbX + 36} ${bulbY + 6} L ${bulbX - 36} ${bulbY + 6} Z`}
        fill="#0d1118"
        stroke="#435264"
        strokeWidth="1.5"
      />
      <ellipse cx={bulbX} cy={bulbY + 8} rx={11} ry={6.5} fill={palette.bulb} />
    </g>
  );
};

interface BedsideLampProps {
  idPrefix: string;
  x: number;
  y: number;
  floorY?: number;
  intensity?: number;
  tSec: number;
  dips?: readonly ElectricalDipWindow[];
}

/** Muted dim warm tungsten bedside lamp (#f3e6cf / #d1bc99 / #a68d68) with 3-layer soft cones */
export const BedsideLamp: React.FC<BedsideLampProps> = ({
  idPrefix,
  x,
  y,
  floorY = 888,
  intensity = 1,
  tSec,
  dips = [],
}) => {
  const op = clamp(intensity * computeLampOpacity(tSec, dips, 1), 0, 1.35);
  const cW = `${idPrefix}-bw`;
  const cM = `${idPrefix}-bm`;
  const cU = `${idPrefix}-bu`;
  const spread = 240 + intensity * 125;

  return (
    <g>
      <defs>
        <linearGradient id={cW} x1={x} y1={y - 30} x2={x} y2={floorY} gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#d1bc99" stopOpacity={0.14 * op} />
          <stop offset="60%" stopColor="#a68d68" stopOpacity={0.05 * op} />
          <stop offset="100%" stopColor="#a68d68" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={cM} x1={x} y1={y - 30} x2={x} y2={floorY} gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f3e6cf" stopOpacity={0.32 * op} />
          <stop offset="52%" stopColor="#d1bc99" stopOpacity={0.11 * op} />
          <stop offset="100%" stopColor="#a68d68" stopOpacity="0.01" />
        </linearGradient>
        <radialGradient id={cU} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#f3e6cf" stopOpacity={0.42 * op} />
          <stop offset="55%" stopColor="#d1bc99" stopOpacity={0.14 * op} />
          <stop offset="100%" stopColor="#a68d68" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* 3-layer warm glow (upper bloom + wide feather + inner core) */}
      <ellipse cx={x} cy={y - 44} rx={175} ry={115} fill={`url(#${cU})`} />
      <polygon points={`${x - 42},${y - 22} ${x + 42},${y - 22} ${x + spread * 1.3},${floorY + 14} ${x - spread * 1.3},${floorY + 14}`} fill={`url(#${cW})`} />
      <polygon points={`${x - 28},${y - 22} ${x + 28},${y - 22} ${x + spread * 0.78},${floorY + 10} ${x - spread * 0.78},${floorY + 10}`} fill={`url(#${cM})`} />

      {/* Lamp stand & shade */}
      <rect x={x - 18} y={y + 68} width={36} height={8} rx={2} fill="#1b222c" />
      <rect x={x - 4} y={y - 14} width={8} height={84} fill="#141a22" />
      {/* Tiny pull switch pin */}
      <line x1={x - 6} y1={y + 12} x2={x - 16} y2={y + 12} stroke="#c8a679" strokeWidth="2.4" strokeLinecap="round" />
      <polygon
        points={`${x - 26},${y - 62} ${x + 26},${y - 62} ${x + 40},${y - 16} ${x - 40},${y - 16}`}
        fill="#24201c"
        stroke="#8d795c"
        strokeWidth="1.6"
      />
      <ellipse cx={x} cy={y - 16} rx={33} ry={5} fill="#faf0de" opacity={clamp(op * 0.88, 0.08, 1)} />
    </g>
  );
};

interface WindowMoonShaftProps {
  idPrefix: string;
  winX: number;
  winY: number;
  winW: number;
  winH: number;
  floorY?: number;
  slantX?: number;
  intensity?: number;
  morningTint?: boolean;
}

/** Cold moonlit slate-blue 3-layer feathered shaft pouring through window panes */
export const WindowMoonShaft: React.FC<WindowMoonShaftProps> = ({
  idPrefix,
  winX,
  winY,
  winW,
  winH,
  floorY = 888,
  slantX = 330,
  intensity = 0.85,
  morningTint = false,
}) => {
  const g1 = `${idPrefix}-wm1`;
  const g2 = `${idPrefix}-wm2`;
  const cTop = morningTint ? '#d9e8f6' : '#9ab7d6';
  const cMid = morningTint ? '#9bb7d1' : '#58728e';
  const op = clamp(intensity, 0, 1.25);

  return (
    <g opacity={op}>
      <defs>
        <linearGradient id={g1} x1={winX} y1={winY} x2={winX + slantX} y2={floorY} gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={cTop} stopOpacity="0.16" />
          <stop offset="60%" stopColor={cMid} stopOpacity="0.06" />
          <stop offset="100%" stopColor={cMid} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={g2} x1={winX} y1={winY} x2={winX + slantX} y2={floorY} gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={cTop} stopOpacity="0.28" />
          <stop offset="55%" stopColor={cMid} stopOpacity="0.10" />
          <stop offset="100%" stopColor={cMid} stopOpacity="0.01" />
        </linearGradient>
      </defs>
      {/* Wide feathered cone */}
      <polygon
        points={`${winX - 18},${winY} ${winX + winW + 18},${winY} ${winX + winW + slantX + 95},${floorY + 14} ${winX + slantX - 110},${floorY + 14}`}
        fill={`url(#${g1})`}
      />
      {/* Core moonlit window shaft */}
      <polygon
        points={`${winX + 8},${winY + 10} ${winX + winW - 8},${winY + 10} ${winX + winW + slantX - 15},${floorY + 12} ${winX + slantX - 20},${floorY + 12}`}
        fill={`url(#${g2})`}
      />
      {/* Projected windowpane cross-shadow on floor/wall */}
      <line
        x1={winX + winW * 0.5}
        y1={winY}
        x2={winX + winW * 0.5 + slantX - 18}
        y2={floorY + 10}
        stroke="#080d14"
        strokeWidth="12"
        opacity="0.26"
      />
      <line
        x1={winX + slantX * 0.42}
        y1={winY + winH * 0.54}
        x2={winX + winW + slantX * 0.48}
        y2={winY + winH * 0.54}
        stroke="#080d14"
        strokeWidth="10"
        opacity="0.22"
      />
    </g>
  );
};

interface DoorwayLightShaftProps {
  idPrefix: string;
  doorX: number;
  doorTopY: number;
  doorBottomY: number;
  gapWidth: number;
  direction?: 1 | -1;
  reachPx?: number;
  intensity?: number;
  warm?: boolean;
}

export const DoorwayLightShaft: React.FC<DoorwayLightShaftProps> = ({
  idPrefix,
  doorX,
  doorTopY,
  doorBottomY,
  gapWidth,
  direction = -1,
  reachPx = 540,
  intensity = 1,
  warm = false,
}) => {
  const gid = `${idPrefix}-ds`;
  const farX = doorX + direction * reachPx;
  const c0 = warm ? '#f3e6cf' : '#c6daee';
  const c1 = warm ? '#c7af8a' : '#7b96b4';

  return (
    <g opacity={clamp(intensity, 0, 1.3)}>
      <defs>
        <linearGradient id={gid} x1={doorX} y1={doorTopY} x2={farX} y2={doorBottomY} gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={c0} stopOpacity="0.30" />
          <stop offset="55%" stopColor={c1} stopOpacity="0.09" />
          <stop offset="100%" stopColor="#06090e" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x={doorX} y={doorTopY} width={gapWidth} height={doorBottomY - doorTopY} fill={c0} opacity={0.48} />
      <polygon
        points={`${doorX},${doorTopY} ${doorX + gapWidth},${doorTopY} ${farX},${doorBottomY + 22} ${farX - direction * 170},${doorBottomY + 22}`}
        fill={`url(#${gid})`}
      />
    </g>
  );
};

/** Slowly rotating ceiling fan slicing subtle moving shadows through volumetric light */
export const CeilingFanShadows: React.FC<{
  cx: number;
  cy: number;
  tSec: number;
  revPerSec?: number;
  radius?: number;
}> = ({ cx, cy, tSec, revPerSec = 0.21, radius = 185 }) => {
  const angle = tSec * revPerSec * Math.PI * 2;
  const b1 = Math.cos(angle) * radius;
  const b2 = Math.cos(angle + Math.PI * 0.5) * radius;
  const sliceOp = 0.08 + Math.abs(Math.sin(angle * 2)) * 0.08;

  return (
    <g>
      {/* Downrod & hub */}
      <line x1={cx} y1={76} x2={cx} y2={cy} stroke="#1d2530" strokeWidth="5" />
      <ellipse cx={cx} cy={cy} rx={22} ry={8} fill="#0e141c" stroke="#364659" strokeWidth="1.2" />
      {/* Rotating horizontal blades */}
      <ellipse cx={cx + b1 * 0.5} cy={cy + 2} rx={Math.abs(b1) * 0.55 + 14} ry={5} fill="#0a0f15" stroke="#2c3a4b" strokeWidth="1" />
      <ellipse cx={cx - b1 * 0.5} cy={cy + 2} rx={Math.abs(b1) * 0.55 + 14} ry={5} fill="#0a0f15" stroke="#2c3a4b" strokeWidth="1" />
      <ellipse cx={cx + b2 * 0.45} cy={cy + 4} rx={Math.abs(b2) * 0.45 + 10} ry={4} fill="#101720" />
      {/* Moving dark shadow slice sweeping across room light cone */}
      <polygon
        points={`${cx - 18},${cy + 8} ${cx + 18},${cy + 8} ${cx + b1 * 2.6 + 140},895 ${cx + b1 * 2.6 - 140},895`}
        fill="#020305"
        opacity={sliceOp}
      />
    </g>
  );
};
