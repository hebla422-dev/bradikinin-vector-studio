import React from 'react';
import { HOUSE_BIBLE } from '../HOUSE_BIBLE';
import { clamp, makeStandingKeyframe, RigKeyframe, sampleRigTrack } from '../rigs/interpolation';
import { OldDogRig, OrganicRig } from '../rigs/OrganicRig';
import { BacklitBackdrop, computeCameraState, ForegroundFrameSilhouettes, ParallaxPlane } from '../atmosphere/CameraRig';
import { PerspectiveFloor } from '../atmosphere/PerspectiveFloor';
import { WindowMoonShaft } from '../atmosphere/VolumetricLamp';
import { HangingCoat, RainWindowOverlay, SwayingTreeShadow } from '../atmosphere/AmbientMotion';
import { DustMotes } from '../atmosphere/DustMotes';
import { FogLayers } from '../atmosphere/FogLayers';
import { LetterboxCaption } from '../atmosphere/LetterboxCaption';
import { HouseWallBackdrop, KitchenArchitecture, SceneProps } from './RoomProps';

const FY = HOUSE_BIBLE.FLOOR_Y;
export const SCENE12_TRACK: RigKeyframe[] = [
  makeStandingKeyframe({ t: 0.0, cx: 430, floorY: FY, facing: 1, stride: 0.35 }),
  makeStandingKeyframe({ t: 0.32, cx: 640, floorY: FY, facing: 1, stride: -0.35 }),
  makeStandingKeyframe({ t: 0.62, cx: 840, floorY: FY, facing: 1, stride: 0, leanX: -4, headTiltDeg: -3 }),
  makeStandingKeyframe({ t: 1.0, cx: 920, floorY: FY, facing: 1, stride: 0, leanX: 4, headTiltDeg: 2 }),
];

export const Scene12_RevealA_QuietMorning: React.FC<SceneProps> = ({
  localSec,
  globalFrame,
  durationSec,
  progress,
  captions,
  impactTimes,
  debugLabel,
}) => {
  const cam = computeCameraState({
    progress,
    tSec: localSec,
    startScale: 1.0,
    endScale: 1.045,
    panXStart: 22,
    panXEnd: -28,
    impactTimes,
  });

  const rig = sampleRigTrack(SCENE12_TRACK, progress, durationSec, localSec);
  const k = HOUSE_BIBLE.KITCHEN;
  const bw = k.backWindow;
  const fade = Math.max(clamp(1 - localSec / 0.42, 0, 1), clamp((localSec - (durationSec - 0.42)) / 0.42, 0, 1));

  return (
    <svg viewBox="0 0 1920 1080" width="1920" height="1080">
      <BacklitBackdrop idPrefix="s12" mode="morning" lightOriginX={1360} lightOriginY={320} />

      <ParallaxPlane cam={cam} depth={0.7}>
        <HouseWallBackdrop room="kitchen" rimColor="#8aa6c2" wallTint="#1a2634" />
        <RainWindowOverlay idPrefix="s12" x={bw.x} y={bw.y} w={bw.w} h={bw.h} tSec={localSec} seed={1212} intensity={0.22} />
        <SwayingTreeShadow x={bw.x + 170} y={bw.y + 150} tSec={localSec} opacity={0.14} />
        <FogLayers idPrefix="s12" tSec={localSec} layer="background" intensity={0.55} />
      </ParallaxPlane>

      <ParallaxPlane cam={cam} depth={1.0}>
        <PerspectiveFloor
          idPrefix="s12"
          reflections={[{ x: bw.x + bw.w * 0.5 + 150, width: 380, color: '#c4daf0', opacity: 0.34 }]}
        />
        <WindowMoonShaft idPrefix="s12" winX={bw.x} winY={bw.y} winW={bw.w} winH={bw.h} slantX={180} intensity={1.05} morningTint={true} />

        {/* Chair pushed neatly back in, fridge LED softly on, dog curled calmly by doorway */}
        <KitchenArchitecture
          tSec={localSec}
          morning={true}
          chairPullPx={0}
          chairFaceStairs={false}
          showDecoyMug={true}
          showSecondChippedMug={true}
          fridgeLedOn={true}
          rimColor="#9fbcd6"
        />
        <HangingCoat hookX={k.coatHook.x} hookY={k.coatHook.y} tSec={localSec} />
        <OldDogRig idPrefix="s12" x={235} floorY={FY} facing={1} scale={0.96} tSec={localSec} curledSleep={true} eyeGlint={0} />

        <OrganicRig
          idPrefix="s12-p"
          hip={rig.hip}
          shoulder={rig.shoulder}
          headTiltDeg={rig.headTiltDeg}
          facing={rig.facing}
          fFoot={rig.fFoot}
          bFoot={rig.bFoot}
          fHandTarget={rig.fHand}
          bHandTarget={rig.bHand}
          floorY={FY}
          lampPos={{ x: bw.x + bw.w * 0.5, y: bw.y + 120 }}
          lampTemp="cold"
        />

        <DustMotes
          seed={2212}
          tSec={localSec}
          cone={{ originX: bw.x + bw.w * 0.5, originY: bw.y, bottomLeftX: bw.x + 40, bottomRightX: bw.x + bw.w + 260, floorY: FY }}
          color="#eaf2fa"
        />
      </ParallaxPlane>

      <ParallaxPlane cam={cam} depth={1.32}>
        <ForegroundFrameSilhouettes idPrefix="s12" leftType="doorframe" rightType="none" />
      </ParallaxPlane>

      <LetterboxCaption captions={captions} localSec={localSec} globalFrame={globalFrame} fadeOutBlack={fade} debugLabel={debugLabel} />
    </svg>
  );
};
