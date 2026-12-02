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

const HUMAN_KF: KeyframePose[] = [
  { t: 0.0, pose: buildStandingPose({ cx: 430, floorY: FLOOR_Y, facing: 1, scale: 0.96, stride: -0.45, fArmAngle: -0.15, bArmAngle: 0.22 }) },
  { t: 0.16, pose: buildStandingPose({ cx: 525, floorY: FLOOR_Y, facing: 1, scale: 0.96, stride: 0.45, fArmAngle: 0.2, bArmAngle: -0.15 }) },
  { t: 0.34, pose: buildStandingPose({ cx: 635, floorY: FLOOR_Y, facing: 1, scale: 0.96, stride: -0.4, fArmAngle: -0.12, bArmAngle: 0.18 }) },
  { t: 0.50, pose: buildStandingPose({ cx: 740, floorY: FLOOR_Y, facing: 1, scale: 0.96, stride: 0.35, fArmAngle: 0.14, bArmAngle: -0.1 }) },
  { t: 0.66, pose: buildStandingPose({ cx: 790, floorY: FLOOR_Y, facing: 1, scale: 0.96, stride: 0.05, headTiltX: 14, headDropY: 8, fArmAngle: 0.08, bArmAngle: -0.06 }) },
  { t: 0.84, pose: buildStandingPose({ cx: 792, floorY: FLOOR_Y, facing: 1, scale: 0.96, stride: 0.05, headTiltX: 16, headDropY: -2, fArmAngle: 0.06, bArmAngle: -0.08 }) },
  { t: 1.0, pose: buildStandingPose({ cx: 792, floorY: FLOOR_Y, facing: 1, scale: 0.96, stride: 0.05, headTiltX: 16, headDropY: -2, fArmAngle: 0.06, bArmAngle: -0.08 }) },
];

const ANOMALY_KF: KeyframePose[] = [
  { t: 0.0, pose: buildStandingPose({ cx: 1525, floorY: FLOOR_Y, facing: -1, scale: 0.92, leanX: -4 }) },
  { t: 0.45, pose: buildStandingPose({ cx: 1520, floorY: FLOOR_Y, facing: -1, scale: 0.92, leanX: -2 }) },
  { t: 0.72, pose: buildStandingPose({ cx: 1492, floorY: FLOOR_Y, facing: -1, scale: 0.92, leanX: 6, headTiltX: 12 }) },
  { t: 1.0, pose: buildStandingPose({ cx: 1484, floorY: FLOOR_Y, facing: -1, scale: 0.92, leanX: 8, headTiltX: 14 }) },
];

export const Scene02_Baseline: React.FC<SceneProps> = ({ durationFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tSec = frame / fps;
  const durationSec = durationFrames / fps;
  const progress = clamp(frame / Math.max(1, durationFrames - 1), 0, 1);

  const humanPose = sampleRigPose(HUMAN_KF, progress, durationSec, { tSec, breathScale: 1 });
  const anomalyPose = sampleRigPose(ANOMALY_KF, progress, durationSec, { tSec, isAnomaly: true, breathScale: 0.85 });
  const { cone } = getPendulumConeGeometry(960, 76, 150, FLOOR_Y, tSec, 1.8, 430);
  const boardDip = progress > 0.2 && progress < 0.6 ? Math.sin(clamp((progress - 0.2) / 0.4, 0, 1) * Math.PI) * 5 : 0;

  return (
    <g>
      <BacklitBackdrop idPrefix="s02" mode="night" lightOriginX={960} lightOriginY={320} />
      <CameraRig progress={progress} tSec={tSec} startScale={1.0} endScale={1.055} panXStart={15} panXEnd={-18}>
        <g>
          {[180, 490, 820, 1140, 1445, 1740].map((px, i) => (
            <g key={i}>
              <rect x={px} y="76" width={i === 2 || i === 3 ? 28 : 22} height="819" fill="#0b0f14" />
              <line x1={px + 22} y1="76" x2={px + 22} y2="895" stroke="#1a222c" strokeWidth="1" opacity="0.55" />
            </g>
          ))}
          <rect x="235" y="340" width="210" height="555" fill="#0d1219" stroke="#1d2633" strokeWidth="2" />
          <rect x="255" y="368" width="170" height="210" fill="#0a0e13" stroke="#171f2a" strokeWidth="1" />
          <rect x="255" y="605" width="170" height="240" fill="#0a0e13" stroke="#171f2a" strokeWidth="1" />
          <circle cx="420" cy="615" r="7" fill="#323e4d" />
          <line x1="235" y1="893" x2={445 + Math.sin(tSec * 1.4) * 35} y2="893" stroke="#9fb2c7" strokeWidth="2.5" opacity={0.22 + 0.08 * Math.sin(tSec * 1.9)} />
          <rect x="1468" y="290" width="235" height="605" fill="#030406" />
          <rect x="1462" y="284" width="247" height="10" fill="#161c24" />
          <rect x="1195" y="795" width="108" height="62" fill="#070a0e" stroke="#222c38" strokeWidth="1.5" />
          {[0, 1, 2, 3, 4].map((sl) => (
            <line key={sl} x1="1203" y1={806 + sl * 10} x2="1295" y2={806 + sl * 10} stroke="#1d2632" strokeWidth="2" />
          ))}
          <rect x="0" y="866" width="1920" height="29" fill="#10151d" />
          <rect x="0" y={FLOOR_Y} width="1920" height="100" fill="#05070a" />
          <line x1="0" y1={FLOOR_Y} x2="1920" y2={FLOOR_Y} stroke="#1f2834" strokeWidth="2" />
          <path d={`M 680 ${FLOOR_Y} Q 815 ${(FLOOR_Y + boardDip).toFixed(1)} 950 ${FLOOR_Y} L 950 ${FLOOR_Y + 14} L 680 ${FLOOR_Y + 14} Z`} fill="#141b24" stroke="#2a3544" strokeWidth="1" />
        </g>
        <FogLayers idPrefix="s02" tSec={tSec} layer="background" opacity={0.8} />
        <VolumetricLamp idPrefix="s02-lamp" anchorX={960} anchorY={76} cordLength={150} floorY={FLOOR_Y} tSec={tSec} swayAmpDeg={1.8} halfSpreadPx={430} intensity={1.0} />
        <ArticulatedRig idPrefix="s02-anom" pose={anomalyPose} scale={0.92} variant="anomaly" opacity={clamp((progress - 0.32) * 1.4, 0.15, 0.88)} floorY={FLOOR_Y} />
        <rect x="1420" y="284" width="54" height="611" fill="#0c1016" />
        <ArticulatedRig idPrefix="s02-hero" pose={humanPose} scale={0.96} variant="human" floorY={FLOOR_Y} />
        <DustMotes seed={202} tSec={tSec} lightCone={cone} driftBiasX={-5} />
        <FogLayers idPrefix="s02" tSec={tSec} layer="foreground" opacity={0.85} />
      </CameraRig>
    </g>
  );
};
