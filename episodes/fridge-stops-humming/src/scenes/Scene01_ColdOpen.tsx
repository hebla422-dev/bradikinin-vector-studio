import React from 'react';
import { HOUSE_BIBLE } from '../HOUSE_BIBLE';
import { clamp, smoothstep } from '../rigs/interpolation';
import { BacklitBackdrop, computeCameraState, ForegroundFrameSilhouettes, ParallaxPlane } from '../atmosphere/CameraRig';
import { PerspectiveFloor } from '../atmosphere/PerspectiveFloor';
import { BedsideLamp, CeilingFanShadows, DoorwayLightShaft, WindowMoonShaft } from '../atmosphere/VolumetricLamp';
import { DampedCurtain, PassingHeadlights, RainWindowOverlay, SwayingTreeShadow } from '../atmosphere/AmbientMotion';
import { DustMotes } from '../atmosphere/DustMotes';
import { FogLayers } from '../atmosphere/FogLayers';
import { LetterboxCaption } from '../atmosphere/LetterboxCaption';
import { BedroomDoor, BedroomFurniture, BedroomWindow, HouseWallBackdrop, SceneProps } from './RoomProps';

export const Scene01_ColdOpen: React.FC<SceneProps> = ({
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
    endScale: 1.048,
    panXStart: -22,
    panXEnd: 18,
    impactTimes,
  });

  // Visible environment shift within 0.4s as fridge hum clicks off & room settles dimmer
  const lampDim = 0.96 - 0.16 * smoothstep(0.15, 0.55, localSec);
  const w = HOUSE_BIBLE.BEDROOM.window;
  const bl = HOUSE_BIBLE.BEDROOM.bedsideLamp;
  const dr = HOUSE_BIBLE.BEDROOM.door;

  // Frame 0 starts immediately bright (zero slow fade from black!); crisp 12f fade out at end
  const fadeOut = clamp((localSec - (durationSec - 0.4)) / 0.4, 0, 1);

  return (
    <svg viewBox="0 0 1920 1080" width="1920" height="1080">
      <BacklitBackdrop idPrefix="s01" mode="night" lightOriginX={794} lightOriginY={540} />

      {/* Plane 1: Deep Background (0.7x parallax) */}
      <ParallaxPlane cam={cam} depth={0.7}>
        <HouseWallBackdrop room="bedroom" rimColor="#6e86a0" />
        <BedroomWindow />
        <RainWindowOverlay idPrefix="s01" x={w.x} y={w.y} w={w.w} h={w.h} tSec={localSec} seed={101} />
        <SwayingTreeShadow x={w.x + 120} y={w.y + 180} tSec={localSec} opacity={0.26} />
        <PassingHeadlights idPrefix="s01" tSec={localSec} passStartSec={7.8} passDurationSec={4.4} />
        <FogLayers idPrefix="s01" tSec={localSec} layer="background" intensity={0.9} />
      </ParallaxPlane>

      {/* Plane 2 & 3: Volumetric Dual-Temp Lighting + Midground Bedroom Props (1.0x) */}
      <ParallaxPlane cam={cam} depth={1.0}>
        <PerspectiveFloor
          idPrefix="s01"
          reflections={[
            { x: w.x + w.w * 0.5 + 240, width: 280, color: '#7b96b4', opacity: 0.24 },
            { x: bl.x, width: 220, color: '#e6d3b3', opacity: 0.28 * lampDim },
            { x: dr.x, width: 120, color: '#8ca7c5', opacity: 0.18 },
          ]}
        />
        <WindowMoonShaft idPrefix="s01" winX={w.x} winY={w.y} winW={w.w} winH={w.h} slantX={310} intensity={0.86} />
        <DoorwayLightShaft idPrefix="s01" doorX={dr.x - 3} doorTopY={dr.y} doorBottomY={HOUSE_BIBLE.FLOOR_Y} gapWidth={8} direction={-1} reachPx={420} intensity={0.78} />
        <CeilingFanShadows cx={HOUSE_BIBLE.BEDROOM.ceilingFan.cx} cy={HOUSE_BIBLE.BEDROOM.ceilingFan.cy} tSec={localSec} revPerSec={0.20} />

        <BedroomFurniture personInBed={true} sheetPulledUp={smoothstep(14.5, 18.2, localSec)} />
        <BedsideLamp idPrefix="s01" x={bl.x} y={bl.y} intensity={lampDim} tSec={localSec} dips={dips} />
        <BedroomDoor crackPx={6} />
        <DampedCurtain x={w.x - 10} y={w.y - 10} h={w.h + 44} side={1} tSec={localSec} />
        <DampedCurtain x={w.x + w.w + 10} y={w.y - 10} h={w.h + 44} side={-1} tSec={localSec} />

        <DustMotes
          seed={1101}
          tSec={localSec}
          cone={{ originX: bl.x, originY: bl.y - 30, bottomLeftX: bl.x - 310, bottomRightX: bl.x + 310, floorY: HOUSE_BIBLE.FLOOR_Y }}
          color="#f3e6cf"
        />
      </ParallaxPlane>

      {/* Plane 4: Extreme Foreground Framing (1.32x parallax) + Grain + Inter Light Captions */}
      <ParallaxPlane cam={cam} depth={1.32}>
        <FogLayers idPrefix="s01" tSec={localSec} layer="foreground" intensity={0.8} />
        <ForegroundFrameSilhouettes idPrefix="s01" leftType="bedpost" rightType="doorframe" />
      </ParallaxPlane>

      <LetterboxCaption captions={captions} localSec={localSec} globalFrame={globalFrame} fadeOutBlack={fadeOut} debugLabel={debugLabel} />
    </svg>
  );
};
