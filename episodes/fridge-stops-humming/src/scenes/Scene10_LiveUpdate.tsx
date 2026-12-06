import React from 'react';
import { HOUSE_BIBLE } from '../HOUSE_BIBLE';
import { clamp, smoothstep } from '../rigs/interpolation';
import { BacklitBackdrop, computeCameraState, ForegroundFrameSilhouettes, ParallaxPlane } from '../atmosphere/CameraRig';
import { PerspectiveFloor } from '../atmosphere/PerspectiveFloor';
import { getPendulumConeGeometry, VolumetricLamp } from '../atmosphere/VolumetricLamp';
import { HangingCoat, RainWindowOverlay } from '../atmosphere/AmbientMotion';
import { DustMotes } from '../atmosphere/DustMotes';
import { FogLayers } from '../atmosphere/FogLayers';
import { LetterboxCaption } from '../atmosphere/LetterboxCaption';
import { HouseWallBackdrop, KitchenArchitecture, SceneProps } from './RoomProps';

export const Scene10_LiveUpdate: React.FC<SceneProps> = ({
  localSec,
  globalFrame,
  durationSec,
  progress,
  captions,
  dips,
  impactTimes,
  freezeWindow,
  debugLabel,
}) => {
  // Tight framing on frosted basement door + kitchen counter with ABRUPT CAMERA FREEZE during 2.0s dead-air dip!
  const cam = computeCameraState({
    progress,
    tSec: localSec,
    startScale: 1.12,
    endScale: 1.22,
    panXStart: 165,
    panXEnd: 120,
    originX: 520,
    originY: 500,
    freezeWindow,
    impactTimes,
  });

  const k = HOUSE_BIBLE.KITCHEN;
  const bw = k.backWindow;
  const FY = HOUSE_BIBLE.FLOOR_Y;
  const inFreeze = Boolean(freezeWindow && localSec >= freezeWindow[0] && localSec <= freezeWindow[1]);

  // Feathered pitch-black silhouette rises right behind frosted basement glass during the exact dead-air dip!
  const silPeak = freezeWindow
    ? smoothstep(freezeWindow[0] - 0.15, freezeWindow[0] + 0.45, localSec) * (1 - 0.25 * smoothstep(freezeWindow[1] + 4.5, durationSec, localSec))
    : smoothstep(4.5, 5.5, localSec);

  const crim = clamp(silPeak * 0.22, 0, 0.24);
  const lampGeom = getPendulumConeGeometry(480, 76, 148, FY, localSec, inFreeze ? 0.25 : 1.7, 390, impactTimes);
  const fade = Math.max(clamp(1 - localSec / 0.35, 0, 1), clamp((localSec - (durationSec - 0.42)) / 0.42, 0, 1));

  return (
    <svg viewBox="0 0 1920 1080" width="1920" height="1080">
      <BacklitBackdrop idPrefix="s10" mode="night" crimsonWash={crim} lightOriginX={480} lightOriginY={340} />

      <ParallaxPlane cam={cam} depth={0.7}>
        <HouseWallBackdrop room="kitchen" rimColor="#8f6f74" />
        <RainWindowOverlay idPrefix="s10" x={bw.x} y={bw.y} w={bw.w} h={bw.h} tSec={localSec} seed={1010} />
        <FogLayers idPrefix="s10" tSec={localSec} layer="background" intensity={1.1} />
      </ParallaxPlane>

      <ParallaxPlane cam={cam} depth={1.0}>
        <PerspectiveFloor
          idPrefix="s10"
          reflections={[
            { x: 480, width: 340, color: inFreeze ? '#c99393' : '#e5d1b0', opacity: inFreeze ? 0.16 : 0.26 },
            { x: k.basementDoor.x + 100, width: 170, color: '#6b84a0', opacity: 0.20 },
          ]}
        />
        <VolumetricLamp
          idPrefix="s10"
          anchorX={480}
          cordLength={148}
          halfSpreadPx={390}
          tSec={localSec}
          swayAmpDeg={inFreeze ? 0.25 : 1.7}
          temp={inFreeze ? 'crimson' : 'tungsten'}
          intensity={0.95}
          dips={dips}
          impulseTimes={impactTimes}
        />

        <KitchenArchitecture
          tSec={localSec}
          basementCrackPx={0}
          frostedSilhouetteOp={silPeak * 0.92}
          showDecoyMug={true}
          chairPullPx={64}
          chairFaceStairs={true}
        />
        <HangingCoat hookX={k.coatHook.x} hookY={k.coatHook.y} tSec={localSec} impulseTimes={impactTimes} eerieTwitchAt={freezeWindow?.[0]} />

        {/* Even during abrupt camera freeze, dust motes, rain & hanging coat stay quietly alive ("3 Moving Layers" Rule!) */}
        <DustMotes seed={2010} tSec={localSec} cone={lampGeom.cone} color={inFreeze ? '#f5d2d2' : '#f3e6cf'} knockTimes={impactTimes} />
      </ParallaxPlane>

      <ParallaxPlane cam={cam} depth={1.34}>
        <FogLayers idPrefix="s10" tSec={localSec} layer="foreground" intensity={0.95} />
        <ForegroundFrameSilhouettes idPrefix="s10" leftType="none" rightType="doorframe" />
      </ParallaxPlane>

      <LetterboxCaption captions={captions} localSec={localSec} globalFrame={globalFrame} fadeOutBlack={fade} debugLabel={debugLabel} />
    </svg>
  );
};
