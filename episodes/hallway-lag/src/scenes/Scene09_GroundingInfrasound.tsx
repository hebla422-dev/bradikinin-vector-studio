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

// Architectural cross-section of a 12-foot resonant hallway acting as an 18.9 Hz standing-wave duct
const DUCT_HERO_KF: KeyframePose[] = [
  { t: 0.0, pose: buildStandingPose({ cx: 610, floorY: FLOOR_Y, facing: 1, scale: 0.92, headTiltX: 10 }) },
  { t: 0.28, pose: buildStandingPose({ cx: 635, floorY: FLOOR_Y, facing: 1, scale: 0.92, stride: 0.25, headTiltX: 16 }) },
  { t: 0.55, pose: buildStandingPose({ cx: 675, floorY: FLOOR_Y, facing: 1, scale: 0.92, stride: 0.04, headTiltX: 18, headDropY: -2 }) },
  { t: 0.80, pose: buildStandingPose({ cx: 675, floorY: FLOOR_Y, facing: 1, scale: 0.92, stride: 0.04, headTiltX: 14, headDropY: 4 }) },
  { t: 1.0, pose: buildStandingPose({ cx: 675, floorY: FLOOR_Y, facing: 1, scale: 0.92, stride: 0.04, headTiltX: 14, headDropY: 4 }) },
];

const PERIPH_KF: KeyframePose[] = [
  { t: 0.0, pose: buildStandingPose({ cx: 1445, floorY: FLOOR_Y, facing: -1, scale: 0.92 }) },
  { t: 0.5, pose: buildStandingPose({ cx: 1425, floorY: FLOOR_Y, facing: -1, scale: 0.92, leanX: 5 }) },
  { t: 1.0, pose: buildStandingPose({ cx: 1405, floorY: FLOOR_Y, facing: -1, scale: 0.92, leanX: 8 }) },
];

export const Scene09_GroundingInfrasound: React.FC<SceneProps> = ({ durationFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tSec = frame / fps;
  const durationSec = durationFrames / fps;
  const progress = clamp(frame / Math.max(1, durationFrames - 1), 0, 1);

  const humanPose = sampleRigPose(DUCT_HERO_KF, progress, durationSec, { tSec, breathScale: 0.95 });
  const periphPose = sampleRigPose(PERIPH_KF, progress, durationSec, { tSec, isAnomaly: true, breathScale: 0.9 });
  const { cone } = getPendulumConeGeometry(960, 76, 145, FLOOR_Y, tSec, 1.6, 460);

  // Subtle architectural standing-wave light-density pressure bands across the 12-ft corridor (NOT terminal HUD!)
  const standingBands = [0, 1, 2, 3, 4, 5, 6];

  return (
    <g>
      <BacklitBackdrop idPrefix="s09" mode="night" crimsonWash={0.05} lightOriginX={960} lightOriginY={420} />
      <CameraRig progress={progress} tSec={tSec} startScale={1.0} endScale={1.055}>
        <g>
          {/* Architectural corridor tunnel cross-section: walls, ceiling beams, sub-floor furnace duct */}
          <rect x="190" y="130" width="1540" height="765" fill="#0a0e13" stroke="#1e2733" strokeWidth="3" />
          {/* Architectural ceiling ribs spaced evenly down the 12-foot corridor */}
          {[320, 560, 800, 1040, 1280, 1520].map((bx, i) => (
            <g key={i}>
              <rect x={bx} y="130" width="18" height="765" fill="#070a0e" opacity="0.72" />
              <line x1={bx + 18} y1="130" x2={bx + 18} y2="895" stroke="#1b2430" strokeWidth="1" opacity="0.45" />
            </g>
          ))}
          {/* Sub-floor furnace blower chamber beneath left wall */}
          <rect x="210" y="795" width="150" height="98" fill="#06090d" stroke="#24303e" strokeWidth="2" />
          {[0, 1, 2, 3, 4, 5].map((gIdx) => (
            <line key={gIdx} x1="224" y1={812 + gIdx * 13} x2="346" y2={812 + gIdx * 13} stroke="#283545" strokeWidth="2.5" />
          ))}

          {/* Undulating standing-wave atmospheric pressure haze bands (smooth visual representation of 18.9 Hz resonance) */}
          {standingBands.map((idx) => {
            const xCenter = 310 + idx * 215;
            const nodeAmp = Math.sin(tSec * 2.6 + idx * 1.05);
            const alpha = 0.03 + Math.abs(nodeAmp) * 0.075;
            return (
              <ellipse
                key={idx}
                cx={xCenter + nodeAmp * 14}
                cy={520}
                rx={74}
                ry={345}
                fill="#9fb4cc"
                opacity={alpha.toFixed(3)}
              />
            );
          })}

          {/* Subtle clean architectural waveform ribbon hovering low above floorboards */}
          <path
            d={Array.from({ length: 48 }, (_, k) => {
              const x = 210 + (k / 47) * 1500;
              const env = Math.sin((k / 47) * Math.PI);
              const y = 780 + Math.sin((k / 47) * Math.PI * 5) * Math.cos(tSec * 3.1) * 32 * env;
              return `${k === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
            }).join(' ')}
            fill="none"
            stroke="#94a3b8"
            strokeWidth="2"
            opacity="0.24"
          />

          <rect x="0" y={FLOOR_Y} width="1920" height="100" fill="#05070a" />
          <line x1="0" y1={FLOOR_Y} x2="1920" y2={FLOOR_Y} stroke="#232e3c" strokeWidth="2" />
        </g>

        <FogLayers idPrefix="s09" tSec={tSec} layer="background" opacity={0.8} />
        <VolumetricLamp idPrefix="s09-lamp" anchorX={960} anchorY={130} cordLength={130} floorY={FLOOR_Y} tSec={tSec} swayAmpDeg={1.6} halfSpreadPx={460} intensity={0.94} />

        {/* Peripheral illusory shadow silhouette pulsing subtly in resonance */}
        <ArticulatedRig
          idPrefix="s09-periph"
          pose={periphPose}
          scale={0.92}
          variant="anomaly"
          opacity={0.28 + Math.abs(Math.sin(tSec * 1.4)) * 0.34}
          floorY={FLOOR_Y}
        />
        <ArticulatedRig idPrefix="s09-hero" pose={humanPose} scale={0.92} variant="human" floorY={FLOOR_Y} />

        <DustMotes seed={909} tSec={tSec} lightCone={cone} driftBiasX={Math.sin(tSec * 1.8) * 6} />
        <FogLayers idPrefix="s09" tSec={tSec} layer="foreground" opacity={0.85} />
      </CameraRig>
    </g>
  );
};
