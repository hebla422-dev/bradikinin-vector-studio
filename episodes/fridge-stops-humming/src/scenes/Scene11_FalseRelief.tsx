import React from 'react';
import { HOUSE_BIBLE } from '../HOUSE_BIBLE';
import { clamp, smoothstep } from '../rigs/interpolation';
import { OldDogRig } from '../rigs/OrganicRig';
import { BacklitBackdrop, computeCameraState, ForegroundFrameSilhouettes, ParallaxPlane } from '../atmosphere/CameraRig';
import { PerspectiveFloor } from '../atmosphere/PerspectiveFloor';
import { WindowMoonShaft } from '../atmosphere/VolumetricLamp';
import { DampedCurtain, PassingHeadlights, RainWindowOverlay, SwayingTreeShadow } from '../atmosphere/AmbientMotion';
import { DustMotes } from '../atmosphere/DustMotes';
import { FogLayers } from '../atmosphere/FogLayers';
import { LetterboxCaption } from '../atmosphere/LetterboxCaption';
import { BedroomWindow, HouseWallBackdrop, SceneProps } from './RoomProps';

export const Scene11_FalseRelief: React.FC<SceneProps> = ({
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
    endScale: 1.04,
    panXStart: -24,
    panXEnd: 24,
    impactTimes,
  });

  const w = HOUSE_BIBLE.BEDROOM.window;
  const FY = HOUSE_BIBLE.FLOOR_Y;
  const dawnWarmth = smoothstep(2.0, 18.0, localSec);
  const dogCurled = localSec >= 18.5;
  const chinLift = 1 - smoothstep(13.5, 18.2, localSec);
  const fade = Math.max(clamp(1 - localSec / 0.45, 0, 1), clamp((localSec - (durationSec - 0.45)) / 0.45, 0, 1));

  return (
    <svg viewBox="0 0 1920 1080" width="1920" height="1080">
      <BacklitBackdrop idPrefix="s11" mode="predawn" lightOriginX={460} lightOriginY={340} />

      <ParallaxPlane cam={cam} depth={0.7}>
        <HouseWallBackdrop room="bedroom" rimColor="#84a3c2" wallTint="#182433" />
        <BedroomWindow morning={true} />
        <RainWindowOverlay idPrefix="s11" x={w.x} y={w.y} w={w.w} h={w.h} tSec={localSec} seed={1111} intensity={0.42} />
        <SwayingTreeShadow x={w.x + 120} y={w.y + 165} tSec={localSec} opacity={0.18} />
        {/* Bread truck headlights sweeping gently across ceiling at 4:40 AM */}
        <PassingHeadlights idPrefix="s11" tSec={localSec} passStartSec={9.8} passDurationSec={5.0} warm={true} />
        <FogLayers idPrefix="s11" tSec={localSec} layer="background" intensity={0.65} />
      </ParallaxPlane>

      <ParallaxPlane cam={cam} depth={1.0}>
        <PerspectiveFloor
          idPrefix="s11"
          reflections={[
            { x: w.x + w.w * 0.5 + 310, width: 390, color: '#b7d0e8', opacity: 0.25 + dawnWarmth * 0.14 },
          ]}
        />
        <WindowMoonShaft idPrefix="s11" winX={w.x} winY={w.y} winW={w.w} winH={w.h} slantX={380} intensity={0.78 + dawnWarmth * 0.35} morningTint={true} />
        <DampedCurtain x={w.x - 10} y={w.y - 10} h={w.h + 44} side={1} tSec={localSec} />
        <DampedCurtain x={w.x + w.w + 10} y={w.y - 10} h={w.h + 44} side={-1} tSec={localSec} />

        {/* Quiet lower stair landing + peaceful old dog sighing & curling up to sleep! */}
        <path d="M 1420 560 L 1920 560 L 1920 892 L 1220 892 L 1220 790 L 1320 790 L 1320 675 L 1420 675 Z" fill="#101822" stroke="#364a61" strokeWidth="1.5" />
        <OldDogRig
          idPrefix="s11"
          x={960}
          floorY={FY}
          facing={-1}
          scale={1.32}
          tSec={localSec}
          chinDownAmount={chinLift}
          curledSleep={dogCurled}
          eyeGlint={dogCurled ? 0 : 0.3}
          tailSway={dogCurled ? 0 : 0.35}
          lampTemp="cold"
        />

        <DustMotes
          seed={2111}
          tSec={localSec}
          cone={{ originX: w.x + w.w * 0.5, originY: w.y, bottomLeftX: w.x + 120, bottomRightX: w.x + w.w + 420, floorY: FY }}
          color="#e2eef9"
        />
      </ParallaxPlane>

      <ParallaxPlane cam={cam} depth={1.32}>
        <ForegroundFrameSilhouettes idPrefix="s11" leftType="curtain" rightType="none" />
      </ParallaxPlane>

      <LetterboxCaption captions={captions} localSec={localSec} globalFrame={globalFrame} fadeOutBlack={fade} debugLabel={debugLabel} />
    </svg>
  );
};
