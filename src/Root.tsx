import React from 'react';
import { Composition, Still } from 'remotion';
import scriptData from '../episodes/fridge-stops-humming/script.json';
import { EpisodeComposition } from '../episodes/fridge-stops-humming/src/EpisodeComposition';
import { TeaserShortComposition } from '../episodes/fridge-stops-humming/src/TeaserShortComposition';
import { ThumbnailA, ThumbnailB } from '../episodes/fridge-stops-humming/src/ThumbnailComposition';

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
        defaultProps={{ showDebugLabels: false }}
      />
      <Composition
        id="TeaserShortComposition"
        component={TeaserShortComposition}
        durationInFrames={1050}
        fps={30}
        width={1080}
        height={1920}
      />
      <Still id="ThumbnailA" component={ThumbnailA} width={1280} height={720} />
      <Still id="ThumbnailB" component={ThumbnailB} width={1280} height={720} />
    </>
  );
};
