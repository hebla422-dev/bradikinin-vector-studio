import React from 'react';

interface FogLayersProps {
  idPrefix: string;
  tSec: number;
  layer: 'background' | 'foreground';
  opacity?: number;
  tint?: 'charcoal' | 'dawn' | 'crimson';
  /** Optional subtle shift for camera parallax */
  parallaxX?: number;
}

export const FogLayers: React.FC<FogLayersProps> = ({
  idPrefix,
  tSec,
  layer,
  opacity = 1,
  tint = 'charcoal',
  parallaxX = 0,
}) => {
  const gradId = `${idPrefix}-fog-${layer}`;
  const color =
    tint === 'dawn'
      ? '#b8cadb'
      : tint === 'crimson'
        ? '#7f2c2c'
        : '#73859a';

  if (layer === 'background') {
    const d1 = ((tSec * 14) % 900) - 450;
    const d2 = ((-tSec * 9) % 800) - 400;
    return (
      <g opacity={opacity} transform={`translate(${parallaxX.toFixed(1)}, 0)`}>
        <defs>
          <radialGradient id={gradId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={color} stopOpacity="0.16" />
            <stop offset="55%" stopColor={color} stopOpacity="0.06" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx={640 + d1 * 0.45} cy={700} rx={780} ry={210} fill={`url(#${gradId})`} />
        <ellipse cx={1420 + d2 * 0.38} cy={740} rx={720} ry={185} fill={`url(#${gradId})`} />
        <ellipse cx={960 + Math.sin(tSec * 0.18) * 160} cy={590} rx={860} ry={220} fill={`url(#${gradId})`} opacity={0.65} />
      </g>
    );
  }

  // Foreground low drifting floor mist
  const f1 = Math.sin(tSec * 0.22) * 150;
  const f2 = Math.cos(tSec * 0.16) * 180;
  return (
    <g opacity={opacity} transform={`translate(${(parallaxX * 1.45).toFixed(1)}, 0)`}>
      <defs>
        <linearGradient id={gradId} x1="0" y1="740" x2="0" y2="985" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={color} stopOpacity="0" />
          <stop offset="48%" stopColor={color} stopOpacity="0.14" />
          <stop offset="100%" stopColor="#040608" stopOpacity="0.55" />
        </linearGradient>
      </defs>
      <rect x="-120" y="750" width="2160" height="235" fill={`url(#${gradId})`} />
      <ellipse cx={520 + f1} cy={900} rx={640} ry={92} fill={color} opacity={0.07} />
      <ellipse cx={1380 + f2} cy={912} rx={680} ry={96} fill={color} opacity={0.065} />
    </g>
  );
};
