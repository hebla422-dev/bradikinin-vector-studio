import React from 'react';
import { clamp } from '../rigs/interpolation';

export interface FloorReflection {
  x: number;
  width: number;
  color: string;
  opacity: number;
}

interface PerspectiveFloorProps {
  idPrefix: string;
  floorY?: number;
  vanishX?: number;
  vanishY?: number;
  reflections?: readonly FloorReflection[];
  dampFootprints?: boolean;
  footprintReveal?: number; // 0..1 for Reveal Scene B/C damp oak track!
}

/**
 * 2.5D Perspective Oak Floor:
 * - Subtle converging wood-plank perspective seams (zero flat 1D floor line!)
 * - Soft baseboard lip + oak grain gradient
 * - Vertical specular reflections of doorways, windows, and lamps across dark oak planks
 */
export const PerspectiveFloor: React.FC<PerspectiveFloorProps> = ({
  idPrefix,
  floorY = 888,
  vanishX = 960,
  vanishY = 510,
  reflections = [],
  dampFootprints = false,
  footprintReveal = 0,
}) => {
  const floorGradId = `${idPrefix}-oak-grad`;
  const bottomY = 962;
  const plankCount = 18;

  const plankLines = [];
  for (let i = -plankCount; i <= plankCount; i++) {
    const topX = vanishX + i * 98;
    const t = (bottomY - vanishY) / Math.max(40, floorY - vanishY);
    const botX = vanishX + (topX - vanishX) * t;
    plankLines.push({ x1: topX, y1: floorY, x2: botX, y2: bottomY });
  }

  // Subtle horizontal board joins
  const hSeamYs = [floorY + 18, floorY + 40, floorY + 62];

  return (
    <g>
      <defs>
        <linearGradient id={floorGradId} x1="0" y1={floorY} x2="0" y2={bottomY} gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#141c26" />
          <stop offset="35%" stopColor="#0e141c" />
          <stop offset="100%" stopColor="#06090e" />
        </linearGradient>
      </defs>

      {/* Baseboard trim strip overlapping wall & floor >= 4px */}
      <rect x="-10" y={floorY - 22} width="1940" height="26" fill="#0d131b" />
      <line x1="-10" y1={floorY - 22} x2="1930" y2={floorY - 22} stroke="#283546" strokeWidth="1.5" opacity="0.6" />

      {/* Main 2.5D floor plane */}
      <rect x="-10" y={floorY - 2} width="1940" height={bottomY - floorY + 8} fill={`url(#${floorGradId})`} />

      {/* Vertical specular reflections stretched down dark oak planks */}
      {reflections.map((ref, idx) => {
        const rid = `${idPrefix}-spec-${idx}`;
        return (
          <g key={idx}>
            <defs>
              <linearGradient id={rid} x1={ref.x} y1={floorY} x2={ref.x} y2={bottomY} gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor={ref.color} stopOpacity={clamp(ref.opacity, 0, 0.55)} />
                <stop offset="62%" stopColor={ref.color} stopOpacity={clamp(ref.opacity * 0.35, 0, 0.3)} />
                <stop offset="100%" stopColor={ref.color} stopOpacity="0" />
              </linearGradient>
            </defs>
            <polygon
              points={`${(ref.x - ref.width * 0.5).toFixed(1)},${floorY} ${(ref.x + ref.width * 0.5).toFixed(1)},${floorY} ${(ref.x + ref.width * 0.72).toFixed(1)},${bottomY} ${(ref.x - ref.width * 0.72).toFixed(1)},${bottomY}`}
              fill={`url(#${rid})`}
            />
          </g>
        );
      })}

      {/* Converging wood-plank perspective seams */}
      <g stroke="#222e3d" strokeWidth="1.15" opacity="0.45">
        {plankLines.map((l, idx) => (
          <line key={idx} x1={l.x1.toFixed(1)} y1={l.y1} x2={l.x2.toFixed(1)} y2={l.y2} />
        ))}
      </g>
      <g stroke="#1b2532" strokeWidth="1" opacity="0.38">
        {hSeamYs.map((y, idx) => (
          <line key={idx} x1="-10" y1={y} x2="1930" y2={y} />
        ))}
      </g>

      {/* Subtle silver specular lip along floor-wall edge */}
      <line x1="-10" y1={floorY} x2="1930" y2={floorY} stroke="#36485e" strokeWidth="1.4" opacity="0.55" />

      {/* Optional faint damp condensation footprints (Reveal Scenes B & C) */}
      {dampFootprints && footprintReveal > 0.02 && (
        <g opacity={clamp(footprintReveal, 0, 1) * 0.65}>
          {[
            { x: 350, y: floorY + 22, r: -6 },
            { x: 432, y: floorY + 14, r: 4 },
            { x: 525, y: floorY + 26, r: -4 },
            { x: 635, y: floorY + 16, r: 3 },
            { x: 760, y: floorY + 24, r: -3 },
            { x: 910, y: floorY + 18, r: 2 },
            { x: 1060, y: floorY + 25, r: -4 },
            { x: 1185, y: floorY + 19, r: 5 },
          ].map((fp, i) => (
            <g key={i} transform={`translate(${fp.x}, ${fp.y}) rotate(${fp.r})`}>
              <ellipse cx="0" cy="0" rx="18" ry="5.5" fill="#04070b" stroke="#627b97" strokeWidth="1.0" opacity="0.72" />
              <ellipse cx="-16" cy="1" rx="7" ry="4" fill="#04070b" stroke="#627b97" strokeWidth="0.9" opacity="0.65" />
            </g>
          ))}
        </g>
      )}
    </g>
  );
};
