import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import scriptData from '../../script.json';
import { buildSeatedPose, buildStandingPose, clamp, KeyframePose, lerp, sampleRigPose } from '../rigs/interpolation';
import { ArticulatedRig } from '../rigs/ArticulatedRig';
import { computeLampOpacity, ElectricalDipWindow, getPendulumConeGeometry, VolumetricLamp } from '../atmosphere/VolumetricLamp';
import { DustMotes } from '../atmosphere/DustMotes';
import { FogLayers } from '../atmosphere/FogLayers';
import { BacklitBackdrop, CameraRig } from '../atmosphere/CameraRig';
import { SceneProps } from './Scene01_ColdOpen';

const FLOOR_Y = 895;

// Exact slip_window pulled straight from script.json for frame-accurate sync with dead-air audio mute!
const scene11Meta = scriptData.scenes.find((s) => s.id === 'Scene11_NarratorSlip');
const SLIP_START = scene11Meta?.slip_window?.local_start_sec ?? 15.3943;
const SLIP_END = scene11Meta?.slip_window?.local_end_sec ?? 17.7943;

const SLIP_DIPS: ElectricalDipWindow[] = [
  { startSec: SLIP_START, endSec: SLIP_END, minOpacity: 0.56 },
];

// Hero seated facing closed bedroom door; stiffens imperceptibly during dead-air slip, then resumes calm posture
const SLIP_HERO_KF: KeyframePose[] = [
  { t: 0.0, pose: buildSeatedPose({ seatX: 610, seatY: 718, floorY: FLOOR_Y, facing: 1, scale: 1.04, leanX: 8, headTiltX: 12, handsOnKnees: true }) },
  { t: 0.36, pose: buildSeatedPose({ seatX: 610, seatY: 718, floorY: FLOOR_Y, facing: 1, scale: 1.04, leanX: 12, headTiltX: 16, handsOnKnees: true }) },
  // "while someone held the lower bolt from mine..." -> slight involuntary stillness right at dead-air dip
  { t: 0.60, pose: buildSeatedPose({ seatX: 610, seatY: 718, floorY: FLOOR_Y, facing: 1, scale: 1.04, leanX: 18, headTiltX: 24, headDropY: -6, handsOnKnees: true }) },
  { t: 0.72, pose: buildSeatedPose({ seatX: 610, seatY: 718, floorY: FLOOR_Y, facing: 1, scale: 1.04, leanX: 18, headTiltX: 24, headDropY: -6, handsOnKnees: true }) },
  // 11b: "Resume standard posture. Keep both feet on the floor..."
  { t: 0.84, pose: buildSeatedPose({ seatX: 610, seatY: 718, floorY: FLOOR_Y, facing: 1, scale: 1.04, leanX: 8, headTiltX: 12, headDropY: 2, handsOnKnees: true }) },
  { t: 1.0, pose: buildSeatedPose({ seatX: 610, seatY: 718, floorY: FLOOR_Y, facing: 1, scale: 1.04, leanX: 8, headTiltX: 12, headDropY: 2, handsOnKnees: true }) },
];

// Feathered anomaly standing directly on the corridor side of the wall, hand resting on the lower bolt side
const OUTSIDE_ANOM_KF: KeyframePose[] = [
  { t: 0.0, pose: buildStandingPose({ cx: 1580, floorY: FLOOR_Y, facing: -1, scale: 1.02, fArmAngle: 0.2 }) },
  { t: 0.48, pose: buildStandingPose({ cx: 1518, floorY: FLOOR_Y, facing: -1, scale: 1.02, leanX: 8, fArmAngle: 0.78, fForearmBend: 0.3 }) },
  { t: 0.62, pose: buildStandingPose({ cx: 1506, floorY: FLOOR_Y, facing: -1, scale: 1.02, leanX: 12, fArmAngle: 0.94, fForearmBend: 0.18 }) },
  { t: 0.74, pose: buildStandingPose({ cx: 1506, floorY: FLOOR_Y, facing: -1, scale: 1.02, leanX: 12, fArmAngle: 0.94, fForearmBend: 0.18 }) },
  { t: 0.90, pose: buildStandingPose({ cx: 1540, floorY: FLOOR_Y, facing: -1, scale: 1.02, leanX: 4, fArmAngle: 0.35 }) },
  { t: 1.0, pose: buildStandingPose({ cx: 1545, floorY: FLOOR_Y, facing: -1, scale: 1.02, leanX: 2, fArmAngle: 0.2 }) },
];

export const Scene11_NarratorSlip: React.FC<SceneProps> = ({ durationFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tSec = frame / fps;
  const durationSec = durationFrames / fps;
  const progress = clamp(frame / Math.max(1, durationFrames - 1), 0, 1);

  const inSlip = tSec >= SLIP_START && tSec <= SLIP_END;
  const dipMult = computeLampOpacity(tSec, SLIP_DIPS, 1);

  const humanPose = sampleRigPose(SLIP_HERO_KF, progress, durationSec, {
    tSec,
    breathScale: inSlip ? 0.0 : 0.75,
  });
  const outsideAnomPose = sampleRigPose(OUTSIDE_ANOM_KF, progress, durationSec, {
    tSec,
    isAnomaly: true,
    breathScale: inSlip ? 0.05 : 0.7,
  });

  // Pendulum lamp hangs eerily frozen during exact dead-air dip window!
  const lampTime = inSlip ? SLIP_START : tSec;
  const { cone } = getPendulumConeGeometry(780, 76, 150, FLOOR_Y, lampTime, 1.8, 410);

  const crimsonLevel = inSlip
    ? 0.25
    : tSec > SLIP_START - 2.5 && tSec < SLIP_START
      ? lerp(0.08, 0.22, (tSec - (SLIP_START - 2.5)) / 2.5)
      : tSec > SLIP_END
        ? lerp(0.22, 0.08, clamp((tSec - SLIP_END) / 3.0, 0, 1))
        : 0.08;

  return (
    <g>
      <BacklitBackdrop idPrefix="s11" mode="night" crimsonWash={crimsonLevel} lightOriginX={780} lightOriginY={320} />
      <CameraRig progress={progress} tSec={tSec} startScale={1.0} endScale={1.055} originX={1040} originY={580}>
        {/* Architectural cutaway: Bedroom on left | Partition door & hardware at center-right | Corridor blind spot on right */}
        <g>
          {/* Bedroom side */}
          <rect x="0" y="76" width="1310" height="819" fill="#090c10" opacity="0.54" />
          {/* Corridor side on right (deep charcoal shadow revealing the anomaly holding the outer side) */}
          <rect x="1352" y="76" width="568" height="819" fill="#05070a" />
          <rect x="1352" y="76" width="568" height="819" fill="#171c23" opacity={inSlip ? 0.34 : 0.14} />

          {/* Cross-section door & wall partition at x=1310..1352 */}
          <rect x="1310" y="76" width="42" height="165" fill="#171f2a" />
          <rect x="1318" y="241" width="26" height="654" fill="#1c2532" stroke="#364456" strokeWidth="1.5" />

          {/* Unhooked upper slide-chain dangling inside bedroom (x=1314) */}
          <rect x="1296" y="438" width="22" height="10" rx="2" fill="#64748b" />
          <path d="M 1300 448 Q 1294 492 1302 528" fill="none" stroke="#94a3b8" strokeWidth="3.2" strokeDasharray="5 4" />

          {/* Lower deadbolt cylinder spanning BOTH sides of the door */}
          <rect x="1292" y="592" width="76" height="18" rx="4" fill="#475569" stroke={inSlip ? '#f87171' : '#94a3b8'} strokeWidth="1.8" />
          <rect x="1306" y="597" width="48" height="8" rx="2" fill={inSlip ? '#fca5a5' : '#dbe4ee'} />

          {/* Chair */}
          <rect x="540" y="718" width="145" height="18" rx="4" fill="#161d26" />
          <rect x="550" y="736" width="12" height="159" fill="#10161e" />
          <rect x="665" y="736" width="12" height="159" fill="#10161e" />
          <rect x="540" y="545" width="14" height="175" fill="#121820" />

          <rect x="0" y={FLOOR_Y} width="1920" height="100" fill="#040608" />
          <line x1="0" y1={FLOOR_Y} x2="1920" y2={FLOOR_Y} stroke="#232e3c" strokeWidth="2" />
        </g>

        <FogLayers idPrefix="s11" tSec={tSec} layer="background" opacity={0.82} tint={inSlip ? 'crimson' : 'charcoal'} />

        {/* Layer 2: Overhead lamp executing exact frame-synced electrical dip (opacity -> 0.56) during dead air */}
        <VolumetricLamp
          idPrefix="s11-lamp"
          anchorX={780}
          anchorY={76}
          cordLength={150}
          floorY={FLOOR_Y}
          tSec={lampTime}
          swayAmpDeg={1.8}
          halfSpreadPx={410}
          intensity={1.0}
          dips={SLIP_DIPS}
          tint={inSlip ? 'crimson' : 'cold'}
        />

        {/* Layer 3: Outside corridor anomaly revealed clearly during the slip & dip */}
        <ArticulatedRig
          idPrefix="s11-anom"
          pose={outsideAnomPose}
          scale={1.02}
          variant="anomaly"
          opacity={inSlip ? 0.95 : clamp((progress - 0.25) * 1.4, 0.2, 0.82)}
          floorY={FLOOR_Y}
        />
        <ArticulatedRig idPrefix="s11-hero" pose={humanPose} scale={1.04} variant="human" floorY={FLOOR_Y} />

        <DustMotes seed={1111} tSec={lampTime} lightCone={cone} lampBrightness={dipMult} driftBiasX={inSlip ? 0 : 6} driftBiasY={inSlip ? 0 : 4} />
        <FogLayers idPrefix="s11" tSec={tSec} layer="foreground" opacity={0.88} />
      </CameraRig>
    </g>
  );
};
