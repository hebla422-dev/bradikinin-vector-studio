import React, { useMemo } from 'react';
import { clamp, mulberry32 } from '../rigs/interpolation';
import { LightConeGeometry } from './VolumetricLamp';

interface MoteSpec {
  x0: number;
  y0: number;
  r: number;
  vx: number;
  vy: number;
  wobbleAmp: number;
  wobbleFreq: number;
  phase: number;
  baseAlpha: number;
}

interface DustMotesProps {
  seed: number;
  tSec: number;
  count?: number;
  lightCone?: LightConeGeometry;
  /** Optional lean vector (e.g. leaning toward doorway during tension vs 0 settling straight down) */
  driftBiasX?: number;
  driftBiasY?: number;
  lampBrightness?: number;
}

function pointInsideCone(x: number, y: number, cone: LightConeGeometry): number {
  if (y < cone.originY || y > cone.floorY + 20) return 0;
  const frac = clamp((y - cone.originY) / Math.max(1, cone.floorY - cone.originY), 0, 1);
  const leftEdge = cone.originX - 26 + (cone.bottomLeftX - (cone.originX - 26)) * frac;
  const rightEdge = cone.originX + 26 + (cone.bottomRightX - (cone.originX + 26)) * frac;
  if (x < leftEdge - 50 || x > rightEdge + 50) return 0;
  const center = (leftEdge + rightEdge) * 0.5;
  const halfW = Math.max(20, (rightEdge - leftEdge) * 0.5);
  const distNorm = Math.abs(x - center) / halfW;
  if (distNorm >= 1.15) return 0;
  return clamp(1 - distNorm * 0.85, 0, 1);
}

export const DustMotes: React.FC<DustMotesProps> = ({
  seed,
  tSec,
  count = 68,
  lightCone,
  driftBiasX = 0,
  driftBiasY = 4.5,
  lampBrightness = 1,
}) => {
  const motes = useMemo<MoteSpec[]>(() => {
    const rng = mulberry32(seed);
    const list: MoteSpec[] = [];
    for (let i = 0; i < count; i++) {
      list.push({
        x0: rng() * 1920,
        y0: 90 + rng() * 820,
        r: 1.1 + rng() * 2.4,
        vx: (rng() - 0.5) * 9,
        vy: 3 + rng() * 9,
        wobbleAmp: 6 + rng() * 16,
        wobbleFreq: 0.35 + rng() * 0.7,
        phase: rng() * Math.PI * 2,
        baseAlpha: 0.25 + rng() * 0.55,
      });
    }
    return list;
  }, [seed, count]);

  return (
    <g>
      {motes.map((m, idx) => {
        const rawX =
          m.x0 +
          (m.vx + driftBiasX) * tSec +
          Math.sin(tSec * m.wobbleFreq + m.phase) * m.wobbleAmp;
        const rawY = m.y0 + (m.vy + driftBiasY) * tSec;
        const x = ((rawX % 1920) + 1920) % 1920;
        const y = 86 + (((rawY - 86) % 825) + 825) % 825;

        const inCone = lightCone ? pointInsideCone(x, y, lightCone) : 0.25;
        const twinkle = 0.82 + 0.18 * Math.sin(tSec * 2.4 + m.phase);
        const alpha = clamp(
          (0.045 + inCone * 0.68 * lampBrightness) * m.baseAlpha * twinkle,
          0.02,
          0.85
        );
        const radius = m.r * (1 + inCone * 0.32);

        return (
          <circle
            key={idx}
            cx={x.toFixed(1)}
            cy={y.toFixed(1)}
            r={radius.toFixed(2)}
            fill={inCone > 0.35 ? '#eef5fc' : '#8ea0b5'}
            opacity={alpha.toFixed(3)}
          />
        );
      })}
    </g>
  );
};
