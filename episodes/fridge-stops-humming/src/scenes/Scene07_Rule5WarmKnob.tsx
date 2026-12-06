import React from 'react';
import { HOUSE_BIBLE, SCENE_BOUNDS } from '../HOUSE_BIBLE';
import { clamp, makeStandingKeyframe, RigKeyframe, sampleRigTrack, smoothstep } from '../rigs/interpolation';
import { OrganicRig } from '../rigs/OrganicRig';
import { BacklitBackdrop, computeCameraState, ForegroundFrameSilhouettes, ParallaxPlane } from '../atmosphere/CameraRig';
import { PerspectiveFloor } from '../atmosphere/PerspectiveFloor';
import { BedsideLamp, DoorwayLightShaft } from '../atmosphere/VolumetricLamp';
import { MugSteam } from '../atmosphere/AmbientMotion';
import { DustMotes } from '../atmosphere/DustMotes';
import { FogLayers } from '../atmosphere/FogLayers';
import { LetterboxCaption } from '../atmosphere/LetterboxCaption';
import { BedroomDoor, BedroomFurniture, HouseWallBackdrop, SceneProps } from './RoomProps';

const FY = HOUSE_BIBLE.FLOOR_Y;
const DEADBOLT_GRAB = SCENE_BOUNDS.props.bedroomDeadbolt.grabPoint;
const KNOB_GRAB = SCENE_BOUNDS.props.bedroomKnob.grabPoint;

export const SCENE07_TRACK: RigKeyframe[] = [
  makeStandingKeyframe({ t: 0.0, cx: 1368, floorY: FY, facing: 1, leanX: 6 }),
  // Turns deadbolt quietly (0px IK lock!)
  makeStandingKeyframe({ t: 0.14, cx: 1388, floorY: FY, facing: 1, fHand: DEADBOLT_GRAB, lockedProp: 'bedroomDeadbolt', leanX: 12 }),
  makeStandingKeyframe({ t: 0.24, cx: 1388, floorY: FY, facing: 1, fHand: DEADBOLT_GRAB, lockedProp: 'bedroomDeadbolt', leanX: 12 }),
  // Touches brass doorknob for one second (0px IK lock!)
  makeStandingKeyframe({ t: 0.44, cx: 1390, floorY: FY, facing: 1, fHand: KNOB_GRAB, lockedProp: 'bedroomKnob', leanX: 14, headTiltDeg: 8 }),
  makeStandingKeyframe({ t: 0.56, cx: 1390, floorY: FY, facing: 1, fHand: KNOB_GRAB, lockedProp: 'bedroomKnob', leanX: 14, headTiltDeg: 8 }),
  // Pulls hand back sharply & backs away from warm wood!
  makeStandingKeyframe({ t: 0.72, cx: 1280, floorY: FY, facing: 1, leanX: -12, headTiltDeg: -4, fHand: { x: 1320, y: 690 } }),
  makeStandingKeyframe({ t: 1.0, cx: 1185, floorY: FY, facing: 1, leanX: -8, headTiltDeg: -2, fHand: { x: 1220, y: 710 } }),
];

export const Scene07_Rule5WarmKnob: React.FC<SceneProps> = ({
  localSec,
  globalFrame,
  durationSec,
  progress,
  captions,
  dips,
  impactTimes,
  debugLabel,
}) => {
  // Tight tense framing biased onto the bedroom door hardware
  const cam = computeCameraState({
    progress,
    tSec: localSec,
    startScale: 1.14,
    endScale: 1.24,
    panXStart: -155,
    panXEnd: -185,
    originX: 1260,
    originY: 600,
    impactTimes,
  });

  const rig = sampleRigTrack(SCENE07_TRACK, progress, durationSec, localSec);
  const bl = HOUSE_BIBLE.BEDROOM.bedsideLamp;
  const dr = HOUSE_BIBLE.BEDROOM.door;
  const locked = localSec >= 1.9;
  const warmGlow = smoothstep(8.2, 11.2, localSec);
  const fade = Math.max(clamp(1 - localSec / 0.38, 0, 1), clamp((localSec - (durationSec - 0.4)) / 0.4, 0, 1));

  return (
    <svg viewBox="0 0 1920 1080" width="1920" height="1080">
      <BacklitBackdrop idPrefix="s07" mode="night" crimsonWash={warmGlow * 0.16} lightOriginX={1380} lightOriginY={540} />

      <ParallaxPlane cam={cam} depth={0.7}>
        <HouseWallBackdrop room="bedroom" />
        <FogLayers idPrefix="s07" tSec={localSec} layer="background" />
      </ParallaxPlane>

      <ParallaxPlane cam={cam} depth={1.0}>
        <PerspectiveFloor
          idPrefix="s07"
          reflections={[
            { x: dr.x + 80, width: 220, color: '#8ea8c6', opacity: 0.22 },
            { x: bl.x, width: 200, color: '#e5d1b0', opacity: 0.22 },
          ]}
        />
        {/* Faint moonlit slit under closed bedroom door (DO NOT peek under the crack!) */}
        <rect x={dr.x} y={FY - 5} width={dr.w} height="5" fill="#9fb9d6" opacity="0.58" />
        {/* Faint shadow crossing under the door gap on peak beat! */}
        {warmGlow > 0.25 && (
          <rect
            x={dr.x + 68 + Math.sin(localSec * 0.8) * 14}
            y={FY - 5}
            width="92"
            height="6"
            fill="#020305"
            opacity={warmGlow * 0.85}
          />
        )}
        <DoorwayLightShaft idPrefix="s07" doorX={dr.x - 2} doorTopY={dr.y} doorBottomY={FY} gapWidth={4} direction={-1} reachPx={340} intensity={0.45} />

        <BedroomFurniture personInBed={false} />
        <BedsideLamp idPrefix="s07" x={bl.x} y={bl.y} intensity={0.72} tSec={localSec} dips={dips} />
        <BedroomDoor crackPx={0} deadboltLocked={locked} knobWarmGlow={warmGlow} />

        {/* Subtle heat-shimmer wisp rising off the warm brass doorknob! */}
        {warmGlow > 0.15 && <MugSteam x={dr.knobGrab.x} y={dr.knobGrab.y - 12} tSec={localSec} intensity={warmGlow * 0.55} />}

        <OrganicRig
          idPrefix="s07-p"
          hip={rig.hip}
          shoulder={rig.shoulder}
          headTiltDeg={rig.headTiltDeg}
          facing={rig.facing}
          fFoot={rig.fFoot}
          bFoot={rig.bFoot}
          fHandTarget={rig.fHand}
          bHandTarget={rig.bHand}
          floorY={FY}
          lampPos={{ x: bl.x, y: bl.y - 20 }}
          lampTemp="warm"
        />

        <DustMotes
          seed={1707}
          tSec={localSec}
          cone={{ originX: bl.x, originY: bl.y - 25, bottomLeftX: bl.x - 260, bottomRightX: dr.x + 120, floorY: FY }}
          color="#f3e6cf"
        />
      </ParallaxPlane>

      <ParallaxPlane cam={cam} depth={1.32}>
        <ForegroundFrameSilhouettes idPrefix="s07" leftType="doorframe" rightType="none" />
      </ParallaxPlane>

      <LetterboxCaption captions={captions} localSec={localSec} globalFrame={globalFrame} fadeOutBlack={fade} debugLabel={debugLabel} />
    </svg>
  );
};
