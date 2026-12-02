import React from 'react';
import { solveTwoBoneIK, Vec2 } from './ik';

export interface OrganicRigProps {
  idPrefix: string;
  hip: Vec2;
  shoulder: Vec2;
  headTiltDeg?: number;
  facing: 1 | -1;
  fFoot: Vec2;
  bFoot: Vec2;
  fHandTarget: Vec2;
  bHandTarget: Vec2;
  scale?: number;
  floorY: number;
  lampPos: Vec2; // Active light source for directional rim lighting & projected shadow!
  lampIntensity?: number;
  variant?: 'human' | 'anomaly';
  opacity?: number;
  /** Optional shadow angle override (e.g., anomaly disobeying lamp angle!) */
  shadowSkewOverride?: number;
}

function taperedLimb(a: Vec2, b: Vec2, r1: number, r2: number): string {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  return `M ${(a.x + nx * r1).toFixed(1)} ${(a.y + ny * r1).toFixed(1)}
          L ${(b.x + nx * r2).toFixed(1)} ${(b.y + ny * r2).toFixed(1)}
          A ${r2.toFixed(1)} ${r2.toFixed(1)} 0 0 1 ${(b.x - nx * r2).toFixed(1)} ${(b.y - ny * r2).toFixed(1)}
          L ${(a.x - nx * r1).toFixed(1)} ${(a.y - ny * r1).toFixed(1)}
          A ${r1.toFixed(1)} ${r1.toFixed(1)} 0 0 1 ${(a.x + nx * r1).toFixed(1)} ${(a.y + ny * r1).toFixed(1)} Z`;
}

function taperedHand(elbow: Vec2, hand: Vec2, s: number): string {
  const dx = hand.x - elbow.x;
  const dy = hand.y - elbow.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const tipX = hand.x + ux * 16 * s;
  const tipY = hand.y + uy * 16 * s;
  const w1 = 4.6 * s;
  const w2 = 2.4 * s;
  return `M ${(hand.x + nx * w1).toFixed(1)} ${(hand.y + ny * w1).toFixed(1)}
          Q ${(hand.x + ux * 8 * s + nx * w1 * 0.9).toFixed(1)} ${(hand.y + uy * 8 * s + ny * w1 * 0.9).toFixed(1)}
            ${(tipX + nx * w2).toFixed(1)} ${(tipY + ny * w2).toFixed(1)}
          Q ${(tipX + ux * 3 * s).toFixed(1)} ${(tipY + uy * 3 * s).toFixed(1)}
            ${(tipX - nx * w2).toFixed(1)} ${(tipY - ny * w2).toFixed(1)}
          Q ${(hand.x + ux * 8 * s - nx * w1 * 0.9).toFixed(1)} ${(hand.y + uy * 8 * s - ny * w1 * 0.9).toFixed(1)}
            ${(hand.x - nx * w1).toFixed(1)} ${(hand.y - ny * w1).toFixed(1)} Z`;
}

export const OrganicRigV6: React.FC<OrganicRigProps> = ({
  idPrefix,
  hip,
  shoulder,
  headTiltDeg = 0,
  facing,
  fFoot,
  bFoot,
  fHandTarget,
  bHandTarget,
  scale = 1,
  floorY,
  lampPos,
  lampIntensity = 1,
  variant = 'human',
  opacity = 1,
  shadowSkewOverride,
}) => {
  const s = scale;
  const isAnom = variant === 'anomaly';

  // Fixed analytical 2-bone IK lengths (zero rubbery stretching!)
  const thighLen = 88 * s;
  const shinLen = 86 * s;
  const upperArmLen = 60 * s;
  const forearmLen = 56 * s;

  // Knees bend forward (+facing), elbows bend backward (-facing)
  const fLeg = solveTwoBoneIK(hip, fFoot, thighLen, shinLen, (facing === 1 ? -1 : 1));
  const bLeg = solveTwoBoneIK(hip, bFoot, thighLen, shinLen, (facing === 1 ? -1 : 1));
  const fArm = solveTwoBoneIK(shoulder, fHandTarget, upperArmLen, forearmLen, (facing === 1 ? 1 : -1));
  const bArm = solveTwoBoneIK(shoulder, bHandTarget, upperArmLen, forearmLen, (facing === 1 ? 1 : -1));

  // Head with sculpted profile orientation
  const neckTop = { x: shoulder.x + 4 * facing * s, y: shoulder.y - 18 * s };
  const headCenter = { x: neckTop.x + 5 * facing * s, y: neckTop.y - 24 * s };

  // Dynamic light reaction: closer to lamp = brighter white rim; further = cooler deeper slate
  const distToLamp = Math.hypot(shoulder.x - lampPos.x, shoulder.y - lampPos.y);
  const lightProx = Math.max(0.28, Math.min(1.0, (1 - distToLamp / 1100) * lampIntensity));

  // Lamp-projected floor shadow pointing away from lampPos!
  const footCenterX = (fFoot.x + bFoot.x) * 0.5;
  const lampDx = footCenterX - lampPos.x;
  const naturalSkew = Math.max(-240, Math.min(240, lampDx * 0.48));
  const shadowSkew = shadowSkewOverride !== undefined ? shadowSkewOverride : naturalSkew;

  const frontGradId = `${idPrefix}-v6-fg`;
  const backGradId = `${idPrefix}-v6-bg`;
  const rimId = `${idPrefix}-v6-rim`;
  const featherId = `${idPrefix}-v6-anom`;

  // Sculpted torso + subtle hanging shirt/coat hem silhouette
  const torsoHemPath = `
    M ${(shoulder.x - 19 * facing * s).toFixed(1)} ${(shoulder.y - 4 * s).toFixed(1)}
    Q ${(shoulder.x + 4 * facing * s).toFixed(1)} ${(shoulder.y - 11 * s).toFixed(1)} ${(shoulder.x + 20 * facing * s).toFixed(1)} ${(shoulder.y + 4 * s).toFixed(1)}
    Q ${(hip.x + 18 * facing * s).toFixed(1)} ${(hip.y - 26 * s).toFixed(1)} ${(hip.x + 22 * facing * s).toFixed(1)} ${(hip.y + 18 * s).toFixed(1)}
    Q ${hip.x.toFixed(1)} ${(hip.y + 24 * s).toFixed(1)} ${(hip.x - 24 * facing * s).toFixed(1)} ${(hip.y + 14 * s).toFixed(1)}
    Q ${(shoulder.x - 22 * facing * s).toFixed(1)} ${((shoulder.y + hip.y) * 0.5).toFixed(1)} ${(shoulder.x - 19 * facing * s).toFixed(1)} ${(shoulder.y - 4 * s).toFixed(1)}
    Z
  `;

  // Tight filter bounding box for fast CPU rendering
  const bx = Math.min(hip.x, fFoot.x, bFoot.x, fHandTarget.x) - 90 * s;
  const by = headCenter.y - 80 * s;
  const bw = Math.max(280 * s, Math.abs(fFoot.x - bFoot.x) + 220 * s);
  const bh = floorY - by + 60 * s;

  const fillFront = isAnom ? '#030406' : `url(#${frontGradId})`;
  const fillBack = isAnom ? '#040507' : `url(#${backGradId})`;
  const rimSide = lampPos.x >= shoulder.x ? 1 : -1;

  return (
    <g opacity={opacity}>
      <defs>
        <linearGradient id={frontGradId} x1={shoulder.x + rimSide * 40} y1={headCenter.y - 25} x2={shoulder.x - rimSide * 50} y2={floorY} gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={lightProx > 0.6 ? '#faf6ef' : '#dce6f2'} />
          <stop offset="46%" stopColor={lightProx > 0.6 ? '#cfdbe7' : '#a8b7c9'} />
          <stop offset="100%" stopColor="#65758a" />
        </linearGradient>
        <linearGradient id={backGradId} x1={shoulder.x} y1={headCenter.y} x2={shoulder.x} y2={floorY} gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8d9eb2" />
          <stop offset="100%" stopColor="#435061" />
        </linearGradient>
        {!isAnom && (
          <filter id={rimId} x={bx} y={by} width={bw} height={bh} filterUnits="userSpaceOnUse">
            <feGaussianBlur stdDeviation="11" />
          </filter>
        )}
        {isAnom && (
          <filter id={featherId} x={bx} y={by} width={bw} height={bh} filterUnits="userSpaceOnUse">
            <feGaussianBlur stdDeviation="3.0" />
          </filter>
        )}
      </defs>

      {/* Dynamic Lamp-Projected Floor Shadow stretching away from active light source */}
      <g opacity={isAnom ? 0.78 : 0.52}>
        <ellipse cx={footCenterX} cy={floorY + 2} rx={36 * s} ry={7.5 * s} fill="#020305" />
        <polygon
          points={`${(footCenterX - 24 * s).toFixed(1)},${floorY + 2} ${(footCenterX + 24 * s).toFixed(1)},${floorY + 2} ${(footCenterX + shadowSkew + 42 * s).toFixed(1)},${floorY + 26} ${(footCenterX + shadowSkew - 42 * s).toFixed(1)},${floorY + 26}`}
          fill="#020305"
          opacity={0.62}
        />
      </g>

      {/* Soft top-lit rim bloom */}
      {!isAnom && (
        <g opacity={0.14 + lightProx * 0.16} filter={`url(#${rimId})`} fill="#eef3f8">
          <ellipse cx={headCenter.x + rimSide * 3} cy={headCenter.y - 2} rx={21 * s} ry={24 * s} />
          <path d={torsoHemPath} />
        </g>
      )}

      <g filter={isAnom ? `url(#${featherId})` : undefined}>
        {/* 1. Back Leg & Back Arm (muted depth gradient) */}
        <g fill={fillBack}>
          <path d={taperedLimb(hip, bLeg.mid, 13 * s, 9.5 * s)} />
          <path d={taperedLimb(bLeg.mid, bLeg.end, 9 * s, 6.2 * s)} />
          <path d={`M ${(bLeg.end.x - 8 * facing * s).toFixed(1)} ${bLeg.end.y.toFixed(1)} Q ${(bLeg.end.x + 12 * facing * s).toFixed(1)} ${(bLeg.end.y - 7 * s).toFixed(1)} ${(bLeg.end.x + 22 * facing * s).toFixed(1)} ${bLeg.end.y.toFixed(1)} Z`} />
          <path d={taperedLimb(shoulder, bArm.mid, 8.8 * s, 6.8 * s)} />
          <path d={taperedLimb(bArm.mid, bArm.end, 6.4 * s, 4.5 * s)} />
          <path d={taperedHand(bArm.mid, bArm.end, s)} />
        </g>

        {/* 2. Sculpted Torso/Hem, Front Leg, Neck & Profiled Head */}
        <g fill={fillFront}>
          <path d={torsoHemPath} />
          <path d={taperedLimb(hip, fLeg.mid, 14 * s, 10 * s)} />
          <path d={taperedLimb(fLeg.mid, fLeg.end, 9.5 * s, 6.5 * s)} />
          <path d={`M ${(fLeg.end.x - 8 * facing * s).toFixed(1)} ${fLeg.end.y.toFixed(1)} Q ${(fLeg.end.x + 13 * facing * s).toFixed(1)} ${(fLeg.end.y - 7.5 * s).toFixed(1)} ${(fLeg.end.x + 24 * facing * s).toFixed(1)} ${fLeg.end.y.toFixed(1)} Z`} />
          <path d={taperedLimb(shoulder, neckTop, 8.5 * s, 6.8 * s)} />
          {/* Sculpted head with subtle chin/jaw profile facing direction */}
          <g transform={`translate(${headCenter.x.toFixed(1)}, ${headCenter.y.toFixed(1)}) rotate(${(headTiltDeg * facing).toFixed(1)}) scale(${facing * s}, ${s})`}>
            <path d="M -17 -6 C -18 -23 0 -27 12 -22 C 20 -18 22 -8 20 1 C 21 6 18 11 16 14 C 13 20 5 23 -3 21 C -12 19 -17 10 -17 -6 Z" />
            {/* Razor-thin directional silver rim highlight facing light source */}
            {!isAnom && (
              <path
                d={rimSide * facing > 0
                  ? 'M 2 -25 C 14 -23 22 -12 20 1 C 19 8 15 14 10 18'
                  : 'M 4 -25 C -11 -24 -18 -14 -17 -2 C -16 8 -12 16 -4 20'}
                fill="none"
                stroke="#ffffff"
                strokeWidth="2.2"
                strokeLinecap="round"
                opacity={(0.45 + lightProx * 0.45).toFixed(2)}
              />
            )}
          </g>
        </g>

        {/* Directional silver rim highlight along torso shoulder edge facing lamp */}
        {!isAnom && (
          <path
            d={rimSide > 0
              ? `M ${(shoulder.x + 2 * s).toFixed(1)} ${(shoulder.y - 9 * s).toFixed(1)} Q ${(shoulder.x + 20 * s).toFixed(1)} ${(shoulder.y + 4 * s).toFixed(1)} ${(hip.x + 19 * s).toFixed(1)} ${(hip.y + 8 * s).toFixed(1)}`
              : `M ${(shoulder.x - 2 * s).toFixed(1)} ${(shoulder.y - 9 * s).toFixed(1)} Q ${(shoulder.x - 20 * s).toFixed(1)} ${(shoulder.y + 4 * s).toFixed(1)} ${(hip.x - 20 * s).toFixed(1)} ${(hip.y + 8 * s).toFixed(1)}`}
            fill="none"
            stroke="#f8fafc"
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity={(0.35 + lightProx * 0.45).toFixed(2)}
          />
        )}

        {/* 3. Dark cutout stroke (#161b22) separating foreground arm cleanly from torso */}
        {!isAnom && (
          <g fill="none" stroke="#161b22" strokeLinecap="round" strokeLinejoin="round">
            <line x1={shoulder.x} y1={shoulder.y} x2={fArm.mid.x} y2={fArm.mid.y} strokeWidth={22 * s} />
            <line x1={fArm.mid.x} y1={fArm.mid.y} x2={fArm.end.x} y2={fArm.end.y} strokeWidth={17.5 * s} />
          </g>
        )}

        {/* 4. Front Arm + Tapered Hand */}
        <g fill={fillFront}>
          <path d={taperedLimb(shoulder, fArm.mid, 9.2 * s, 7.2 * s)} />
          <path d={taperedLimb(fArm.mid, fArm.end, 6.8 * s, 4.8 * s)} />
          <path d={taperedHand(fArm.mid, fArm.end, s)} />
        </g>
      </g>
    </g>
  );
};
