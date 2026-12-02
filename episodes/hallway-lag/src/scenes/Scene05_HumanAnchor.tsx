import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { buildStandingPose, clamp, KeyframePose, sampleRigPose } from '../rigs/interpolation';
import { ArticulatedRig, HouseholdDogRig } from '../rigs/ArticulatedRig';
import { getPendulumConeGeometry, VolumetricLamp } from '../atmosphere/VolumetricLamp';
import { DustMotes } from '../atmosphere/DustMotes';
import { FogLayers } from '../atmosphere/FogLayers';
import { BacklitBackdrop, CameraRig } from '../atmosphere/CameraRig';
import { SceneProps } from './Scene01_ColdOpen';

const FLOOR_Y = 895;

const WATCH_KF: KeyframePose[] = [
  { t: 0.0, pose: buildStandingPose({ cx: 585, floorY: FLOOR_Y, facing: 1, scale: 0.94, headTiltX: 16, headDropY: 10 }) },
  { t: 0.25, pose: buildStandingPose({ cx: 588, floorY: FLOOR_Y, facing: 1, scale: 0.94, leanX: 4, headTiltX: 18, headDropY: 12 }) },
  { t: 0.52, pose: buildStandingPose({ cx: 588, floorY: FLOOR_Y, facing: 1, scale: 0.94, leanX: 2, headTiltX: 14, headDropY: 8 }) },
  { t: 0.68, pose: buildStandingPose({ cx: 560, floorY: FLOOR_Y, facing: -1, scale: 0.94, leanX: 8, headTiltX: 14, fArmAngle: 0.35 }) },
  { t: 0.86, pose: buildStandingPose({ cx: 520, floorY: FLOOR_Y, facing: -1, scale: 0.94, leanX: 12, headTiltX: 16, fArmAngle: 0.48 }) },
  { t: 1.0, pose: buildStandingPose({ cx: 520, floorY: FLOOR_Y, facing: -1, scale: 0.94, leanX: 12, headTiltX: 16, fArmAngle: 0.48 }) },
];

export const Scene05_HumanAnchor: React.FC<SceneProps> = ({ durationFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tSec = frame / fps;
  const durationSec = durationFrames / fps;
  const progress = clamp(frame / Math.max(1, durationFrames - 1), 0, 1);

  const humanPose = sampleRigPose(WATCH_KF, progress, durationSec, { tSec, breathScale: 0.9 });
  const { cone } = getPendulumConeGeometry(1030, 76, 155, FLOOR_Y, tSec, 1.5, 420);
  const wagPulse = progress > 0.4 && progress < 0.62 ? Math.sin(((progress - 0.4) / 0.22) * Math.PI) : 0;

  return (
    <g>
      <BacklitBackdrop idPrefix="s05" mode="night" lightOriginX={1030} lightOriginY={340} />
      <CameraRig progress={progress} tSec={tSec} startScale={1.0} endScale={1.055}>
        <g>
          <rect x="0" y="76" width="1920" height="819" fill="#090c10" opacity="0.45" />
          <rect x="92" y="250" width="320" height="390" fill="#05080d" stroke="#222d3a" strokeWidth="6" />
          <path d="M 110 580 L 110 470 L 165 430 L 220 470 L 220 580 Z" fill="#0c1118" />
          <path d="M 245 580 L 245 462 L 305 422 L 365 462 L 365 580 Z" fill="#0c1118" />
          <circle cx="165" cy="526" r="4" fill="#1e2733" />
          <circle cx="305" cy="522" r="4" fill="#1e2733" />
          <line x1="252" y1="250" x2="252" y2="640" stroke="#1a222d" strokeWidth="5" />
          <line x1="92" y1="445" x2="412" y2="445" stroke="#1a222d" strokeWidth="5" />
          <rect x="1310" y="160" width="520" height="735" fill="#0f141b" />
          <line x1="1310" y1="160" x2="1310" y2="895" stroke="#1e2733" strokeWidth="2" />
          <rect x="1485" y="420" width="128" height="10" rx="2" fill="#1e2733" />
          {[1505, 1545, 1585].map((hx, idx) => (
            <circle key={idx} cx={hx} cy="425" r="3.5" fill="#3a4552" />
          ))}
          <rect x="740" y="889" width="760" height="8" rx="3" fill="#171f29" />
          <rect x="0" y={FLOOR_Y} width="1920" height="100" fill="#05070a" />
          <line x1="0" y1={FLOOR_Y} x2="1920" y2={FLOOR_Y} stroke="#1f2834" strokeWidth="2" />
        </g>
        <FogLayers idPrefix="s05" tSec={tSec} layer="background" opacity={0.78} />
        <VolumetricLamp idPrefix="s05-lamp" anchorX={1030} anchorY={76} cordLength={155} floorY={FLOOR_Y} tSec={tSec} swayAmpDeg={1.5} halfSpreadPx={420} intensity={0.95} />
        <HouseholdDogRig x={1060} floorY={FLOOR_Y} scale={1.38} tSec={tSec} mode="sitting" tailWagPulse={wagPulse} facing={1} />
        <ellipse cx={1435} cy={620 + Math.sin(tSec * 0.65) * 4} rx={54} ry={148} fill="#030406" opacity={0.28 + wagPulse * 0.16} />
        <ArticulatedRig idPrefix="s05-hero" pose={humanPose} scale={0.94} variant="human" floorY={FLOOR_Y} />
        <DustMotes seed={505} tSec={tSec} lightCone={cone} driftBiasX={3} />
        <FogLayers idPrefix="s05" tSec={tSec} layer="foreground" opacity={0.85} />
      </CameraRig>
    </g>
  );
};
