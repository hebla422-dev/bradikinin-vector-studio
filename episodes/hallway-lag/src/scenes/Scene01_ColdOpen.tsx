import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { buildSeatedPose, clamp, KeyframePose, lerp, sampleRigPose } from '../rigs/interpolation';
import { ArticulatedRig } from '../rigs/ArticulatedRig';
import { BedsideLamp, getPendulumConeGeometry, VolumetricLamp } from '../atmosphere/VolumetricLamp';
import { DustMotes } from '../atmosphere/DustMotes';
import { FogLayers } from '../atmosphere/FogLayers';
import { BacklitBackdrop, CameraRig } from '../atmosphere/CameraRig';

export interface SceneProps {
  durationFrames: number;
}

const FLOOR_Y = 895;
const SEAT_X = 605;
const SEAT_Y = 720;

const KEYFRAMES: KeyframePose[] = [
  { t: 0.0, pose: buildSeatedPose({ seatX: SEAT_X, seatY: SEAT_Y, floorY: FLOOR_Y, facing: 1, scale: 1.05, leanX: 6, headTiltX: 12, handsOnKnees: false }) },
  { t: 0.16, pose: buildSeatedPose({ seatX: SEAT_X, seatY: SEAT_Y, floorY: FLOOR_Y, facing: 1, scale: 1.05, leanX: 22, headTiltX: 20, headDropY: -4, handsOnKnees: false }) },
  { t: 0.28, pose: buildSeatedPose({ seatX: SEAT_X + 18, seatY: SEAT_Y - 34, floorY: FLOOR_Y, facing: 1, scale: 1.05, leanX: 34, headTiltX: 24, headDropY: -6, handsOnKnees: false }) },
  { t: 0.42, pose: buildSeatedPose({ seatX: SEAT_X + 4, seatY: SEAT_Y - 4, floorY: FLOOR_Y, facing: 1, scale: 1.05, leanX: 14, headTiltX: 16, handsOnKnees: true }) },
  { t: 0.56, pose: buildSeatedPose({ seatX: SEAT_X, seatY: SEAT_Y, floorY: FLOOR_Y, facing: 1, scale: 1.05, leanX: 12, headTiltX: 10, headDropY: 4, handsOnKnees: true }) },
  { t: 0.72, pose: buildSeatedPose({ seatX: SEAT_X, seatY: SEAT_Y, floorY: FLOOR_Y, facing: 1, scale: 1.05, leanX: 12, headTiltX: 10, headDropY: 5, handsOnKnees: true }) },
  { t: 0.88, pose: buildSeatedPose({ seatX: SEAT_X, seatY: SEAT_Y, floorY: FLOOR_Y, facing: 1, scale: 1.05, leanX: 10, headTiltX: 14, headDropY: 2, handsOnKnees: true }) },
  { t: 1.0, pose: buildSeatedPose({ seatX: SEAT_X, seatY: SEAT_Y, floorY: FLOOR_Y, facing: 1, scale: 1.05, leanX: 10, headTiltX: 14, headDropY: 2, handsOnKnees: true }) },
];

export const Scene01_ColdOpen: React.FC<SceneProps> = ({ durationFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tSec = frame / fps;
  const durationSec = durationFrames / fps;
  const progress = clamp(frame / Math.max(1, durationFrames - 1), 0, 1);

  const dimFactor = progress < 0.16 ? 1.0 : lerp(1.0, 0.73, clamp((progress - 0.16) / 0.08, 0, 1));
  const breathScale = progress > 0.74 ? 0.12 : 1.0;

  const humanPose = sampleRigPose(KEYFRAMES, progress, durationSec, { tSec, breathScale });
  const { cone } = getPendulumConeGeometry(1425, 190, 110, FLOOR_Y, tSec, 1.8, 310);

  return (
    <g>
      <BacklitBackdrop idPrefix="s01" mode="night" lightOriginX={1380} lightOriginY={340} />
      <CameraRig progress={progress} tSec={tSec} startScale={1.0} endScale={1.055} originX={1060} originY={580}>
        <g opacity={0.9}>
          <rect x="0" y="76" width="1190" height="820" fill="#090c10" />
          <rect x="1190" y="185" width="490" height="710" fill="#0d1218" />
          <rect x="1245" y="210" width="22" height="685" fill="#080b0f" />
          <rect x="1320" y="238" width="16" height="657" fill="#070a0e" />
          <rect x="1570" y="210" width="24" height="685" fill="#080b0f" />
          <rect x="1395" y="340" width="128" height="555" fill="#030406" />
          <rect x="1392" y="336" width="134" height="8" fill="#171c23" />
          <rect x="1165" y="76" width="32" height="820" fill="#141a22" />
          <rect x="1672" y="76" width="248" height="820" fill="#070a0e" />
          <rect x="1165" y="76" width="535" height="114" fill="#0d1117" />
          <rect x="0" y="868" width="1165" height="27" fill="#131920" />
          <rect x="0" y={FLOOR_Y} width="1920" height="100" fill="#06080b" />
          <line x1="0" y1={FLOOR_Y} x2="1920" y2={FLOOR_Y} stroke="#1f2833" strokeWidth="2" />
        </g>
        <FogLayers idPrefix="s01" tSec={tSec} layer="background" opacity={0.85} />
        <VolumetricLamp idPrefix="s01-hall" anchorX={1425} anchorY={190} cordLength={110} floorY={FLOOR_Y} tSec={tSec} swayAmpDeg={1.8} halfSpreadPx={310} intensity={0.92 * dimFactor} />
        <BedsideLamp idPrefix="s01-bed" x={255} y={615} floorY={FLOOR_Y} intensity={0.78} tSec={tSec} />
        <g>
          <rect x="180" y="665" width="155" height="230" fill="#10151c" stroke="#1e2733" strokeWidth="1.5" />
          <line x1="196" y1="742" x2="318" y2="742" stroke="#1c2430" strokeWidth="2" />
          <circle cx="257" cy="705" r="4" fill="#3a4552" />
          <rect x="270" y="545" width="24" height="350" fill="#121720" />
          <rect x="294" y="715" width="385" height="72" rx="10" fill="#171e27" stroke="#252f3d" strokeWidth="1.5" />
          <rect x="294" y="782" width="390" height="44" fill="#0e1319" />
          <rect x="654" y="782" width="18" height="113" fill="#0c1016" />
          <rect x="302" y="782" width="18" height="113" fill="#0c1016" />
          <path d="M 304 715 Q 355 680 416 715 Z" fill="#202936" />
        </g>
        <ArticulatedRig idPrefix="s01-hero" pose={humanPose} scale={1.05} variant="human" floorY={FLOOR_Y} />
        <DustMotes seed={101} tSec={tSec} lightCone={cone} lampBrightness={dimFactor} driftBiasX={-4} />
        <FogLayers idPrefix="s01" tSec={tSec} layer="foreground" opacity={0.85} />
      </CameraRig>
    </g>
  );
};
