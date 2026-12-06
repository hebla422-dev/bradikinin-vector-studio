import React from 'react';
import { HOUSE_BIBLE, Vec2 } from '../HOUSE_BIBLE';
import { solveTwoBoneIK } from './ik';
import { clamp } from './interpolation';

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
  lampPos: Vec2;
  lampIntensity?: number;
  lampTemp?: 'cold' | 'warm';
  variant?: 'human' | 'anomaly';
  opacity?: number;
  /** Override floor shadow skew (e.g. shadow disobeying lamp angle in Rule 4!) */
  shadowSkewOverride?: number;
  /** Optional rare faint eye-glint on peak dramatic beat */
  eyeGlintOpacity?: number;
  /** Single-frame blink trigger */
  isBlinking?: boolean;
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
  const tipX = hand.x + ux * 15 * s;
  const tipY = hand.y + uy * 15 * s;
  const w1 = 4.4 * s;
  const w2 = 2.2 * s;
  return `M ${(hand.x + nx * w1).toFixed(1)} ${(hand.y + ny * w1).toFixed(1)}
          Q ${(hand.x + ux * 7.5 * s + nx * w1 * 0.9).toFixed(1)} ${(hand.y + uy * 7.5 * s + ny * w1 * 0.9).toFixed(1)}
            ${(tipX + nx * w2).toFixed(1)} ${(tipY + ny * w2).toFixed(1)}
          Q ${(tipX + ux * 2.8 * s).toFixed(1)} ${(tipY + uy * 2.8 * s).toFixed(1)}
            ${(tipX - nx * w2).toFixed(1)} ${(tipY - ny * w2).toFixed(1)}
          Q ${(hand.x + ux * 7.5 * s - nx * w1 * 0.9).toFixed(1)} ${(hand.y + uy * 7.5 * s - ny * w1 * 0.9).toFixed(1)}
            ${(hand.x - nx * w1).toFixed(1)} ${(hand.y - ny * w1).toFixed(1)} Z`;
}

export const OrganicRig: React.FC<OrganicRigProps> = ({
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
  lampTemp = 'cold',
  variant = 'human',
  opacity = 1,
  shadowSkewOverride,
  eyeGlintOpacity = 0,
  isBlinking = false,
}) => {
  const s = scale;
  const isAnom = variant === 'anomaly';

  const thighLen = HOUSE_BIBLE.RIG.thighLen * s;
  const shinLen = HOUSE_BIBLE.RIG.shinLen * s;
  const upperArmLen = HOUSE_BIBLE.RIG.upperArmLen * s;
  const forearmLen = HOUSE_BIBLE.RIG.forearmLen * s;

  const fLeg = solveTwoBoneIK(hip, fFoot, thighLen, shinLen, facing === 1 ? -1 : 1);
  const bLeg = solveTwoBoneIK(hip, bFoot, thighLen, shinLen, facing === 1 ? -1 : 1);
  const fArm = solveTwoBoneIK(shoulder, fHandTarget, upperArmLen, forearmLen, facing === 1 ? 1 : -1);
  const bArm = solveTwoBoneIK(shoulder, bHandTarget, upperArmLen, forearmLen, facing === 1 ? 1 : -1);

  const neckTop = { x: shoulder.x + 4 * facing * s, y: shoulder.y - 18 * s };
  const headCenter = { x: neckTop.x + 5 * facing * s, y: neckTop.y - 24 * s };

  const distToLamp = Math.hypot(shoulder.x - lampPos.x, shoulder.y - lampPos.y);
  const lightProx = clamp((1 - distToLamp / 1120) * lampIntensity, 0.25, 1.0);

  const footCenterX = (fFoot.x + bFoot.x) * 0.5;
  const naturalSkew = clamp((footCenterX - lampPos.x) * 0.52, -260, 260);
  const shadowSkew = shadowSkewOverride !== undefined ? shadowSkewOverride : naturalSkew;

  const frontGradId = `${idPrefix}-fg`;
  const backGradId = `${idPrefix}-bg`;
  const rimId = `${idPrefix}-rim`;
  const featherId = `${idPrefix}-anom`;

  const torsoHemPath = `
    M ${(shoulder.x - 19 * facing * s).toFixed(1)} ${(shoulder.y - 4 * s).toFixed(1)}
    Q ${(shoulder.x + 4 * facing * s).toFixed(1)} ${(shoulder.y - 11 * s).toFixed(1)} ${(shoulder.x + 20 * facing * s).toFixed(1)} ${(shoulder.y + 4 * s).toFixed(1)}
    Q ${(hip.x + 18 * facing * s).toFixed(1)} ${(hip.y - 26 * s).toFixed(1)} ${(hip.x + 23 * facing * s).toFixed(1)} ${(hip.y + 18 * s).toFixed(1)}
    Q ${hip.x.toFixed(1)} ${(hip.y + 25 * s).toFixed(1)} ${(hip.x - 24 * facing * s).toFixed(1)} ${(hip.y + 14 * s).toFixed(1)}
    Q ${(shoulder.x - 22 * facing * s).toFixed(1)} ${((shoulder.y + hip.y) * 0.5).toFixed(1)} ${(shoulder.x - 19 * facing * s).toFixed(1)} ${(shoulder.y - 4 * s).toFixed(1)}
    Z
  `;

  // Tight bounding box for fast deterministic CPU rendering
  const bx = Math.min(hip.x, fFoot.x, bFoot.x, fHandTarget.x, bHandTarget.x) - 85 * s;
  const by = headCenter.y - 75 * s;
  const maxX = Math.max(hip.x, fFoot.x, bFoot.x, fHandTarget.x, bHandTarget.x) + 85 * s;
  const bw = Math.max(240 * s, maxX - bx);
  const bh = Math.max(280 * s, floorY - by + 55 * s);

  const rimSide = lampPos.x >= shoulder.x ? 1 : -1;
  const highlightTop =
    lampTemp === 'warm'
      ? lightProx > 0.55
        ? '#faf6ef'
        : '#dfd4c4'
      : lightProx > 0.55
        ? '#e8f0f8'
        : '#cad8e8';
  const rimStrokeColor = lampTemp === 'warm' ? '#f6ead6' : '#ffffff';

  const fillFront = isAnom ? '#030406' : `url(#${frontGradId})`;
  const fillBack = isAnom ? '#040507' : `url(#${backGradId})`;

  return (
    <g opacity={opacity}>
      <defs>
        <linearGradient
          id={frontGradId}
          x1={shoulder.x + rimSide * 42}
          y1={headCenter.y - 24}
          x2={shoulder.x - rimSide * 54}
          y2={floorY}
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={highlightTop} />
          <stop offset="48%" stopColor={lampTemp === 'warm' ? '#c6c0b7' : '#aebfce'} />
          <stop offset="100%" stopColor="#65758a" />
        </linearGradient>
        <linearGradient id={backGradId} x1={shoulder.x} y1={headCenter.y} x2={shoulder.x} y2={floorY} gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8d9eb2" />
          <stop offset="100%" stopColor="#435061" />
        </linearGradient>
        {!isAnom && (
          <filter id={rimId} x={bx} y={by} width={bw} height={bh} filterUnits="userSpaceOnUse">
            <feGaussianBlur stdDeviation="11.5" />
          </filter>
        )}
        {isAnom && (
          <filter id={featherId} x={bx} y={by} width={bw} height={bh} filterUnits="userSpaceOnUse">
            <feGaussianBlur stdDeviation="3.0" />
          </filter>
        )}
      </defs>

      {/* Lamp-Projected Directional Floor Shadow (can disobey bulb angle on anomaly beats!) */}
      <g opacity={isAnom ? 0.80 : 0.56}>
        <ellipse cx={footCenterX} cy={floorY + 2} rx={38 * s} ry={8 * s} fill="#020305" />
        <polygon
          points={`${(footCenterX - 24 * s).toFixed(1)},${floorY + 2} ${(footCenterX + 24 * s).toFixed(1)},${floorY + 2} ${(footCenterX + shadowSkew + 44 * s).toFixed(1)},${floorY + 28} ${(footCenterX + shadowSkew - 44 * s).toFixed(1)},${floorY + 28}`}
          fill="#020305"
          opacity={0.68}
        />
      </g>

      {/* Soft top-lit rim bloom */}
      {!isAnom && (
        <g opacity={0.13 + lightProx * 0.16} filter={`url(#${rimId})`} fill={rimStrokeColor}>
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

        {/* 2. Sculpted Torso, Front Leg, Neck & Profiled Head */}
        <g fill={fillFront}>
          <path d={torsoHemPath} />
          <path d={taperedLimb(hip, fLeg.mid, 14 * s, 10 * s)} />
          <path d={taperedLimb(fLeg.mid, fLeg.end, 9.5 * s, 6.5 * s)} />
          <path d={`M ${(fLeg.end.x - 8 * facing * s).toFixed(1)} ${fLeg.end.y.toFixed(1)} Q ${(fLeg.end.x + 13 * facing * s).toFixed(1)} ${(fLeg.end.y - 7.5 * s).toFixed(1)} ${(fLeg.end.x + 24 * facing * s).toFixed(1)} ${fLeg.end.y.toFixed(1)} Z`} />
          <path d={taperedLimb(shoulder, neckTop, 8.5 * s, 6.8 * s)} />
          <g transform={`translate(${headCenter.x.toFixed(1)}, ${headCenter.y.toFixed(1)}) rotate(${(headTiltDeg * facing).toFixed(1)}) scale(${facing * s}, ${s})`}>
            <path d="M -17 -6 C -18 -23 0 -27 12 -22 C 20 -18 22 -8 20 1 C 21 6 18 11 16 14 C 13 20 5 23 -3 21 C -12 19 -17 10 -17 -6 Z" />
            {!isAnom && (
              <path
                d={
                  rimSide * facing > 0
                    ? 'M 2 -25 C 14 -23 22 -12 20 1 C 19 8 15 14 10 18'
                    : 'M 4 -25 C -11 -24 -18 -14 -17 -2 C -16 8 -12 16 -4 20'
                }
                fill="none"
                stroke={rimStrokeColor}
                strokeWidth="2.1"
                strokeLinecap="round"
                opacity={(0.45 + lightProx * 0.45).toFixed(2)}
              />
            )}
            {/* Rare faint eye-glint on peak beats only */}
            {eyeGlintOpacity > 0.02 && !isBlinking && (
              <ellipse
                cx="11.5"
                cy="-5.5"
                rx="2.2"
                ry="1.15"
                fill={isAnom ? '#dce7f5' : '#f8fafc'}
                opacity={clamp(eyeGlintOpacity, 0, 0.85)}
              />
            )}
          </g>
        </g>

        {/* Directional rim highlight along torso shoulder facing lamp */}
        {!isAnom && (
          <path
            d={
              rimSide > 0
                ? `M ${(shoulder.x + 2 * s).toFixed(1)} ${(shoulder.y - 9 * s).toFixed(1)} Q ${(shoulder.x + 20 * s).toFixed(1)} ${(shoulder.y + 4 * s).toFixed(1)} ${(hip.x + 19 * s).toFixed(1)} ${(hip.y + 8 * s).toFixed(1)}`
                : `M ${(shoulder.x - 2 * s).toFixed(1)} ${(shoulder.y - 9 * s).toFixed(1)} Q ${(shoulder.x - 20 * s).toFixed(1)} ${(shoulder.y + 4 * s).toFixed(1)} ${(hip.x - 20 * s).toFixed(1)} ${(hip.y + 8 * s).toFixed(1)}`
            }
            fill="none"
            stroke={rimStrokeColor}
            strokeWidth="2.0"
            strokeLinecap="round"
            opacity={(0.36 + lightProx * 0.44).toFixed(2)}
          />
        )}

        {/* 3. Dark #161b22 cutout stroke separating foreground arm from torso */}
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

export interface OldDogRigProps {
  idPrefix: string;
  x: number;
  floorY: number;
  facing?: 1 | -1;
  scale?: number;
  tSec: number;
  /** 0 = head gently up / alert, 1 = chin pressed completely flat to oak planks */
  chinDownAmount?: number;
  /** True for peaceful curled sleep (Scene 11-12 False Relief) */
  curledSleep?: boolean;
  /** Rare faint eye-glint fixed on kitchen chair */
  eyeGlint?: number;
  /** Tail wag / spring sway amplitude (0 = frozen tense stillness) */
  tailSway?: number;
  lampTemp?: 'cold' | 'warm';
}

/**
 * Procedural Old Lab/Hound Pet Anchor Rig — sculpted organic silhouette with
 * breathing ribcage, chin-to-floor alert animation, damped-spring tail & rim light.
 */
export const OldDogRig: React.FC<OldDogRigProps> = ({
  idPrefix,
  x,
  floorY,
  facing = 1,
  scale = 1,
  tSec,
  chinDownAmount = 1,
  curledSleep = false,
  eyeGlint = 0.35,
  tailSway = 0.0,
  lampTemp = 'cold',
}) => {
  const s = scale;
  const breath = Math.sin(tSec * 1.45) * 2.1;
  const chinDrop = clamp(chinDownAmount, 0, 1);
  const headY = curledSleep ? -14 : -44 + chinDrop * 30;
  const headTilt = curledSleep ? 14 : -8 + chinDrop * 15;
  const tailTipY = -12 + Math.sin(tSec * 2.2) * (2.5 + tailSway * 10);
  const rimC = lampTemp === 'warm' ? '#ecdcc4' : '#cbd9e8';
  const gradId = `${idPrefix}-dog-grad`;

  return (
    <g transform={`translate(${x.toFixed(1)}, ${floorY.toFixed(1)}) scale(${facing * s}, ${s})`}>
      <defs>
        <linearGradient id={gradId} x1="0" y1="-80" x2="0" y2="8" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#9aaec3" />
          <stop offset="55%" stopColor="#5c6d82" />
          <stop offset="100%" stopColor="#263140" />
        </linearGradient>
      </defs>

      {/* Soft floor contact shadow */}
      <ellipse cx="0" cy="3" rx="92" ry="11" fill="#020305" opacity="0.72" />

      {curledSleep ? (
        <g>
          {/* Curled peaceful resting silhouette */}
          <path
            d={`M -66 0 C -72 -40 -34 ${( -56 - breath).toFixed(1)} 10 ${(-50 - breath * 0.8).toFixed(1)}
                C 52 -44 74 -20 66 0 C 48 6 -48 6 -66 0 Z`}
            fill={`url(#${gradId})`}
          />
          {/* Tucked head resting peacefully over paws */}
          <path
            d="M 16 -24 C 32 -32 54 -26 62 -12 C 66 -4 58 2 44 2 C 26 2 10 -8 16 -24 Z"
            fill="#889bb0"
          />
          {/* Floppy ear */}
          <path d="M 28 -25 C 20 -18 22 -4 31 -2 C 38 -3 38 -18 28 -25 Z" fill="#3a4757" />
          <path
            d={`M -58 -16 C -48 -46 -12 ${(-54 - breath).toFixed(1)} 28 ${(-42 - breath * 0.6).toFixed(1)}`}
            fill="none"
            stroke={rimC}
            strokeWidth="1.8"
            opacity="0.58"
            strokeLinecap="round"
          />
        </g>
      ) : (
        <g>
          {/* Tail trailing low along planks */}
          <path
            d={`M -68 -14 Q -96 ${(-10 + tailTipY * 0.4).toFixed(1)} -118 ${tailTipY.toFixed(1)}`}
            fill="none"
            stroke="#4c5c70"
            strokeWidth="9"
            strokeLinecap="round"
          />
          {/* Haunch & breathing ribcage */}
          <path
            d={`M -72 0 C -78 -36 -54 -56 -22 ${(-54 - breath).toFixed(1)}
                C 8 ${(-56 - breath).toFixed(1)} 36 -46 48 -24
                C 54 -12 52 0 42 2 L -64 2 Z`}
            fill={`url(#${gradId})`}
          />
          {/* Front paws extended straight out flat on oak floor */}
          <path
            d="M 24 -10 L 82 -6 C 90 -5 92 2 84 3 L 22 3 Z"
            fill="#6c7e93"
          />
          <path
            d="M 18 -6 L 68 -3 C 75 -2 76 3 68 4 L 18 4 Z"
            fill="#475567"
          />
          {/* Neck & Sculpted Dog Head lowering chin onto planks */}
          <g transform={`translate(56, ${headY.toFixed(1)}) rotate(${headTilt.toFixed(1)})`}>
            {/* Snout & skull */}
            <path d="M -22 -14 C -16 -28 8 -28 20 -18 L 44 -10 C 50 -8 50 4 42 8 L 8 10 C -8 10 -22 2 -22 -14 Z" fill="#9fb2c7" />
            {/* Soft drooped lab ear */}
            <path d="M -8 -18 C -20 -12 -22 6 -11 12 C -2 12 2 -4 -4 -16 Z" fill="#3b4858" />
            {/* Rim along brow & muzzle */}
            <path
              d="M -14 -22 C 2 -26 14 -22 24 -16 L 44 -9"
              fill="none"
              stroke={rimC}
              strokeWidth="1.9"
              strokeLinecap="round"
              opacity="0.78"
            />
            {/* Faint focused eye-glint fixed on kitchen chair */}
            {eyeGlint > 0.02 && (
              <circle cx="13" cy="-9" r="2.1" fill="#edf4fc" opacity={clamp(eyeGlint, 0, 0.9)} />
            )}
          </g>
          {/* Back/spine directional rim stroke */}
          <path
            d={`M -66 -22 C -50 -52 -16 ${(-56 - breath).toFixed(1)} 34 ${(-44 - breath * 0.6).toFixed(1)}`}
            fill="none"
            stroke={rimC}
            strokeWidth="2.0"
            strokeLinecap="round"
            opacity="0.62"
          />
        </g>
      )}
    </g>
  );
};
