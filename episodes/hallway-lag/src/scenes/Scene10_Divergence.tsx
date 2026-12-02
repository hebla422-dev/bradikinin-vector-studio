import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { buildStandingPose, clamp, KeyframePose, lerp, sampleRigPose } from '../rigs/interpolation';
import { ArticulatedRig } from '../rigs/ArticulatedRig';
import { computeLampOpacity, ElectricalDipWindow, getPendulumConeGeometry, VolumetricLamp } from '../atmosphere/VolumetricLamp';
import { DustMotes } from '../atmosphere/DustMotes';
import { FogLayers } from '../atmosphere/FogLayers';
import { BacklitBackdrop, CameraRig } from '../atmosphere/CameraRig';
import { SceneProps } from './Scene01_ColdOpen';

const FLOOR_Y = 895;

// Heavy invisible 74kg presence depresses the third oak tread, then coalesces as softly feathered anomaly
const ANOM_HEAVY_KF: KeyframePose[] = [
  { t: 0.0, pose: buildStandingPose({ cx: 960, floorY: FLOOR_Y, facing: -1, scale: 1.08, leanX: 2 }) },
  { t: 0.30, pose: buildStandingPose({ cx: 960, floorY: FLOOR_Y + 6, facing: -1, scale: 1.08, leanX: 4, headTiltX: 8 }) },
  { t: 0.58, pose: buildStandingPose({ cx: 960, floorY: FLOOR_Y + 12, facing: -1, scale: 1.08, leanX: 8, headTiltX: 14, headDropY: 4 }) },
  { t: 0.80, pose: buildStandingPose({ cx: 960, floorY: FLOOR_Y + 12, facing: -1, scale: 1.08, leanX: 10, headTiltX: 18, headDropY: 6 }) },
  { t: 1.0, pose: buildStandingPose({ cx: 960, floorY: FLOOR_Y + 12, facing: -1, scale: 1.08, leanX: 10, headTiltX: 18, headDropY: 6 }) },
];

const DIPS: ElectricalDipWindow[] = [
  { startSec: 8.0, endSec: 9.6, minOpacity: 0.60 },
];

export const Scene10_Divergence: React.FC<SceneProps> = ({ durationFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tSec = frame / fps;
  const durationSec = durationFrames / fps;
  const progress = clamp(frame / Math.max(1, durationFrames - 1), 0, 1);

  const anomPose = sampleRigPose(ANOM_HEAVY_KF, progress, durationSec, { tSec, isAnomaly: true, breathScale: 0.4 });
  const dipMult = computeLampOpacity(tSec, DIPS, 1);
  const { cone } = getPendulumConeGeometry(960, 76, 155, FLOOR_Y, tSec, 2.0, 440);

  // Third oak tread bows downward smoothly under 74kg mass starting around progress 0.25
  const sagPx = lerp(0, 18, clamp((progress - 0.24) / 0.28, 0, 1));
  const anomOpacity = lerp(0.06, 0.92, clamp((progress - 0.30) / 0.38, 0, 1));

  return (
    <g>
      <BacklitBackdrop
        idPrefix="s10"
        mode="night"
        crimsonWash={lerp(0.06, 0.22, clamp((progress - 0.25) / 0.45, 0, 1))}
        lightOriginX={960}
        lightOriginY={320}
      />
      <CameraRig progress={progress} tSec={tSec} startScale={1.0} endScale={1.055} originX={960} originY={720}>
        <g>
          {/* Low-angle symmetrical corridor framing */}
          <rect x="0" y="76" width="1920" height="819" fill="#080b0f" opacity="0.52" />
          {[280, 540, 1380, 1640].map((px, i) => (
            <rect key={i} x={px} y="76" width="26" height="819" fill="#06080c" />
          ))}
          {/* Closed bedroom door visible on far left */}
          <rect x="90" y="245" width="175" height="650" fill="#0e131b" stroke="#222d3a" strokeWidth="2" />
          <rect x="90" y="886" width="175" height="8" fill="#dbe6f2" opacity={0.35} />

          {/* Floor & dramatically flexing third oak floorboard */}
          <rect x="0" y={FLOOR_Y} width="1920" height="100" fill="#040608" />
          <line x1="0" y1={FLOOR_Y} x2="730" y2={FLOOR_Y} stroke="#232e3c" strokeWidth="2.5" />
          <line x1="1190" y1={FLOOR_Y} x2="1920" y2={FLOOR_Y} stroke="#232e3c" strokeWidth="2.5" />
          {/* Depressed oak tread */}
          <path
            d={`M 730 ${FLOOR_Y} Q 960 ${(FLOOR_Y + sagPx).toFixed(1)} 1190 ${FLOOR_Y} L 1190 ${FLOOR_Y + 18} Q 960 ${(FLOOR_Y + 18 + sagPx).toFixed(1)} 730 ${FLOOR_Y + 18} Z`}
            fill="#141c26"
            stroke="#364456"
            strokeWidth="2"
          />
          {/* Subtle stress shadow underneath bowed tread */}
          <ellipse cx="960" cy={FLOOR_Y + 24 + sagPx * 0.5} rx={210} ry={12} fill="#010203" opacity={0.85} />
        </g>

        <FogLayers idPrefix="s10" tSec={tSec} layer="background" opacity={0.82} tint="crimson" />

        <VolumetricLamp
          idPrefix="s10-lamp"
          anchorX={960}
          anchorY={76}
          cordLength={155}
          floorY={FLOOR_Y}
          tSec={tSec}
          swayAmpDeg={2.0}
          halfSpreadPx={440}
          intensity={0.98}
          dips={DIPS}
          tint="crimson"
        />

        {/* Softly feathered heavy anomaly coalescing directly over the depressed third tread */}
        <ArticulatedRig
          idPrefix="s10-anom"
          pose={anomPose}
          scale={1.08}
          variant="anomaly"
          opacity={anomOpacity}
          floorY={FLOOR_Y + sagPx * 0.7}
        />

        <DustMotes seed={1010} tSec={tSec} lightCone={cone} lampBrightness={dipMult} driftBiasX={-5} />
        <FogLayers idPrefix="s10" tSec={tSec} layer="foreground" opacity={0.88} />
      </CameraRig>
    </g>
  );
};
