import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { buildStandingPose, clamp, KeyframePose, sampleRigPose } from '../rigs/interpolation';
import { ArticulatedRig } from '../rigs/ArticulatedRig';
import { getPendulumConeGeometry, VolumetricLamp } from '../atmosphere/VolumetricLamp';
import { DustMotes } from '../atmosphere/DustMotes';
import { FogLayers } from '../atmosphere/FogLayers';
import { BacklitBackdrop, CameraRig } from '../atmosphere/CameraRig';
import { SceneProps } from './Scene01_ColdOpen';

const FLOOR_Y = 895;

const BREATH_KF: KeyframePose[] = [
  { t: 0.0, pose: buildStandingPose({ cx: 1215, floorY: FLOOR_Y, facing: 1, scale: 1.0, leanX: 18, headTiltX: 20, fArmAngle: 0.25 }) },
  { t: 0.14, pose: buildStandingPose({ cx: 1185, floorY: FLOOR_Y, facing: 1, scale: 1.0, leanX: 2, headTiltX: 10, stride: -0.25 }) },
  { t: 0.30, pose: buildStandingPose({ cx: 1020, floorY: FLOOR_Y, facing: 1, scale: 1.0, stride: -0.4, fArmAngle: -0.1, bArmAngle: 0.12 }) },
  { t: 0.44, pose: buildStandingPose({ cx: 910, floorY: FLOOR_Y, facing: 1, scale: 1.0, stride: 0.05, headTiltX: 14, headDropY: 4 }) },
  { t: 0.62, pose: buildStandingPose({ cx: 905, floorY: FLOOR_Y, facing: 1, scale: 1.0, stride: 0.04, headTiltX: 18, headDropY: 12, fArmAngle: 0.12 }) },
  { t: 0.78, pose: buildStandingPose({ cx: 905, floorY: FLOOR_Y, facing: 1, scale: 1.0, stride: 0.04, headTiltX: 20, headDropY: 14, fArmAngle: 0.08 }) },
  { t: 1.0, pose: buildStandingPose({ cx: 905, floorY: FLOOR_Y, facing: 1, scale: 1.0, stride: 0.04, headTiltX: 20, headDropY: 14, fArmAngle: 0.08 }) },
];

export const Scene04_Rule2Breathing: React.FC<SceneProps> = ({ durationFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tSec = frame / fps;
  const durationSec = durationFrames / fps;
  const progress = clamp(frame / Math.max(1, durationFrames - 1), 0, 1);

  const humanHolding = progress > 0.64;
  const corridorStopped = progress > 0.73;

  const humanPose = sampleRigPose(BREATH_KF, progress, durationSec, { tSec, breathScale: humanHolding ? 0.0 : 1.15 });
  const { cone } = getPendulumConeGeometry(905, 76, 155, FLOOR_Y, tSec, 1.4, 385);
  const breathCycle = Math.sin(tSec * 2.1);
  const airWaveAlpha = corridorStopped ? 0.02 : 0.18 + Math.max(0, breathCycle) * 0.24;
  const airReach = corridorStopped ? 24 : 110 + (breathCycle * 0.5 + 0.5) * 145;

  return (
    <g>
      <BacklitBackdrop idPrefix="s04" mode="night" crimsonWash={corridorStopped ? 0.08 : 0.02} lightOriginX={905} lightOriginY={340} />
      <CameraRig progress={progress} tSec={tSec} startScale={1.0} endScale={1.055} originX={1080} originY={640}>
        <g>
          <rect x="0" y="76" width="1440" height="819" fill="#090c10" opacity="0.52" />
          <rect x="1420" y="210" width="32" height="685" fill="#171f2a" />
          <rect x="1452" y="210" width="380" height="685" fill="#0e131a" stroke="#222d3a" strokeWidth="2" />
          <rect x="1485" y="255" width="210" height="230" fill="#0a0e13" stroke="#1a232e" strokeWidth="1.5" />
          <rect x="1485" y="520" width="210" height="295" fill="#0a0e13" stroke="#1a232e" strokeWidth="1.5" />
          <circle cx="1476" cy="590" r="10" fill="#3a4552" />
          <rect x="1420" y="886" width="320" height="9" fill="#dbe6f2" opacity={corridorStopped ? 0.25 : 0.55} />
          <g opacity={airWaveAlpha}>
            <ellipse cx={1425 - airReach * 0.5} cy={886} rx={airReach * 0.55} ry={16} fill="#cbd5e1" />
            <path d={`M 1425 889 Q ${(1425 - airReach * 0.45).toFixed(1)} ${(874 - (corridorStopped ? 0 : breathCycle * 6)).toFixed(1)} ${(1425 - airReach).toFixed(1)} 888`} fill="none" stroke="#dbe6f2" strokeWidth="2.5" />
          </g>
          {!humanHolding && breathCycle > 0.15 && (
            <ellipse cx={humanPose.head.x + 42} cy={humanPose.head.y + 8} rx={22 + breathCycle * 26} ry={9 + breathCycle * 7} fill="#dbe4ee" opacity={breathCycle * 0.12} />
          )}
          <rect x="0" y={FLOOR_Y} width="1920" height="100" fill="#05070a" />
          <line x1="0" y1={FLOOR_Y} x2="1920" y2={FLOOR_Y} stroke="#1f2834" strokeWidth="2" />
        </g>
        <FogLayers idPrefix="s04" tSec={tSec} layer="background" opacity={0.78} />
        <VolumetricLamp idPrefix="s04-lamp" anchorX={905} anchorY={76} cordLength={155} floorY={FLOOR_Y} tSec={tSec} swayAmpDeg={1.4} halfSpreadPx={385} intensity={0.94} />
        <ArticulatedRig idPrefix="s04-hero" pose={humanPose} scale={1.0} variant="human" floorY={FLOOR_Y} />
        <DustMotes seed={404} tSec={tSec} lightCone={cone} driftBiasX={corridorStopped ? 0 : -8} />
        <FogLayers idPrefix="s04" tSec={tSec} layer="foreground" opacity={0.85} />
      </CameraRig>
    </g>
  );
};
