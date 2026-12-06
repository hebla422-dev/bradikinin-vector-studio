import React from 'react';
import { HOUSE_BIBLE } from '../HOUSE_BIBLE';
import { clamp } from '../rigs/interpolation';

/** Shared Scene Props interface passed from EpisodeComposition */
export interface SceneProps {
  localFrame: number;
  globalFrame: number;
  durationFrames: number;
  fps: number;
  localSec: number;
  durationSec: number;
  progress: number;
  captions: readonly {
    lines: string[];
    start_sec: number;
    end_sec: number;
    start_frame: number;
    end_frame: number;
    crimson?: boolean;
  }[];
  dips: readonly { startSec: number; endSec: number; minOpacity: number }[];
  impactTimes: readonly number[];
  freezeWindow?: readonly [number, number];
  debugLabel?: string;
}

/** Shared Plane-1 Deep Background Wainscoting, Crown Molding & Crooked Wall Frame */
export const HouseWallBackdrop: React.FC<{
  room: 'bedroom' | 'stairwell' | 'kitchen';
  rimColor?: string;
  wallTint?: string;
}> = ({ room, rimColor = '#5b738d', wallTint = '#141d28' }) => {
  const wy = HOUSE_BIBLE.WAINSCOT_Y;
  return (
    <g>
      {/* Crown molding overlapping ceiling */}
      <rect x="-40" y="72" width="2000" height="28" fill="#0d131b" />
      <line x1="-40" y1="100" x2="1960" y2="100" stroke={rimColor} strokeWidth="1.4" opacity="0.45" />

      {/* Wainscoting panels (consistent height across entire house!) */}
      <rect x="-40" y={wy} width="2000" height={HOUSE_BIBLE.FLOOR_Y - wy + 6} fill={wallTint} opacity="0.88" />
      <line x1="-40" y1={wy} x2="1960" y2={wy} stroke={rimColor} strokeWidth="1.8" opacity="0.58" />
      <line x1="-40" y1={wy + 6} x2="1960" y2={wy + 6} stroke="#070b10" strokeWidth="2.5" opacity="0.7" />
      {[80, 290, 500, 710, 920, 1130, 1340, 1550, 1760].map((px) => (
        <rect
          key={px}
          x={px}
          y={wy + 24}
          width="172"
          height="194"
          rx="2"
          fill="none"
          stroke="#263445"
          strokeWidth="1.5"
          opacity="0.55"
        />
      ))}

      {/* Slightly crooked wall picture frame for lived-in domestic realism */}
      {room === 'bedroom' && (
        <g transform="translate(1070, 320) rotate(-1.6)">
          <rect x="0" y="0" width="128" height="162" fill="#0d141d" stroke="#3c4f64" strokeWidth="2" />
          <rect x="14" y="14" width="100" height="134" fill="#17222f" />
          <path d="M 14 112 L 48 82 L 76 102 L 114 70 L 114 148 L 14 148 Z" fill="#0c121a" opacity="0.8" />
          <line x1="0" y1="0" x2="128" y2="0" stroke={rimColor} strokeWidth="1.6" opacity="0.6" />
        </g>
      )}
      {room === 'kitchen' && (
        <g transform="translate(918, 176)">
          {/* Subtle wall clock above fridge */}
          <circle cx="48" cy="48" r="36" fill="#0d131b" stroke="#485d75" strokeWidth="2" />
          <line x1="48" y1="48" x2="48" y2="26" stroke="#8da4bd" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="48" y1="48" x2="64" y2="54" stroke="#8da4bd" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="48" cy="48" r="3" fill="#c6d8ea" />
        </g>
      )}
    </g>
  );
};

/** Consistent Bedroom Window with exterior night sky & rimmed muntins */
export const BedroomWindow: React.FC<{ morning?: boolean }> = ({ morning = false }) => {
  const w = HOUSE_BIBLE.BEDROOM.window;
  return (
    <g>
      <rect x={w.x - 10} y={w.y - 10} width={w.w + 20} height={w.h + 20} fill="#0b1017" stroke="#36485d" strokeWidth="2" />
      <rect x={w.x} y={w.y} width={w.w} height={w.h} fill={morning ? '#354b62' : '#121e2c'} />
      {/* Distant roofline silhouette outside */}
      <path
        d={`M ${w.x} ${w.y + w.h} L ${w.x} ${w.y + 265} L ${w.x + 95} ${w.y + 225} L ${w.x + 195} ${w.y + 265} L ${w.x + w.w} ${w.y + 245} L ${w.x + w.w} ${w.y + w.h} Z`}
        fill="#070c12"
        opacity="0.82"
      />
      {/* Muntin bars */}
      <line x1={w.x + w.w * 0.5} y1={w.y} x2={w.x + w.w * 0.5} y2={w.y + w.h} stroke="#0c121a" strokeWidth="9" />
      <line x1={w.x} y1={w.y + w.h * 0.52} x2={w.x + w.w} y2={w.y + w.h * 0.52} stroke="#0c121a" strokeWidth="9" />
      {/* Rim highlights on right/top sash */}
      <line x1={w.x} y1={w.y} x2={w.x + w.w} y2={w.y} stroke="#8ea9c7" strokeWidth="1.8" opacity="0.65" />
      <rect x={w.x - 18} y={w.y + w.h + 8} width={w.w + 36} height="12" rx="2" fill="#182330" stroke="#5c7693" strokeWidth="1.4" />
    </g>
  );
};

/** Consistent Bedroom Bed & Nightstand with directional rim highlights */
export const BedroomFurniture: React.FC<{
  lampRimColor?: string;
  pillowFlipped?: boolean;
  personInBed?: boolean;
  sheetPulledUp?: number; // 0..1
}> = ({ lampRimColor = '#d1bc99', pillowFlipped = false, personInBed = false, sheetPulledUp = 0 }) => {
  const b = HOUSE_BIBLE.BEDROOM.bed;
  const ns = HOUSE_BIBLE.BEDROOM.nightstand;
  const fy = HOUSE_BIBLE.BEDROOM.floorY;

  return (
    <g>
      {/* Bed headboard & frame */}
      <rect x={b.x} y={b.y - 125} width="26" height={fy - (b.y - 125) + 2} rx="3" fill="#10161f" stroke="#2c3a4b" strokeWidth="1.5" />
      <rect x={b.x + b.w - 20} y={b.y - 30} width="20" height={fy - (b.y - 30) + 2} rx="2" fill="#10161f" stroke="#2c3a4b" strokeWidth="1.5" />
      {/* Bed mattress & box */}
      <rect x={b.x + 22} y={b.y} width={b.w - 40} height="86" rx="8" fill="#1a2431" />
      <rect x={b.x + 16} y={b.y + 68} width={b.w - 30} height="68" fill="#0d131b" />
      {/* Pillow */}
      <ellipse
        cx={b.x + 92}
        cy={b.y - 8}
        rx="58"
        ry="21"
        fill={pillowFlipped ? '#35475c' : '#263445'}
        stroke={pillowFlipped ? '#9db7d3' : '#536880'}
        strokeWidth="1.8"
      />
      {/* Optional lying figure under blanket */}
      {personInBed && (
        <g>
          {/* Head tucked partially under blanket */}
          <ellipse cx={b.x + 116} cy={b.y - 14} rx="22" ry="18" fill="#99adc2" />
          <path
            d={`M ${b.x + 118 - sheetPulledUp * 38} ${b.y - 16 - sheetPulledUp * 10}
                Q ${b.x + 245} ${b.y - 34} ${b.x + 410} ${b.y - 8}
                L ${b.x + 432} ${b.y + 68}
                L ${b.x + 88} ${b.y + 68} Z`}
            fill="#1f2c3c"
            stroke="#6f89a6"
            strokeWidth="1.8"
          />
        </g>
      )}
      {!personInBed && (
        <path
          d={`M ${b.x + 135} ${b.y + 2} Q ${b.x + 290} ${b.y - 12} ${b.x + 438} ${b.y + 4} L ${b.x + 438} ${b.y + 66} L ${b.x + 128} ${b.y + 66} Z`}
          fill="#1b2634"
          stroke="#4b6078"
          strokeWidth="1.5"
        />
      )}
      {/* Directional rim stroke along mattress & headboard */}
      <line x1={b.x + 26} y1={b.y - 125} x2={b.x + 26} y2={b.y} stroke={lampRimColor} strokeWidth="1.8" opacity="0.55" />

      {/* Nightstand */}
      <rect x={ns.x} y={ns.y} width={ns.w} height={ns.h} fill="#101720" stroke="#2c3a4b" strokeWidth="1.6" />
      <rect x={ns.x + 14} y={ns.y + 20} width={ns.w - 28} height="48" fill="#151f2b" stroke="#314155" strokeWidth="1.2" />
      <circle cx={ns.x + ns.w * 0.5} cy={ns.y + 44} r="4" fill={lampRimColor} opacity="0.7" />
      <line x1={ns.x} y1={ns.y} x2={ns.x + ns.w} y2={ns.y} stroke={lampRimColor} strokeWidth="2" opacity="0.75" />
    </g>
  );
};

/** Consistent Bedroom Door with deadbolt & brass doorknob */
export const BedroomDoor: React.FC<{
  crackPx?: number;
  deadboltLocked?: boolean;
  knobWarmGlow?: number; // 0..1 warm shimmer when doorknob is warm!
}> = ({ crackPx = 0, deadboltLocked = false, knobWarmGlow = 0 }) => {
  const d = HOUSE_BIBLE.BEDROOM.door;
  return (
    <g>
      {/* Door frame */}
      <rect x={d.x - 14} y={d.y - 14} width={d.w + 28} height={d.h + 16} fill="#0b1017" stroke="#394c62" strokeWidth="2" />
      {/* Door slab */}
      <rect x={d.x + crackPx} y={d.y} width={d.w - crackPx} height={d.h} fill="#131c27" stroke="#2f4054" strokeWidth="1.8" />
      <rect x={d.x + crackPx + 26} y={d.y + 42} width={d.w - 52 - crackPx} height="196" fill="#101822" stroke="#263445" strokeWidth="1.5" />
      <rect x={d.x + crackPx + 26} y={d.y + 278} width={d.w - 52 - crackPx} height="224" fill="#101822" stroke="#263445" strokeWidth="1.5" />
      {/* Deadbolt plate & latch */}
      <circle cx={d.deadboltGrab.x + crackPx} cy={d.deadboltGrab.y} r="9" fill="#3a4a5c" stroke="#859bb3" strokeWidth="1.3" />
      <line
        x1={d.deadboltGrab.x + crackPx - (deadboltLocked ? 7 : 0)}
        y1={d.deadboltGrab.y - (deadboltLocked ? 0 : 7)}
        x2={d.deadboltGrab.x + crackPx + (deadboltLocked ? 7 : 0)}
        y2={d.deadboltGrab.y + (deadboltLocked ? 0 : 7)}
        stroke="#c8d8e8"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      {/* Brass doorknob (+ optional subtle warm glow when touched in Rule 5) */}
      {knobWarmGlow > 0.02 && (
        <circle cx={d.knobGrab.x + crackPx} cy={d.knobGrab.y} r="26" fill="#d19a5d" opacity={clamp(knobWarmGlow * 0.28, 0, 0.35)} />
      )}
      <circle
        cx={d.knobGrab.x + crackPx}
        cy={d.knobGrab.y}
        r="11"
        fill={knobWarmGlow > 0.2 ? '#c8a06d' : '#6f8196'}
        stroke="#e8dcc8"
        strokeWidth="1.6"
      />
    </g>
  );
};

/** Consistent Kitchen Props: Basement Door, Counter/Sink/Faucet, Fridge, Back Window, Oak Table & Chair */
export const KitchenArchitecture: React.FC<{
  tSec: number;
  morning?: boolean;
  basementCrackPx?: number;
  easterEggFingers?: number; // 0..1 unspoken Scene 04 rewatch Easter egg!
  frostedSilhouetteOp?: number; // 0..1 Scene 10 silhouette behind frosted basement glass!
  chairPullPx?: number; // 0 = pushed in, -65 = pulled halfway out
  chairFaceStairs?: boolean; // true = turned toward stairs (Simple Proof!)
  showDecoyMug?: boolean;
  showSecondChippedMug?: boolean;
  faucetRunning?: boolean;
  fridgeLedOn?: boolean;
  rimColor?: string;
}> = ({
  tSec,
  morning = false,
  basementCrackPx = 0,
  easterEggFingers = 0,
  frostedSilhouetteOp = 0,
  chairPullPx = 0,
  chairFaceStairs = false,
  showDecoyMug = false,
  showSecondChippedMug = false,
  faucetRunning = false,
  fridgeLedOn = false,
  rimColor = '#8ea9c7',
}) => {
  const k = HOUSE_BIBLE.KITCHEN;
  const bd = k.basementDoor;
  const ct = k.counter;
  const fr = k.fridge;
  const bw = k.backWindow;
  const tb = k.table;
  const chX = k.chair.baseX + chairPullPx;

  return (
    <g>
      {/* 1. Back Window facing dark backyard */}
      <rect x={bw.x - 10} y={bw.y - 10} width={bw.w + 20} height={bw.h + 20} fill="#0b1017" stroke="#394c62" strokeWidth="2" />
      <rect x={bw.x} y={bw.y} width={bw.w} height={bw.h} fill={morning ? '#395169' : '#0f1926'} />
      {/* Backyard fence & trees silhouette */}
      <path
        d={`M ${bw.x} ${bw.y + bw.h} L ${bw.x} ${bw.y + 235} L ${bw.x + bw.w} ${bw.y + 235} L ${bw.x + bw.w} ${bw.y + bw.h} Z`}
        fill="#070c12"
        opacity="0.86"
      />
      <line x1={bw.x + bw.w * 0.5} y1={bw.y} x2={bw.x + bw.w * 0.5} y2={bw.y + bw.h} stroke="#0c121a" strokeWidth="10" />
      <line x1={bw.x} y1={bw.y + bw.h * 0.55} x2={bw.x + bw.w} y2={bw.y + bw.h * 0.55} stroke="#0c121a" strokeWidth="8" />
      <rect x={bw.x - 16} y={bw.y + bw.h + 8} width={bw.w + 32} height="12" rx="2" fill="#182330" stroke={rimColor} strokeWidth="1.4" opacity="0.8" />

      {/* 2. Basement Door (far left) with frosted upper pane + optional unspoken Easter Egg! */}
      <rect x={bd.x - 12} y={bd.y - 12} width={bd.w + 24} height={bd.h + 14} fill="#080c12" stroke="#344559" strokeWidth="2" />
      {/* Pitch-black basement void behind cracked door */}
      <rect x={bd.x} y={bd.y} width={bd.w} height={bd.h} fill="#020305" />
      {/* Door slab shifting slightly left when cracked open */}
      <g transform={`translate(${-basementCrackPx}, 0)`}>
        <rect x={bd.x} y={bd.y} width={bd.w} height={bd.h} fill="#111923" stroke="#2c3d50" strokeWidth="1.8" />
        {/* Frosted upper glass pane */}
        <rect x={bd.x + 28} y={bd.y + 34} width={bd.w - 56} height="186" fill="#1d2b3b" stroke="#3e536a" strokeWidth="1.5" />
        {frostedSilhouetteOp > 0.02 && (
          <g opacity={clamp(frostedSilhouetteOp, 0, 1)}>
            <ellipse cx={bd.x + bd.w * 0.5 + Math.sin(tSec * 1.1) * 4} cy={bd.y + 102} rx="26" ry="34" fill="#030406" />
            <path
              d={`M ${bd.x + 48} ${bd.y + 220} Q ${bd.x + bd.w * 0.5} ${bd.y + 132} ${bd.x + bd.w - 48} ${bd.y + 220} Z`}
              fill="#030406"
            />
          </g>
        )}
        <rect x={bd.x + 28} y={bd.y + 258} width={bd.w - 56} height="252" fill="#0e151e" stroke="#243242" strokeWidth="1.4" />
        <circle cx={bd.handleGrab.x} cy={bd.handleGrab.y} r="9" fill="#63768c" stroke="#c3d3e4" strokeWidth="1.4" />
      </g>
      {/* UNSPOKEN REWATCH EASTER EGG (Scene 04): pale silhouetted fingers wrapping the cracked jamb! */}
      {easterEggFingers > 0.02 && (
        <g opacity={clamp(easterEggFingers, 0, 1) * 0.88}>
          {[0, 1, 2, 3].map((fi) => (
            <ellipse
              key={fi}
              cx={bd.jambX - 4}
              cy={bd.y + 286 + fi * 13}
              rx={7.5 * easterEggFingers}
              ry="3.6"
              fill="#b8cade"
            />
          ))}
        </g>
      )}

      {/* 3. Kitchen Counter, Sink & Hot Water Faucet */}
      <rect x={ct.x} y={ct.y} width={ct.w} height={ct.h} fill="#121a24" stroke="#2c3c4e" strokeWidth="1.6" />
      <rect x={ct.x - 8} y={ct.y - 10} width={ct.w + 16} height="16" rx="2" fill="#1e2a38" stroke={rimColor} strokeWidth="1.6" />
      {/* Cabinet doors */}
      <rect x={ct.x + 22} y={ct.y + 26} width="154" height="196" fill="#0e151e" stroke="#263445" strokeWidth="1.4" />
      <rect x={ct.x + 196} y={ct.y + 26} width="158" height="196" fill="#0e151e" stroke="#263445" strokeWidth="1.4" />
      {/* Faucet neck & lever */}
      <path
        d={`M ${k.faucet.x} ${ct.y - 10} L ${k.faucet.x} ${k.faucet.y} Q ${k.faucet.x} ${k.faucet.y - 24} ${k.faucet.spout.x} ${k.faucet.y - 14} L ${k.faucet.spout.x} ${k.faucet.spout.y}`}
        fill="none"
        stroke="#8da3ba"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <line x1={k.faucet.grabPoint.x} y1={k.faucet.grabPoint.y} x2={k.faucet.grabPoint.x + 16} y2={k.faucet.grabPoint.y - 8} stroke="#cfddeb" strokeWidth="3.2" strokeLinecap="round" />
      {faucetRunning && (
        <line
          x1={k.faucet.spout.x}
          y1={k.faucet.spout.y + 2}
          x2={k.faucet.spout.x}
          y2={ct.y - 6}
          stroke="#c2d9ee"
          strokeWidth="3.5"
          strokeDasharray="8 5"
          strokeDashoffset={-(tSec * 140) % 26}
          opacity="0.72"
        />
      )}

      {/* 4. Refrigerator (silent vs humming indicator) */}
      <rect x={fr.x} y={fr.y} width={fr.w} height={fr.h} rx="6" fill="#16202c" stroke="#36485d" strokeWidth="1.8" />
      <line x1={fr.x} y1={fr.y + 188} x2={fr.x + fr.w} y2={fr.y + 188} stroke="#0a0f15" strokeWidth="4" />
      <rect x={fr.x + 18} y={fr.y + 70} width="8" height="82" rx="3" fill="#52677f" />
      <rect x={fr.x + 18} y={fr.y + 225} width="8" height="126" rx="3" fill="#52677f" />
      <line x1={fr.x + fr.w} y1={fr.y + 6} x2={fr.x + fr.w} y2={fr.y + fr.h - 4} stroke={rimColor} strokeWidth="1.8" opacity="0.65" />
      {/* Tiny subtle power indicator dot (off when silent, pale blue-green when hum returns in Scene 11) */}
      <circle cx={fr.x + fr.w - 22} cy={fr.y + 24} r="3.2" fill={fridgeLedOn ? '#8ec5c8' : '#242e3b'} opacity={fridgeLedOn ? 0.85 : 0.4} />

      {/* 5. Kitchen Oak Table */}
      <rect x={tb.x} y={tb.y} width={tb.w} height={tb.topH} rx="3" fill="#1c2734" stroke={rimColor} strokeWidth="1.8" />
      <rect x={tb.x + 28} y={tb.y + tb.topH} width="18" height={tb.legH} fill="#101720" stroke="#2c3b4d" strokeWidth="1.2" />
      <rect x={tb.x + tb.w - 46} y={tb.y + tb.topH} width="18" height={tb.legH} fill="#101720" stroke="#2c3b4d" strokeWidth="1.2" />

      {/* Decoy Clean Mug on far right corner of table */}
      {showDecoyMug && (
        <g transform={`translate(${tb.decoyMugGrab.x}, ${tb.y})`}>
          <rect x="-13" y="-26" width="26" height="26" rx="3" fill="#cbd8e6" stroke="#ffffff" strokeWidth="1.2" />
          <path d="M 13 -21 Q 22 -21 22 -13 Q 22 -5 13 -5" fill="none" stroke="#cbd8e6" strokeWidth="3.2" />
        </g>
      )}

      {/* SECOND CHIPPED MUG at owner's breakfast spot (Reveal Scene B & C!) */}
      {showSecondChippedMug && (
        <g transform={`translate(${tb.breakfastMugPos.x}, ${tb.y})`}>
          <path
            d="M -14 0 L -14 -27 L -4 -27 L -1 -23 L 3 -27 L 14 -27 L 14 0 Z"
            fill="#8ea1b5"
            stroke="#e3ecf5"
            strokeWidth="1.3"
          />
          <path d="M -14 -21 Q -23 -21 -23 -13 Q -23 -5 -14 -5" fill="none" stroke="#8ea1b5" strokeWidth="3.2" />
        </g>
      )}

      {/* 6. Kitchen Wooden Chair (can pull out & rotate to face stairs!) */}
      <g transform={`translate(${chX.toFixed(1)}, 0) scale(${chairFaceStairs ? -1 : 1}, 1)`}>
        {/* Backrest upright */}
        <rect x="34" y="618" width="14" height="270" rx="2" fill="#121a24" stroke={rimColor} strokeWidth="1.5" />
        {/* Seat */}
        <rect x="-46" y="742" width="92" height="16" rx="2" fill="#182330" stroke={rimColor} strokeWidth="1.4" />
        {/* Front leg */}
        <rect x="-40" y="758" width="12" height="130" fill="#101720" stroke="#2b3a4c" strokeWidth="1.2" />
      </g>
    </g>
  );
};
