import React, { useMemo } from 'react';
import { clamp, dampedSpring, mulberry32 } from '../rigs/interpolation';

/** Rain streaks sliding deterministically down dark window glass */
export const RainWindowOverlay: React.FC<{
  idPrefix: string;
  x: number;
  y: number;
  w: number;
  h: number;
  tSec: number;
  seed?: number;
  intensity?: number;
}> = ({ idPrefix, x, y, w, h, tSec, seed = 4102, intensity = 1 }) => {
  const drops = useMemo(() => {
    const rng = mulberry32(seed);
    return Array.from({ length: 34 }, () => ({
      rx: rng() * w,
      ry0: rng() * h,
      len: 14 + rng() * 34,
      speed: 75 + rng() * 145,
      op: 0.16 + rng() * 0.34,
    }));
  }, [seed, w, h]);

  const clipId = `${idPrefix}-rain-clip`;
  return (
    <g>
      <defs>
        <clipPath id={clipId}>
          <rect x={x + 6} y={y + 6} width={w - 12} height={h - 12} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`} opacity={clamp(intensity, 0, 1)}>
        {drops.map((d, i) => {
          const cy = y + (((d.ry0 + d.speed * tSec) % (h + 40)) - 20);
          const cx = x + d.rx - (cy - y) * 0.08;
          return (
            <line
              key={i}
              x1={cx.toFixed(1)}
              y1={cy.toFixed(1)}
              x2={(cx - 2.2).toFixed(1)}
              y2={(cy + d.len).toFixed(1)}
              stroke="#b7cde4"
              strokeWidth="1.25"
              strokeLinecap="round"
              opacity={d.op.toFixed(2)}
            />
          );
        })}
      </g>
    </g>
  );
};

/** Outside tree branch shadows swaying gently across walls & window glass */
export const SwayingTreeShadow: React.FC<{
  x: number;
  y: number;
  tSec: number;
  scale?: number;
  opacity?: number;
}> = ({ x, y, tSec, scale = 1, opacity = 0.28 }) => {
  const sway = Math.sin(tSec * 0.72) * 4.5 + Math.sin(tSec * 1.41 + 0.8) * 1.8;
  return (
    <g transform={`translate(${x}, ${y}) rotate(${sway.toFixed(2)}) scale(${scale})`} opacity={opacity}>
      <path d="M -20 120 Q 40 40 135 -45 M 35 55 Q 95 45 170 20 M 65 20 Q 80 -35 120 -95" stroke="#05080d" strokeWidth="9" fill="none" strokeLinecap="round" />
      <ellipse cx="132" cy="-42" rx="34" ry="15" fill="#05080d" transform="rotate(-24 132 -42)" />
      <ellipse cx="164" cy="18" rx="30" ry="13" fill="#05080d" transform="rotate(12 164 18)" />
      <ellipse cx="118" cy="-90" rx="26" ry="12" fill="#05080d" transform="rotate(-38 118 -90)" />
    </g>
  );
};

/** Distant street car / bread-truck headlights sweeping calmly across upper wall & ceiling */
export const PassingHeadlights: React.FC<{
  idPrefix: string;
  tSec: number;
  passStartSec: number;
  passDurationSec?: number;
  warm?: boolean;
}> = ({ idPrefix, tSec, passStartSec, passDurationSec = 4.2, warm = false }) => {
  const u = (tSec - passStartSec) / passDurationSec;
  if (u < 0 || u > 1) return null;
  const env = Math.sin(u * Math.PI);
  const sweepX = 1880 - u * 1960;
  const gid = `${idPrefix}-hl`;
  const col = warm ? '#efe3cb' : '#c6daee';

  return (
    <g opacity={(env * 0.24).toFixed(3)}>
      <defs>
        <linearGradient id={gid} x1={sweepX - 240} y1="120" x2={sweepX + 240} y2="480" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={col} stopOpacity="0" />
          <stop offset="50%" stopColor={col} stopOpacity="0.85" />
          <stop offset="100%" stopColor={col} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon
        points={`${(sweepX - 260).toFixed(1)},80 ${(sweepX + 180).toFixed(1)},80 ${(sweepX + 420).toFixed(1)},520 ${(sweepX - 90).toFixed(1)},520`}
        fill={`url(#${gid})`}
      />
    </g>
  );
};

/** Damped-spring sheer curtain breathing slowly near night window */
export const DampedCurtain: React.FC<{
  x: number;
  y: number;
  h: number;
  side: 1 | -1;
  tSec: number;
  impulseTimes?: readonly number[];
}> = ({ x, y, h, side, tSec, impulseTimes = [] }) => {
  const drift = dampedSpring(tSec, impulseTimes, 0.24, 5.5, 10, 1.1) * side;
  const w = 54 * side;
  return (
    <g>
      <path
        d={`M ${x} ${y}
            L ${x + w} ${y}
            Q ${x + w + drift * 0.7} ${y + h * 0.45} ${x + w * 0.8 + drift} ${y + h}
            L ${x + drift * 0.4} ${y + h}
            Q ${x + drift * 0.2} ${y + h * 0.5} ${x} ${y} Z`}
        fill="#15202d"
        opacity="0.72"
      />
      <path
        d={`M ${x + w} ${y} Q ${x + w + drift * 0.7} ${y + h * 0.45} ${x + w * 0.8 + drift} ${y + h}`}
        fill="none"
        stroke="#627d9b"
        strokeWidth="1.5"
        opacity="0.48"
      />
    </g>
  );
};

/** Hanging coat on kitchen wall hook swinging subtly on a damped spring */
export const HangingCoat: React.FC<{
  hookX: number;
  hookY: number;
  tSec: number;
  impulseTimes?: readonly number[];
  eerieTwitchAt?: number;
}> = ({ hookX, hookY, tSec, impulseTimes = [], eerieTwitchAt }) => {
  const times = eerieTwitchAt !== undefined ? [...impulseTimes, eerieTwitchAt] : impulseTimes;
  const sway = dampedSpring(tSec, times, 0.19, 1.8, 9.5, 1.0);
  return (
    <g>
      <circle cx={hookX} cy={hookY} r="4.5" fill="#46586d" />
      <g transform={`translate(${hookX}, ${hookY}) rotate(${(sway * 0.42).toFixed(2)})`}>
        <path
          d="M -6 0 C -26 18 -34 64 -38 148 Q -18 158 -6 146 L -4 166 Q 12 174 28 162 L 24 140 Q 34 62 12 12 Z"
          fill="#0c1219"
          stroke="#2f3f52"
          strokeWidth="1.4"
        />
        <path d="M 10 12 Q 26 62 22 142" fill="none" stroke="#6c849f" strokeWidth="1.5" opacity="0.48" />
      </g>
    </g>
  );
};

/** Soft rising steam wisps curling upward from a warm mug */
export const MugSteam: React.FC<{
  x: number;
  y: number;
  tSec: number;
  intensity?: number;
}> = ({ x, y, tSec, intensity = 1 }) => {
  if (intensity <= 0.02) return null;
  const wisps = [0, 1, 2];
  return (
    <g opacity={clamp(intensity, 0, 1)}>
      {wisps.map((w) => {
        const phase = (tSec * 0.42 + w * 0.34) % 1;
        const cy = y - 8 - phase * 64;
        const sx = Math.sin(tSec * 2.1 + w * 2.1) * (5 + phase * 10);
        const op = Math.sin(phase * Math.PI) * 0.46;
        return (
          <path
            key={w}
            d={`M ${(x - 6 + w * 6).toFixed(1)} ${(cy + 26).toFixed(1)}
                Q ${(x - 6 + w * 6 + sx).toFixed(1)} ${(cy + 12).toFixed(1)}
                  ${(x - 6 + w * 6 - sx * 0.6).toFixed(1)} ${cy.toFixed(1)}`}
            fill="none"
            stroke="#e4edf7"
            strokeWidth={(2.2 + phase * 1.4).toFixed(1)}
            strokeLinecap="round"
            opacity={op.toFixed(3)}
          />
        );
      })}
    </g>
  );
};
