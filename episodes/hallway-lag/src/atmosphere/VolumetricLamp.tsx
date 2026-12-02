import React from 'react';
import { clamp } from '../rigs/interpolation';

export interface ElectricalDipWindow {
  startSec: number;
  endSec: number;
  minOpacity: number; // 0.55 - 0.68
}

/**
 * Deterministic electrical dip curve (drops to 0.55..0.68 opacity on peak tension or narrator slip).
 */
export function computeLampOpacity(
  tSec: number,
  dips: readonly ElectricalDipWindow[] = [],
  baseOpacity = 1
): number {
  let mult = baseOpacity;
  for (const d of dips) {
    if (tSec >= d.startSec && tSec <= d.endSec) {
      const span = Math.max(0.01, d.endSec - d.startSec);
      const u = (tSec - d.startSec) / span;
      // Sharp drop-in, uneasy trembling hold, smooth recovery
      const env =
        u < 0.08
          ? u / 0.08
          : u > 0.86
            ? (1 - u) / 0.14
            : 1;
      const tremor =
        (Math.sin(tSec * 47.0) * 0.035 + Math.sin(tSec * 29.0) * 0.025) * env;
      const target = 1 - (1 - d.minOpacity) * env + tremor;
      mult = Math.min(mult, clamp(target, d.minOpacity - 0.04, 1));
    }
  }
  return clamp(mult, 0.05, 1.25);
}

export interface LightConeGeometry {
  originX: number;
  originY: number;
  bottomLeftX: number;
  bottomRightX: number;
  floorY: number;
}

/**
 * Computes pendulum lamp cone geometry so DustMotes can brighten dynamically inside the cone.
 */
export function getPendulumConeGeometry(
  anchorX: number,
  anchorY: number,
  cordLength: number,
  floorY: number,
  tSec: number,
  swayAmpDeg = 1.8,
  halfSpreadPx = 390
): { angleDeg: number; bulbX: number; bulbY: number; cone: LightConeGeometry } {
  const angleDeg = Math.sin(tSec * 0.85) * swayAmpDeg;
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
  intensity?: number; // 0..1.3
  dips?: readonly ElectricalDipWindow[];
  tint?: 'cold' | 'crimson' | 'warm-pale';
}

export const VolumetricLamp: React.FC<VolumetricLampProps> = ({
  idPrefix,
  anchorX,
  anchorY = 76,
  cordLength = 155,
  floorY = 895,
  tSec,
  swayAmpDeg = 1.8,
  halfSpreadPx = 410,
  intensity = 1,
  dips = [],
  tint = 'cold',
}) => {
  const { bulbX, bulbY, cone } = getPendulumConeGeometry(
    anchorX,
    anchorY,
    cordLength,
    floorY,
    tSec,
    swayAmpDeg,
    halfSpreadPx
  );

  const dipMult = computeLampOpacity(tSec, dips, 1);
  const op = clamp(intensity * dipMult, 0, 1.3);

  const outerGradId = `${idPrefix}-outer-cone`;
  const innerGradId = `${idPrefix}-inner-cone`;
  const poolGradId = `${idPrefix}-floor-pool`;
  const haloGradId = `${idPrefix}-bulb-halo`;

  const floorCenterX = (cone.bottomLeftX + cone.bottomRightX) * 0.5;
  const innerHalf = halfSpreadPx * 0.44;
  const coneColor =
    tint === 'crimson'
      ? '#f8c8c8'
      : tint === 'warm-pale'
        ? '#edf2f7'
        : '#dbe6f2';

  return (
    <g opacity={op}>
      <defs>
        <linearGradient
          id={outerGradId}
          x1={bulbX}
          y1={bulbY}
          x2={floorCenterX}
          y2={floorY}
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={coneColor} stopOpacity="0.26" />
          <stop offset="55%" stopColor={coneColor} stopOpacity="0.095" />
          <stop offset="100%" stopColor={coneColor} stopOpacity="0.015" />
        </linearGradient>
        <linearGradient
          id={innerGradId}
          x1={bulbX}
          y1={bulbY}
          x2={floorCenterX}
          y2={floorY}
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.34" />
          <stop offset="45%" stopColor={coneColor} stopOpacity="0.14" />
          <stop offset="100%" stopColor={coneColor} stopOpacity="0.02" />
        </linearGradient>
        <radialGradient id={poolGradId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#e2eaf4" stopOpacity="0.34" />
          <stop offset="55%" stopColor="#94a3b8" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#090c10" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={haloGradId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
          <stop offset="28%" stopColor="#dbe6f2" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#dbe6f2" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Outer volumetric cone */}
      <polygon
        points={`${bulbX - 24},${bulbY + 6} ${bulbX + 24},${bulbY + 6} ${cone.bottomRightX},${floorY + 18} ${cone.bottomLeftX},${floorY + 18}`}
        fill={`url(#${outerGradId})`}
      />

      {/* Narrow brighter inner god-ray core */}
      <polygon
        points={`${bulbX - 10},${bulbY + 8} ${bulbX + 10},${bulbY + 8} ${floorCenterX + innerHalf},${floorY + 10} ${floorCenterX - innerHalf},${floorY + 10}`}
        fill={`url(#${innerGradId})`}
      />

      {/* Synced floor reflection pool */}
      <ellipse
        cx={floorCenterX}
        cy={floorY + 6}
        rx={halfSpreadPx * 0.92}
        ry={34}
        fill={`url(#${poolGradId})`}
      />

      {/* Lamp fixture: cord, conical industrial shade, glowing filament bulb */}
      <line
        x1={anchorX}
        y1={anchorY}
        x2={bulbX}
        y2={bulbY - 14}
        stroke="#222a34"
        strokeWidth="3"
      />
      <circle cx={bulbX} cy={bulbY + 4} r={76} fill={`url(#${haloGradId})`} />
      <path
        d={`M ${bulbX - 8} ${bulbY - 16} L ${bulbX + 8} ${bulbY - 16} L ${bulbX + 34} ${bulbY + 6} L ${bulbX - 34} ${bulbY + 6} Z`}
        fill="#0d1117"
        stroke="#364150"
        strokeWidth="1.5"
      />
      <ellipse cx={bulbX} cy={bulbY + 8} rx={11} ry={6.5} fill="#ffffff" />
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

export const BedsideLamp: React.FC<BedsideLampProps> = ({
  idPrefix,
  x,
  y,
  floorY = 895,
  intensity = 1,
  tSec,
  dips = [],
}) => {
  const op = clamp(intensity * computeLampOpacity(tSec, dips, 1), 0, 1.4);
  const coneId = `${idPrefix}-bedside-cone`;
  const upId = `${idPrefix}-bedside-up`;
  const poolId = `${idPrefix}-bedside-pool`;
  const spread = 240 + intensity * 120;

  return (
    <g>
      <defs>
        <linearGradient id={coneId} x1={x} y1={y - 36} x2={x} y2={floorY} gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f1f5f9" stopOpacity={0.34 * Math.min(1.2, op)} />
          <stop offset="50%" stopColor="#cbd5e1" stopOpacity={0.13 * Math.min(1.2, op)} />
          <stop offset="100%" stopColor="#94a3b8" stopOpacity="0.01" />
        </linearGradient>
        <radialGradient id={upId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity={0.45 * Math.min(1.2, op)} />
          <stop offset="100%" stopColor="#cbd5e1" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={poolId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#dbe4ee" stopOpacity={0.28 * Math.min(1.2, op)} />
          <stop offset="100%" stopColor="#090c10" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Downward cone & ambient upper bloom */}
      <polygon
        points={`${x - 36},${y - 26} ${x + 36},${y - 26} ${x + spread},${floorY + 12} ${x - spread},${floorY + 12}`}
        fill={`url(#${coneId})`}
      />
      <ellipse cx={x} cy={y - 52} rx={125} ry={85} fill={`url(#${upId})`} />
      <ellipse cx={x} cy={floorY + 6} rx={spread * 0.85} ry={28} fill={`url(#${poolId})`} />

      {/* Lamp base & shade */}
      <rect x={x - 16} y={y + 42} width={32} height={8} rx={2} fill="#1b222c" />
      <rect x={x - 4} y={y - 16} width={8} height={60} fill="#141a22" />
      <polygon
        points={`${x - 24},${y - 62} ${x + 24},${y - 62} ${x + 38},${y - 18} ${x - 38},${y - 18}`}
        fill="#1e2733"
        stroke="#475569"
        strokeWidth="1.5"
      />
      <ellipse cx={x} cy={y - 18} rx={32} ry={5} fill="#f8fafc" opacity={clamp(op * 0.85, 0.1, 1)} />
    </g>
  );
};

interface DoorwayLightShaftProps {
  idPrefix: string;
  doorX: number;
  doorTopY: number;
  doorBottomY: number;
  gapWidth: number;
  direction?: 1 | -1; // 1 casts right, -1 casts left
  reachPx?: number;
  intensity?: number;
}

export const DoorwayLightShaft: React.FC<DoorwayLightShaftProps> = ({
  idPrefix,
  doorX,
  doorTopY,
  doorBottomY,
  gapWidth,
  direction = -1,
  reachPx = 560,
  intensity = 1,
}) => {
  const gradId = `${idPrefix}-door-shaft`;
  const farX = doorX + direction * reachPx;

  return (
    <g opacity={clamp(intensity, 0, 1.3)}>
      <defs>
        <linearGradient id={gradId} x1={doorX} y1={doorTopY} x2={farX} y2={doorBottomY} gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#e2ecf7" stopOpacity="0.30" />
          <stop offset="55%" stopColor="#b8c7d9" stopOpacity="0.10" />
          <stop offset="100%" stopColor="#090c10" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* Vertical slit glow */}
      <rect
        x={doorX}
        y={doorTopY}
        width={gapWidth}
        height={doorBottomY - doorTopY}
        fill="#dbe6f2"
        opacity={0.45}
      />
      {/* Angled volumetric shaft spilling across floor */}
      <polygon
        points={`${doorX},${doorTopY} ${doorX + gapWidth},${doorTopY} ${farX},${doorBottomY + 26} ${farX - direction * 180},${doorBottomY + 26}`}
        fill={`url(#${gradId})`}
      />
    </g>
  );
};

interface MorningWindowShaftProps {
  idPrefix: string;
  winX: number;
  winY: number;
  winW: number;
  winH: number;
  floorY?: number;
  slantX?: number;
  opacity?: number;
}

export const MorningWindowShaft: React.FC<MorningWindowShaftProps> = ({
  idPrefix,
  winX,
  winY,
  winW,
  winH,
  floorY = 895,
  slantX = 340,
  opacity = 0.72,
}) => {
  const gradId = `${idPrefix}-morning-shaft`;
  return (
    <g opacity={opacity}>
      <defs>
        <linearGradient id={gradId} x1={winX} y1={winY} x2={winX + slantX} y2={floorY} gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#e2edf8" stopOpacity="0.36" />
          <stop offset="65%" stopColor="#b9ccde" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#8ba0b5" stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon
        points={`${winX},${winY} ${winX + winW},${winY} ${winX + winW + slantX},${floorY + 12} ${winX + slantX - 40},${floorY + 12}`}
        fill={`url(#${gradId})`}
      />
      <polygon
        points={`${winX + 18},${winY + winH} ${winX + winW - 18},${winY + winH} ${winX + winW + slantX - 24},${floorY + 12} ${winX + slantX + 10},${floorY + 12}`}
        fill="#cbd9e8"
        opacity={0.07}
      />
    </g>
  );
};
