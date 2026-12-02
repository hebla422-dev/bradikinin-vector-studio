import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { buildStandingPose, clamp, KeyframePose, lerp, sampleRigPose } from '../rigs/interpolation';
import { ArticulatedRig, HouseholdDogRig } from '../rigs/ArticulatedRig';
import { MorningWindowShaft } from '../atmosphere/VolumetricLamp';
import { DustMotes } from '../atmosphere/DustMotes';
import { FogLayers } from '../atmosphere/FogLayers';
import { BacklitBackdrop, CameraRig } from '../atmosphere/CameraRig';
import { SceneProps } from './Scene01_ColdOpen';

const FLOOR_Y = 895;

// Hero turns lower deadbolt cleanly, steps out into sunlit hallway, watches dog cross 3rd floorboard & drink
const MORNING_HERO_KF: KeyframePose[] = [
  { t: 0.0, pose: buildStandingPose({ cx: 340, floorY: FLOOR_Y, facing: 1, scale: 0.96, leanX: 8, fArmAngle: 0.85, fForearmBend: 0.25 }) },
  { t: 0.18, pose: buildStandingPose({ cx: 390, floorY: FLOOR_Y, facing: 1, scale: 0.96, stride: 0.35, fArmAngle: 0.2 }) },
  { t: 0.38, pose: buildStandingPose({ cx: 530, floorY: FLOOR_Y, facing: 1, scale: 0.96, stride: -0.35, fArmAngle: -0.1, bArmAngle: 0.15 }) },
  { t: 0.56, pose: buildStandingPose({ cx: 640, floorY: FLOOR_Y, facing: 1, scale: 0.96, stride: 0.06, headTiltX: 16, headDropY: 8 }) },
  { t: 0.80, pose: buildStandingPose({ cx: 645, floorY: FLOOR_Y, facing: 1, scale: 0.96, stride: 0.05, headTiltX: 14, headDropY: 6 }) },
  { t: 1.0, pose: buildStandingPose({ cx: 645, floorY: FLOOR_Y, facing: 1, scale: 0.96, stride: 0.05, headTiltX: 14, headDropY: 6 }) },
];

export const Scene13_MorningVerification: React.FC<SceneProps> = ({ durationFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tSec = frame / fps;
  const durationSec = durationFrames / fps;
  const progress = clamp(frame / Math.max(1, durationFrames - 1), 0, 1);

  const humanPose = sampleRigPose(MORNING_HERO_KF, progress, durationSec, { tSec, breathScale: 1.0 });

  // Dog trots right across the third oak floorboard (x=960) without pausing, then drinks at dish (x=1470)
  const dogX = progress < 0.62 ? lerp(790, 1435, clamp((progress - 0.14) / 0.48, 0, 1)) : 1435;
  const dogMode: 'sitting' | 'trotting' | 'drinking' =
    progress < 0.14 ? 'sitting' : progress < 0.62 ? 'trotting' : 'drinking';

  return (
    <g>
      <BacklitBackdrop idPrefix="s13" mode="morning" lightOriginX={920} lightOriginY={280} />
      <CameraRig progress={progress} tSec={tSec} startScale={1.0} endScale={1.04}>
        <g>
          {/* Bright crisp morning corridor plaster */}
          <rect x="0" y="76" width="1920" height="819" fill="#151e28" opacity="0.45" />
          {/* Open bedroom door on left */}
          <rect x="210" y="210" width="145" height="685" fill="#1c2734" stroke="#314154" strokeWidth="2" />
          {/* Two tall sunlit hallway windows */}
          {[560, 1060].map((wx, idx) => (
            <g key={idx}>
              <rect x={wx} y="195" width="235" height="390" fill="#7c96b0" stroke="#2c3b4c" strokeWidth="6" opacity="0.82" />
              <line x1={wx + 117} y1="195" x2={wx + 117} y2="585" stroke="#2c3b4c" strokeWidth="5" />
              <line x1={wx} y1="390" x2={wx + 235} y2="390" stroke="#2c3b4c" strokeWidth="5" />
            </g>
          ))}

          {/* Water dish on right */}
          <path d="M 1498 876 L 1554 876 L 1562 895 L 1490 895 Z" fill="#2c3a4a" stroke="#5c7188" strokeWidth="1.5" />

          {/* Clean level third oak floorboard */}
          <rect x="0" y="868" width="1920" height="27" fill="#1d2836" />
          <rect x="0" y={FLOOR_Y} width="1920" height="100" fill="#0d131b" />
          <line x1="0" y1={FLOOR_Y} x2="1920" y2={FLOOR_Y} stroke="#3c4f63" strokeWidth="2.5" />
        </g>

        <FogLayers idPrefix="s13" tSec={tSec} layer="background" opacity={0.45} tint="dawn" />
        <MorningWindowShaft idPrefix="s13-win1" winX={560} winY={195} winW={235} winH={390} floorY={FLOOR_Y} slantX={260} opacity={0.85} />
        <MorningWindowShaft idPrefix="s13-win2" winX={1060} winY={195} winW={235} winH={390} floorY={FLOOR_Y} slantX={260} opacity={0.85} />

        <HouseholdDogRig x={dogX} floorY={FLOOR_Y} scale={1.3} tSec={tSec} mode={dogMode} facing={1} />
        <ArticulatedRig idPrefix="s13-hero" pose={humanPose} scale={0.96} variant="human" floorY={FLOOR_Y} />

        <DustMotes
          seed={1313}
          tSec={tSec}
          lightCone={{ originX: 680, originY: 195, bottomLeftX: 520, bottomRightX: 1560, floorY: FLOOR_Y }}
          driftBiasX={0}
          driftBiasY={5}
        />
        <FogLayers idPrefix="s13" tSec={tSec} layer="foreground" opacity={0.4} tint="dawn" />
      </CameraRig>
    </g>
  );
};
