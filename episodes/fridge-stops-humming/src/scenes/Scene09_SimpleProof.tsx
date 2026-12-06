import React from 'react';
import { HOUSE_BIBLE } from '../HOUSE_BIBLE';
import { clamp, lerp, smoothstep } from '../rigs/interpolation';
import { BacklitBackdrop, computeCameraState, ForegroundFrameSilhouettes, ParallaxPlane } from '../atmosphere/CameraRig';
import { PerspectiveFloor } from '../atmosphere/PerspectiveFloor';
import { getPendulumConeGeometry, VolumetricLamp, WindowMoonShaft } from '../atmosphere/VolumetricLamp';
import { HangingCoat, MugSteam, RainWindowOverlay, SwayingTreeShadow } from '../atmosphere/AmbientMotion';
import { DustMotes } from '../atmosphere/DustMotes';
import { FogLayers } from '../atmosphere/FogLayers';
import { LetterboxCaption } from '../atmosphere/LetterboxCaption';
import { HouseWallBackdrop, KitchenArchitecture, SceneProps } from './RoomProps';

export const Scene09_SimpleProof: React.FC<SceneProps> = ({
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
    endScale: 1.065,
    panXStart: 40,
    panXEnd: -44,
    impactTimes,
  });

  const k = HOUSE_BIBLE.KITCHEN;
  const bw = k.backWindow;
  const FY = HOUSE_BIBLE.FLOOR_Y;
  const lampGeom = getPendulumConeGeometry(k.overheadLamp.anchorX, k.overheadLamp.anchorY, k.overheadLamp.cordLen, FY, localSec, 1.5, 430, impactTimes);

  // Mid-scene sunrise-proof beat: chair turns around to face straight toward the stairs!
  const turnedTowardStairs = progress >= 0.56;
  const chairPull = lerp(54, 78, smoothstep(0.45, 0.72, progress));
  const fade = Math.max(clamp(1 - localSec / 0.38, 0, 1), clamp((localSec - (durationSec - 0.4)) / 0.4, 0, 1));

  return (
    <svg viewBox="0 0 1920 1080" width="1920" height="1080">
      <BacklitBackdrop idPrefix="s09" mode="night" crimsonWash={0.09 * smoothstep(0.55, 0.85, progress)} lightOriginX={1335} lightOriginY={360} />

      <ParallaxPlane cam={cam} depth={0.7}>
        <HouseWallBackdrop room="kitchen" />
        <RainWindowOverlay idPrefix="s09" x={bw.x} y={bw.y} w={bw.w} h={bw.h} tSec={localSec} seed={909} />
        <SwayingTreeShadow x={bw.x + 170} y={bw.y + 150} tSec={localSec} opacity={0.28} />
        <FogLayers idPrefix="s09" tSec={localSec} layer="background" />
      </ParallaxPlane>

      <ParallaxPlane cam={cam} depth={1.0}>
        <PerspectiveFloor
          idPrefix="s09"
          reflections={[
            { x: bw.x + bw.w * 0.5 + 150, width: 320, color: '#8ca9c8', opacity: 0.25 },
            { x: k.overheadLamp.anchorX, width: 290, color: '#e6d3b3', opacity: 0.24 },
          ]}
        />
        <WindowMoonShaft idPrefix="s09" winX={bw.x} winY={bw.y} winW={bw.w} winH={bw.h} slantX={170} intensity={0.82} />
        <VolumetricLamp idPrefix="s09" anchorX={k.overheadLamp.anchorX} cordLength={k.overheadLamp.cordLen} halfSpreadPx={430} tSec={localSec} temp="tungsten" intensity={0.85} dips={dips} impulseTimes={impactTimes} />

        <KitchenArchitecture
          tSec={localSec}
          chairPullPx={chairPull}
          chairFaceStairs={turnedTowardStairs}
          showDecoyMug={true}
        />
        <HangingCoat hookX={k.coatHook.x} hookY={k.coatHook.y} tSec={localSec} impulseTimes={impactTimes} />
        <MugSteam x={k.table.decoyMugGrab.x} y={k.table.y - 26} tSec={localSec} intensity={0.62} />

        <DustMotes seed={1909} tSec={localSec} cone={lampGeom.cone} color="#f3e6cf" knockTimes={impactTimes} />
      </ParallaxPlane>

      <ParallaxPlane cam={cam} depth={1.34}>
        <ForegroundFrameSilhouettes idPrefix="s09" leftType="doorframe" rightType="chairback" />
      </ParallaxPlane>

      <LetterboxCaption captions={captions} localSec={localSec} globalFrame={globalFrame} fadeOutBlack={fade} debugLabel={debugLabel} />
    </svg>
  );
};
