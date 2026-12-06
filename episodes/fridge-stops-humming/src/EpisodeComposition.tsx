import React from 'react';
import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig } from 'remotion';
import scriptData from '../script.json';
import { SceneProps } from './scenes/RoomProps';
import { Scene01_ColdOpen } from './scenes/Scene01_ColdOpen';
import { Scene02_CountToFive } from './scenes/Scene02_CountToFive';
import { Scene03_Rule1Stairs } from './scenes/Scene03_Rule1Stairs';
import { Scene04_Rule2WarmMug } from './scenes/Scene04_Rule2WarmMug';
import { Scene05_Rule3OldDog } from './scenes/Scene05_Rule3OldDog';
import { Scene06_Rule4DimLamp } from './scenes/Scene06_Rule4DimLamp';
import { Scene07_Rule5WarmKnob } from './scenes/Scene07_Rule5WarmKnob';
import { Scene08_ColdPillow } from './scenes/Scene08_ColdPillow';
import { Scene09_SimpleProof } from './scenes/Scene09_SimpleProof';
import { Scene10_LiveUpdate } from './scenes/Scene10_LiveUpdate';
import { Scene11_FalseRelief } from './scenes/Scene11_FalseRelief';
import { Scene12_RevealA_QuietMorning } from './scenes/Scene12_RevealA_QuietMorning';
import { Scene13_RevealB_TwoMugs } from './scenes/Scene13_RevealB_TwoMugs';
import { Scene14_RevealC_HiddenPurpose } from './scenes/Scene14_RevealC_HiddenPurpose';

const SCENE_MAP: Record<string, React.FC<SceneProps>> = {
  Scene01_ColdOpen,
  Scene02_CountToFive,
  Scene03_Rule1Stairs,
  Scene04_Rule2WarmMug,
  Scene05_Rule3OldDog,
  Scene06_Rule4DimLamp,
  Scene07_Rule5WarmKnob,
  Scene08_ColdPillow,
  Scene09_SimpleProof,
  Scene10_LiveUpdate,
  Scene11_FalseRelief,
  Scene12_RevealA_QuietMorning,
  Scene13_RevealB_TwoMugs,
  Scene14_RevealC_HiddenPurpose,
};

interface SceneWrapperProps {
  scene: (typeof scriptData.scenes)[number];
  sceneIndex: number;
  showDebugLabels?: boolean;
}

const SceneWrapper: React.FC<SceneWrapperProps> = ({ scene, sceneIndex, showDebugLabels = false }) => {
  const localFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const globalFrame = scene.start_frame + localFrame;
  const localSec = localFrame / fps;
  const progress = localFrame / Math.max(1, scene.duration_frames - 1);

  const dips = scriptData.lamp_dip_windows
    .filter((d) => d.scene_id === scene.id)
    .map((d) => ({
      startSec: d.local_start_sec,
      endSec: d.local_end_sec,
      minOpacity: d.min_opacity,
    }));

  const impactTimes = ((scene.sfx ?? []) as readonly { local_sec: number; micro_physics?: boolean }[])
    .filter((s) => Boolean(s.micro_physics))
    .map((s) => s.local_sec);

  const freezeWin = (scene as { camera_freeze_window?: number[] }).camera_freeze_window;
  const freezeWindow: readonly [number, number] | undefined =
    freezeWin && freezeWin.length === 2 ? [freezeWin[0], freezeWin[1]] : undefined;

  const Comp = SCENE_MAP[scene.id];
  if (!Comp) return null;

  return (
    <Comp
      localFrame={localFrame}
      globalFrame={globalFrame}
      durationFrames={scene.duration_frames}
      fps={fps}
      localSec={localSec}
      durationSec={scene.duration_sec}
      progress={progress}
      captions={scene.captions}
      dips={dips}
      impactTimes={impactTimes}
      freezeWindow={freezeWindow}
      debugLabel={showDebugLabels ? `S${String(sceneIndex + 1).padStart(2, '0')} · ${scene.id}` : undefined}
    />
  );
};

export const EpisodeComposition: React.FC<{ showDebugLabels?: boolean }> = ({ showDebugLabels = false }) => {
  return (
    <AbsoluteFill style={{ backgroundColor: '#020305' }}>
      {scriptData.scenes.map((scene, idx) => (
        <Sequence key={scene.id} from={scene.start_frame} durationInFrames={scene.duration_frames}>
          <SceneWrapper scene={scene} sceneIndex={idx} showDebugLabels={showDebugLabels} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
