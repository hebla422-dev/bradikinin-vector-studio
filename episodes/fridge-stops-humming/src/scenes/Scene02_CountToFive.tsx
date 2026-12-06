import React from 'react';
import { HOUSE_BIBLE } from '../HOUSE_BIBLE';
import { clamp, makeStandingKeyframe, RigKeyframe, sampleRigTrack } from '../rigs/interpolation';
import { OrganicRig } from '../rigs/OrganicRig';
import { BacklitBackdrop, computeCameraState, ForegroundFrameSilhouettes, ParallaxPlane } from '../atmosphere/CameraRig';
import { PerspectiveFloor } from '../atmosphere/PerspectiveFloor';
import { BedsideLamp, CeilingFanShadows, DoorwayLightShaft, WindowMoonShaft } from '../atmosphere/VolumetricLamp';
import { DampedCurtain, RainWindowOverlay, SwayingTreeShadow } from '../atmosphere/AmbientMotion';
import { DustMotes } from '../atmosphere/DustMotes';
import { FogLayers } from '../atmosphere/FogLayers';
import { LetterboxCaption } from '../atmosphere/LetterboxCaption';
import { BedroomDoor, BedroomFurniture, BedroomWindow, HouseWallBackdrop, SceneProps } from './RoomProps';

const FY = HOUSE_BIBLE.FLOOR_Y;
export const SCENE02_TRACK: RigKeyframe[] = [
  // Sitting on bed edge, quiet tension hold
  makeStandingKeyframe({ t: 0.0, cx: 610, floorY: FY, facing: 1, crouchY: 34, leanX: -8, headTiltDeg: 8 }),
  // 0.15s anticipation micro-shift forward before standing!
  makeStandingKeyframe({ t: 0.20, cx: 616, floorY: FY, facing: 1, crouchY: 42, leanX: 18, headTiltDeg: 10 }),
  // Rising cleanly onto bare feet
  makeStandingKeyframe({ t: 0.36, cx: 655, floorY: FY, facing: 1, crouchY: 0, leanX: 6, headTiltDeg: 2 }),
  // Slow cautious walk toward hallway doorway
  makeStandingKeyframe({ t: 0.56, cx: 830, floorY: FY, facing: 1, stride: 0.45, leanX: 10, headTiltDeg: 3 }),
  makeStandingKeyframe({ t: 0.74, cx: 1020, floorY: FY, facing: 1, stride: -0.40, leanX: 8, headTiltDeg: 2 }),
  // Pause listening near bedroom doorway slit
  makeStandingKeyframe({ t: 0.88, cx: 1185, floorY: FY, facing: 1, stride: 0, leanX: 12, headTiltDeg: -4 }),
  makeStandingKeyframe({ t: 1.0, cx: 1185, floorY: FY, facing: 1, stride: 0, leanX: 12, headTiltDeg: -4 }),
];

export const Scene02_CountToFive: React.FC<SceneProps> = ({
  localSec,
  globalFrame,
  durationSec,
  progress,
  captions,
  dips,
  impactTimes,
  debugLabel,
}) => {
  const cam = computeCameraState({
    progress,
    tSec: localSec,
    startScale: 1.01,
    endScale: 1.06,
    panXStart: 30,
    panXEnd: -34,
    impactTimes,
  });

  const rig = sampleRigTrack(SCENE02_TRACK, progress, durationSec, localSec);
  const w = HOUSE_BIBLE.BEDROOM.window;
  const bl = HOUSE_BIBLE.BEDROOM.bedsideLamp;
  const dr = HOUSE_BIBLE.BEDROOM.door;
  const fade = Math.max(clamp(1 - localSec / 0.38, 0, 1), clamp((localSec - (durationSec - 0.4)) / 0.4, 0, 1));

  return (
    <svg viewBox="0 0 1920 1080" width="1920" height="1080">
      <BacklitBackdrop idPrefix="s02" mode="night" lightOriginX={1080} lightOriginY={420} />

      <ParallaxPlane cam={cam} depth={0.7}>
        <HouseWallBackdrop room="bedroom" />
        <BedroomWindow />
        <RainWindowOverlay idPrefix="s02" x={w.x} y={w.y} w={w.w} h={w.h} tSec={localSec} seed={202} />
        <SwayingTreeShadow x={w.x + 110} y={w.y + 170} tSec={localSec} opacity={0.25} />
        <FogLayers idPrefix="s02" tSec={localSec} layer="background" />
      </ParallaxPlane>

      <ParallaxPlane cam={cam} depth={1.0}>
        <PerspectiveFloor
          idPrefix="s02"
          reflections={[
            { x: bl.x, width: 240, color: '#e6d3b3', opacity: 0.25 },
            { x: dr.x - 10, width: 150, color: '#8eaac8', opacity: 0.24 },
          ]}
        />
        <WindowMoonShaft idPrefix="s02" winX={w.x} winY={w.y} winW={w.w} winH={w.h} slantX={280} intensity={0.72} />
        <DoorwayLightShaft idPrefix="s02" doorX={dr.x - 3} doorTopY={dr.y} doorBottomY={FY} gapWidth={12} direction={-1} reachPx={520} intensity={0.92} />
        <CeilingFanShadows cx={HOUSE_BIBLE.BEDROOM.ceilingFan.cx} cy={HOUSE_BIBLE.BEDROOM.ceilingFan.cy} tSec={localSec} revPerSec={0.20} />

        <BedroomFurniture personInBed={false} />
        <BedsideLamp idPrefix="s02" x={bl.x} y={bl.y} intensity={0.85} tSec={localSec} dips={dips} />
        <BedroomDoor crackPx={10} />
        <DampedCurtain x={w.x - 10} y={w.y - 10} h={w.h + 44} side={1} tSec={localSec} />

        <OrganicRig
          idPrefix="s02-p"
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
          seed={1202}
          tSec={localSec}
          cone={{ originX: dr.x, originY: dr.y, bottomLeftX: dr.x - 520, bottomRightX: dr.x + 20, floorY: FY }}
          color="#dce8f5"
        />
      </ParallaxPlane>

      <ParallaxPlane cam={cam} depth={1.32}>
        <ForegroundFrameSilhouettes idPrefix="s02" leftType="curtain" rightType="none" />
      </ParallaxPlane>

      <LetterboxCaption captions={captions} localSec={localSec} globalFrame={globalFrame} fadeOutBlack={fade} debugLabel={debugLabel} />
    </svg>
  );
};
