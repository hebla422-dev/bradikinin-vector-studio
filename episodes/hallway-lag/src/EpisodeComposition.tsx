import React from 'react';
import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig } from 'remotion';
import scriptData from '../script.json';
import { clamp } from './rigs/interpolation';
import { CaptionCue, LetterboxCaption } from './atmosphere/LetterboxCaption';
import { Scene01_ColdOpen } from './scenes/Scene01_ColdOpen';
import { Scene02_Baseline } from './scenes/Scene02_Baseline';
import { Scene03_Rule1Shadow } from './scenes/Scene03_Rule1Shadow';
import { Scene04_Rule2Breathing } from './scenes/Scene04_Rule2Breathing';
import { Scene05_HumanAnchor } from './scenes/Scene05_HumanAnchor';
import { Scene06_Rule3Cadence } from './scenes/Scene06_Rule3Cadence';
import { Scene07_Rule4Pupils } from './scenes/Scene07_Rule4Pupils';
import { Scene08_Rule5Knocks } from './scenes/Scene08_Rule5Knocks';
import { Scene09_GroundingInfrasound } from './scenes/Scene09_GroundingInfrasound';
import { Scene10_Divergence } from './scenes/Scene10_Divergence';
import { Scene11_NarratorSlip } from './scenes/Scene11_NarratorSlip';
import { Scene12_DawnWindow } from './scenes/Scene12_DawnWindow';
import { Scene13_MorningVerification } from './scenes/Scene13_MorningVerification';
import { Scene14_ScaleReveal } from './scenes/Scene14_ScaleReveal';
import { Scene15_ClosingSilence } from './scenes/Scene15_ClosingSilence';

const SCENE_COMPONENTS: Record<string, React.FC<{ durationFrames: number }>> = {
  Scene01_ColdOpen,
  Scene02_Baseline,
  Scene03_Rule1Shadow,
  Scene04_Rule2Breathing,
  Scene05_HumanAnchor,
  Scene06_Rule3Cadence,
  Scene07_Rule4Pupils,
  Scene08_Rule5Knocks,
  Scene09_GroundingInfrasound,
  Scene10_Divergence,
  Scene11_NarratorSlip,
  Scene12_DawnWindow,
  Scene13_MorningVerification,
  Scene14_ScaleReveal,
  Scene15_ClosingSilence,
};

interface SceneWrapperProps {
  sceneId: string;
  durationFrames: number;
  captions: CaptionCue[];
  isFirst: boolean;
  isLast: boolean;
  startFrame: number;
}

const SceneWrapper: React.FC<SceneWrapperProps> = ({
  sceneId,
  durationFrames,
  captions,
  isFirst,
  isLast,
  startFrame,
}) => {
  const localFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const localSec = localFrame / fps;
  const globalFrame = startFrame + localFrame;
  const SceneComp = SCENE_COMPONENTS[sceneId];

  // Clean subtle 10-frame dark transition breath between scenes (never abrupt flashes)
  const fadeInBlack = isFirst
    ? clamp(1 - localFrame / 18, 0, 1)
    : clamp(1 - localFrame / 10, 0, 1);
  const fadeOutBlack = isLast
    ? 0
    : clamp((localFrame - (durationFrames - 10)) / 10, 0, 1);
  const darkOverlay = Math.max(fadeInBlack, fadeOutBlack);

  return (
    <svg
      width={1920}
      height={1080}
      viewBox="0 0 1920 1080"
      xmlns="http://www.w3.org/2000/svg"
      style={{ display: 'block', backgroundColor: '#020305' }}
    >
      {SceneComp ? <SceneComp durationFrames={durationFrames} /> : null}
      <LetterboxCaption
        captions={captions}
        localSec={localSec}
        globalFrame={globalFrame}
        fadeOutBlack={darkOverlay}
      />
    </svg>
  );
};

export const EpisodeComposition: React.FC = () => {
  const scenes = scriptData.scenes;

  return (
    <AbsoluteFill style={{ backgroundColor: '#020305' }}>
      {scenes.map((sc, idx) => (
        <Sequence
          key={sc.id}
          from={sc.start_frame}
          durationInFrames={sc.duration_frames}
          name={sc.id}
        >
          <SceneWrapper
            sceneId={sc.id}
            durationFrames={sc.duration_frames}
            captions={sc.captions as CaptionCue[]}
            isFirst={idx === 0}
            isLast={idx === scenes.length - 1}
            startFrame={sc.start_frame}
          />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
