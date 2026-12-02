import React from 'react';
import { Point2D, RigPose } from './interpolation';

interface ArticulatedRigProps {
  idPrefix: string;
  pose: RigPose;
  scale?: number;
  variant?: 'human' | 'anomaly';
  opacity?: number;
  floorY?: number;
  rimBloom?: boolean;
  /** Optional shadow stretch X offset to visually depict shadow lag */
  shadowOffsetX?: number;
}

function limbPath(a: Point2D, b: Point2D, r1: number, r2: number): string {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const p1x = a.x + nx * r1;
  const p1y = a.y + ny * r1;
  const p2x = b.x + nx * r2;
  const p2y = b.y + ny * r2;
  const p3x = b.x - nx * r2;
  const p3y = b.y - ny * r2;
  const p4x = a.x - nx * r1;
  const p4y = a.y - ny * r1;
  return `M ${p1x.toFixed(1)} ${p1y.toFixed(1)} L ${p2x.toFixed(1)} ${p2y.toFixed(1)} A ${r2.toFixed(1)} ${r2.toFixed(1)} 0 0 1 ${p3x.toFixed(1)} ${p3y.toFixed(1)} L ${p4x.toFixed(1)} ${p4y.toFixed(1)} A ${r1.toFixed(1)} ${r1.toFixed(1)} 0 0 1 ${p1x.toFixed(1)} ${p1y.toFixed(1)} Z`;
}

function torsoPath(shoulder: Point2D, hip: Point2D, s: number, isAnomaly: boolean): string {
  const dx = hip.x - shoulder.x;
  const dy = hip.y - shoulder.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const sw = (isAnomaly ? 23 : 20) * s;
  const hw = (isAnomaly ? 13 : 15) * s;
  const midX = (shoulder.x + hip.x) * 0.5;
  const midY = (shoulder.y + hip.y) * 0.5;
  const mw = (isAnomaly ? 15 : 16.5) * s;

  const sL = { x: shoulder.x + nx * sw, y: shoulder.y + ny * sw };
  const sR = { x: shoulder.x - nx * sw, y: shoulder.y - ny * sw };
  const mL = { x: midX + nx * mw, y: midY + ny * mw };
  const mR = { x: midX - nx * mw, y: midY - ny * mw };
  const hL = { x: hip.x + nx * hw, y: hip.y + ny * hw };
  const hR = { x: hip.x - nx * hw, y: hip.y - ny * hw };

  return [
    `M ${sL.x.toFixed(1)} ${sL.y.toFixed(1)}`,
    `Q ${mL.x.toFixed(1)} ${mL.y.toFixed(1)} ${hL.x.toFixed(1)} ${hL.y.toFixed(1)}`,
    `L ${hR.x.toFixed(1)} ${hR.y.toFixed(1)}`,
    `Q ${mR.x.toFixed(1)} ${mR.y.toFixed(1)} ${sR.x.toFixed(1)} ${sR.y.toFixed(1)}`,
    'Z',
  ].join(' ');
}

export const ArticulatedRig: React.FC<ArticulatedRigProps> = ({
  idPrefix,
  pose,
  scale = 1,
  variant = 'human',
  opacity = 1,
  floorY,
  rimBloom = true,
  shadowOffsetX = 0,
}) => {
  const isAnomaly = variant === 'anomaly';
  const s = scale;

  const frontGradId = `${idPrefix}-front-grad`;
  const backGradId = `${idPrefix}-back-grad`;
  const bloomId = `${idPrefix}-rim-bloom`;
  const featherId = `${idPrefix}-anom-feather`;

  const allPts = [
    pose.head,
    pose.shoulder,
    pose.hip,
    pose.fKnee,
    pose.fFoot,
    pose.bKnee,
    pose.bFoot,
    pose.fElbow,
    pose.fHand,
    pose.bElbow,
    pose.bHand,
  ];
  const minX = Math.min(...allPts.map((p) => p.x)) - 70 * s;
  const maxX = Math.max(...allPts.map((p) => p.x)) + 70 * s;
  const minY = Math.min(...allPts.map((p) => p.y)) - 70 * s;
  const maxY = Math.max(...allPts.map((p) => p.y)) + 50 * s;

  const footCenterX = (pose.fFoot.x + pose.bFoot.x) * 0.5 + shadowOffsetX;
  const footSpread = Math.abs(pose.fFoot.x - pose.bFoot.x);
  const shadowY = floorY ?? Math.max(pose.fFoot.y, pose.bFoot.y);
  const shadowRx = Math.max(36 * s, footSpread * 0.65 + 28 * s);
  const shadowRy = 9 * s;

  const fillFront = isAnomaly ? '#030406' : `url(#${frontGradId})`;
  const fillBack = isAnomaly ? '#040507' : `url(#${backGradId})`;

  const headRx = (isAnomaly ? 17.5 : 19) * s;
  const headRy = (isAnomaly ? 23 : 22) * s;
  const neckTop = {
    x: pose.head.x + (pose.shoulder.x - pose.head.x) * 0.45,
    y: pose.head.y + 14 * s,
  };

  const renderFigureCore = () => (
    <>
      {/* 1. Back Leg & Back Arm (muted gradient for 2D depth) */}
      <g fill={fillBack}>
        <path d={limbPath(pose.hip, pose.bKnee, 12.5 * s, 9.5 * s)} />
        <path d={limbPath(pose.bKnee, pose.bFoot, 9 * s, 6.2 * s)} />
        <ellipse cx={pose.bFoot.x + 6 * s} cy={pose.bFoot.y - 2 * s} rx={12 * s} ry={4.5 * s} />
        <path d={limbPath(pose.shoulder, pose.bElbow, 8.8 * s, 6.8 * s)} />
        <path d={limbPath(pose.bElbow, pose.bHand, 6.5 * s, 4.8 * s)} />
        <circle cx={pose.bHand.x} cy={pose.bHand.y} r={5.4 * s} />
      </g>

      {/* 2. Torso, Front Leg, Neck & Head (top-lit white -> cool-gray) */}
      <g fill={fillFront}>
        <path d={torsoPath(pose.shoulder, pose.hip, s, isAnomaly)} />
        <path d={limbPath(pose.hip, pose.fKnee, 13.5 * s, 10 * s)} />
        <path d={limbPath(pose.fKnee, pose.fFoot, 9.5 * s, 6.5 * s)} />
        <ellipse cx={pose.fFoot.x + 7 * s} cy={pose.fFoot.y - 2 * s} rx={13 * s} ry={4.8 * s} />
        <path d={limbPath(pose.shoulder, neckTop, 8 * s, 6.5 * s)} />
        <ellipse cx={pose.head.x} cy={pose.head.y} rx={headRx} ry={headRy} />
      </g>

      {/* 3. Dark cutout stroke (#161b22) beneath frontArm so foreground arm separates cleanly from torso */}
      {!isAnomaly && (
        <g
          fill="none"
          stroke="#161b22"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <line
            x1={pose.shoulder.x}
            y1={pose.shoulder.y}
            x2={pose.fElbow.x}
            y2={pose.fElbow.y}
            strokeWidth={22 * s}
          />
          <line
            x1={pose.fElbow.x}
            y1={pose.fElbow.y}
            x2={pose.fHand.x}
            y2={pose.fHand.y}
            strokeWidth={17.5 * s}
          />
        </g>
      )}

      {/* 4. Front Arm */}
      <g fill={fillFront}>
        <path d={limbPath(pose.shoulder, pose.fElbow, 9.2 * s, 7.2 * s)} />
        <path d={limbPath(pose.fElbow, pose.fHand, 7 * s, 5.2 * s)} />
        <circle cx={pose.fHand.x} cy={pose.fHand.y} r={5.8 * s} />
      </g>
    </>
  );

  return (
    <g opacity={opacity}>
      <defs>
        <linearGradient
          id={frontGradId}
          x1={minX}
          y1={minY}
          x2={minX}
          y2={maxY}
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="48%" stopColor="#dbe4ee" />
          <stop offset="100%" stopColor="#8b9bb0" />
        </linearGradient>
        <linearGradient
          id={backGradId}
          x1={minX}
          y1={minY}
          x2={minX}
          y2={maxY}
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#a8b6c7" />
          <stop offset="100%" stopColor="#586575" />
        </linearGradient>
        {!isAnomaly && rimBloom && (
          <filter
            id={bloomId}
            x={minX}
            y={minY}
            width={maxX - minX}
            height={maxY - minY}
            filterUnits="userSpaceOnUse"
          >
            <feGaussianBlur stdDeviation="12" />
          </filter>
        )}
        {isAnomaly && (
          <filter
            id={featherId}
            x={minX}
            y={minY}
            width={maxX - minX}
            height={maxY - minY}
            filterUnits="userSpaceOnUse"
          >
            <feGaussianBlur stdDeviation="2.8" />
          </filter>
        )}
      </defs>

      {/* Ground contact shadow dynamically tracking foot centroid */}
      <ellipse
        cx={footCenterX}
        cy={shadowY + 2}
        rx={shadowRx}
        ry={shadowRy}
        fill="#020305"
        opacity={isAnomaly ? 0.85 : 0.65}
      />

      {/* Rim-light bloom behind top-lit white human figure */}
      {!isAnomaly && rimBloom && (
        <g opacity={0.22} filter={`url(#${bloomId})`} fill="#dbe4ee">
          <ellipse cx={pose.head.x} cy={pose.head.y - 2 * s} rx={headRx + 4 * s} ry={headRy + 3 * s} />
          <path d={torsoPath(pose.shoulder, pose.hip, s, false)} />
        </g>
      )}

      {/* Main articulated figure */}
      <g filter={isAnomaly ? `url(#${featherId})` : undefined}>
        {renderFigureCore()}
      </g>
    </g>
  );
};

interface DogRigProps {
  x: number;
  floorY: number;
  scale?: number;
  tSec: number;
  mode: 'sitting' | 'trotting' | 'drinking';
  tailWagPulse?: number; // 0..1 single slow wag amplitude
  facing?: 1 | -1;
}

export const HouseholdDogRig: React.FC<DogRigProps> = ({
  x,
  floorY,
  scale = 1,
  tSec,
  mode,
  tailWagPulse = 0,
  facing = 1,
}) => {
  const s = scale;
  const breath = Math.sin(tSec * 2.6) * 1.4 * s;
  const wagAngle =
    mode === 'sitting'
      ? Math.sin(tSec * 3.8) * 26 * tailWagPulse
      : mode === 'trotting'
        ? Math.sin(tSec * 9.0) * 18
        : Math.sin(tSec * 2.2) * 5;
  const trot = mode === 'trotting' ? Math.sin(tSec * 8.5) : 0;

  return (
    <g transform={`translate(${x.toFixed(1)}, ${floorY.toFixed(1)}) scale(${facing * s}, ${s})`}>
      <defs>
        <linearGradient id="dog-top-grad" x1="0" y1="-110" x2="0" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f1f5f9" />
          <stop offset="55%" stopColor="#b8c4d4" />
          <stop offset="100%" stopColor="#6c7b8e" />
        </linearGradient>
      </defs>

      {/* Contact shadow */}
      <ellipse cx="0" cy="2" rx={mode === 'sitting' ? 52 : 66} ry="8" fill="#020305" opacity="0.65" />

      {mode === 'sitting' ? (
        <g fill="url(#dog-top-grad)">
          {/* Tail with subtle wag */}
          <g transform={`translate(-36, -24) rotate(${(-22 + wagAngle).toFixed(1)})`}>
            <path d="M 0 0 Q -26 -8 -44 -22 Q -40 -29 -24 -17 Q -8 -8 0 -7 Z" fill="#8b9bb0" />
          </g>
          {/* Seated haunch & back leg */}
          <path d="M -38 -4 C -42 -42 -12 -64 8 -50 C 20 -36 10 -4 -8 -4 Z" fill="#7c8da1" />
          {/* Ribcage & chest */}
          <path
            d={`M -26 -14 C -24 ${(-72 - breath).toFixed(1)} 16 ${(-86 - breath).toFixed(1)} 32 ${(-64 - breath).toFixed(1)} C 36 -38 26 -10 14 -6 L -22 -6 Z`}
          />
          {/* Front straight legs */}
          <path d="M 16 -48 L 24 0 L 32 0 L 28 -48 Z" />
          <path d="M 8 -46 L 13 0 L 20 0 L 18 -46 Z" fill="#8b9bb0" />
          {/* Neck & Head gazing quietly forward-up at chest height */}
          <path d={`M 20 ${(-74 - breath).toFixed(1)} L 34 ${(-96 - breath).toFixed(1)} L 54 ${(-90 - breath).toFixed(1)} L 58 ${(-82 - breath).toFixed(1)} L 42 ${(-76 - breath).toFixed(1)} L 34 ${(-60 - breath).toFixed(1)} Z`} />
          {/* Flattened attentive ears */}
          <path d={`M 27 ${(-94 - breath).toFixed(1)} L 14 ${(-84 - breath).toFixed(1)} L 24 ${(-80 - breath).toFixed(1)} Z`} fill="#94a3b8" />
        </g>
      ) : mode === 'trotting' ? (
        <g fill="url(#dog-top-grad)">
          <g transform={`translate(-46, -54) rotate(${(-15 + wagAngle).toFixed(1)})`}>
            <path d="M 0 0 Q -24 -14 -38 -28 Q -32 -32 -18 -20 Q -6 -10 2 -6 Z" fill="#8b9bb0" />
          </g>
          {/* Back legs */}
          <path d={`M -34 -42 L ${(-44 - trot * 16).toFixed(1)} 0 L ${(-36 - trot * 16).toFixed(1)} 0 L -24 -42 Z`} fill="#7c8da1" />
          <path d={`M -26 -42 L ${(-24 + trot * 16).toFixed(1)} 0 L ${(-16 + trot * 16).toFixed(1)} 0 L -16 -42 Z`} />
          {/* Torso */}
          <path d={`M -48 ${(-58 - breath).toFixed(1)} Q 0 ${(-74 - breath).toFixed(1)} 40 ${(-62 - breath).toFixed(1)} L 36 -34 Q 0 -30 -44 -38 Z`} />
          {/* Front legs */}
          <path d={`M 20 -40 L ${(18 - trot * 16).toFixed(1)} 0 L ${(26 - trot * 16).toFixed(1)} 0 L 30 -40 Z`} fill="#7c8da1" />
          <path d={`M 28 -42 L ${(34 + trot * 16).toFixed(1)} 0 L ${(42 + trot * 16).toFixed(1)} 0 L 38 -42 Z`} />
          {/* Neck & Head */}
          <path d={`M 32 ${(-62 - breath).toFixed(1)} L 48 ${(-86 - breath).toFixed(1)} L 68 ${(-80 - breath).toFixed(1)} L 70 ${(-72 - breath).toFixed(1)} L 52 ${(-68 - breath).toFixed(1)} L 40 ${(-48 - breath).toFixed(1)} Z`} />
          <path d={`M 42 ${(-85 - breath).toFixed(1)} L 34 ${(-72 - breath).toFixed(1)} L 45 ${(-73 - breath).toFixed(1)} Z`} fill="#94a3b8" />
        </g>
      ) : (
        /* Drinking calmly from dish */
        <g fill="url(#dog-top-grad)">
          <g transform={`translate(-46, -50) rotate(${(-8 + wagAngle).toFixed(1)})`}>
            <path d="M 0 0 Q -24 -10 -36 -20 Q -32 -24 -18 -14 Z" fill="#8b9bb0" />
          </g>
          <path d="M -34 -42 L -40 0 L -32 0 L -24 -42 Z" fill="#7c8da1" />
          <path d="M -24 -42 L -24 0 L -16 0 L -16 -42 Z" />
          <path d={`M -46 ${(-58 - breath).toFixed(1)} Q 0 ${(-70 - breath).toFixed(1)} 36 ${(-56 - breath).toFixed(1)} L 34 -32 Q 0 -28 -42 -36 Z`} />
          <path d="M 22 -38 L 20 0 L 28 0 L 30 -38 Z" fill="#7c8da1" />
          <path d="M 28 -38 L 32 0 L 40 0 L 38 -38 Z" />
          {/* Lowered head toward bowl */}
          <path d={`M 32 -52 L 54 -22 L 66 -12 L 58 -5 L 44 -16 L 26 -36 Z`} />
          <path d="M 48 -26 L 38 -34 L 46 -18 Z" fill="#94a3b8" />
        </g>
      )}
    </g>
  );
};
