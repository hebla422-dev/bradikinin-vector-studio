import React from 'react';
import { HOUSE_BIBLE } from '../HOUSE_BIBLE';
import { clamp, RigKeyframe, sampleRigTrack, smoothstep } from '../rigs/interpolation';
import { OrganicRig } from '../rigs/OrganicRig';
import { BacklitBackdrop, computeCameraState, ForegroundFrameSilhouettes, ParallaxPlane } from '../atmosphere/CameraRig';
import { PerspectiveFloor } from '../atmosphere/PerspectiveFloor';
import { getPendulumConeGeometry, VolumetricLamp } from '../atmosphere/VolumetricLamp';
import { DustMotes } from '../atmosphere/DustMotes';
import { FogLayers } from '../atmosphere/FogLayers';
import { LetterboxCaption } from '../atmosphere/LetterboxCaption';
import { HouseWallBackdrop, SceneProps } from './RoomProps';

const STEPS = HOUSE_BIBLE.STAIRWELL.steps;
const S_SCALE = 0.78;

function stairPose(t: number, x: number, footY: number, strideX: number, liftFront = 0): RigKeyframe {
  const hipY = footY - 166 * S_SCALE;
  const shY = hipY - 106 * S_SCALE;
  const fFoot = { x: x + strideX, y: footY - liftFront };
  const bFoot = { x: x - strideX * 0.6, y: footY };
  return {
    t,
    hip: { x: x + 4, y: hipY },
    shoulder: { x: x + 12, y: shY },
    headTiltDeg: 8,
    facing: 1,
    fFoot,
    bFoot,
    fHand: { x: x + 32, y: shY + 74 * S_SCALE },
    bHand: { x: x - 14, y: shY + 86 * S_SCALE },
  };
}

// Smooth watertight stair descent with intermediate step-clearance apexes (nextStep.treadY - 12px) — zero riser clipping!
export const SCENE03_TRACK: RigKeyframe[] = [
  stairPose(0.0, 260, HOUSE_BIBLE.STAIRWELL.upperFloorY, 16, 0),
  stairPose(0.11, STEPS[0].xStart + 56, STEPS[0].treadY, 18, 12),
  stairPose(0.22, STEPS[2].xStart + 56, STEPS[2].treadY, 18, 14),
  stairPose(0.34, STEPS[4].xStart + 56, STEPS[4].treadY, 18, 12),
  // Step 6 (index 5) — the groaning board!
  stairPose(0.45, STEPS[5].xStart + 56, STEPS[5].treadY, 16, 0),
  stairPose(0.57, STEPS[7].xStart + 56, STEPS[7].treadY, 18, 14),
  stairPose(0.70, STEPS[9].xStart + 56, STEPS[9].treadY, 18, 12),
  stairPose(0.84, 1630, HOUSE_BIBLE.STAIRWELL.lowerFloorY, 20, 0),
  stairPose(1.0, 1790, HOUSE_BIBLE.STAIRWELL.lowerFloorY, 14, 0),
];

export const Scene03_Rule1Stairs: React.FC<SceneProps> = ({
  localSec,
  globalFrame,
  durationSec,
  progress,
  captions,
  dips,
  impactTimes,
  debugLabel,
}) => {
  // Vertical stairwell drift tracking descent smoothly
  const cam = computeCameraState({
    progress,
    tSec: localSec,
    startScale: 1.0,
    endScale: 1.052,
    panXStart: 28,
    panXEnd: -26,
    panYStart: 22,
    panYEnd: -24,
    impactTimes,
  });

  const rig = sampleRigTrack(SCENE03_TRACK, progress, durationSec, localSec);
  const footFloorY = Math.max(rig.fFoot.y, rig.bFoot.y);
  const lampGeom = getPendulumConeGeometry(980, 76, 130, HOUSE_BIBLE.FLOOR_Y, localSec, 1.4, 460, impactTimes);

  // CLUE 1 (clue_step_groan): at ~15.8s, long after person left Step 6, subtle dust puff & tiny shadow depression on empty Step 6!
  const step6 = STEPS[5];
  const echoDt = localSec - 15.6;
  const echoGlow = echoDt > 0 && echoDt < 2.6 ? Math.sin((echoDt / 2.6) * Math.PI) : 0;

  const fade = Math.max(clamp(1 - localSec / 0.38, 0, 1), clamp((localSec - (durationSec - 0.4)) / 0.4, 0, 1));

  return (
    <svg viewBox="0 0 1920 1080" width="1920" height="1080">
      <BacklitBackdrop idPrefix="s03" mode="night" lightOriginX={980} lightOriginY={320} />

      <ParallaxPlane cam={cam} depth={0.7}>
        <HouseWallBackdrop room="stairwell" />
        {/* Diagonal banister shadow stripes projected onto back stairwell wall */}
        <g opacity="0.22" stroke="#05080d" strokeWidth="14">
          {STEPS.map((st) => (
            <line key={st.index} x1={st.xStart + 30} y1={st.treadY - 190} x2={st.xStart + 105} y2={st.treadY - 20} />
          ))}
        </g>
        <FogLayers idPrefix="s03" tSec={localSec} layer="background" />
      </ParallaxPlane>

      <ParallaxPlane cam={cam} depth={1.0}>
        <PerspectiveFloor
          idPrefix="s03"
          reflections={[{ x: 1620, width: 320, color: '#9ab7d6', opacity: 0.22 }]}
        />
        <VolumetricLamp idPrefix="s03" anchorX={980} cordLength={130} halfSpreadPx={460} tSec={localSec} temp="cold" dips={dips} impulseTimes={impactTimes} />

        {/* WATERTIGHT CONTINUOUS CLOSED POLYGON STAIRCASE (zero floating rectangles!) */}
        <path d={HOUSE_BIBLE.STAIRWELL.watertightPath} fill="#0c121a" stroke="#263445" strokeWidth="1.6" />

        {/* Continuous silver rim nosings on every step tread */}
        <g stroke="#7d98b5" strokeWidth="2.0" opacity="0.72">
          <line x1="0" y1={HOUSE_BIBLE.STAIRWELL.upperFloorY} x2={HOUSE_BIBLE.STAIRWELL.startX} y2={HOUSE_BIBLE.STAIRWELL.upperFloorY} />
          {STEPS.map((st) => (
            <line key={st.index} x1={st.xStart} y1={st.treadY} x2={st.xEnd} y2={st.treadY} />
          ))}
        </g>

        {/* Handrail & balusters */}
        <line
          x1={HOUSE_BIBLE.STAIRWELL.startX}
          y1={HOUSE_BIBLE.STAIRWELL.upperFloorY - 120}
          x2={HOUSE_BIBLE.STAIRWELL.endX}
          y2={HOUSE_BIBLE.STAIRWELL.lowerFloorY - 120}
          stroke="#2d3e52"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <line
          x1={HOUSE_BIBLE.STAIRWELL.startX}
          y1={HOUSE_BIBLE.STAIRWELL.upperFloorY - 123}
          x2={HOUSE_BIBLE.STAIRWELL.endX}
          y2={HOUSE_BIBLE.STAIRWELL.lowerFloorY - 123}
          stroke="#8ea8c4"
          strokeWidth="1.6"
          opacity="0.65"
        />

        {/* CLUE 1 visual cue: unseen weight flexing empty 6th step 10 seconds later */}
        {echoGlow > 0.02 && (
          <g opacity={echoGlow}>
            <ellipse cx={step6.xStart + 56} cy={step6.treadY + 2} rx="42" ry="7" fill="#020305" opacity="0.85" />
            <circle cx={step6.xStart + 42} cy={step6.treadY - 8 - echoDt * 14} r="2.2" fill="#d9e6f4" />
            <circle cx={step6.xStart + 68} cy={step6.treadY - 5 - echoDt * 18} r="1.8" fill="#d9e6f4" />
            <circle cx={step6.xStart + 55} cy={step6.treadY - 12 - echoDt * 11} r="2.0" fill="#d9e6f4" />
          </g>
        )}

        <OrganicRig
          idPrefix="s03-p"
          hip={rig.hip}
          shoulder={rig.shoulder}
          headTiltDeg={rig.headTiltDeg}
          facing={rig.facing}
          fFoot={rig.fFoot}
          bFoot={rig.bFoot}
          fHandTarget={rig.fHand}
          bHandTarget={rig.bHand}
          scale={S_SCALE}
          floorY={footFloorY}
          lampPos={{ x: lampGeom.bulbX, y: lampGeom.bulbY }}
          lampTemp="cold"
          opacity={1 - smoothstep(0.92, 1.0, progress)}
        />

        <DustMotes seed={1303} tSec={localSec} cone={lampGeom.cone} color="#dce8f5" knockTimes={[15.8]} />
      </ParallaxPlane>

      <ParallaxPlane cam={cam} depth={1.34}>
        <ForegroundFrameSilhouettes idPrefix="s03" leftType="stairpost" rightType="stairpost" />
      </ParallaxPlane>

      <LetterboxCaption captions={captions} localSec={localSec} globalFrame={globalFrame} fadeOutBlack={fade} debugLabel={debugLabel} />
    </svg>
  );
};
