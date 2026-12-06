import React, { useMemo } from 'react';
import { clamp, mulberry32 } from '../rigs/interpolation';
import { LightConeGeometry } from './VolumetricLamp';

interface DustMotesProps {
  seed: number;
  tSec: number;
  cone: LightConeGeometry;
  color?: string;
  count?: number;
  brightness?: number;
  /** Audio-reactive timestamps that dislodge 3 extra ceiling dust motes into the beam */
  knockTimes?: readonly number[];
}

export const DustMotes: React.FC<DustMotesProps> = ({
  seed,
  tSec,
  cone,
  color = '#f5ede0',
  count = 72,
  brightness = 1,
  knockTimes = [],
}) => {
  const motes = useMemo(() => {
    const rng = mulberry32(seed);
    return Array.from({ length: count }, () => ({
      x0: rng() * 1920,
      y0: 84 + rng() * 800,
      r: 0.95 + rng() * 2.3,
      vx: (rng() - 0.5) * 10,
      vy: 3.2 + rng() * 9.5,
      amp: 5 + rng() * 14,
      freq: 0.35 + rng() * 0.85,
      ph: rng() * Math.PI * 2,
      a: 0.28 + rng() * 0.68,
    }));
  }, [seed, count]);

  return (
    <g>
      {motes.map((m, i) => {
        const x = (((m.x0 + m.vx * tSec + Math.sin(tSec * m.freq + m.ph) * m.amp) % 1920) + 1920) % 1920;
        const y = 84 + ((((m.y0 + m.vy * tSec) - 84) % 808) + 808) % 808;

        let inCore = 0;
        if (y >= cone.originY && y <= cone.floorY + 14) {
          const frac = clamp((y - cone.originY) / Math.max(1, cone.floorY - cone.originY), 0, 1);
          const lEdge = cone.originX - 22 + (cone.bottomLeftX - (cone.originX - 22)) * frac;
          const rEdge = cone.originX + 22 + (cone.bottomRightX - (cone.originX + 22)) * frac;
          const cx = (lEdge + rEdge) * 0.5;
          const hw = Math.max(18, (rEdge - lEdge) * 0.5);
          const dn = Math.abs(x - cx) / hw;
          // Spark brightly ONLY inside the narrow inner god-ray core!
          if (dn < 0.72) inCore = clamp(1 - dn / 0.72, 0, 1);
        }
        const tw = 0.74 + 0.26 * Math.sin(tSec * 2.9 + m.ph);
        const alpha = clamp((0.025 + inCore * 0.84 * brightness) * m.a * tw, 0.015, 0.92);
        return (
          <circle
            key={i}
            cx={x.toFixed(1)}
            cy={y.toFixed(1)}
            r={(m.r * (0.9 + inCore * 0.5)).toFixed(2)}
            fill={inCore > 0.32 ? color : '#728ca8'}
            opacity={alpha.toFixed(3)}
          />
        );
      })}

      {/* Audio-reactive dislodged ceiling dust falling gently through beam after knocks/scrapes */}
      {knockTimes.map((kt, ki) => {
        const dt = tSec - kt;
        if (dt < 0 || dt > 4.5) return null;
        const env = Math.sin(clamp(dt / 4.5, 0, 1) * Math.PI);
        return [0, 1, 2].map((p) => {
          const px = cone.originX + (p - 1) * 44 + Math.sin(dt * 1.9 + p * 2.1 + ki) * 16;
          const py = cone.originY + 16 + dt * (58 + p * 18);
          return (
            <circle
              key={`k-${ki}-${p}`}
              cx={px.toFixed(1)}
              cy={py.toFixed(1)}
              r={(2.2 + (p % 2) * 0.9).toFixed(1)}
              fill={color}
              opacity={(env * 0.78).toFixed(3)}
            />
          );
        });
      })}
    </g>
  );
};
