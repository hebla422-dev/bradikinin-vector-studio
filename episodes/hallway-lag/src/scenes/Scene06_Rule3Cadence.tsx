import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { buildStandingPose, clamp, KeyframePose, sampleRigPose } from '../rigs/interpolation';
import { ArticulatedRig } from '../rigs/ArticulatedRig';
import { BedsideLamp, getPendulumConeGeometry, VolumetricLamp } from '../atmosphere/VolumetricLamp';
import { DustMotes } from '../atmosphere/DustMotes';
import { FogLayers } from '../atmosphere/FogLayers';
import { BacklitBackdrop, CameraRig } from '../atmosphere/CameraRig';
import { SceneProps } from './Scene01_ColdOpen';

const FLOOR_Y = 895;

const HERO_KF: KeyframePose[] = [
  { t: 0.0, pose: buildStandingPose({ cx: 470, floorY: FLOOR_Y, facing: 1, scale: 1.0, leanX: 12, headTiltX: 18, fArmAngle: 0.2 }) },
  { t: 0.18, pose: buildStandingPose({ cx: 486, floorY: FLOOR_Y, facing: 1, scale: 1.0, leanX: 16, headTiltX: 22, fArmAngle: 0.35 }) },
  { t: 0.36, pose: buildStandingPose({ cx: 465, floorY: FLOOR_Y, facing: 1, scale: 1.0, leanX: 2, headTiltX: 12, fArmAngle: 0.12 }) },
  { t: 0.56, pose: buildStandingPose({ cx: 452, floorY: FLOOR_Y, facing: 1, scale: 1.0, leanX: -4, headTiltX: 10, headDropY: 5, fArmAngle: 0.06 }) },
  { t: 0.78, pose: buildStandingPose({ cx: 446, floorY: FLOOR_Y, facing: 1, scale: 1.0, leanX: -2, headTiltX: 12, headDropY: 4, fArmAngle: 0.06 }) },
  { t: 1.0, pose: buildStandingPose({ cx: 446, floorY: FLOOR_Y, facing: 1, scale: 1.0, leanX: -2, headTiltX: 12, headDropY: 4, fArmAngle: 0.06 }) },
];

const ANOMALY_KITCHEN_KF: KeyframePose[] = [
  { t: 0.0, pose: buildStandingPose({ cx: 1480, floorY: FLOOR_Y - 12, facing: -1, scale: 0.78, leanX: 4 }) },
  { t: 0.35, pose: buildStandingPose({ cx: 1470, floorY: FLOOR_Y - 12, facing: -1, scale: 0.78, leanX: 6, headTiltX: 10 }) },
  { t: 0.7, pose: buildStandingPose({ cx: 1465, floorY: FLOOR_Y - 12, facing: -1, scale: 0.78, leanX: 6, headTiltX: 10 }) },
  { t: 1.0, pose: buildStandingPose({ cx: 1465, floorY: FLOOR_Y - 12, facing: -1, scale: 0.78, leanX: 6, headTiltX: 10 }) },
];

export const Scene06_Rule3Cadence: React.FC<SceneProps> = ({ durationFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tSec = frame / fps;
  const durationSec = durationFrames / fps;
  const progress = clamp(frame / Math.max(1, durationFrames - 1), 0, 1);

  const humanPose = sampleRigPose(HERO_KF, progress, durationSec, { tSec, breathScale: 0.9 });
  const anomPose = sampleRigPose(ANOMALY_KITCHEN_KF, progress, durationSec, { tSec, isAnomaly: true, breathScale: 0.65 });
  const { cone } = getPendulumConeGeometry(1440, 210, 105, FLOOR_Y - 12, tSec, 1.3, 300);

  // Subtle minimalist acoustic ripple arcs emanating identically from dark kitchen archway
  const rippleCycle = (tSec * 0.45) % 1;
  const rippleCycle2 = ((tSec * 0.45) + 0.5) % 1;

  return (
    <g>
      <BacklitBackdrop idPrefix="s06" mode="night" crimsonWash={0.07} lightOriginX={1440} lightOriginY={360} />
      <CameraRig progress={progress} tSec={tSec} startScale={1.0} endScale={1.055} originX={1120} originY={540}>
        <g>
          {/* Deep corridor receding into distant kitchen archway */}
          <rect x="0" y="76" width="1920" height="819" fill="#080b0f" opacity="0.55" />
          {/* Foreground bedroom doorway frame on left */}
          <rect x="0" y="76" width="215" height="819" fill="#05070a" />
          <rect x="640" y="76" width="38" height="819" fill="#10151d" />
          {/* Mid-hall ribs */}
          <rect x="920" y="130" width="24" height="765" fill="#090d12" />
          <rect x="1150" y="170" width="20" height="725" fill="#080b0f" />
          {/* Backlit Kitchen Archway */}
          <path d="M 1220 885 L 1220 310 Q 1440 205 1660 310 L 1660 885 Z" fill="#0e141c" stroke="#1e2733" strokeWidth="3" />
          {/* Distant back patio glass sliding door inside kitchen */}
          <rect x="1505" y="340" width="120" height="445" fill="#080c12" stroke="#24303e" strokeWidth="3" />
          <line x1="1565" y1="340" x2="1565" y2="785" stroke="#1c2530" strokeWidth="3" />
          {/* Kitchen table & chair silhouette */}
          <rect x="1285" y="675" width="175" height="12" fill="#131922" />
          <rect x="1298" y="687" width="10" height="196" fill="#0e131a" />
          <rect x="1438" y="687" width="10" height="196" fill="#0e131a" />

          {/* Faint repeating identical acoustic rings drifting from kitchen toward bedroom */}
          {[rippleCycle, rippleCycle2].map((rc, idx) => (
            <path
              key={idx}
              d={`M ${(1390 - rc * 540).toFixed(1)} ${(480 - rc * 140).toFixed(1)} Q ${(1340 - rc * 590).toFixed(1)} 565 ${(1390 - rc * 540).toFixed(1)} ${(650 + rc * 140).toFixed(1)}`}
              fill="none"
              stroke="#9fb2c7"
              strokeWidth="1.6"
              opacity={(Math.sin(rc * Math.PI) * 0.22).toFixed(3)}
            />
          ))}

          {/* Floor */}
          <rect x="0" y={FLOOR_Y} width="1920" height="100" fill="#05070a" />
          <line x1="0" y1={FLOOR_Y} x2="1920" y2={FLOOR_Y} stroke="#1f2834" strokeWidth="2" />
        </g>

        <FogLayers idPrefix="s06" tSec={tSec} layer="background" opacity={0.82} />
        <VolumetricLamp idPrefix="s06-kitchen" anchorX={1440} anchorY={210} cordLength={105} floorY={FLOOR_Y - 12} tSec={tSec} swayAmpDeg={1.3} halfSpreadPx={300} intensity={0.78} />
        <BedsideLamp idPrefix="s06-bed" x={290} y={640} floorY={FLOOR_Y} intensity={0.62} tSec={tSec} />
        <rect x="230" y="690" width="120" height="205" fill="#0d1218" stroke="#1a222d" strokeWidth="1.5" />

        <ArticulatedRig idPrefix="s06-anom" pose={anomPose} scale={0.78} variant="anomaly" opacity={0.84} floorY={FLOOR_Y - 12} />
        <ArticulatedRig idPrefix="s06-hero" pose={humanPose} scale={1.0} variant="human" floorY={FLOOR_Y} />

        <DustMotes seed={606} tSec={tSec} lightCone={cone} driftBiasX={-6} />
        <FogLayers idPrefix="s06" tSec={tSec} layer="foreground" opacity={0.85} />
      </CameraRig>
    </g>
  );
};
