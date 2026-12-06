import React from 'react';
import { clamp } from '../rigs/interpolation';

interface FogLayersProps {
  idPrefix: string;
  tSec: number;
  layer: 'background' | 'foreground';
  intensity?: number;
  floorY?: number;
}

export const FogLayers: React.FC<FogLayersProps> = ({
  idPrefix,
  tSec,
  layer,
  intensity = 1,
  floorY = 888,
}) => {
  const isBg = layer === 'background';
  const gid = `${idPrefix}-fog-${layer}`;
  const drift1 = ((tSec * (isBg ? 11 : 19)) % 640) - 320;
  const drift2 = -((tSec * (isBg ? 7 : 14)) % 560) + 280;
  const baseOp = clamp((isBg ? 0.16 : 0.14) * intensity, 0, 0.35);

  return (
    <g opacity={baseOp}>
      <defs>
        <radialGradient id={gid} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#94afc9" stopOpacity="0.8" />
          <stop offset="55%" stopColor="#465c73" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#090d14" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx={640 + drift1} cy={isBg ? floorY - 140 : floorY - 18} rx={680} ry={isBg ? 150 : 78} fill={`url(#${gid})`} />
      <ellipse cx={1360 + drift2} cy={isBg ? floorY - 110 : floorY + 8} rx={720} ry={isBg ? 135 : 70} fill={`url(#${gid})`} />
    </g>
  );
};
