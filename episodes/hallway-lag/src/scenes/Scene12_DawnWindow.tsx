import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { buildStandingPose, clamp, KeyframePose, lerp, sampleRigPose } from '../rigs/interpolation';
import { ArticulatedRig } from '../rigs/ArticulatedRig';
import { getPendulumConeGeometry, MorningWindowShaft, VolumetricLamp } from '../atmosphere/VolumetricLamp';
import { DustMotes } from '../atmosphere/DustMotes';
import { FogLayers } from '../atmosphere/FogLayers';
import { BacklitBackdrop, CameraRig } from '../atmosphere/CameraRig';
import { SceneProps } from './Scene01_ColdOpen';

const FLOOR_Y = 895;

// Extra shadow slowly retracts cleanly into baseboard crease between 4:10 and 4:50 AM
const RETRACT_ANOM_KF: KeyframePose[] = [
  { t: 0.0, pose: buildStandingPose({ cx: 1280, floorY: FLOOR_Y, facing: -1, scale: 0.96, leanX: 6 }) },
  { t: 0.35, pose: buildStandingPose({ cx: 1320, floorY: FLOOR_Y + 35, facing: -1, scale: 0.88, leanX: 2 }) },
  { t: 0.68, pose: buildStandingPose({ cx: 1365, floorY: FLOOR_Y + 120, facing: -1, scale: 0.72, crouchY: 40 }) },
  { t: 1.0, pose: buildStandingPose({ cx: 1390, floorY: FLOOR_Y + 230, facing: -1, scale: 0.45, crouchY: 85 }) },
];

export const Scene12_DawnWindow: React.FC<SceneProps> = ({ durationFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tSec = frame / fps;
  const durationSec = durationFrames / fps;
  const progress = clamp(frame / Math.max(1, durationFrames - 1), 0, 1);

  // Pendulum swing damps cleanly to dead plumb (0 degrees!) by progress = 0.6
  const swayAmp = lerp(1.8, 0.0, clamp(progress / 0.62, 0, 1));
  const { cone } = getPendulumConeGeometry(960, 76, 155, FLOOR_Y, tSec, swayAmp, 420);
  const anomPose = sampleRigPose(RETRACT_ANOM_KF, progress, durationSec, { tSec, isAnomaly: true, breathScale: 0.3 });

  // Dust drift transitions from leaning toward doorframe (driftBiasX=12) to settling straight downward (driftBiasX=0)
  const dustLeanX = lerp(12, 0, clamp(progress / 0.7, 0, 1));
  const dawnAlpha = lerp(0.05, 0.52, clamp((progress - 0.35) / 0.65, 0, 1));

  return (
    <g>
      <BacklitBackdrop idPrefix="s12" mode="predawn" lightOriginX={960} lightOriginY={340} />
      <CameraRig progress={progress} tSec={tSec} startScale={1.04} endScale={1.0}>
        <g>
          {/* Quiet wide hallway releasing pressure as cold pre-dawn blue touches left upper transom window */}
          <rect x="0" y="76" width="1920" height="819" fill="#090d13" opacity="0.52" />
          {[360, 720, 1200, 1560].map((px, i) => (
            <rect key={i} x={px} y="76" width="20" height="819" fill="#070a0f" />
          ))}
          {/* High pre-dawn hallway window on left */}
          <rect x="115" y="185" width="190" height="295" fill="#182433" stroke="#283648" strokeWidth="5" />
          <rect x="122" y="192" width="176" height="281" fill="#3a4f66" opacity={dawnAlpha} />
          <line x1="210" y1="185" x2="210" y2="480" stroke="#1e2937" strokeWidth="4" />
          <line x1="115" y1="332" x2="305" y2="332" stroke="#1e2937" strokeWidth="4" />

          {/* Doorframe on right where extra shadow retracts into baseboard seam */}
          <rect x="1340" y="240" width="210" height="655" fill="#0c1017" stroke="#202a36" strokeWidth="2" />
          <rect x="0" y="866" width="1920" height="29" fill="#121821" />
          <rect x="0" y={FLOOR_Y} width="1920" height="100" fill="#05070a" />
          <line x1="0" y1={FLOOR_Y} x2="1920" y2={FLOOR_Y} stroke="#232e3c" strokeWidth="2" />
        </g>

        <FogLayers idPrefix="s12" tSec={tSec} layer="background" opacity={0.72} tint="dawn" />

        {/* Pre-dawn cold shaft slowly brightening from left window */}
        <MorningWindowShaft idPrefix="s12-dawn" winX={115} winY={185} winW={190} winH={295} floorY={FLOOR_Y} slantX={420} opacity={dawnAlpha * 0.85} />

        {/* Overhead bulb settling to plumb */}
        <VolumetricLamp idPrefix="s12-lamp" anchorX={960} anchorY={76} cordLength={155} floorY={FLOOR_Y} tSec={tSec} swayAmpDeg={swayAmp} halfSpreadPx={420} intensity={0.92} />

        {/* Extra shadow retracting smoothly into baseboard crease */}
        <g clipPath="url(#s12-above-floor)">
          <defs>
            <clipPath id="s12-above-floor">
              <rect x="0" y="76" width="1920" height={FLOOR_Y - 76} />
            </clipPath>
          </defs>
          <ArticulatedRig
            idPrefix="s12-retract"
            pose={anomPose}
            scale={0.9}
            variant="anomaly"
            opacity={lerp(0.75, 0.0, clamp((progress - 0.15) / 0.72, 0, 1))}
            floorY={FLOOR_Y}
          />
        </g>

        {/* Dust motes shifting cleanly from sideways pull to calm straight-downward settle */}
        <DustMotes seed={1212} tSec={tSec} lightCone={cone} driftBiasX={dustLeanX} driftBiasY={8} />
        <FogLayers idPrefix="s12" tSec={tSec} layer="foreground" opacity={0.72} tint="dawn" />
      </CameraRig>
    </g>
  );
};
