import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { buildSeatedPose, clamp, KeyframePose, lerp, sampleRigPose } from '../rigs/interpolation';
import { ArticulatedRig } from '../rigs/ArticulatedRig';
import { BedsideLamp, computeLampOpacity, DoorwayLightShaft, ElectricalDipWindow } from '../atmosphere/VolumetricLamp';
import { DustMotes } from '../atmosphere/DustMotes';
import { FogLayers } from '../atmosphere/FogLayers';
import { BacklitBackdrop, CameraRig } from '../atmosphere/CameraRig';
import { SceneProps } from './Scene01_ColdOpen';

const FLOOR_Y = 895;

// Hero seated near bedside lamp; reaches WITHOUT looking at door to click lamp brighter, then lowers gaze to knees
const RULE4_KF: KeyframePose[] = [
  { t: 0.0, pose: buildSeatedPose({ seatX: 640, seatY: 715, floorY: FLOOR_Y, facing: 1, scale: 1.05, leanX: 10, headTiltX: 18, handsOnKnees: true }) },
  { t: 0.22, pose: buildSeatedPose({ seatX: 640, seatY: 715, floorY: FLOOR_Y, facing: 1, scale: 1.05, leanX: 4, headTiltX: 14, headDropY: 6, bHandTarget: { x: 468, y: 638 } }) },
  // Clicks bedside lamp one notch brighter at t=0.28!
  { t: 0.30, pose: buildSeatedPose({ seatX: 635, seatY: 715, floorY: FLOOR_Y, facing: 1, scale: 1.05, leanX: -4, headTiltX: 12, headDropY: 10, bHandTarget: { x: 446, y: 618 } }) },
  { t: 0.44, pose: buildSeatedPose({ seatX: 640, seatY: 715, floorY: FLOOR_Y, facing: 1, scale: 1.05, leanX: 8, headTiltX: 16, headDropY: 14, handsOnKnees: true }) },
  // Lowers gaze calmly to knees as unblinking silhouette stays motionless in 2-inch crack
  { t: 0.66, pose: buildSeatedPose({ seatX: 640, seatY: 715, floorY: FLOOR_Y, facing: 1, scale: 1.05, leanX: 12, headTiltX: 12, headDropY: 26, handsOnKnees: true }) },
  { t: 0.85, pose: buildSeatedPose({ seatX: 640, seatY: 715, floorY: FLOOR_Y, facing: 1, scale: 1.05, leanX: 12, headTiltX: 10, headDropY: 28, handsOnKnees: true }) },
  { t: 1.0, pose: buildSeatedPose({ seatX: 640, seatY: 715, floorY: FLOOR_Y, facing: 1, scale: 1.05, leanX: 12, headTiltX: 10, headDropY: 28, handsOnKnees: true }) },
];

const DIPS: ElectricalDipWindow[] = [
  { startSec: 13.5, endSec: 15.2, minOpacity: 0.62 },
];

export const Scene07_Rule4Pupils: React.FC<SceneProps> = ({ durationFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tSec = frame / fps;
  const durationSec = durationFrames / fps;
  const progress = clamp(frame / Math.max(1, durationFrames - 1), 0, 1);

  const humanPose = sampleRigPose(RULE4_KF, progress, durationSec, { tSec, breathScale: 0.72 });
  // One click brighter right at t = 0.28!
  const lampClickBoost = progress < 0.28 ? 0.72 : lerp(0.72, 1.25, clamp((progress - 0.28) / 0.04, 0, 1));
  const dipMult = computeLampOpacity(tSec, DIPS, 1);
  const inDip = tSec >= 13.5 && tSec <= 15.2;

  return (
    <g>
      <BacklitBackdrop
        idPrefix="s07"
        mode="night"
        crimsonWash={inDip ? 0.22 : progress > 0.35 ? 0.14 : 0.05}
        lightOriginX={440}
        lightOriginY={560}
      />
      <CameraRig progress={progress} tSec={tSec} startScale={1.0} endScale={1.055} originX={1160} originY={540}>
        <g>
          <rect x="0" y="76" width="1410" height="819" fill="#090c10" opacity="0.52" />

          {/* Bedroom Door cracked ajar by 2 inches (34px vertical gap revealing unblinking void face) */}
          <rect x="1392" y="190" width="22" height="705" fill="#17202b" />
          {/* Pitch-black gap interior */}
          <rect x="1414" y="190" width="38" height="705" fill="#020305" />
          {/* Motionless feathered anomaly face & uncontracting wide dark eye silhouette in the 2-inch crack */}
          <g opacity={0.94}>
            <ellipse cx="1434" cy="462" rx="18" ry="44" fill="#040608" />
            {/* Faint cold specular ring on unmoving eye — ZERO contraction when lamp clicks brighter */}
            <circle cx="1430" cy="454" r="6.5" fill="#020305" stroke="#5b6d82" strokeWidth="1.2" opacity={progress > 0.28 ? 0.72 : 0.35} />
            <circle cx="1430" cy="454" r="5.2" fill="#010203" />
          </g>
          {/* Door slab edge angled slightly open */}
          <rect x="1452" y="190" width="380" height="705" fill="#0d1218" stroke="#222d3a" strokeWidth="2" />
          <circle cx="1474" cy="575" r="9" fill="#3a4552" />

          {/* Nightstand & Bed */}
          <rect x="368" y="670" width="150" height="225" fill="#10151c" stroke="#1e2733" strokeWidth="1.5" />
          <rect x="528" y="710" width="250" height="72" rx="10" fill="#161d26" stroke="#242e3b" strokeWidth="1.5" />
          <rect x="528" y="778" width="250" height="117" fill="#0c1117" />

          <rect x="0" y={FLOOR_Y} width="1920" height="100" fill="#05070a" />
          <line x1="0" y1={FLOOR_Y} x2="1920" y2={FLOOR_Y} stroke="#1f2834" strokeWidth="2" />
        </g>

        <FogLayers idPrefix="s07" tSec={tSec} layer="background" opacity={0.78} />

        {/* Layer 2: Bedside Lamp boosting brighter + sharp 2-inch doorway shaft */}
        <DoorwayLightShaft
          idPrefix="s07-door"
          doorX={1414}
          doorTopY={190}
          doorBottomY={FLOOR_Y}
          gapWidth={38}
          direction={-1}
          reachPx={420}
          intensity={0.45 * dipMult}
        />
        <BedsideLamp
          idPrefix="s07-bedlamp"
          x={442}
          y={620}
          floorY={FLOOR_Y}
          intensity={lampClickBoost}
          tSec={tSec}
          dips={DIPS}
        />

        {/* Layer 3: Hero Rig */}
        <ArticulatedRig idPrefix="s07-hero" pose={humanPose} scale={1.05} variant="human" floorY={FLOOR_Y} />

        {/* Layer 4: Dust & Foreground Mist */}
        <DustMotes
          seed={707}
          tSec={tSec}
          lightCone={{ originX: 442, originY: 590, bottomLeftX: 120, bottomRightX: 820, floorY: FLOOR_Y }}
          lampBrightness={lampClickBoost * dipMult}
          driftBiasX={6}
        />
        <FogLayers idPrefix="s07" tSec={tSec} layer="foreground" opacity={0.85} />
      </CameraRig>
    </g>
  );
};
