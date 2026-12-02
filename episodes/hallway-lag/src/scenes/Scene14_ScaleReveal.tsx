import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { buildStandingPose, clamp, KeyframePose, lerp, sampleRigPose } from '../rigs/interpolation';
import { ArticulatedRig } from '../rigs/ArticulatedRig';
import { DustMotes } from '../atmosphere/DustMotes';
import { FogLayers } from '../atmosphere/FogLayers';
import { BacklitBackdrop, CameraRig } from '../atmosphere/CameraRig';
import { SceneProps } from './Scene01_ColdOpen';

const FLOOR_Y = 895;

// Hero steps to the wide front living-room window, parts the curtain, freezes staring across the street
const REVEAL_HERO_KF: KeyframePose[] = [
  { t: 0.0, pose: buildStandingPose({ cx: 290, floorY: FLOOR_Y, facing: 1, scale: 1.05, stride: 0.25, fArmAngle: 0.65, fForearmBend: 0.3 }) },
  { t: 0.16, pose: buildStandingPose({ cx: 340, floorY: FLOOR_Y, facing: 1, scale: 1.05, stride: 0.04, leanX: 10, fArmAngle: 1.15, fForearmBend: 0.22 }) },
  { t: 0.36, pose: buildStandingPose({ cx: 345, floorY: FLOOR_Y, facing: 1, scale: 1.05, stride: 0.04, leanX: 14, headTiltX: 18, fArmAngle: 1.12, fForearmBend: 0.2 }) },
  { t: 0.68, pose: buildStandingPose({ cx: 345, floorY: FLOOR_Y, facing: 1, scale: 1.05, stride: 0.04, leanX: 16, headTiltX: 20, headDropY: 2, fArmAngle: 0.92, fForearmBend: 0.28 }) },
  { t: 1.0, pose: buildStandingPose({ cx: 345, floorY: FLOOR_Y, facing: 1, scale: 1.05, stride: 0.04, leanX: 16, headTiltX: 20, headDropY: 2, fArmAngle: 0.92, fForearmBend: 0.28 }) },
];

export const Scene14_ScaleReveal: React.FC<SceneProps> = ({ durationFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tSec = frame / fps;
  const durationSec = durationFrames / fps;
  const progress = clamp(frame / Math.max(1, durationFrames - 1), 0, 1);

  const humanPose = sampleRigPose(REVEAL_HERO_KF, progress, durationSec, {
    tSec,
    breathScale: progress > 0.55 ? 0.3 : 0.9,
  });

  // Curtain parts cleanly on left between progress 0.05..0.22
  const curtainOpen = lerp(0, 1, clamp((progress - 0.04) / 0.18, 0, 1));
  const crimsonCreep = lerp(0.0, 0.14, clamp((progress - 0.50) / 0.45, 0, 1));

  // Seven identical-scale suburban houses lining the opposite side of the morning street
  const houses = [
    { x: 465, w: 168, h: 215, roofH: 58 },
    { x: 648, w: 164, h: 222, roofH: 62 },
    { x: 826, w: 170, h: 210, roofH: 56 },
    { x: 1012, w: 166, h: 226, roofH: 60 },
    { x: 1192, w: 168, h: 214, roofH: 58 },
    { x: 1374, w: 164, h: 220, roofH: 62 },
    { x: 1552, w: 168, h: 212, roofH: 56 },
  ];
  const streetBaseY = 735;

  return (
    <g>
      <BacklitBackdrop idPrefix="s14" mode="morning" crimsonWash={crimsonCreep} lightOriginX={1080} lightOriginY={320} />
      <CameraRig progress={progress} tSec={tSec} startScale={1.0} endScale={1.055} originX={1120} originY={540}>
        {/* Wide panoramic front living-room window overlooking the morning street */}
        <g>
          {/* Cold overcast morning daylight sky inside window frame */}
          <defs>
            <linearGradient id="s14-sky" x1="0" y1="160" x2="0" y2="755" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#63798f" />
              <stop offset="55%" stopColor="#3c4e60" />
              <stop offset="100%" stopColor="#1e2936" />
            </linearGradient>
            <radialGradient id="s14-lamp-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
              <stop offset="45%" stopColor="#f1f5f9" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#f1f5f9" stopOpacity="0" />
            </radialGradient>
          </defs>

          <rect x="425" y="160" width="1360" height="595" fill="url(#s14-sky)" />
          {/* Quiet misty street asphalt & sidewalk */}
          <rect x="425" y={streetBaseY} width="1360" height="20" fill="#18212b" />
          <line x1="425" y1={streetBaseY + 10} x2="1785" y2={streetBaseY + 10} stroke="#2a3848" strokeWidth="2" strokeDasharray="24 22" />

          {/* ALL SEVEN HOUSES across the street — porch lamps OFF, single bedside lamp burning in broad daylight behind EVERY curtain! */}
          {houses.map((h, i) => {
            const topY = streetBaseY - h.h;
            const winX = h.x + 22;
            const winY = topY + 62;
            const doorX = h.x + h.w - 58;
            const doorY = streetBaseY - 96;
            // Lamps subtly reveal one-by-one then burn steadily in broad daylight
            const revealAlpha = clamp((progress - 0.22 - i * 0.035) * 3.5, 0.35, 1);

            return (
              <g key={i}>
                {/* House body & gable roof */}
                <polygon
                  points={`${h.x - 8},${topY} ${h.x + h.w * 0.5},${topY - h.roofH} ${h.x + h.w + 8},${topY}`}
                  fill="#0b1017"
                />
                <rect x={h.x} y={topY} width={h.w} height={h.h} fill="#111822" stroke="#1e2936" strokeWidth="1.5" />

                {/* Living-room front window with parted sheer curtain & SINGLE STEADY BEDSIDE LAMP burning in daylight */}
                <rect x={winX} y={winY} width={68} height={64} fill="#0a0e14" stroke="#2c3a4a" strokeWidth="2" />
                <g opacity={revealAlpha}>
                  {/* Glowing daylight bedside lamp cone inside window */}
                  <ellipse cx={winX + 34} cy={winY + 34} rx={36} ry={34} fill="url(#s14-lamp-glow)" opacity={0.75} />
                  <polygon
                    points={`${winX + 26},${winY + 28} ${winX + 42},${winY + 28} ${winX + 54},${winY + 62} ${winX + 14},${winY + 62}`}
                    fill="#f8fafc"
                    opacity={0.62}
                  />
                  <polygon
                    points={`${winX + 27},${winY + 20} ${winX + 41},${winY + 20} ${winX + 45},${winY + 30} ${winX + 23},${winY + 30}`}
                    fill="#ffffff"
                  />
                </g>
                {/* Curtain edges framing window */}
                <rect x={winX} y={winY} width={11} height={64} fill="#161f2b" opacity="0.88" />
                <rect x={winX + 57} y={winY} width={11} height={64} fill="#161f2b" opacity="0.88" />

                {/* Front door with UNLIT porch lamp above it & dark glass showing NO upper chain */}
                <rect x={doorX} y={doorY} width={42} height={96} fill="#0a0e14" stroke="#24303e" strokeWidth="1.5" />
                <rect x={doorX + 9} y={doorY + 12} width={24} height={30} fill="#121a24" />
                {/* Unlit dark porch lamp globe */}
                <circle cx={doorX + 21} cy={doorY - 14} r="5" fill="#1b2430" stroke="#324052" strokeWidth="1" />
              </g>
            );
          })}

          {/* Foreground interior living-room wall framing the panoramic window */}
          <rect x="0" y="76" width="425" height="819" fill="#090c11" />
          <rect x="1785" y="76" width="135" height="819" fill="#090c11" />
          <rect x="425" y="76" width="1360" height="84" fill="#090c11" />
          <rect x="425" y="755" width="1360" height="140" fill="#0c1016" />
          <rect x="415" y="750" width="1380" height="14" fill="#1e2835" />

          {/* Window vertical mullions */}
          <line x1="878" y1="160" x2="878" y2="755" stroke="#151d27" strokeWidth="8" />
          <line x1="1332" y1="160" x2="1332" y2="755" stroke="#151d27" strokeWidth="8" />

          {/* Parted heavy curtain on left pulled smoothly aside by hero */}
          <path
            d={`M 425 160 L ${(740 - curtainOpen * 235).toFixed(1)} 160 Q ${(675 - curtainOpen * 220).toFixed(1)} 470 ${(760 - curtainOpen * 255).toFixed(1)} 755 L 425 755 Z`}
            fill="#121821"
            stroke="#24303f"
            strokeWidth="2"
          />
          <rect x="1715" y="160" width="70" height="595" fill="#121821" />

          <rect x="0" y={FLOOR_Y} width="1920" height="100" fill="#05070a" />
          <line x1="0" y1={FLOOR_Y} x2="1920" y2={FLOOR_Y} stroke="#1f2834" strokeWidth="2" />
        </g>

        <FogLayers idPrefix="s14" tSec={tSec} layer="background" opacity={0.48} tint="dawn" />
        <ArticulatedRig idPrefix="s14-hero" pose={humanPose} scale={1.05} variant="human" floorY={FLOOR_Y} />

        <DustMotes
          seed={1414}
          tSec={tSec}
          lightCone={{ originX: 960, originY: 160, bottomLeftX: 420, bottomRightX: 1780, floorY: FLOOR_Y }}
          driftBiasX={0}
          driftBiasY={4}
        />
        <FogLayers idPrefix="s14" tSec={tSec} layer="foreground" opacity={0.65} tint={crimsonCreep > 0.05 ? 'crimson' : 'dawn'} />
      </CameraRig>
    </g>
  );
};
