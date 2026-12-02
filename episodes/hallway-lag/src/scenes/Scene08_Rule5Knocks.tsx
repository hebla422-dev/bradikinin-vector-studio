import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { buildSeatedPose, clamp, KeyframePose, sampleRigPose } from '../rigs/interpolation';
import { ArticulatedRig } from '../rigs/ArticulatedRig';
import { BedsideLamp } from '../atmosphere/VolumetricLamp';
import { DustMotes } from '../atmosphere/DustMotes';
import { FogLayers } from '../atmosphere/FogLayers';
import { BacklitBackdrop, CameraRig } from '../atmosphere/CameraRig';
import { SceneProps } from './Scene01_ColdOpen';

const FLOOR_Y = 895;

// Seated firmly inside the light pool; resists reaching for lamp switch as 3 drywall taps pulse on right wall
const KNOCK_KF: KeyframePose[] = [
  { t: 0.0, pose: buildSeatedPose({ seatX: 690, seatY: 715, floorY: FLOOR_Y, facing: 1, scale: 1.02, leanX: 6, headTiltX: 12, handsOnKnees: true }) },
  // 3 shoulder-height taps along drywall: slight alert head turn without standing
  { t: 0.16, pose: buildSeatedPose({ seatX: 690, seatY: 715, floorY: FLOOR_Y, facing: 1, scale: 1.02, leanX: 12, headTiltX: 22, headDropY: -4, handsOnKnees: true }) },
  { t: 0.34, pose: buildSeatedPose({ seatX: 690, seatY: 715, floorY: FLOOR_Y, facing: 1, scale: 1.02, leanX: 10, headTiltX: 20, headDropY: -2, handsOnKnees: true }) },
  // Hand briefly hovers toward lamp switch, then withdraws firmly back to knee (Rule 5: DO NOT turn off lamp)
  { t: 0.52, pose: buildSeatedPose({ seatX: 686, seatY: 715, floorY: FLOOR_Y, facing: 1, scale: 1.02, leanX: 0, headTiltX: 6, bHandTarget: { x: 528, y: 632 } }) },
  { t: 0.66, pose: buildSeatedPose({ seatX: 690, seatY: 715, floorY: FLOOR_Y, facing: 1, scale: 1.02, leanX: 8, headTiltX: 14, handsOnKnees: true }) },
  { t: 0.86, pose: buildSeatedPose({ seatX: 690, seatY: 715, floorY: FLOOR_Y, facing: 1, scale: 1.02, leanX: 8, headTiltX: 14, headDropY: 4, handsOnKnees: true }) },
  { t: 1.0, pose: buildSeatedPose({ seatX: 690, seatY: 715, floorY: FLOOR_Y, facing: 1, scale: 1.02, leanX: 8, headTiltX: 14, headDropY: 4, handsOnKnees: true }) },
];

export const Scene08_Rule5Knocks: React.FC<SceneProps> = ({ durationFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tSec = frame / fps;
  const durationSec = durationFrames / fps;
  const progress = clamp(frame / Math.max(1, durationFrames - 1), 0, 1);

  const humanPose = sampleRigPose(KNOCK_KF, progress, durationSec, { tSec, breathScale: 0.85 });

  // Three soft shoulder-height drywall taps synced with wall_knocks SFX starting at ~2.2s
  const knockTimes = [2.4, 3.5, 4.6];
  // Encroaching corridor darkness pressing cleanly against the right edge of the light pool
  const darkPressX = 1480 - Math.sin(progress * Math.PI * 0.85) * 190;

  return (
    <g>
      <BacklitBackdrop idPrefix="s08" mode="night" crimsonWash={0.14} lightOriginX={540} lightOriginY={540} />
      <CameraRig progress={progress} tSec={tSec} startScale={1.0} endScale={1.055} originX={860} originY={580}>
        <g>
          {/* Bedroom drywall panel on left/center & closed door on far right */}
          <rect x="0" y="76" width="1490" height="819" fill="#0a0e13" opacity="0.55" />
          <rect x="1490" y="210" width="28" height="685" fill="#171f2a" />
          <rect x="1518" y="210" width="320" height="685" fill="#0d1218" stroke="#222d3a" strokeWidth="2" />

          {/* Drywall seam line where knocks occur at shoulder height (y=520, x=1310 — clearly on drywall, NOT door!) */}
          <line x1="1260" y1="76" x2="1260" y2="895" stroke="#141b24" strokeWidth="1.5" />

          {/* Three concentric soft shock ripples at shoulder height on drywall */}
          {knockTimes.map((kt, idx) => {
            const dt = tSec - kt;
            if (dt < 0 || dt > 1.8) return null;
            const u = dt / 1.8;
            const r = 14 + u * 165;
            const op = (1 - u) * 0.45;
            return (
              <g key={idx}>
                <circle cx={1315} cy={520} r={r.toFixed(1)} fill="none" stroke="#dbe6f2" strokeWidth="2" opacity={op.toFixed(3)} />
                <circle cx={1315} cy={520} r={(r * 0.55).toFixed(1)} fill="none" stroke="#f87171" strokeWidth="1.2" opacity={(op * 0.55).toFixed(3)} />
              </g>
            );
          })}

          {/* Encroaching corridor shadow boundary halted strictly at the cone edge */}
          <defs>
            <linearGradient id="s08-encroach" x1={darkPressX - 180} y1="0" x2={darkPressX + 120} y2="0" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#020305" stopOpacity="0" />
              <stop offset="55%" stopColor="#020305" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#020305" stopOpacity="0.95" />
            </linearGradient>
          </defs>
          <rect x={darkPressX - 180} y="76" width={1920 - (darkPressX - 180)} height="819" fill="url(#s08-encroach)" />

          {/* Nightstand & Chair */}
          <rect x="440" y="670" width="145" height="225" fill="#10151c" stroke="#1e2733" strokeWidth="1.5" />
          <rect x="625" y="715" width="145" height="18" rx="4" fill="#18202a" />
          <rect x="635" y="733" width="12" height="162" fill="#11171f" />
          <rect x="748" y="733" width="12" height="162" fill="#11171f" />
          <rect x="625" y="545" width="14" height="172" fill="#141b24" />

          <rect x="0" y={FLOOR_Y} width="1920" height="100" fill="#05070a" />
          <line x1="0" y1={FLOOR_Y} x2="1920" y2={FLOOR_Y} stroke="#1f2834" strokeWidth="2" />
        </g>

        <FogLayers idPrefix="s08" tSec={tSec} layer="background" opacity={0.8} />
        <BedsideLamp idPrefix="s08-lamp" x={512} y={620} floorY={FLOOR_Y} intensity={1.12} tSec={tSec} />
        <ArticulatedRig idPrefix="s08-hero" pose={humanPose} scale={1.02} variant="human" floorY={FLOOR_Y} />
        <DustMotes
          seed={808}
          tSec={tSec}
          lightCone={{ originX: 512, originY: 590, bottomLeftX: 160, bottomRightX: 900, floorY: FLOOR_Y }}
          driftBiasX={8}
        />
        <FogLayers idPrefix="s08" tSec={tSec} layer="foreground" opacity={0.85} />
      </CameraRig>
    </g>
  );
};
