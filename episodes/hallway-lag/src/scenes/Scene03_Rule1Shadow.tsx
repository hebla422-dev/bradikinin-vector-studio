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

const WALK_KF: KeyframePose[] = [
  { t: 0.0, pose: buildStandingPose({ cx: 340, floorY: FLOOR_Y, facing: 1, scale: 0.98, stride: -0.5, fArmAngle: -0.2, bArmAngle: 0.22 }) },
  { t: 0.16, pose: buildStandingPose({ cx: 520, floorY: FLOOR_Y, facing: 1, scale: 0.98, stride: 0.5, fArmAngle: 0.22, bArmAngle: -0.2 }) },
  { t: 0.32, pose: buildStandingPose({ cx: 710, floorY: FLOOR_Y, facing: 1, scale: 0.98, stride: -0.48, fArmAngle: -0.18, bArmAngle: 0.2 }) },
  { t: 0.48, pose: buildStandingPose({ cx: 880, floorY: FLOOR_Y, facing: 1, scale: 0.98, stride: 0.08, headTiltX: 16, headDropY: 14, fArmAngle: 0.06, bArmAngle: -0.06 }) },
  { t: 0.62, pose: buildStandingPose({ cx: 1085, floorY: FLOOR_Y, facing: 1, scale: 0.98, stride: 0.45, fArmAngle: 0.2, bArmAngle: -0.15 }) },
  { t: 0.78, pose: buildStandingPose({ cx: 1290, floorY: FLOOR_Y, facing: 1, scale: 0.98, stride: 0.05, leanX: 10, fArmAngle: 0.85, fForearmBend: 0.35 }) },
  { t: 0.90, pose: buildStandingPose({ cx: 1305, floorY: FLOOR_Y, facing: 1, scale: 0.98, stride: 0.02, leanX: 8, fArmAngle: 0.92, fForearmBend: 0.22 }) },
  { t: 1.0, pose: buildStandingPose({ cx: 1305, floorY: FLOOR_Y, facing: 1, scale: 0.98, stride: 0.02, leanX: 4, fArmAngle: 0.32, fForearmBend: 0.18 }) },
];

export const Scene03_Rule1Shadow: React.FC<SceneProps> = ({ durationFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tSec = frame / fps;
  const durationSec = durationFrames / fps;
  const progress = clamp(frame / Math.max(1, durationFrames - 1), 0, 1);

  const humanPose = sampleRigPose(WALK_KF, progress, durationSec, { tSec, breathScale: 1 });
  const lagNorm = clamp((tSec - 0.42) / Math.max(1, durationSec), 0, 1);
  const laggedShadowPose = sampleRigPose(WALK_KF, lagNorm, durationSec, { tSec: Math.max(0, tSec - 0.42), isAnomaly: true, breathScale: 0.5 });

  const { cone } = getPendulumConeGeometry(880, 76, 150, FLOOR_Y, tSec, 1.8, 440);
  const boltEngaged = progress >= 0.84;

  return (
    <g>
      <BacklitBackdrop idPrefix="s03" mode="night" crimsonWash={progress > 0.4 && progress < 0.72 ? 0.06 : 0.02} lightOriginX={880} lightOriginY={320} />
      <CameraRig progress={progress} tSec={tSec} startScale={1.0} endScale={1.055}>
        <g>
          <rect x="0" y="76" width="1445" height="819" fill="#0a0e13" opacity="0.55" />
          {[220, 560, 1185].map((rx, i) => (
            <rect key={i} x={rx} y="76" width="18" height="819" fill="#070a0e" />
          ))}
          <rect x="0" y="864" width="1920" height="31" fill="#131922" />
          <line x1="0" y1="864" x2="1920" y2="864" stroke="#253040" strokeWidth="1.5" />
          <rect x="0" y={FLOOR_Y} width="1920" height="100" fill="#05070a" />
          <line x1="0" y1={FLOOR_Y} x2="1920" y2={FLOOR_Y} stroke="#2a3545" strokeWidth="2.2" />
          <rect x="1445" y="235" width="38" height="660" fill="#19212c" />
          <rect x="1483" y="235" width="320" height="660" fill="#0c1016" stroke="#202a36" strokeWidth="2" />
          <rect x="1454" y="452" width="18" height="10" rx="2" fill="#526071" />
          <path d={`M 1468 458 Q 1474 494 ${(1468 + Math.sin(tSec * 1.6) * 2).toFixed(1)} 525`} fill="none" stroke="#64748b" strokeWidth="3" strokeDasharray="5 4" />
          <rect x="1488" y="452" width="34" height="8" rx="2" fill="#3a4552" />
          <rect x="1488" y="592" width="32" height="22" rx="3" fill="#2c3745" stroke="#526071" strokeWidth="1.5" />
          <rect x={boltEngaged ? 1464 : 1484} y="599" width="28" height="8" rx="2" fill={boltEngaged ? '#dbe4ee' : '#64748b'} />
          <circle cx="1504" cy="656" r="9" fill="#3a4552" />
        </g>
        <FogLayers idPrefix="s03" tSec={tSec} layer="background" opacity={0.8} />
        <VolumetricLamp idPrefix="s03-lamp" anchorX={880} anchorY={76} cordLength={150} floorY={FLOOR_Y} tSec={tSec} swayAmpDeg={1.8} halfSpreadPx={440} />
        <g transform="translate(-38, 0) scale(1.03, 0.99)" opacity={0.72}>
          <ArticulatedRig idPrefix="s03-lag-shadow" pose={laggedShadowPose} scale={0.98} variant="anomaly" floorY={FLOOR_Y} shadowOffsetX={-24} />
        </g>
        <ArticulatedRig idPrefix="s03-hero" pose={humanPose} scale={0.98} variant="human" floorY={FLOOR_Y} />
        <DustMotes seed={303} tSec={tSec} lightCone={cone} driftBiasX={4} />
        <FogLayers idPrefix="s03" tSec={tSec} layer="foreground" opacity={0.85} />
      </CameraRig>
    </g>
  );
};
