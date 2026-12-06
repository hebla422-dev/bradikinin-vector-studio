import React from 'react';
import { AbsoluteFill } from 'remotion';
import { loadFont } from '@remotion/google-fonts/Inter';
import { Scene10_LiveUpdate } from './scenes/Scene10_LiveUpdate';
import { Scene13_RevealB_TwoMugs } from './scenes/Scene13_RevealB_TwoMugs';

const { fontFamily: INTER_FONT } = loadFont('normal', { weights: ['300', '400'], subsets: ['latin'] });

export const ThumbnailA: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: '#020305' }}>
    <div style={{ width: 1920, height: 1080, transform: 'scale(0.66667)', transformOrigin: 'top left' }}>
      <Scene10_LiveUpdate
        localFrame={176}
        globalFrame={6100}
        durationFrames={690}
        fps={30}
        localSec={5.85}
        durationSec={23.0}
        progress={0.25}
        captions={[]}
        dips={[{ startSec: 4.9, endSec: 6.9, minOpacity: 0.62 }]}
        impactTimes={[]}
        freezeWindow={[4.9, 6.9]}
      />
    </div>
    <svg viewBox="0 0 1280 720" width="1280" height="720" style={{ position: 'absolute', inset: 0 }}>
      <rect x="0" y="0" width="1280" height="720" fill="url(#ta-v)" />
      <defs>
        <linearGradient id="ta-v" x1="0" y1="0" x2="1280" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#020305" stopOpacity="0.15" />
          <stop offset="52%" stopColor="#020305" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#020305" stopOpacity="0.88" />
        </linearGradient>
      </defs>
      <text x="1200" y="290" textAnchor="end" fill="#e6eef7" fontSize="64" fontWeight={300} fontFamily={INTER_FONT} letterSpacing="5px">
        IF THE FRIDGE
      </text>
      <text x="1200" y="366" textAnchor="end" fill="#e6eef7" fontSize="64" fontWeight={300} fontFamily={INTER_FONT} letterSpacing="5px">
        STOPS AT 2 AM
      </text>
      <text x="1200" y="428" textAnchor="end" fill="#f87171" fontSize="30" fontWeight={400} fontFamily={INTER_FONT} letterSpacing="4.5px">
        COUNT TO FIVE
      </text>
    </svg>
  </AbsoluteFill>
);

export const ThumbnailB: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: '#020305' }}>
    <div style={{ width: 1920, height: 1080, transform: 'scale(0.66667)', transformOrigin: 'top left' }}>
      <Scene13_RevealB_TwoMugs
        localFrame={360}
        globalFrame={8300}
        durationFrames={528}
        fps={30}
        localSec={12.0}
        durationSec={17.6}
        progress={0.68}
        captions={[]}
        dips={[]}
        impactTimes={[]}
      />
    </div>
    <svg viewBox="0 0 1280 720" width="1280" height="720" style={{ position: 'absolute', inset: 0 }}>
      <defs>
        <linearGradient id="tb-v" x1="0" y1="0" x2="0" y2="720" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#020305" stopOpacity="0.82" />
          <stop offset="38%" stopColor="#020305" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#020305" stopOpacity="0.55" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="1280" height="720" fill="url(#tb-v)" />
      <text x="640" y="138" textAnchor="middle" fill="#f3e6cf" fontSize="62" fontWeight={300} fontFamily={INTER_FONT} letterSpacing="6px">
        WHY ARE THERE TWO MUGS?
      </text>
      <text x="640" y="196" textAnchor="middle" fill="#f87171" fontSize="28" fontWeight={400} fontFamily={INTER_FONT} letterSpacing="5px">
        DON'T OPEN THE FRIDGE AFTER 2 AM
      </text>
    </svg>
  </AbsoluteFill>
);
