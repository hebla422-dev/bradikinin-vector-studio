import React from 'react';
import { Composition } from 'remotion';
import scriptData from '../episodes/hallway-lag/script.json';
import { EpisodeComposition } from '../episodes/hallway-lag/src/EpisodeComposition';
import { PreviewV6Composition } from '../episodes/preview-v6/src/PreviewV6Composition';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="EpisodeComposition"
        component={EpisodeComposition}
        durationInFrames={scriptData.total_frames}
        fps={scriptData.fps}
        width={scriptData.width}
        height={scriptData.height}
      />
      <Composition
        id="PreviewV6"
        component={PreviewV6Composition}
        durationInFrames={450}
        fps={30}
        width={1920}
        height={1080}
      />
    </>
  );
};
