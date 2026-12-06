import React from 'react';
import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig } from 'remotion';
import { loadFont } from '@remotion/google-fonts/Inter';
import scriptData from '../script.json';
import { clamp, easeOutCubic } from './rigs/interpolation';
import { Scene01_ColdOpen } from './scenes/Scene01_ColdOpen';
import { Scene04_Rule2WarmMug } from './scenes/Scene04_Rule2WarmMug';
import { Scene10_LiveUpdate } from './scenes/Scene10_LiveUpdate';
import { Scene13_RevealB_TwoMugs } from './scenes/Scene13_RevealB_TwoMugs';
import { SceneProps } from './scenes/RoomProps';

const { fontFamily: INTER_FONT } = loadFont('normal', { weights: ['300', '400'], subsets: ['latin'] });

const SHORT_BEATS: {
  id: string;
  comp: React.FC<SceneProps>;
  from: number;
  dur: number;
  offsetSec: number;
  cropShiftX: number;
  titleLine: string;
  subLine: string;
  crimson?: boolean;
}[] = [
  {
    id: 'Scene01_ColdOpen',
    comp: Scene01_ColdOpen,
    from: 0,
    dur: 270, // 9s
    offsetSec: 0.4,
    cropShiftX: -340,
    titleLine: 'WHEN THE FRIDGE CLICKS OFF',
    subLine: 'COUNT TO FIVE BEFORE YOU MOVE.',
  },
  {
    id: 'Scene04_Rule2WarmMug',
    comp: Scene04_Rule2WarmMug,
    from: 270,
    dur: 270, // 9s
    offsetSec: 7.5,
    cropShiftX: -540,
    titleLine: 'RULE 2 SOUNDS BACKWARDS',
    subLine: 'LEAVE ONE WARM MUG ON THE TABLE.',
  },
  {
    id: 'Scene10_LiveUpdate',
    comp: Scene10_LiveUpdate,
    from: 540,
    dur: 240, // 8s
    offsetSec: 3.6,
    cropShiftX: -120,
    titleLine: 'USE A CLEAN MUG FROM THE TOP SHELF',
    subLine: 'NEVER LEAVE YOUR OWN LIP PRINT.',
    crimson: true,
  },
  {
    id: 'Scene13_RevealB_TwoMugs',
    comp: Scene13_RevealB_TwoMugs,
    from: 780,
    dur: 270, // 9s (total 1050f = 35s)
    offsetSec: 3.5,
    cropShiftX: -660,
    titleLine: 'AT SUNRISE, COUNT THE MUGS',
    subLine: 'FULL BRIEFING IN BIO · 5:02',
    crimson: true,
  },
];

const ShortBeatView: React.FC<{ beat: (typeof SHORT_BEATS)[number] }> = ({ beat }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sceneMeta = scriptData.scenes.find((s) => s.id === beat.id) ?? scriptData.scenes[0];
  const localSec = beat.offsetSec + f / fps;
  const Comp = beat.comp;

  const fadeIn = easeOutCubic(f / 14);
  const fadeOut = easeOutCubic((beat.dur - f) / 14);
  const capOp = clamp(Math.min(fadeIn, fadeOut), 0, 1);

  const dips = scriptData.lamp_dip_windows
    .filter((d) => d.scene_id === beat.id)
    .map((d) => ({ startSec: d.local_start_sec, endSec: d.local_end_sec, minOpacity: d.min_opacity }));

  return (
    <AbsoluteFill style={{ backgroundColor: '#020305', overflow: 'hidden' }}>
      {/* Reframed 16:9 procedural SVG centered vertically inside 9:16 1080x1920 */}
      <div
        style={{
          position: 'absolute',
          top: 260,
          left: beat.cropShiftX,
          width: 1920,
          height: 1080,
          transform: 'scale(1.26)',
          transformOrigin: 'top left',
        }}
      >
        <Comp
          localFrame={f}
          globalFrame={f}
          durationFrames={sceneMeta.duration_frames}
          fps={fps}
          localSec={localSec}
          durationSec={sceneMeta.duration_sec}
          progress={clamp(localSec / sceneMeta.duration_sec, 0, 1)}
          captions={[]}
          dips={dips}
          impactTimes={[]}
        />
      </div>

      {/* Top & bottom vertical cinema framing gradients + clean Inter Light 300 vertical typography */}
      <svg viewBox="0 0 1080 1920" width="1080" height="1920" style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <linearGradient id="short-top" x1="0" y1="0" x2="0" y2="420" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#020305" stopOpacity="1" />
            <stop offset="72%" stopColor="#020305" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#020305" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="short-bot" x1="0" y1="1420" x2="0" y2="1920" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#020305" stopOpacity="0" />
            <stop offset="32%" stopColor="#020305" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#020305" stopOpacity="1" />
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="1080" height="440" fill="url(#short-top)" />
        <rect x="0" y="1420" width="1080" height="500" fill="url(#short-bot)" />

        <g opacity={capOp}>
          <text
            x="540"
            y="1560"
            textAnchor="middle"
            fill={beat.crimson ? '#f87171' : '#e6eef7'}
            fontSize="44"
            fontWeight={300}
            fontFamily={INTER_FONT}
            letterSpacing="4.5px"
          >
            {beat.titleLine}
          </text>
          <text
            x="540"
            y="1632"
            textAnchor="middle"
            fill="#9cb4ce"
            fontSize="30"
            fontWeight={300}
            fontFamily={INTER_FONT}
            letterSpacing="3.4px"
          >
            {beat.subLine}
          </text>
        </g>
      </svg>
    </AbsoluteFill>
  );
};

export const TeaserShortComposition: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: '#020305' }}>
      {SHORT_BEATS.map((b) => (
        <Sequence key={b.id} from={b.from} durationInFrames={b.dur}>
          <ShortBeatView beat={b} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
