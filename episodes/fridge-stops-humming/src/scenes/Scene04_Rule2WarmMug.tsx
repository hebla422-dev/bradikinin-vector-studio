import React from 'react';
import { HOUSE_BIBLE, SCENE_BOUNDS } from '../HOUSE_BIBLE';
import { clamp, makeStandingKeyframe, RigKeyframe, sampleRigTrack, smoothstep } from '../rigs/interpolation';
import { OrganicRig } from '../rigs/OrganicRig';
import { BacklitBackdrop, computeCameraState, ForegroundFrameSilhouettes, ParallaxPlane } from '../atmosphere/CameraRig';
import { PerspectiveFloor } from '../atmosphere/PerspectiveFloor';
import { getPendulumConeGeometry, VolumetricLamp, WindowMoonShaft } from '../atmosphere/VolumetricLamp';
import { HangingCoat, MugSteam, RainWindowOverlay, SwayingTreeShadow } from '../atmosphere/AmbientMotion';
import { DustMotes } from '../atmosphere/DustMotes';
import { FogLayers } from '../atmosphere/FogLayers';
import { LetterboxCaption } from '../atmosphere/LetterboxCaption';
import { HouseWallBackdrop, KitchenArchitecture, SceneProps } from './RoomProps';

const FY = HOUSE_BIBLE.FLOOR_Y;
const TAP_GRAB = SCENE_BOUNDS.props.kitchenTap.grabPoint;
const MUG_GRAB = SCENE_BOUNDS.props.decoyMug.grabPoint;
const CHAIR_GRAB = SCENE_BOUNDS.props.kitchenChair.grabPoint;

export const SCENE04_TRACK: RigKeyframe[] = [
  makeStandingKeyframe({ t: 0.0, cx: 495, floorY: FY, facing: 1 }),
  // Hand locks cleanly 0px onto hot tap!
  makeStandingKeyframe({ t: 0.25, cx: 562, floorY: FY, facing: 1, fHand: TAP_GRAB, lockedProp: 'kitchenTap', leanX: 12 }),
  makeStandingKeyframe({ t: 0.42, cx: 562, floorY: FY, facing: 1, fHand: TAP_GRAB, lockedProp: 'kitchenTap', leanX: 12 }),
  // Walks past fridge to table carrying warm mug
  makeStandingKeyframe({ t: 0.56, cx: 1020, floorY: FY, facing: 1, stride: 0.45, leanX: 10 }),
  // Sets warm mug cleanly at decoyMugGrab (0px IK lock!)
  makeStandingKeyframe({ t: 0.68, cx: 1388, floorY: FY, facing: 1, fHand: MUG_GRAB, lockedProp: 'decoyMug', leanX: 16, headTiltDeg: 10 }),
  // Pulls kitchen chair halfway out facing back window (0px IK lock!)
  makeStandingKeyframe({ t: 0.80, cx: 1478, floorY: FY, facing: 1, fHand: CHAIR_GRAB, lockedProp: 'kitchenChair', leanX: 10 }),
  // Turns and walks away left without looking back
  makeStandingKeyframe({ t: 0.92, cx: 1260, floorY: FY, facing: -1, stride: 0.45, leanX: 8 }),
  makeStandingKeyframe({ t: 1.0, cx: 1120, floorY: FY, facing: -1, stride: 0, leanX: 4 }),
];

export const Scene04_Rule2WarmMug: React.FC<SceneProps> = ({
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
    endScale: 1.05,
    panXStart: 36,
    panXEnd: -36,
    impactTimes,
  });

  const rig = sampleRigTrack(SCENE04_TRACK, progress, durationSec, localSec);
  const k = HOUSE_BIBLE.KITCHEN;
  const bw = k.backWindow;
  const lampGeom = getPendulumConeGeometry(k.overheadLamp.anchorX, k.overheadLamp.anchorY, k.overheadLamp.cordLen, FY, localSec, 1.4, 420, impactTimes);

  const faucetOn = progress >= 0.24 && progress <= 0.44;
  const mugOnTable = progress >= 0.66;
  const chairPull = 54 * smoothstep(0.76, 0.86, progress);

  // UNSPOKEN REWATCH EASTER EGG (8.4s..10.2s): basement door cracks 12px & pale fingers touch the jamb silently!
  const eeIn = smoothstep(8.2, 8.75, localSec);
  const eeOut = 1 - smoothstep(9.75, 10.35, localSec);
  const eeAmt = clamp(eeIn * eeOut, 0, 1);

  const fade = Math.max(clamp(1 - localSec / 0.38, 0, 1), clamp((localSec - (durationSec - 0.4)) / 0.4, 0, 1));

  return (
    <svg viewBox="0 0 1920 1080" width="1920" height="1080">
      <BacklitBackdrop idPrefix="s04" mode="night" lightOriginX={k.overheadLamp.anchorX} lightOriginY={340} />

      <ParallaxPlane cam={cam} depth={0.7}>
        <HouseWallBackdrop room="kitchen" />
        <RainWindowOverlay idPrefix="s04" x={bw.x} y={bw.y} w={bw.w} h={bw.h} tSec={localSec} seed={404} />
        <SwayingTreeShadow x={bw.x + 180} y={bw.y + 150} tSec={localSec} opacity={0.28} />
        <FogLayers idPrefix="s04" tSec={localSec} layer="background" />
      </ParallaxPlane>

      <ParallaxPlane cam={cam} depth={1.0}>
        <PerspectiveFloor
          idPrefix="s04"
          reflections={[
            { x: bw.x + bw.w * 0.5 + 160, width: 320, color: '#7b96b4', opacity: 0.24 },
            { x: k.overheadLamp.anchorX, width: 300, color: '#e5d1b0', opacity: 0.22 },
          ]}
        />
        <WindowMoonShaft idPrefix="s04" winX={bw.x} winY={bw.y} winW={bw.w} winH={bw.h} slantX={180} intensity={0.76} />
        <VolumetricLamp idPrefix="s04" anchorX={k.overheadLamp.anchorX} cordLength={k.overheadLamp.cordLen} halfSpreadPx={420} tSec={localSec} temp="tungsten" intensity={0.82} dips={dips} />

        <KitchenArchitecture
          tSec={localSec}
          basementCrackPx={eeAmt * 12}
          easterEggFingers={eeAmt}
          chairPullPx={chairPull}
          showDecoyMug={mugOnTable}
          faucetRunning={faucetOn}
        />
        <HangingCoat hookX={k.coatHook.x} hookY={k.coatHook.y} tSec={localSec} impulseTimes={impactTimes} />
        {mugOnTable && <MugSteam x={k.table.decoyMugGrab.x} y={k.table.y - 26} tSec={localSec} intensity={1} />}

        <OrganicRig
          idPrefix="s04-p"
          hip={rig.hip}
          shoulder={rig.shoulder}
          headTiltDeg={rig.headTiltDeg}
          facing={rig.facing}
          fFoot={rig.fFoot}
          bFoot={rig.bFoot}
          fHandTarget={rig.fHand}
          bHandTarget={rig.bHand}
          floorY={FY}
          lampPos={{ x: lampGeom.bulbX, y: lampGeom.bulbY }}
          lampTemp="warm"
        />

        <DustMotes seed={1404} tSec={localSec} cone={lampGeom.cone} color="#f3e6cf" />
      </ParallaxPlane>

      <ParallaxPlane cam={cam} depth={1.34}>
        <FogLayers idPrefix="s04" tSec={localSec} layer="foreground" intensity={0.7} />
        <ForegroundFrameSilhouettes idPrefix="s04" leftType="none" rightType="doorframe" />
      </ParallaxPlane>

      <LetterboxCaption captions={captions} localSec={localSec} globalFrame={globalFrame} fadeOutBlack={fade} debugLabel={debugLabel} />
    </svg>
  );
};
