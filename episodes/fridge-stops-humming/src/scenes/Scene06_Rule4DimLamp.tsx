import React from 'react';
import { HOUSE_BIBLE, SCENE_BOUNDS } from '../HOUSE_BIBLE';
import { clamp, lerp, makeStandingKeyframe, RigKeyframe, sampleRigTrack, smoothstep } from '../rigs/interpolation';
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
const SWITCH_GRAB = SCENE_BOUNDS.props.bedsideSwitch.grabPoint;

export const SCENE06_TRACK: RigKeyframe[] = [
  makeStandingKeyframe({ t: 0.0, cx: 1020, floorY: FY, facing: -1 }),
  makeStandingKeyframe({ t: 0.18, cx: 880, floorY: FY, facing: -1, fHand: SWITCH_GRAB, lockedProp: 'bedsideSwitch', leanX: 14, headTiltDeg: 8 }),
  makeStandingKeyframe({ t: 0.30, cx: 880, floorY: FY, facing: -1, fHand: SWITCH_GRAB, lockedProp: 'bedsideSwitch', leanX: 14, headTiltDeg: 8 }),
  // Turns right and looks down beside shoes — sees shadow disobeying the lamp angle!
  makeStandingKeyframe({ t: 0.52, cx: 950, floorY: FY, facing: 1, leanX: 8, headTiltDeg: 22 }),
  makeStandingKeyframe({ t: 0.78, cx: 950, floorY: FY, facing: 1, leanX: 10, headTiltDeg: 24 }),
  // Steps quickly back toward bed
  makeStandingKeyframe({ t: 1.0, cx: 760, floorY: FY, facing: -1, stride: 0.35, leanX: 12 }),
];

export const Scene06_Rule4DimLamp: React.FC<SceneProps> = ({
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
    startScale: 1.0,
    endScale: 1.062,
    panXStart: -15,
    panXEnd: 15,
    impactTimes,
  });

  const rig = sampleRigTrack(SCENE06_TRACK, progress, durationSec, localSec);
  const w = HOUSE_BIBLE.BEDROOM.window;
  const bl = HOUSE_BIBLE.BEDROOM.bedsideLamp;
  const dr = HOUSE_BIBLE.BEDROOM.door;

  // Bedside lamp clicks onto dimmest warm tungsten setting at 4.4s
  const lampPower = lerp(0.22, 0.92, smoothstep(4.2, 4.6, localSec));

  // HERO SCARE: Normal shadow leans AWAY from bedside lamp (+right ~ +95px), then eerily stretches hard RIGHT toward closed door (+340px!)
  const wrongShadowBlend = smoothstep(13.0, 17.2, localSec);
  const shadowOverride = lerp(88, 355, wrongShadowBlend);

  const fade = Math.max(clamp(1 - localSec / 0.38, 0, 1), clamp((localSec - (durationSec - 0.4)) / 0.4, 0, 1));

  return (
    <svg viewBox="0 0 1920 1080" width="1920" height="1080">
      <BacklitBackdrop idPrefix="s06" mode="night" crimsonWash={wrongShadowBlend * 0.14} lightOriginX={bl.x} lightOriginY={520} />

      <ParallaxPlane cam={cam} depth={0.7}>
        <HouseWallBackdrop room="bedroom" rimColor="#99876d" />
        <BedroomWindow />
        <RainWindowOverlay idPrefix="s06" x={w.x} y={w.y} w={w.w} h={w.h} tSec={localSec} seed={606} />
        <SwayingTreeShadow x={w.x + 110} y={w.y + 170} tSec={localSec} opacity={0.25} />
        <FogLayers idPrefix="s06" tSec={localSec} layer="background" />
      </ParallaxPlane>

      <ParallaxPlane cam={cam} depth={1.0}>
        <PerspectiveFloor
          idPrefix="s06"
          reflections={[
            { x: bl.x, width: 260, color: '#e6d3b3', opacity: 0.28 * lampPower },
            { x: dr.x, width: 110, color: '#7d98b5', opacity: 0.16 },
          ]}
        />
        <WindowMoonShaft idPrefix="s06" winX={w.x} winY={w.y} winW={w.w} winH={w.h} slantX={270} intensity={0.62} />
        <DoorwayLightShaft idPrefix="s06" doorX={dr.x - 2} doorTopY={dr.y} doorBottomY={FY} gapWidth={5} direction={-1} reachPx={340} intensity={0.55} />
        <CeilingFanShadows cx={HOUSE_BIBLE.BEDROOM.ceilingFan.cx} cy={HOUSE_BIBLE.BEDROOM.ceilingFan.cy} tSec={localSec} revPerSec={0.23} />

        <BedroomFurniture personInBed={false} lampRimColor="#d1bc99" />
        <BedsideLamp idPrefix="s06" x={bl.x} y={bl.y} intensity={lampPower} tSec={localSec} dips={dips} />
        <BedroomDoor crackPx={0} />
        <DampedCurtain x={w.x - 10} y={w.y - 10} h={w.h + 44} side={1} tSec={localSec} />

        <OrganicRig
          idPrefix="s06-p"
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
          lampIntensity={lampPower}
          lampTemp="warm"
          shadowSkewOverride={shadowOverride}
        />

        <DustMotes
          seed={1606}
          tSec={localSec}
          cone={{ originX: bl.x, originY: bl.y - 30, bottomLeftX: bl.x - 320, bottomRightX: bl.x + 320, floorY: FY }}
          color="#f3e6cf"
        />
      </ParallaxPlane>

      <ParallaxPlane cam={cam} depth={1.32}>
        <ForegroundFrameSilhouettes idPrefix="s06" leftType="bedpost" rightType="none" />
      </ParallaxPlane>

      <LetterboxCaption captions={captions} localSec={localSec} globalFrame={globalFrame} fadeOutBlack={fade} debugLabel={debugLabel} />
    </svg>
  );
};
