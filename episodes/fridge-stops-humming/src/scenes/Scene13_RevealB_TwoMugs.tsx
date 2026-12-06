import React from 'react';
import { HOUSE_BIBLE } from '../HOUSE_BIBLE';
import { clamp, makeStandingKeyframe, RigKeyframe, sampleRigTrack, smoothstep } from '../rigs/interpolation';
import { OrganicRig } from '../rigs/OrganicRig';
import { BacklitBackdrop, computeCameraState, ForegroundFrameSilhouettes, ParallaxPlane } from '../atmosphere/CameraRig';
import { PerspectiveFloor } from '../atmosphere/PerspectiveFloor';
import { getPendulumConeGeometry, VolumetricLamp, WindowMoonShaft } from '../atmosphere/VolumetricLamp';
import { HangingCoat, MugSteam } from '../atmosphere/AmbientMotion';
import { DustMotes } from '../atmosphere/DustMotes';
import { FogLayers } from '../atmosphere/FogLayers';
import { LetterboxCaption } from '../atmosphere/LetterboxCaption';
import { HouseWallBackdrop, KitchenArchitecture, SceneProps } from './RoomProps';

const FY = HOUSE_BIBLE.FLOOR_Y;
export const SCENE13_TRACK: RigKeyframe[] = [
  makeStandingKeyframe({ t: 0.0, cx: 995, floorY: FY, facing: 1, leanX: 6, headTiltDeg: 8 }),
  makeStandingKeyframe({ t: 0.35, cx: 1030, floorY: FY, facing: 1, leanX: 16, headTiltDeg: 18 }),
  // Freezes dead still staring at the second steaming mug!
  makeStandingKeyframe({ t: 1.0, cx: 1030, floorY: FY, facing: 1, leanX: 16, headTiltDeg: 20 }),
];

export const Scene13_RevealB_TwoMugs: React.FC<SceneProps> = ({
  localSec,
  globalFrame,
  durationSec,
  progress,
  captions,
  impactTimes,
  debugLabel,
}) => {
  // Slow chilling push-in 1.00x -> 1.06x centered on the oak kitchen table & TWO MUGS!
  const cam = computeCameraState({
    progress,
    tSec: localSec,
    startScale: 1.06,
    endScale: 1.19,
    panXStart: -110,
    panXEnd: -195,
    originX: 1320,
    originY: 660,
    impactTimes,
  });

  const rig = sampleRigTrack(SCENE13_TRACK, progress, durationSec, localSec, { breathScale: 0.35 });
  const k = HOUSE_BIBLE.KITCHEN;
  const bw = k.backWindow;
  const dread = smoothstep(3.8, 10.5, localSec);
  const lampGeom = getPendulumConeGeometry(k.overheadLamp.anchorX, k.overheadLamp.anchorY, k.overheadLamp.cordLen, FY, localSec, 0.9, 390, impactTimes);
  const fade = Math.max(clamp(1 - localSec / 0.42, 0, 1), clamp((localSec - (durationSec - 0.42)) / 0.42, 0, 1));

  return (
    <svg viewBox="0 0 1920 1080" width="1920" height="1080">
      <BacklitBackdrop idPrefix="s13" mode="predawn" crimsonWash={dread * 0.19} lightOriginX={1340} lightOriginY={420} />

      <ParallaxPlane cam={cam} depth={0.7}>
        <HouseWallBackdrop room="kitchen" rimColor="#8da3ba" wallTint="#16202c" />
        <FogLayers idPrefix="s13" tSec={localSec} layer="background" intensity={0.8} />
      </ParallaxPlane>

      <ParallaxPlane cam={cam} depth={1.0}>
        {/* Damp oak condensation footprints leading from basement door straight to owner's seat! */}
        <PerspectiveFloor
          idPrefix="s13"
          reflections={[
            { x: bw.x + bw.w * 0.5 + 140, width: 340, color: '#adc6e0', opacity: 0.28 },
            { x: k.overheadLamp.anchorX, width: 260, color: '#e5d1b0', opacity: 0.20 },
          ]}
          dampFootprints={true}
          footprintReveal={smoothstep(4.2, 11.0, localSec)}
        />
        <WindowMoonShaft idPrefix="s13" winX={bw.x} winY={bw.y} winW={bw.w} winH={bw.h} slantX={160} intensity={0.84} morningTint={true} />
        <VolumetricLamp idPrefix="s13" anchorX={k.overheadLamp.anchorX} cordLength={k.overheadLamp.cordLen} halfSpreadPx={390} tSec={localSec} temp="tungsten" intensity={0.55} />

        <KitchenArchitecture
          tSec={localSec}
          morning={true}
          chairPullPx={0}
          showDecoyMug={true}
          showSecondChippedMug={true}
          fridgeLedOn={true}
        />
        <HangingCoat hookX={k.coatHook.x} hookY={k.coatHook.y} tSec={localSec} />

        {/* VISUAL PROOF: Clean decoy mug is STONE COLD (0 steam); SECOND CHIPPED MUG at your breakfast seat is STILL STEAMING! */}
        <MugSteam x={k.table.breakfastMugPos.x} y={k.table.y - 28} tSec={localSec} intensity={1.0} />

        <OrganicRig
          idPrefix="s13-p"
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
          lampTemp="cold"
          eyeGlintOpacity={dread * 0.55}
        />

        <DustMotes seed={2313} tSec={localSec} cone={lampGeom.cone} color="#e6eef7" />
      </ParallaxPlane>

      <ParallaxPlane cam={cam} depth={1.34}>
        <ForegroundFrameSilhouettes idPrefix="s13" leftType="doorframe" rightType="chairback" />
      </ParallaxPlane>

      <LetterboxCaption captions={captions} localSec={localSec} globalFrame={globalFrame} fadeOutBlack={fade} debugLabel={debugLabel} />
    </svg>
  );
};
