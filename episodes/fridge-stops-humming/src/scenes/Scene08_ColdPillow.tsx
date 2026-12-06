import React from 'react';
import { HOUSE_BIBLE } from '../HOUSE_BIBLE';
import { clamp, smoothstep } from '../rigs/interpolation';
import { BacklitBackdrop, computeCameraState, ForegroundFrameSilhouettes, ParallaxPlane } from '../atmosphere/CameraRig';
import { PerspectiveFloor } from '../atmosphere/PerspectiveFloor';
import { BedsideLamp, CeilingFanShadows, getPendulumConeGeometry, VolumetricLamp, WindowMoonShaft } from '../atmosphere/VolumetricLamp';
import { DampedCurtain, RainWindowOverlay, SwayingTreeShadow } from '../atmosphere/AmbientMotion';
import { DustMotes } from '../atmosphere/DustMotes';
import { FogLayers } from '../atmosphere/FogLayers';
import { LetterboxCaption } from '../atmosphere/LetterboxCaption';
import { BedroomDoor, BedroomFurniture, BedroomWindow, HouseWallBackdrop, SceneProps } from './RoomProps';

export const Scene08_ColdPillow: React.FC<SceneProps> = ({
  localSec,
  globalFrame,
  durationSec,
  progress,
  captions,
  dips,
  impactTimes,
  debugLabel,
}) => {
  // Audio-reactive micro-jolt on chair_scrape_wood (~11.4s)!
  const cam = computeCameraState({
    progress,
    tSec: localSec,
    startScale: 1.04,
    endScale: 1.09,
    panXStart: 42,
    panXEnd: 12,
    originX: 620,
    originY: 640,
    impactTimes,
  });

  const w = HOUSE_BIBLE.BEDROOM.window;
  const bl = HOUSE_BIBLE.BEDROOM.bedsideLamp;
  const FY = HOUSE_BIBLE.FLOOR_Y;
  const flipped = localSec >= 2.2;
  const sheetUp = smoothstep(2.4, 5.2, localSec);
  const hallBulb = getPendulumConeGeometry(1320, 76, 130, FY, localSec, 1.3, 350, impactTimes);
  const fade = Math.max(clamp(1 - localSec / 0.38, 0, 1), clamp((localSec - (durationSec - 0.4)) / 0.4, 0, 1));

  return (
    <svg viewBox="0 0 1920 1080" width="1920" height="1080">
      <BacklitBackdrop idPrefix="s08" mode="night" crimsonWash={0.10 * smoothstep(10.5, 13.5, localSec)} lightOriginX={bl.x} lightOriginY={540} />

      <ParallaxPlane cam={cam} depth={0.7}>
        <HouseWallBackdrop room="bedroom" />
        <BedroomWindow />
        <RainWindowOverlay idPrefix="s08" x={w.x} y={w.y} w={w.w} h={w.h} tSec={localSec} seed={808} />
        <SwayingTreeShadow x={w.x + 125} y={w.y + 175} tSec={localSec} opacity={0.28} />
        <FogLayers idPrefix="s08" tSec={localSec} layer="background" />
      </ParallaxPlane>

      <ParallaxPlane cam={cam} depth={1.0}>
        <PerspectiveFloor
          idPrefix="s08"
          reflections={[
            { x: bl.x, width: 240, color: '#e5d1b0', opacity: 0.22 },
            { x: w.x + 280, width: 260, color: '#7b96b4', opacity: 0.22 },
          ]}
        />
        <WindowMoonShaft idPrefix="s08" winX={w.x} winY={w.y} winW={w.w} winH={w.h} slantX={280} intensity={0.74} />
        <VolumetricLamp idPrefix="s08" anchorX={1320} cordLength={130} halfSpreadPx={350} tSec={localSec} temp="cold" intensity={0.42} dips={dips} impulseTimes={impactTimes} />
        <CeilingFanShadows cx={HOUSE_BIBLE.BEDROOM.ceilingFan.cx} cy={HOUSE_BIBLE.BEDROOM.ceilingFan.cy} tSec={localSec} revPerSec={0.18} />

        <BedroomFurniture personInBed={true} pillowFlipped={flipped} sheetPulledUp={sheetUp} />
        <BedsideLamp idPrefix="s08" x={bl.x} y={bl.y} intensity={0.68} tSec={localSec} dips={dips} />
        <BedroomDoor crackPx={0} deadboltLocked={true} />
        <DampedCurtain x={w.x - 10} y={w.y - 10} h={w.h + 44} side={1} tSec={localSec} impulseTimes={impactTimes} />

        {/* Audio-reactive dislodged ceiling dust falling into beam on downstairs chair scrape! */}
        <DustMotes seed={1808} tSec={localSec} cone={hallBulb.cone} color="#e6edf5" knockTimes={impactTimes} />
      </ParallaxPlane>

      <ParallaxPlane cam={cam} depth={1.34}>
        <FogLayers idPrefix="s08" tSec={localSec} layer="foreground" intensity={0.85} />
        <ForegroundFrameSilhouettes idPrefix="s08" leftType="bedpost" rightType="doorframe" />
      </ParallaxPlane>

      <LetterboxCaption captions={captions} localSec={localSec} globalFrame={globalFrame} fadeOutBlack={fade} debugLabel={debugLabel} />
    </svg>
  );
};
