import React from 'react';
import { HOUSE_BIBLE } from '../HOUSE_BIBLE';
import { clamp, smoothstep } from '../rigs/interpolation';
import { OldDogRig } from '../rigs/OrganicRig';
import { BacklitBackdrop, computeCameraState, ForegroundFrameSilhouettes, ParallaxPlane } from '../atmosphere/CameraRig';
import { PerspectiveFloor } from '../atmosphere/PerspectiveFloor';
import { DoorwayLightShaft, getPendulumConeGeometry, VolumetricLamp } from '../atmosphere/VolumetricLamp';
import { MugSteam } from '../atmosphere/AmbientMotion';
import { DustMotes } from '../atmosphere/DustMotes';
import { FogLayers } from '../atmosphere/FogLayers';
import { LetterboxCaption } from '../atmosphere/LetterboxCaption';
import { HouseWallBackdrop, SceneProps } from './RoomProps';

export const Scene05_Rule3OldDog: React.FC<SceneProps> = ({
  localSec,
  globalFrame,
  durationSec,
  progress,
  captions,
  dips,
  impactTimes,
  debugLabel,
}) => {
  // Low-angle intimate push-in keeping dog in left third and distant pulled-out kitchen chair in right third!
  const cam = computeCameraState({
    progress,
    tSec: localSec,
    startScale: 1.0,
    endScale: 1.06,
    panXStart: -16,
    panXEnd: 24,
    originX: 860,
    originY: 720,
    impactTimes,
  });

  const FY = HOUSE_BIBLE.FLOOR_Y;
  const chinDown = smoothstep(4.2, 8.8, localSec);
  const lampGeom = getPendulumConeGeometry(1420, 76, 175, FY, localSec, 1.1, 370, impactTimes);
  const fade = Math.max(clamp(1 - localSec / 0.38, 0, 1), clamp((localSec - (durationSec - 0.4)) / 0.4, 0, 1));

  return (
    <svg viewBox="0 0 1920 1080" width="1920" height="1080">
      <BacklitBackdrop idPrefix="s05" mode="night" lightOriginX={1380} lightOriginY={460} />

      <ParallaxPlane cam={cam} depth={0.7}>
        <HouseWallBackdrop room="kitchen" />
        {/* Archway framing kitchen table in depth */}
        <path d="M 1020 76 L 1920 76 L 1920 888 L 1760 888 L 1760 220 Q 1440 165 1120 220 L 1120 888 L 1020 888 Z" fill="#0b1017" stroke="#2c3d51" strokeWidth="2" />
        <FogLayers idPrefix="s05" tSec={localSec} layer="background" intensity={1.0} />
      </ParallaxPlane>

      <ParallaxPlane cam={cam} depth={1.0}>
        <PerspectiveFloor
          idPrefix="s05"
          reflections={[
            { x: 1420, width: 340, color: '#9ab7d6', opacity: 0.28 },
            { x: 640, width: 280, color: '#708aa6', opacity: 0.16 },
          ]}
        />
        <VolumetricLamp idPrefix="s05" anchorX={1420} cordLength={175} halfSpreadPx={370} tSec={localSec} temp="cold" intensity={0.88} dips={dips} />
        <DoorwayLightShaft idPrefix="s05" doorX={1120} doorTopY={220} doorBottomY={FY} gapWidth={16} direction={-1} reachPx={580} intensity={0.62} />

        {/* Distant kitchen table + pulled-out chair + steaming decoy mug (Clue 3!) */}
        <g transform="translate(1240, 680) scale(0.86)">
          <rect x="0" y="0" width="380" height="20" rx="2" fill="#182330" stroke="#7c96b2" strokeWidth="1.6" />
          <rect x="24" y="20" width="16" height="222" fill="#0f161f" />
          <rect x="336" y="20" width="16" height="222" fill="#0f161f" />
          {/* Decoy mug */}
          <rect x="290" y="-24" width="24" height="24" rx="2" fill="#c7d5e3" />
          <MugSteam x={302} y={-26} tSec={localSec} intensity={0.95} />
          {/* Pulled-out chair facing back window */}
          <g transform="translate(362, 0)">
            <rect x="30" y="-42" width="13" height="284" rx="2" fill="#111923" stroke="#7892ae" strokeWidth="1.4" />
            <rect x="-42" y="76" width="84" height="14" fill="#16212e" stroke="#6c86a2" strokeWidth="1.2" />
            <rect x="-36" y="90" width="11" height="152" fill="#0d141d" />
          </g>
        </g>

        {/* Bottom stair nosings at far left */}
        <path d="M 0 580 L 185 580 L 185 680 L 295 680 L 295 785 L 405 785 L 405 892 L 0 892 Z" fill="#0c121a" stroke="#2c3d50" strokeWidth="1.5" />
        <line x1="0" y1="580" x2="185" y2="580" stroke="#738ea9" strokeWidth="2" opacity="0.65" />
        <line x1="185" y1="680" x2="295" y2="680" stroke="#738ea9" strokeWidth="2" opacity="0.65" />
        <line x1="295" y1="785" x2="405" y2="785" stroke="#738ea9" strokeWidth="2" opacity="0.65" />

        {/* PET ANCHOR: Sculpted Old Dog lowering his chin flat to oak floor, silent, staring straight at pulled-out chair */}
        <OldDogRig
          idPrefix="s05"
          x={650}
          floorY={FY}
          facing={1}
          scale={1.42}
          tSec={localSec}
          chinDownAmount={chinDown}
          eyeGlint={0.55 + 0.25 * chinDown}
          tailSway={0.0}
          lampTemp="cold"
        />

        <DustMotes seed={1505} tSec={localSec} cone={lampGeom.cone} color="#dce8f5" />
      </ParallaxPlane>

      <ParallaxPlane cam={cam} depth={1.35}>
        <FogLayers idPrefix="s05" tSec={localSec} layer="foreground" intensity={0.9} />
        <ForegroundFrameSilhouettes idPrefix="s05" leftType="stairpost" rightType="none" />
      </ParallaxPlane>

      <LetterboxCaption captions={captions} localSec={localSec} globalFrame={globalFrame} fadeOutBlack={fade} debugLabel={debugLabel} />
    </svg>
  );
};
