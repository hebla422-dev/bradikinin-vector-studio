import React from 'react';
import { Composition } from 'remotion';
import scriptData from '../episodes/hallway-lag/script.json';
import { EpisodeComposition } from '../episodes/hallway-lag/src/EpisodeComposition';

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="EpisodeComposition"
      component={EpisodeComposition}
      durationInFrames={scriptData.total_frames}
      fps={scriptData.fps}
      width={scriptData.width}
      height={scriptData.height}
    />
  );
};
