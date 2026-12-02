import React, { useMemo } from 'react';
import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig } from 'remotion';
import { loadFont } from '@remotion/google-fonts/Inter';
import { OrganicRigV6 } from './OrganicRigV6';

// Deterministic bundled Inter Light (300) so Linux CI never falls back to DejaVu Sans!
const { fontFamily: INTER_FONT } = loadFont('normal', {
  weights: ['300', '400'],
  subsets: ['latin'],
});

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp(t, 0, 1);
}

function easeOutCubic(t: number): number {
  const c = clamp(t, 0, 1);
  return 1 - Math.pow(1 - c, 3);
}

interface DustCone {
  ox: number;
  oy: number;
  bl: number;
  br: number;
  fy: number;
}

const SparklingDust: React.FC<{
  seed: number;
  tSec: number;
  cone: DustCone;
  color?: string;
  driftX?: number;
  brightness?: number;
}> = ({ seed, tSec, cone, color = '#f6efe2', driftX = 0, brightness = 1 }) => {
  const motes = useMemo(() => {
    const rng = mulberry32(seed);
    return Array.from({ length: 78 }, () => ({
      x0: rng() * 1920,
      y0: 80 + rng() * 830,
      r: 1.0 + rng() * 2.5,
      vx: (rng() - 0.5) * 11,
      vy: 3.5 + rng() * 10,
      amp: 6 + rng() * 15,
      freq: 0.4 + rng() * 0.85,
      ph: rng() * Math.PI * 2,
      a: 0.3 + rng() * 0.65,
    }));
  }, [seed]);

  return (
    <g>
      {motes.map((m, i) => {
        const x = (((m.x0 + (m.vx + driftX) * tSec + Math.sin(tSec * m.freq + m.ph) * m.amp) % 1920) + 1920) % 1920;
        const y = 84 + ((((m.y0 + m.vy * tSec) - 84) % 824) + 824) % 824;
        let inCone = 0;
        if (y >= cone.oy && y <= cone.fy + 16) {
          const frac = clamp((y - cone.oy) / Math.max(1, cone.fy - cone.oy), 0, 1);
          const lEdge = cone.ox - 24 + (cone.bl - (cone.ox - 24)) * frac;
          const rEdge = cone.ox + 24 + (cone.br - (cone.ox + 24)) * frac;
          const cx = (lEdge + rEdge) * 0.5;
          const hw = Math.max(20, (rEdge - lEdge) * 0.5);
          const dn = Math.abs(x - cx) / hw;
          if (dn < 1.1) inCone = clamp(1 - dn * 0.82, 0, 1);
        }
        const coreBoost = inCone > 0.55 ? 1.35 : 1.0;
        const tw = 0.78 + 0.22 * Math.sin(tSec * 2.8 + m.ph);
        const alpha = clamp((0.04 + inCone * 0.74 * coreBoost * brightness) * m.a * tw, 0.02, 0.92);
        return (
          <circle
            key={i}
            cx={x.toFixed(1)}
            cy={y.toFixed(1)}
            r={(m.r * (1 + inCone * 0.35)).toFixed(2)}
            fill={inCone > 0.4 ? color : '#7b96b4'}
            opacity={alpha.toFixed(3)}
          />
        );
      })}
    </g>
  );
};

const LetterboxOverlayV6: React.FC<{
  lines: string[];
  crimson?: boolean;
  localFrame: number;
  durationFrames: number;
  globalFrame: number;
}> = ({ lines, crimson = false, localFrame, durationFrames, globalFrame }) => {
  const rng = mulberry32(77312 + globalFrame * 41);
  const gx = Math.floor(rng() * 128);
  const gy = Math.floor(rng() * 128);

  const fadeIn = easeOutCubic(localFrame / 14);
  const fadeOut = easeOutCubic((durationFrames - localFrame) / 14);
  const capOp = clamp(Math.min(fadeIn, fadeOut), 0, 1);
  const blackIn = clamp(1 - localFrame / 12, 0, 1);
  const blackOut = clamp((localFrame - (durationFrames - 12)) / 12, 0, 1);
  const darkBreath = Math.max(blackIn, blackOut);

  return (
    <g>
      <defs>
        <filter id={`grain-v6-${globalFrame % 2}`} x="0" y="0" width="128" height="128" filterUnits="userSpaceOnUse">
          <feTurbulence type="fractalNoise" baseFrequency="0.72" numOctaves="1" seed="19" stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
          <feComponentTransfer>
            <feFuncA type="linear" slope="0.03" />
          </feComponentTransfer>
        </filter>
        <pattern id="grain-pat-v6" width="128" height="128" patternUnits="userSpaceOnUse" patternTransform={`translate(${gx}, ${gy})`}>
          <rect width="128" height="128" filter={`url(#grain-v6-${globalFrame % 2})`} />
        </pattern>
        <radialGradient id="vig-v6" cx="50%" cy="48%" r="64%">
          <stop offset="50%" stopColor="#020305" stopOpacity="0" />
          <stop offset="100%" stopColor="#020305" stopOpacity="0.65" />
        </radialGradient>
      </defs>

      <rect x="0" y="76" width="1920" height="882" fill="url(#grain-pat-v6)" />
      <rect x="0" y="76" width="1920" height="882" fill="url(#vig-v6)" />

      {darkBreath > 0.004 && (
        <rect x="0" y="0" width="1920" height="1080" fill="#020305" opacity={darkBreath} />
      )}

      {/* 16:9 Cinema Letterbox Bars */}
      <rect x="0" y="0" width="1920" height="76" fill="#020305" />
      <rect x="0" y="958" width="1920" height="122" fill="#020305" />
      <line x1="0" y1="76" x2="1920" y2="76" stroke="#18202a" strokeWidth="1" opacity="0.7" />
      <line x1="0" y1="958" x2="1920" y2="958" stroke="#18202a" strokeWidth="1" opacity="0.7" />

      {/* Whisper-quiet wide-tracked Inter Light (300) captions */}
      <g opacity={capOp}>
        {lines.map((line, idx) => (
          <text
            key={idx}
            x={960}
            y={lines.length === 1 ? 1029 : idx === 0 ? 1007 : 1052}
            textAnchor="middle"
            fill={crimson ? '#f87171' : '#e2e9f2'}
            fontSize={37}
            fontWeight={300}
            fontFamily={INTER_FONT}
            letterSpacing="3.4px"
            opacity={crimson ? 0.94 : 0.90}
          >
            {line}
          </text>
        ))}
      </g>
    </g>
  );
};

/* ============================================================================
 * SHOT 1 (0:00 - 0:05): Bedroom at 2:47 AM
 * Showcases: Cold Moonlight vs. Dim Tungsten, sliding rain streaks, swaying
 * tree shadows, passing car headlights, breathing curtains, directional silver
 * rim lighting, steaming mug, organic 2-bone IK rig, 4-plane lateral dolly!
 * ============================================================================ */
const Shot01_MoonlightTungsten: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tSec = frame / fps;
  const p = clamp(frame / 149, 0, 1);

  const FLOOR_Y = 895;
  // Lateral parallax dolly (camera glides gently right -> foreground slides faster left!)
  const dollyX = lerp(-24, 24, p);
  const breathFloatY = Math.cos(tSec * 0.55) * 1.6;
  const scale = lerp(1.0, 1.038, p);

  // Subtle incandescent tungsten filament breathing (+-2.5%)
  const tungstenBreath = 0.975 + 0.025 * Math.sin(tSec * 3.7);
  // Passing car headlights sweeping across bedroom upper wall & ceiling from t=0.8s..3.9s
  const carSweep = clamp((tSec - 0.8) / 3.1, 0, 1);
  const carAlpha = carSweep > 0 && carSweep < 1 ? Math.sin(carSweep * Math.PI) * 0.24 : 0;
  const carX = lerp(380, 1780, carSweep);

  // Swaying tree branch shadows outside window
  const branchSway = Math.sin(tSec * 0.95) * 11;
  // Sheer curtain breathing gently in cool draft
  const curtainWave = Math.sin(tSec * 1.15) * 18;

  // Deterministic rain streaks sliding down window glass
  const rainDrops = useMemo(() => {
    const rng = mulberry32(1409);
    return Array.from({ length: 28 }, () => ({
      x: 138 + rng() * 340,
      y0: 195 + rng() * 450,
      len: 16 + rng() * 34,
      speed: 85 + rng() * 110,
      op: 0.14 + rng() * 0.26,
    }));
  }, []);

  // Seated 2-bone IK character on bed edge: gentle breathing + slow curious head turn toward window
  const breath = Math.sin(tSec * 2.1) * 2.2;
  const headTurn = lerp(-4, 10, easeOutCubic(clamp((p - 0.15) / 0.55, 0, 1)));
  const hip = { x: 1035, y: 702 };
  const shoulder = { x: 1022 + Math.sin(tSec * 0.7) * 2.0, y: 594 - breath };
  const fFoot = { x: 942, y: FLOOR_Y };
  const bFoot = { x: 970, y: FLOOR_Y };
  const fHand = { x: 954, y: 708 - breath * 0.4 };
  const bHand = { x: 976, y: 704 - breath * 0.3 };

  const lampPos = { x: 1358, y: 582 };

  return (
    <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ display: 'block', background: '#020305' }}>
      <defs>
        {/* Dual-temperature backdrop: Cold moonlit slate left vs Dim warm tungsten right */}
        <radialGradient id="s1-moon-bg" cx="22%" cy="38%" r="62%">
          <stop offset="0%" stopColor="#32465c" />
          <stop offset="48%" stopColor="#131c27" />
          <stop offset="100%" stopColor="#030508" />
        </radialGradient>
        <radialGradient id="s1-tungsten-wash" cx="71%" cy="56%" r="44%">
          <stop offset="0%" stopColor="#e8d6b8" stopOpacity={(0.22 * tungstenBreath).toFixed(3)} />
          <stop offset="52%" stopColor="#a68d68" stopOpacity="0.07" />
          <stop offset="100%" stopColor="#030508" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="s1-moon-beam" x1="140" y1="190" x2="940" y2="895" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#94b5d6" stopOpacity="0.34" />
          <stop offset="55%" stopColor="#6582a1" stopOpacity="0.11" />
          <stop offset="100%" stopColor="#090c10" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="s1-tungsten-cone" x1="1358" y1="560" x2="1358" y2="895" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f5e9d3" stopOpacity={(0.42 * tungstenBreath).toFixed(3)} />
          <stop offset="55%" stopColor="#d1bc99" stopOpacity={(0.14 * tungstenBreath).toFixed(3)} />
          <stop offset="100%" stopColor="#090c10" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="s1-tungsten-halo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff6e5" stopOpacity={(0.75 * tungstenBreath).toFixed(3)} />
          <stop offset="35%" stopColor="#e2cea9" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#e2cea9" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="s1-headlight" x1={carX - 240} y1="130" x2={carX + 180} y2="480" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#dce9f8" stopOpacity="0" />
          <stop offset="48%" stopColor="#dce9f8" stopOpacity="1" />
          <stop offset="100%" stopColor="#dce9f8" stopOpacity="0" />
        </linearGradient>
        <filter id="s1-fg-blur" x="-40" y="0" width="380" height="1080" filterUnits="userSpaceOnUse">
          <feGaussianBlur stdDeviation="5.5" />
        </filter>
        <clipPath id="s1-win-clip">
          <rect x="132" y="190" width="356" height="450" />
        </clipPath>
      </defs>

      <rect x="0" y="0" width="1920" height="1080" fill="url(#s1-moon-bg)" />
      <rect x="0" y="0" width="1920" height="1080" fill="url(#s1-tungsten-wash)" />

      {/* CAMERA RIG: Smooth lateral parallax dolly */}
      <g transform={`translate(960 540) scale(${scale.toFixed(4)}) translate(${(-960 - dollyX).toFixed(2)} ${(-540 + breathFloatY).toFixed(2)})`}>
        {/* PLANE 1 (Deep Background — slow parallax 0.7x): Bedroom wainscoting, crooked picture frames, moonlit rainy window */}
        <g transform={`translate(${(dollyX * 0.25).toFixed(2)}, 0)`}>
          {/* Wainscoting & crown molding detail */}
          <line x1="0" y1="126" x2="1920" y2="126" stroke="#222e3d" strokeWidth="3" opacity="0.6" />
          <line x1="0" y1="688" x2="1920" y2="688" stroke="#1e2a38" strokeWidth="2.5" opacity="0.65" />
          <rect x="0" y="690" width="1920" height="205" fill="#090d13" opacity="0.6" />
          {/* Slightly crooked framed pictures on back wall */}
          <g transform="translate(650, 295) rotate(-1.6)">
            <rect x="0" y="0" width="118" height="154" fill="#0d131b" stroke="#263344" strokeWidth="3" />
            <rect x="14" y="14" width="90" height="126" fill="#131c27" />
          </g>
          <g transform="translate(808, 325) rotate(0.8)">
            <rect x="0" y="0" width="94" height="118" fill="#0d131b" stroke="#232f3f" strokeWidth="2.5" />
            <rect x="12" y="12" width="70" height="94" fill="#111923" />
          </g>

          {/* Passing distant car headlights sweeping softly across upper bedroom wall & ceiling */}
          {carAlpha > 0.005 && (
            <polygon
              points={`${carX - 180},126 ${carX + 95},126 ${carX + 340},510 ${carX - 40},510`}
              fill="url(#s1-headlight)"
              opacity={carAlpha.toFixed(3)}
            />
          )}

          {/* Tall Rain-Streaked Moonlit Window on Left */}
          <rect x="132" y="190" width="356" height="450" fill="#172434" stroke="#2d3e52" strokeWidth="6" />
          <g clipPath="url(#s1-win-clip)">
            {/* Distant rainy night sky & dark tree limb swaying outside */}
            <rect x="132" y="190" width="356" height="450" fill="#1f3145" />
            <circle cx="245" cy="285" r="95" fill="#7fa2c4" opacity="0.22" />
            {/* Swaying tree branches outside window */}
            <path
              d={`M 110 380 Q 250 ${(335 + branchSway * 0.5).toFixed(1)} 420 ${(285 + branchSway).toFixed(1)}`}
              fill="none"
              stroke="#0a111a"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <path
              d={`M 255 340 Q 325 ${(375 + branchSway * 0.7).toFixed(1)} 455 ${(410 + branchSway * 1.1).toFixed(1)}`}
              fill="none"
              stroke="#0b121b"
              strokeWidth="7"
              strokeLinecap="round"
            />
            {/* Sliding rain streaks */}
            {rainDrops.map((rd, idx) => {
              const ry = 190 + (((rd.y0 + tSec * rd.speed) - 190) % 455);
              return (
                <line
                  key={idx}
                  x1={rd.x.toFixed(1)}
                  y1={ry.toFixed(1)}
                  x2={(rd.x - 5).toFixed(1)}
                  y2={(ry + rd.len).toFixed(1)}
                  stroke="#c5dcf2"
                  strokeWidth="1.4"
                  opacity={rd.op.toFixed(2)}
                />
              );
            })}
          </g>
          {/* Window cross mullions + razor silver moonlight rim on window sill */}
          <line x1="310" y1="190" x2="310" y2="640" stroke="#18222e" strokeWidth="6" />
          <line x1="132" y1="415" x2="488" y2="415" stroke="#18222e" strokeWidth="6" />
          <rect x="116" y="640" width="388" height="14" fill="#141d27" />
          <line x1="118" y1="640" x2="502" y2="640" stroke="#9db9d6" strokeWidth="2" opacity="0.72" />

          {/* Radiator silhouette beneath window */}
          <g fill="#0e141c" stroke="#253242" strokeWidth="1.2">
            {Array.from({ length: 11 }, (_, ri) => (
              <rect key={ri} x={175 + ri * 24} y={715} width={16} height={155} rx={4} />
            ))}
          </g>
          <line x1="175" y1="715" x2="432" y2="715" stroke="#85a2bf" strokeWidth="1.5" opacity="0.42" />

          {/* Projected Swaying Tree-Branch Shadow + Windowpane Cross Shadow drifting across bedroom wall */}
          <g opacity="0.22" transform={`translate(${(branchSway * 1.4).toFixed(1)}, 0)`}>
            <polygon points="560,260 935,285 955,645 545,620" fill="#7fa2c4" opacity="0.34" />
            <line x1="748" y1="272" x2="748" y2="632" stroke="#04070b" strokeWidth="10" />
            <line x1="552" y1="445" x2="945" y2="465" stroke="#04070b" strokeWidth="10" />
            <path d={`M 540 410 Q 710 ${(380 + branchSway).toFixed(1)} 955 ${(335 + branchSway * 1.5).toFixed(1)}`} fill="none" stroke="#030508" strokeWidth="16" />
          </g>

          {/* Gently breathing sheer curtains framing window */}
          <path
            d={`M 118 182 L 196 182 Q ${(212 + curtainWave).toFixed(1)} 470 ${(176 + curtainWave * 1.2).toFixed(1)} 790 L 118 790 Z`}
            fill="#141e2a"
            opacity="0.78"
          />
          <path
            d={`M 498 182 L 432 182 Q ${(416 + curtainWave * 0.85).toFixed(1)} 470 ${(454 + curtainWave).toFixed(1)} 790 L 502 790 Z`}
            fill="#172230"
            opacity="0.72"
          />
        </g>

        {/* PLANE 2 (Volumetric Dual-Temperature Lighting): Cold Moonbeam Left + Muted Warm Tungsten Bedside Lamp Right */}
        <polygon points="132,190 488,190 1090,895 410,895" fill="url(#s1-moon-beam)" />
        {/* Warm tungsten bedside lamp cone & halo */}
        <ellipse cx="1358" cy="560" rx="185" ry="135" fill="url(#s1-tungsten-halo)" />
        <polygon points="1316,580 1400,580 1645,905 1045,905" fill="url(#s1-tungsten-cone)" />
        <ellipse cx="1358" cy="898" rx="340" ry="30" fill="#e6d3b3" opacity={(0.19 * tungstenBreath).toFixed(3)} />

        {/* Floor & Baseboard */}
        <rect x="0" y="868" width="1920" height="27" fill="#121821" />
        <rect x="0" y={FLOOR_Y} width="1920" height="120" fill="#05070a" />
        <line x1="0" y1={FLOOR_Y} x2="1920" y2={FLOOR_Y} stroke="#2c3a4b" strokeWidth="2" />

        {/* PLANE 3 (Midground Props with Directional 1.5px Silver/Warm Rim Highlights + Organic IK Actor) */}
        <g>
          {/* Bedframe, headboard, mattress with subtle folds, pillow */}
          <rect x="1222" y="520" width="26" height="375" fill="#10161f" stroke="#222d3b" strokeWidth="1.5" />
          <line x1="1222" y1="520" x2="1222" y2="895" stroke="#efe2cc" strokeWidth="1.8" opacity="0.58" />
          <rect x="860" y="704" width="368" height="72" rx="12" fill="#151d27" stroke="#273342" strokeWidth="1.5" />
          {/* Rim highlight along top of mattress facing tungsten lamp */}
          <path d="M 876 704 Q 1045 700 1220 704" fill="none" stroke="#efe2cc" strokeWidth="2" opacity="0.65" />
          <path d="M 1115 704 Q 1168 666 1220 704 Z" fill="#1e2734" stroke="#d9cbb3" strokeWidth="1.2" opacity="0.8" />
          <rect x="860" y="772" width="368" height="44" fill="#0d1219" />
          <rect x="872" y="816" width="18" height="79" fill="#0b0f15" />

          {/* Nightstand on right + steaming ceramic mug + bedside tungsten lamp */}
          <rect x="1282" y="655" width="166" height="240" fill="#111720" stroke="#243040" strokeWidth="1.5" />
          <line x1="1282" y1="655" x2="1448" y2="655" stroke="#f3e6cf" strokeWidth="2" opacity="0.78" />
          <line x1="1298" y1="736" x2="1432" y2="736" stroke="#1e2835" strokeWidth="2" />
          <circle cx="1365" cy="696" r="4" fill="#8b7d66" />
          {/* Ceramic mug + subtle rising steam wisp */}
          <rect x="1296" y="633" width="18" height="22" rx="3" fill="#1b2430" stroke="#d9cbb3" strokeWidth="1" />
          <path
            d={`M 1305 628 Q ${(1301 + Math.sin(tSec * 2.2) * 5).toFixed(1)} 610 ${(1308 + Math.cos(tSec * 1.8) * 6).toFixed(1)} 592`}
            fill="none"
            stroke="#efe2cc"
            strokeWidth="1.6"
            opacity="0.32"
          />
          {/* Bedside Lamp Fixture */}
          <rect x="1342" y="647" width="32" height="8" rx="2" fill="#1c2430" />
          <rect x="1354" y="588" width="8" height="60" fill="#151c26" />
          <polygon points="1332,534 1384,534 1400,586 1316,586" fill="#232c38" stroke="#e8d8bd" strokeWidth="1.6" />
          <ellipse cx="1358" cy="586" rx="34" ry="5.5" fill="#fff7e8" opacity={(0.92 * tungstenBreath).toFixed(2)} />
        </g>

        {/* Organic 11-joint 2-bone IK Character */}
        <OrganicRigV6
          idPrefix="s1-hero"
          hip={hip}
          shoulder={shoulder}
          headTiltDeg={headTurn}
          facing={-1}
          fFoot={fFoot}
          bFoot={bFoot}
          fHandTarget={fHand}
          bHandTarget={bHand}
          scale={1.06}
          floorY={FLOOR_Y}
          lampPos={lampPos}
          lampIntensity={tungstenBreath}
        />

        {/* Sparkling Dust Motes in Tungsten Cone + Low Mist */}
        <SparklingDust
          seed={6101}
          tSec={tSec}
          cone={{ ox: 1358, oy: 540, bl: 1020, br: 1680, fy: FLOOR_Y }}
          color="#f7ebd7"
          driftX={-5}
          brightness={tungstenBreath}
        />

        {/* PLANE 4 (Extreme Foreground — 1.25x Parallax Velvety Blurred Doorframe Edge for 3-Plane Cinema Depth!) */}
        <g transform={`translate(${(-dollyX * 1.45).toFixed(2)}, 0)`} filter="url(#s1-fg-blur)">
          <rect x="-20" y="60" width="115" height="920" fill="#020305" opacity="0.92" />
          <line x1="95" y1="76" x2="95" y2="958" stroke="#36485d" strokeWidth="2.5" opacity="0.35" />
        </g>
      </g>

      <LetterboxOverlayV6
        lines={['If your bedside lamp turns itself on at two in the morning,', 'do not reach over and switch it off.']}
        localFrame={frame}
        durationFrames={150}
        globalFrame={frame}
      />
    </svg>
  );
};

/* ============================================================================
 * SHOT 2 (0:05 - 0:10): Stairwell & Front Door
 * Showcases: ONE continuous watertight closed-polygon staircase (zero gaps!),
 * silver tread rim nosings, diagonal banister spindle shadows, widening front-
 * door moonlight wedge, breathing coat rack, dog with ear twitch & eye-glint!
 * ============================================================================ */
const Shot02_StairwellDog: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tSec = frame / fps;
  const p = clamp(frame / 149, 0, 1);

  const FLOOR_Y = 895;
  // Slow vertical & slight lateral stairwell drift
  const camY = lerp(-22, 18, p);
  const camX = lerp(-12, 14, p);
  const scale = lerp(1.01, 1.052, p);

  // Pendulum stairwell bulb sway
  const swayDeg = Math.sin(tSec * 0.85) * 1.8;
  const swayRad = (swayDeg * Math.PI) / 180;
  const bulbX = 1110 + Math.sin(swayRad) * 145;
  const bulbY = 76 + Math.cos(swayRad) * 145;
  const coneCenterX = bulbX + Math.tan(swayRad) * (FLOOR_Y - bulbY);

  // Widening front-door light wedge creeping 1 inch wider over 5 seconds!
  const doorGapW = lerp(18, 42, p);

  // Shared SCENE_BOUNDS watertight continuous closed-polygon stairs (8 steps from upper landing x=0..280 to floor x=960)
  const steps = Array.from({ length: 8 }, (_, idx) => {
    const xStart = 260 + idx * 84;
    const xEnd = xStart + 84;
    const treadY = 399 + idx * 62;
    return { idx, xStart, xEnd, treadY };
  });

  // Build ONE watertight continuous closed polygon (ZERO separate step boxes!)
  const stairPolyPts = [
    `0,399`,
    ...steps.flatMap((st) => [`${st.xStart},${st.treadY}`, `${st.xEnd},${st.treadY}`]),
    `932,${FLOOR_Y + 4}`,
    `0,${FLOOR_Y + 4}`,
  ].join(' ');

  // Continuous top rim-light nosing polyline
  const stairRimPts = [
    `0,399`,
    ...steps.flatMap((st) => [`${st.xStart},${st.treadY}`, `${st.xEnd},${st.treadY}`]),
  ].join(' ');

  // Dog breathing, subtle ear twitch, single slow tail wag!
  const dogBreath = Math.sin(tSec * 2.6) * 1.5;
  const earTwitch = Math.pow(Math.max(0, Math.sin(tSec * 1.9 - 0.8)), 10) * 12;
  const tailWag = Math.sin(tSec * 4.2) * 22 * Math.sin(clamp((p - 0.15) / 0.7, 0, 1) * Math.PI);
  const coatSway = Math.sin(tSec * 1.1) * 5.5;

  return (
    <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ display: 'block', background: '#020305' }}>
      <defs>
        <radialGradient id="s2-bg" cx="58%" cy="32%" r="65%">
          <stop offset="0%" stopColor="#2e3b4a" />
          <stop offset="45%" stopColor="#121821" />
          <stop offset="100%" stopColor="#020305" />
        </radialGradient>
        <linearGradient id="s2-lamp-outer" x1={bulbX} y1={bulbY} x2={coneCenterX} y2={FLOOR_Y} gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f0e4d0" stopOpacity="0.28" />
          <stop offset="55%" stopColor="#c9bca7" stopOpacity="0.09" />
          <stop offset="100%" stopColor="#090c10" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="s2-lamp-inner" x1={bulbX} y1={bulbY} x2={coneCenterX} y2={FLOOR_Y} gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fffaf0" stopOpacity="0.34" />
          <stop offset="50%" stopColor="#e5d7bf" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#090c10" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="s2-door-moon" x1="1685" y1="220" x2="1120" y2="900" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#9ec0e2" stopOpacity="0.46" />
          <stop offset="45%" stopColor="#6585a6" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#080c12" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="s2-dog-grad" x1="0" y1="-115" x2="0" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f1f5f9" />
          <stop offset="52%" stopColor="#a7b7ca" />
          <stop offset="100%" stopColor="#5c6c80" />
        </linearGradient>
        <filter id="s2-anom-soft" x="40" y="90" width="220" height="340" filterUnits="userSpaceOnUse">
          <feGaussianBlur stdDeviation="3.2" />
        </filter>
        <filter id="s2-fg-post" x="1720" y="60" width="240" height="960" filterUnits="userSpaceOnUse">
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </defs>

      <rect x="0" y="0" width="1920" height="1080" fill="url(#s2-bg)" />

      <g transform={`translate(960 540) scale(${scale.toFixed(4)}) translate(${(-960 - camX).toFixed(2)} ${(-540 - camY).toFixed(2)})`}>
        {/* PLANE 1: Stairwell back plaster wall, upper hallway door, diagonal banister spindle shadow stripes */}
        <g>
          <rect x="0" y="76" width="1920" height="820" fill="#0b1017" opacity="0.58" />
          {/* Upper landing open dark doorway on top-left */}
          <rect x="65" y="128" width="155" height="273" fill="#030406" stroke="#1f2a37" strokeWidth="3" />
          {/* Faint feathered anomaly leaning subtly inside upper landing doorway */}
          <g filter="url(#s2-anom-soft)" opacity={(0.65 + p * 0.25).toFixed(2)}>
            <ellipse cx={162 + p * 12} cy={222} rx={19} ry={25} fill="#020305" />
            <path d={`M ${134 + p * 10} 252 Q ${162 + p * 12} 244 ${188 + p * 14} 262 L ${180 + p * 10} 399 L ${136 + p * 6} 399 Z`} fill="#020305" />
          </g>

          {/* Diagonal banister spindle shadow bars projected on back wall, shifting subtly with pendulum lamp! */}
          <g opacity="0.22" transform={`translate(${(swayDeg * 5.5).toFixed(1)}, 0)`}>
            {steps.map((st) => (
              <rect key={st.idx} x={st.xStart + 36} y={st.treadY - 195} width={11} height={225} fill="#020305" transform={`skewX(-12)`} />
            ))}
            <line x1="160" y1="220" x2="940" y2="740" stroke="#020305" strokeWidth="18" />
          </g>

          {/* Wall coat rack with gently swaying jacket silhouette in doorway draft */}
          <rect x="1370" y="420" width="132" height="10" rx="2" fill="#17202b" />
          <line x1="1370" y1="420" x2="1502" y2="420" stroke="#9db2c9" strokeWidth="1.5" opacity="0.45" />
          <path
            d={`M 1412 430 L 1456 430 Q ${(1468 + coatSway).toFixed(1)} 530 ${(1462 + coatSway * 1.4).toFixed(1)} 625 L ${(1402 + coatSway * 1.1).toFixed(1)} 620 Q ${(1400 + coatSway * 0.6).toFixed(1)} 525 1412 430 Z`}
            fill="#0d131b"
            stroke="#273445"
            strokeWidth="1.3"
          />

          {/* Entryway Front Door on Right with WIDENING cold moonlight gap */}
          <rect x="1665" y="210" width="24" height="685" fill="#18222e" />
          <rect x="1689" y="210" width={doorGapW} height="685" fill="#9bc0e6" opacity="0.65" />
          <rect x={1689 + doorGapW} y="210" width="240" height="685" fill="#0d131b" stroke="#263344" strokeWidth="2" />
          <circle cx={1708 + doorGapW} cy="580" r="9" fill="#52657a" />
        </g>

        {/* PLANE 2: Dual-Temperature Light Cones (Warm-pale swaying stairwell bulb + Cold widening doorway moonlight wedge) */}
        <polygon points={`${bulbX - 24},${bulbY + 6} ${bulbX + 24},${bulbY + 6} ${coneCenterX + 410},${FLOOR_Y + 12} ${coneCenterX - 410},${FLOOR_Y + 12}`} fill="url(#s2-lamp-outer)" />
        <polygon points={`${bulbX - 10},${bulbY + 8} ${bulbX + 10},${bulbY + 8} ${coneCenterX + 180},${FLOOR_Y + 10} ${coneCenterX - 180},${FLOOR_Y + 10}`} fill="url(#s2-lamp-inner)" />
        <ellipse cx={coneCenterX} cy={FLOOR_Y + 6} rx="370" ry="28" fill="#e8dbc5" opacity="0.22" />

        {/* Widening cold moonlight wedge across entryway floor */}
        <polygon
          points={`1689,210 ${1689 + doorGapW},210 ${1495 - doorGapW * 5.2},${FLOOR_Y + 18} ${1280 - doorGapW * 6.5},${FLOOR_Y + 18}`}
          fill="url(#s2-door-moon)"
        />

        {/* Overhead Lamp Fixture */}
        <line x1="1110" y1="76" x2={bulbX} y2={bulbY - 14} stroke="#232d39" strokeWidth="3" />
        <path d={`M ${bulbX - 8} ${bulbY - 16} L ${bulbX + 8} ${bulbY - 16} L ${bulbX + 34} ${bulbY + 6} L ${bulbX - 34} ${bulbY + 6} Z`} fill="#0d1117" stroke="#475569" strokeWidth="1.5" />
        <ellipse cx={bulbX} cy={bulbY + 8} rx="11" ry="6.5" fill="#fffaf0" />

        {/* Floor */}
        <rect x="0" y={FLOOR_Y} width="1920" height="120" fill="#05070a" />
        <line x1="0" y1={FLOOR_Y} x2="1920" y2={FLOOR_Y} stroke="#2d3b4d" strokeWidth="2.2" />

        {/* PLANE 3: WATERTIGHT CONTINUOUS-POLYGON STAIRCASE + SILVER RIM NOSINGS + BALUSTRADE */}
        <g>
          {/* Stair balustrade spindles & handrail */}
          {steps.map((st) => (
            <line
              key={st.idx}
              x1={st.xStart + 42}
              y1={st.treadY}
              x2={st.xStart + 42}
              y2={st.treadY - 148}
              stroke="#1c2532"
              strokeWidth="6"
            />
          ))}
          <line x1="252" y1="246" x2="944" y2="758" stroke="#253242" strokeWidth="12" strokeLinecap="round" />
          <line x1="252" y1="241" x2="944" y2="753" stroke="#b9c9dc" strokeWidth="1.8" opacity="0.55" />

          {/* ONE continuous watertight closed polygon (ZERO gaps anywhere!) */}
          <polygon points={stairPolyPts} fill="#0e141c" stroke="#1e2936" strokeWidth="2" />
          {/* Crisp directional silver rim light along every tread nosing */}
          <polyline points={stairRimPts} fill="none" stroke="#c8d6e6" strokeWidth="2.2" opacity="0.52" />
        </g>

        {/* Household Dog waiting patiently at the foot of the stairs facing the front door */}
        <g transform={`translate(1275, ${FLOOR_Y}) scale(1.42, 1.42)`}>
          <ellipse cx="-2" cy="2" rx="56" ry="8" fill="#020305" opacity="0.72" />
          <g fill="url(#s2-dog-grad)">
            {/* Gently wagging tail */}
            <g transform={`translate(-36, -24) rotate(${(-22 + tailWag).toFixed(1)})`}>
              <path d="M 0 0 Q -26 -8 -44 -22 Q -40 -29 -24 -17 Q -8 -8 0 -7 Z" fill="#8192a6" />
            </g>
            <path d="M -38 -4 C -42 -42 -12 -64 8 -50 C 20 -36 10 -4 -8 -4 Z" fill="#6f8095" />
            <path d={`M -26 -14 C -24 ${(-72 - dogBreath).toFixed(1)} 16 ${(-86 - dogBreath).toFixed(1)} 32 ${(-64 - dogBreath).toFixed(1)} C 36 -38 26 -10 14 -6 L -22 -6 Z`} />
            <path d="M 16 -48 L 24 0 L 32 0 L 28 -48 Z" />
            <path d="M 8 -46 L 13 0 L 20 0 L 18 -46 Z" fill="#8192a6" />
            <path d={`M 20 ${(-74 - dogBreath).toFixed(1)} L 34 ${(-96 - dogBreath).toFixed(1)} L 54 ${(-90 - dogBreath).toFixed(1)} L 58 ${(-82 - dogBreath).toFixed(1)} L 42 ${(-76 - dogBreath).toFixed(1)} L 34 ${(-60 - dogBreath).toFixed(1)} Z`} />
            {/* Ear with subtle twitch */}
            <g transform={`translate(27, ${(-93 - dogBreath).toFixed(1)}) rotate(${earTwitch.toFixed(1)})`}>
              <path d="M 0 0 L -13 10 L -3 14 Z" fill="#9fb0c4" />
            </g>
            {/* Razor-thin moonlight rim along dog's chest & muzzle facing front door */}
            <path d={`M 34 ${(-96 - dogBreath).toFixed(1)} L 54 ${(-90 - dogBreath).toFixed(1)} L 58 ${(-82 - dogBreath).toFixed(1)}`} fill="none" stroke="#e2eefb" strokeWidth="1.5" opacity="0.85" />
            {/* Faint subtle cold eye glint */}
            <circle cx="43" cy={(-86 - dogBreath).toFixed(1)} r="1.5" fill="#ffffff" opacity="0.82" />
          </g>
        </g>

        {/* Dust motes sparkling inside stairwell cone */}
        <SparklingDust
          seed={6202}
          tSec={tSec}
          cone={{ ox: bulbX, oy: bulbY, bl: coneCenterX - 410, br: coneCenterX + 410, fy: FLOOR_Y }}
          color="#f4e9d6"
          driftX={-6}
        />

        {/* PLANE 4: Extreme Foreground Blurred Entryway Post (1.25x Parallax) */}
        <g transform={`translate(${(-camX * 1.45).toFixed(2)}, ${(-camY * 1.3).toFixed(2)})`} filter="url(#s2-fg-post)">
          <rect x="1815" y="70" width="125" height="900" fill="#020305" opacity="0.92" />
        </g>
      </g>

      <LetterboxOverlayV6
        lines={['If your dog is sitting by the front door, tail wagging,', 'while you are already in bed, do not call its name.']}
        localFrame={frame}
        durationFrames={150}
        globalFrame={150 + frame}
      />
    </svg>
  );
};

/* ============================================================================
 * SHOT 3 (0:10 - 0:15): Hallway Peak
 * Showcases: Slowly rotating ceiling fan slicing volumetric light cone,
 * organic 2-bone IK walk with planted feet + disobeying 0.4s lagged shadow,
 * electrical lamp dip (0.56 opacity), crimson tension wash & SUDDEN CAMERA FREEZE!
 * ============================================================================ */
const Shot03_CeilingFanDip: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tSec = frame / fps;
  const p = clamp(frame / 149, 0, 1);

  const FLOOR_Y = 895;
  // Peak electrical dip + SUDDEN CAMERA FREEZE from t=2.4s to 3.9s!
  const inFreeze = tSec >= 2.4 && tSec <= 3.9;
  const dipEnv = inFreeze ? 1 : 0;
  const tremor = inFreeze ? Math.sin(tSec * 49) * 0.035 + Math.sin(tSec * 31) * 0.025 : 0;
  const lampOp = clamp(1 - dipEnv * 0.44 + tremor, 0.52, 1.0);
  const crimsonOp = inFreeze ? 0.23 : lerp(0.04, 0.16, clamp(p / 0.5, 0, 1));

  // Camera glides smoothly then ABRUPTLY FREEZES dead-still during peak dip!
  const effCamP = inFreeze ? 2.4 / 5.0 : p;
  const scale = lerp(1.0, 1.055, effCamP);
  const floatX = inFreeze ? 0 : Math.sin(tSec * 0.45) * 2.2;
  const floatY = inFreeze ? 0 : Math.cos(tSec * 0.35) * 1.4;

  // Slowly rotating ceiling fan (~0.28 rev/s) slicing volumetric light cone
  const fanPhase = tSec * 1.75;
  const blade1W = Math.cos(fanPhase) * 145;
  const blade2W = Math.cos(fanPhase + Math.PI / 2) * 145;
  // Sweeping dark fan-blade shadow slice inside the light cone
  const shadowSliceShift = Math.sin(fanPhase) * 240;

  // Organic 2-bone IK slow tense walk stopping cleanly right as electrical dip hits!
  const walkP = clamp(tSec / 2.35, 0, 1);
  const cx = lerp(520, 825, easeOutCubic(walkP));
  const stepCycle = Math.sin(walkP * Math.PI * 2.2) * (1 - clamp((walkP - 0.78) / 0.22, 0, 1));
  const breath = inFreeze ? 0 : Math.sin(tSec * 2.1) * 1.9;

  const hip = { x: cx, y: FLOOR_Y - 168 };
  const shoulder = { x: cx + 8, y: FLOOR_Y - 276 - breath };
  const fFoot = { x: cx + 22 + stepCycle * 46, y: FLOOR_Y - Math.max(0, stepCycle * 14) };
  const bFoot = { x: cx - 22 - stepCycle * 46, y: FLOOR_Y - Math.max(0, -stepCycle * 14) };
  const fHand = { x: cx + 26 - stepCycle * 26, y: FLOOR_Y - 164 };
  const bHand = { x: cx - 18 + stepCycle * 24, y: FLOOR_Y - 166 };

  // Lagged disobeying anomaly shadow trailing 0.4s behind and leaning WRONG way!
  const lagP = clamp((tSec - 0.42) / 2.35, 0, 1);
  const lagCx = lerp(520, 825, easeOutCubic(lagP)) - 52;

  return (
    <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ display: 'block', background: '#020305' }}>
      <defs>
        <radialGradient id="s3-bg" cx="50%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#35404d" />
          <stop offset="44%" stopColor="#141a22" />
          <stop offset="100%" stopColor="#020305" />
        </radialGradient>
        <radialGradient id="s3-crim" cx="50%" cy="46%" r="64%">
          <stop offset="0%" stopColor="#991b1b" stopOpacity={crimsonOp.toFixed(3)} />
          <stop offset="100%" stopColor="#450a0a" stopOpacity={(crimsonOp * 0.45).toFixed(3)} />
        </radialGradient>
        <linearGradient id="s3-cone-out" x1="960" y1="210" x2="960" y2={FLOOR_Y} gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={inFreeze ? '#f5d2d2' : '#e6eef7'} stopOpacity="0.30" />
          <stop offset="58%" stopColor={inFreeze ? '#d99e9e' : '#b8c8da'} stopOpacity="0.10" />
          <stop offset="100%" stopColor="#090c10" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="s3-cone-in" x1="960" y1="210" x2="960" y2={FLOOR_Y} gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.36" />
          <stop offset="50%" stopColor="#dce7f2" stopOpacity="0.13" />
          <stop offset="100%" stopColor="#090c10" stopOpacity="0" />
        </linearGradient>
        <filter id="s3-fg-blur" x="1720" y="60" width="240" height="960" filterUnits="userSpaceOnUse">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>

      <rect x="0" y="0" width="1920" height="1080" fill="url(#s3-bg)" />
      <rect x="0" y="0" width="1920" height="1080" fill="url(#s3-crim)" />

      <g transform={`translate(960 540) scale(${scale.toFixed(4)}) translate(${(-960 + floatX).toFixed(2)} ${(-540 + floatY).toFixed(2)})`}>
        {/* PLANE 1: Detailed Corridor Wainscoting, Recessed Archway, Framed Paintings, Closed Bedroom Door */}
        <g>
          {[220, 560, 1280, 1580].map((px, idx) => (
            <g key={idx}>
              <rect x={px} y="76" width="24" height="819" fill="#090d12" />
              <line x1={px + 24} y1="76" x2={px + 24} y2="895" stroke="#222e3c" strokeWidth="1.2" opacity="0.55" />
            </g>
          ))}
          {/* Hallway wainscoting rail */}
          <line x1="0" y1="686" x2="1440" y2="686" stroke="#1e2835" strokeWidth="2.5" opacity="0.6" />
          {/* Slightly tilted hallway picture frame */}
          <g transform="translate(650, 315) rotate(1.4)">
            <rect x="0" y="0" width="110" height="145" fill="#0b1017" stroke="#253242" strokeWidth="2.5" />
            <line x1="0" y1="0" x2="110" y2="0" stroke="#9fb2c7" strokeWidth="1.5" opacity="0.48" />
          </g>
          {/* Closed heavy door on right with hanging UNHOOKED chain + glowing red-glinted lower deadbolt during dip */}
          <rect x="1390" y="210" width="32" height="685" fill="#18212d" />
          <rect x="1422" y="210" width="320" height="685" fill="#0d1219" stroke="#232e3d" strokeWidth="2" />
          <path d="M 1412 440 Q 1406 485 1414 520" fill="none" stroke="#8092a6" strokeWidth="3" strokeDasharray="5 4" />
          <rect x="1426" y="592" width="32" height="20" rx="3" fill="#2d3948" stroke={inFreeze ? '#f87171' : '#8596aa'} strokeWidth="1.6" />
          <rect x="1402" y="598" width="28" height="8" rx="2" fill={inFreeze ? '#fca5a5' : '#dbe4ee'} />
          <rect x="0" y={FLOOR_Y} width="1920" height="120" fill="#040608" />
          <line x1="0" y1={FLOOR_Y} x2="1920" y2={FLOOR_Y} stroke="#283545" strokeWidth="2.2" />
        </g>

        {/* PLANE 2: Volumetric Light Cone SLICED by Slowly Rotating Ceiling Fan Blades + Electrical Dip */}
        <g opacity={lampOp.toFixed(3)}>
          <polygon points="934,218 986,218 1440,908 480,908" fill="url(#s3-cone-out)" />
          <polygon points="948,220 972,220 1165,902 755,902" fill="url(#s3-cone-in)" />
          {/* Sweeping fan-blade shadow band moving smoothly across the volumetric cone! */}
          <polygon
            points={`960,218 ${960 + shadowSliceShift * 0.14},218 ${960 + shadowSliceShift + 95},908 ${960 + shadowSliceShift - 95},908`}
            fill="#040609"
            opacity="0.34"
          />
          <ellipse cx="960" cy={FLOOR_Y + 6} rx="420" ry="30" fill="#d9e5f2" opacity="0.24" />

          {/* Ceiling Fan & Bulb Fixture */}
          <rect x="955" y="76" width="10" height="118" fill="#18212c" />
          <ellipse cx="960" cy="196" rx="34" ry="12" fill="#0f151d" stroke="#3c4b5e" strokeWidth="1.5" />
          {/* Rotating horizontal fan blades */}
          <line x1={960 - blade1W} y1="196" x2={960 + blade1W} y2="196" stroke="#0b1017" strokeWidth="11" strokeLinecap="round" />
          <line x1={960 - blade2W} y1="194" x2={960 + blade2W} y2="194" stroke="#151d27" strokeWidth="7" strokeLinecap="round" />
          <ellipse cx="960" cy="212" rx="18" ry="11" fill="#ffffff" />
        </g>

        {/* PLANE 3: Lagged Feathered Second Shadow Disobeying Lamp Angle + Organic 2-Bone IK Character */}
        <OrganicRigV6
          idPrefix="s3-anom-lag"
          hip={{ x: lagCx, y: FLOOR_Y - 168 }}
          shoulder={{ x: lagCx + 12, y: FLOOR_Y - 278 }}
          facing={1}
          fFoot={{ x: lagCx + 20, y: FLOOR_Y }}
          bFoot={{ x: lagCx - 20, y: FLOOR_Y }}
          fHandTarget={{ x: lagCx + 22, y: FLOOR_Y - 160 }}
          bHandTarget={{ x: lagCx - 16, y: FLOOR_Y - 164 }}
          scale={1.04}
          floorY={FLOOR_Y}
          lampPos={{ x: 960, y: 212 }}
          variant="anomaly"
          opacity={inFreeze ? 0.90 : 0.68}
          shadowSkewOverride={190} // Disobeys lamp angle deliberately!
        />

        <OrganicRigV6
          idPrefix="s3-hero"
          hip={hip}
          shoulder={shoulder}
          headTiltDeg={inFreeze ? 10 : 4}
          facing={1}
          fFoot={fFoot}
          bFoot={bFoot}
          fHandTarget={fHand}
          bHandTarget={bHand}
          scale={1.0}
          floorY={FLOOR_Y}
          lampPos={{ x: 960, y: 212 }}
          lampIntensity={lampOp}
        />

        <SparklingDust
          seed={6303}
          tSec={inFreeze ? 2.4 : tSec}
          cone={{ ox: 960, oy: 215, bl: 480, br: 1440, fy: FLOOR_Y }}
          color={inFreeze ? '#f5d2d2' : '#eef5fc'}
          driftX={inFreeze ? 0 : 7}
          brightness={lampOp}
        />

        {/* PLANE 4: Extreme Foreground Blurred Wall Pillar */}
        <g transform={`translate(${(-floatX * 2.2).toFixed(2)}, 0)`} filter="url(#s3-fg-blur)">
          <rect x="1810" y="65" width="130" height="900" fill="#020305" opacity="0.93" />
        </g>
      </g>

      <LetterboxOverlayV6
        lines={['Something was already holding the bottom lock', 'from the other side before you finished counting.']}
        crimson={inFreeze}
        localFrame={frame}
        durationFrames={150}
        globalFrame={300 + frame}
      />
    </svg>
  );
};

export const PreviewV6Composition: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: '#020305' }}>
      <Sequence from={0} durationInFrames={150} name="Shot01_MoonlightTungsten">
        <Shot01_MoonlightTungsten />
      </Sequence>
      <Sequence from={150} durationInFrames={150} name="Shot02_StairwellDog">
        <Shot02_StairwellDog />
      </Sequence>
      <Sequence from={300} durationInFrames={150} name="Shot03_CeilingFanDip">
        <Shot03_CeilingFanDip />
      </Sequence>
    </AbsoluteFill>
  );
};
