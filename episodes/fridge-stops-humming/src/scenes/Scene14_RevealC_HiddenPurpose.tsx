import React from 'react';
import { HOUSE_BIBLE } from '../HOUSE_BIBLE';
import { clamp, lerp, smoothstep } from '../rigs/interpolation';
import { BacklitBackdrop, computeCameraState, ForegroundFrameSilhouettes, ParallaxPlane } from '../atmosphere/CameraRig';
import { PerspectiveFloor } from '../atmosphere/PerspectiveFloor';
import { getPendulumConeGeometry, VolumetricLamp, WindowMoonShaft } from '../atmosphere/VolumetricLamp';
import { HangingCoat, MugSteam } from '../atmosphere/AmbientMotion';
import { DustMotes } from '../atmosphere/DustMotes';
import { FogLayers } from '../atmosphere/FogLayers';
import { LetterboxCaption } from '../atmosphere/LetterboxCaption';
import { HouseWallBackdrop, KitchenArchitecture, SceneProps } from './RoomProps';

export const Scene14_RevealC_HiddenPurpose: React.FC<SceneProps> = ({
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
    startScale: 1.04,
    endScale: 1.14,
    panXStart: -40,
    panXEnd: -95,
    originX: 1260,
    originY: 640,
    impactTimes,
  });

  const k = HOUSE_BIBLE.KITCHEN;
  const bw = k.backWindow;
  const FY = HOUSE_BIBLE.FLOOR_Y;

  // Final 3.8s dead-air fade: single light cone dims to pitch black while the chair shifts back slightly on its own!
  const deadAirStart = durationSec - 3.7;
  const coneDim = 1 - 0.92 * smoothstep(deadAirStart, durationSec - 0.5, localSec);
  const finalBlack = smoothstep(durationSec - 1.35, durationSec - 0.08, localSec);
  const chairCreep = lerp(0, 26, smoothstep(9.1, 10.6, localSec)) + lerp(0, 14, smoothstep(deadAirStart + 0.3, deadAirStart + 1.8, localSec));

  const lampGeom = getPendulumConeGeometry(k.overheadLamp.anchorX, k.overheadLamp.anchorY, k.overheadLamp.cordLen, FY, localSec, 1.0, 380, impactTimes);
  const fadeIn = clamp(1 - localSec / 0.42, 0, 1);

  return (
    <svg viewBox="0 0 1920 1080" width="1920" height="1080">
      <BacklitBackdrop
        idPrefix="s14"
        mode="night"
        crimsonWash={0.23 * coneDim}
        lightOriginX={k.overheadLamp.anchorX}
        lightOriginY={380}
      />

      <ParallaxPlane cam={cam} depth={0.7}>
        <HouseWallBackdrop room="kitchen" rimColor="#8c6d73" />
        <FogLayers idPrefix="s14" tSec={localSec} layer="background" intensity={1.15 * coneDim} />
      </ParallaxPlane>

      <ParallaxPlane cam={cam} depth={1.0}>
        <PerspectiveFloor
          idPrefix="s14"
          reflections={[
            { x: k.overheadLamp.anchorX, width: 300, color: '#e5cfad', opacity: 0.24 * coneDim },
          ]}
          dampFootprints={true}
          footprintReveal={coneDim}
        />
        <WindowMoonShaft idPrefix="s14" winX={bw.x} winY={bw.y} winW={bw.w} winH={bw.h} slantX={150} intensity={0.48 * coneDim} />
        <VolumetricLamp
          idPrefix="s14"
          anchorX={k.overheadLamp.anchorX}
          cordLength={k.overheadLamp.cordLen}
          halfSpreadPx={380}
          tSec={localSec}
          temp="tungsten"
          intensity={0.92 * coneDim}
          impulseTimes={impactTimes}
        />

        <KitchenArchitecture
          tSec={localSec}
          basementCrackPx={8 * smoothstep(6.0, 11.5, localSec)}
          frostedSilhouetteOp={0.55 * coneDim}
          chairPullPx={chairCreep}
          showDecoyMug={true}
          showSecondChippedMug={true}
          fridgeLedOn={false}
        />
        {/* Hanging coat twitches once right before darkness swallows the frame */}
        <HangingCoat hookX={k.coatHook.x} hookY={k.coatHook.y} tSec={localSec} eerieTwitchAt={deadAirStart + 0.25} />
        <MugSteam x={k.table.breakfastMugPos.x} y={k.table.y - 28} tSec={localSec} intensity={0.95 * coneDim} />

        <DustMotes seed={2414} tSec={localSec} cone={lampGeom.cone} color="#f5e6d0" brightness={coneDim} knockTimes={impactTimes} />
      </ParallaxPlane>

      <ParallaxPlane cam={cam} depth={1.34}>
        <FogLayers idPrefix="s14" tSec={localSec} layer="foreground" intensity={0.9 * coneDim} />
        <ForegroundFrameSilhouettes idPrefix="s14" leftType="doorframe" rightType="doorframe" />
      </ParallaxPlane>

      <LetterboxCaption
        captions={captions}
        localSec={localSec}
        globalFrame={globalFrame}
        fadeOutBlack={Math.max(fadeIn, finalBlack)}
        debugLabel={debugLabel}
      />
    </svg>
  );
};
