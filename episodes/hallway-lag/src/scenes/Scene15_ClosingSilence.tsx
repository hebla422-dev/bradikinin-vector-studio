import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { buildStandingPose, clamp, KeyframePose, lerp, sampleRigPose } from '../rigs/interpolation';
import { ArticulatedRig } from '../rigs/ArticulatedRig';
import { getPendulumConeGeometry, VolumetricLamp } from '../atmosphere/VolumetricLamp';
import { DustMotes } from '../atmosphere/DustMotes';
import { FogLayers } from '../atmosphere/FogLayers';
import { BacklitBackdrop, CameraRig } from '../atmosphere/CameraRig';
import { SceneProps } from './Scene01_ColdOpen';

const FLOOR_Y = 895;

// Hero turns lower deadbolt shut on front entryway door, then steps back into narrowing lamp cone as it fades to darkness
const CLOSE_HERO_KF: KeyframePose[] = [
  { t: 0.0, pose: buildStandingPose({ cx: 1120, floorY: FLOOR_Y, facing: 1, scale: 1.0, leanX: 10, fArmAngle: 0.9, fForearmBend: 0.25 }) },
  { t: 0.34, pose: buildStandingPose({ cx: 1120, floorY: FLOOR_Y, facing: 1, scale: 1.0, leanX: 8, fArmAngle: 0.94, fForearmBend: 0.2 }) },
  { t: 0.56, pose: buildStandingPose({ cx: 1020, floorY: FLOOR_Y, facing: 1, scale: 1.0, stride: -0.3, fArmAngle: 0.14 }) },
  { t: 0.76, pose: buildStandingPose({ cx: 955, floorY: FLOOR_Y, facing: 1, scale: 1.0, stride: 0.04, headTiltX: 12 }) },
  { t: 1.0, pose: buildStandingPose({ cx: 955, floorY: FLOOR_Y, facing: 1, scale: 1.0, stride: 0.04, headTiltX: 12 }) },
];

export const Scene15_ClosingSilence: React.FC<SceneProps> = ({ durationFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tSec = frame / fps;
  const durationSec = durationFrames / fps;
  const progress = clamp(frame / Math.max(1, durationFrames - 1), 0, 1);

  const humanPose = sampleRigPose(CLOSE_HERO_KF, progress, durationSec, { tSec, breathScale: 0.7 });

  // Deadbolt clicks shut at ~5.4s (progress ~ 0.38)
  const boltLocked = tSec >= 5.3;
  // Final dead-air silence begins at ~10.6s (progress ~ 0.75): single interior lamp narrows & fades slowly to pitch black
  const finalFade = clamp((progress - 0.75) / 0.22, 0, 1);
  const lampIntensity = lerp(0.95, 0.0, finalFade);
  const lampSpread = lerp(380, 130, finalFade);

  const { cone } = getPendulumConeGeometry(960, 76, 155, FLOOR_Y, tSec, 0.6, lampSpread);
  // Distant silhouettes of municipal meter crew slowly crossing frosted entryway sidelight
  const crewX = lerp(1495, 1625, progress);

  return (
    <g>
      <BacklitBackdrop
        idPrefix="s15"
        mode="night"
        crimsonWash={lerp(0.14, 0.0, finalFade)}
        lightOriginX={960}
        lightOriginY={340}
      />
      <CameraRig progress={progress} tSec={tSec} startScale={1.0} endScale={1.055} originX={960} originY={560}>
        <g opacity={lerp(1, 0.05, finalFade)}>
          {/* Front entryway interior */}
          <rect x="0" y="76" width="1290" height="819" fill="#090c11" opacity="0.56" />
          {/* Heavy front door */}
          <rect x="1290" y="210" width="210" height="685" fill="#0d1219" stroke="#222d3a" strokeWidth="2" />
          {/* Unhooked hanging upper chain */}
          <path d="M 1298 445 Q 1292 486 1300 518" fill="none" stroke="#64748b" strokeWidth="3" strokeDasharray="5 4" />
          {/* Lower deadbolt turning cleanly locked */}
          <rect x="1296" y="590" width="30" height="20" rx="3" fill="#2c3745" stroke="#526071" strokeWidth="1.5" />
          <rect x={boltLocked ? 1272 : 1292} y="596" width="28" height="8" rx="2" fill={boltLocked ? '#f87171' : '#94a3b8'} />

          {/* Frosted glass entryway sidelight with distant municipal meter crew passing outside */}
          <defs>
            <clipPath id="s15-sidelight-clip">
              <rect x="1518" y="220" width="142" height="580" />
            </clipPath>
          </defs>
          <rect x="1518" y="220" width="142" height="580" fill="#2d3b4c" stroke="#1e2733" strokeWidth="4" />
          <g clipPath="url(#s15-sidelight-clip)" opacity="0.52">
            {/* Two muted distant silhouettes passing outside in pale 9:00 AM light */}
            <ellipse cx={crewX} cy="485" rx="20" ry="24" fill="#090d12" />
            <rect x={crewX - 24} y="512" width="48" height="190" rx="14" fill="#090d12" />
            <ellipse cx={crewX - 64} cy="492" rx="18" ry="22" fill="#0d131b" />
            <rect x={crewX - 86} y="518" width="44" height="184" rx="14" fill="#0d131b" />
          </g>
          <rect x="1660" y="76" width="260" height="819" fill="#06080b" />

          <rect x="0" y={FLOOR_Y} width="1920" height="100" fill="#040608" />
          <line x1="0" y1={FLOOR_Y} x2="1920" y2={FLOOR_Y} stroke="#1f2834" strokeWidth="2" />
        </g>

        <FogLayers idPrefix="s15" tSec={tSec} layer="background" opacity={0.78 * (1 - finalFade)} />

        <VolumetricLamp
          idPrefix="s15-lamp"
          anchorX={960}
          anchorY={76}
          cordLength={155}
          floorY={FLOOR_Y}
          tSec={tSec}
          swayAmpDeg={0.6}
          halfSpreadPx={lampSpread}
          intensity={lampIntensity}
        />

        <ArticulatedRig
          idPrefix="s15-hero"
          pose={humanPose}
          scale={1.0}
          variant="human"
          opacity={lerp(1, 0.0, clamp((progress - 0.80) / 0.18, 0, 1))}
          floorY={FLOOR_Y}
        />

        <DustMotes seed={1515} tSec={tSec} lightCone={cone} lampBrightness={lampIntensity} driftBiasX={0} driftBiasY={4} />
        <FogLayers idPrefix="s15" tSec={tSec} layer="foreground" opacity={0.85 * (1 - finalFade)} />
      </CameraRig>

      {/* Final fade to complete black over last 1.8s of dead-air silence */}
      {finalFade > 0.01 && (
        <rect x="0" y="0" width="1920" height="1080" fill="#020305" opacity={clamp(finalFade, 0, 1)} />
      )}
    </g>
  );
};
