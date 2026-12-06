import { Vec2 } from '../HOUSE_BIBLE';

export interface RigKeyframe {
  /** Normalized scene progress 0..1 */
  t: number;
  hip: Vec2;
  shoulder: Vec2;
  headTiltDeg: number;
  facing: 1 | -1;
  fFoot: Vec2;
  bFoot: Vec2;
  fHand: Vec2;
  bHand: Vec2;
  /** Optional prop lock indicator for Gate A contact audit */
  lockedProp?: string;
}

export interface SampledRigState {
  hip: Vec2;
  shoulder: Vec2;
  headTiltDeg: number;
  facing: 1 | -1;
  fFoot: Vec2;
  bFoot: Vec2;
  fHand: Vec2;
  bHand: Vec2;
}

/** Deterministic Mulberry32 PRNG — strictly deterministic across shards & renders */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp(t, 0, 1);
}

export function easeOutCubic(t: number): number {
  const c = clamp(t, 0, 1);
  return 1 - Math.pow(1 - c, 3);
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / Math.max(1e-6, edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Deterministic damped spring wave for curtains, hanging coats, lamp cords & dog tail */
export function dampedSpring(
  tSec: number,
  impulseTimes: readonly number[],
  baseFreqHz = 0.42,
  baseAmp = 3.5,
  impulseAmp = 11.0,
  decay = 1.35
): number {
  let v =
    Math.sin(tSec * baseFreqHz * Math.PI * 2) * baseAmp +
    Math.sin(tSec * baseFreqHz * 1.63 * Math.PI * 2 + 0.9) * (baseAmp * 0.35);
  for (const ti of impulseTimes) {
    const dt = tSec - ti;
    if (dt >= 0 && dt < 5.0) {
      v += Math.exp(-decay * dt) * Math.sin(dt * 7.8) * impulseAmp;
    }
  }
  return v;
}

/** Audio-reactive damped 1.5px micro-jolt triggered on SFX timestamps */
export function audioMicroJolt(
  tSec: number,
  impactTimes: readonly number[],
  ampPx = 1.6
): Vec2 {
  let dx = 0;
  let dy = 0;
  for (const ti of impactTimes) {
    const dt = tSec - ti;
    if (dt >= 0 && dt < 0.75) {
      const env = Math.exp(-6.5 * dt);
      dx += Math.sin(dt * 42.0) * ampPx * env;
      dy += Math.cos(dt * 34.0) * (ampPx * 0.85) * env;
    }
  }
  return { x: dx, y: dy };
}

/**
 * Hold-clamped C1-continuous Cubic Hermite spline.
 * Zero overshoot during holds or direction reversals (Fritsch-Carlson monotonicity clamp).
 */
export function sampleHermiteScalar(
  times: readonly number[],
  values: readonly number[],
  tQuery: number
): number {
  const n = times.length;
  if (n === 0) return 0;
  if (n === 1 || tQuery <= times[0]) return values[0];
  if (tQuery >= times[n - 1]) return values[n - 1];

  let i = 0;
  while (i < n - 2 && tQuery > times[i + 1]) i++;

  const t0 = times[i];
  const t1 = times[i + 1];
  const dt = Math.max(1e-6, t1 - t0);
  const u = clamp((tQuery - t0) / dt, 0, 1);

  const p0 = values[i];
  const p1 = values[i + 1];
  const HOLD_EPS = 0.5;

  const tangent = (idx: number): number => {
    if (idx <= 0 || idx >= n - 1) return 0;
    const prevDiff = values[idx] - values[idx - 1];
    const nextDiff = values[idx + 1] - values[idx];
    if (Math.abs(prevDiff) < HOLD_EPS || Math.abs(nextDiff) < HOLD_EPS) return 0;
    if (prevDiff * nextDiff <= 0) return 0;
    const span = Math.max(1e-6, times[idx + 1] - times[idx - 1]);
    const rawSlope = (values[idx + 1] - values[idx - 1]) / span;
    const secPrev = prevDiff / Math.max(1e-6, times[idx] - times[idx - 1]);
    const secNext = nextDiff / Math.max(1e-6, times[idx + 1] - times[idx]);
    const maxSlope = 2.4 * Math.min(Math.abs(secPrev), Math.abs(secNext));
    return clamp(rawSlope, -maxSlope, maxSlope);
  };

  const m0 = tangent(i) * dt;
  const m1 = tangent(i + 1) * dt;
  const u2 = u * u;
  const u3 = u2 * u;

  return (
    (2 * u3 - 3 * u2 + 1) * p0 +
    (u3 - 2 * u2 + u) * m0 +
    (-2 * u3 + 3 * u2) * p1 +
    (u3 - u2) * m1
  );
}

/**
 * Joint overlapping-action lags (v7 spec):
 * - hip: 0.00s
 * - planted feet (fFoot / bFoot): 0.00s (ZERO foot sliding!)
 * - shoulder: 0.065s, headTilt: 0.08s
 * - hands: 0.12s (0.00s when locked to a prop grabPoint so 0px contact holds tight!)
 */
export function sampleRigTrack(
  keyframes: readonly RigKeyframe[],
  tNorm: number,
  sceneDurationSec: number,
  tSec: number,
  opts?: { breathScale?: number; isAnomaly?: boolean; phase?: number }
): SampledRigState {
  const times = keyframes.map((k) => k.t);
  const dur = Math.max(1, sceneDurationSec);

  const sampleVec = (getter: (k: RigKeyframe) => Vec2, lagSec: number): Vec2 => {
    const tq = clamp(tNorm - lagSec / dur, 0, 1);
    return {
      x: sampleHermiteScalar(times, keyframes.map((k) => getter(k).x), tq),
      y: sampleHermiteScalar(times, keyframes.map((k) => getter(k).y), tq),
    };
  };

  // Determine nearest segment for facing & lockedProp awareness
  let seg = 0;
  while (seg < times.length - 2 && tNorm > times[seg + 1]) seg++;
  const activeLock = Boolean(keyframes[seg]?.lockedProp || keyframes[seg + 1]?.lockedProp);

  const hip = sampleVec((k) => k.hip, 0.0);
  const shoulder = sampleVec((k) => k.shoulder, 0.065);
  const fFoot = sampleVec((k) => k.fFoot, 0.0); // 0.00s planted-foot lock!
  const bFoot = sampleVec((k) => k.bFoot, 0.0); // 0.00s planted-foot lock!
  const fHand = sampleVec((k) => k.fHand, activeLock ? 0.0 : 0.12);
  const bHand = sampleVec((k) => k.bHand, 0.13);
  const headTiltDeg = sampleHermiteScalar(
    times,
    keyframes.map((k) => k.headTiltDeg),
    clamp(tNorm - 0.08 / dur, 0, 1)
  );
  const facing = keyframes[seg]?.facing ?? 1;

  // Continuous subtle idle breathing / drift
  const bScale = opts?.breathScale ?? 1.0;
  const p = tSec + (opts?.phase ?? 0);
  if (opts?.isAnomaly) {
    const dx = Math.sin(p * 0.62) * 1.9 * bScale;
    const dy = Math.cos(p * 0.44) * 1.3 * bScale;
    shoulder.x += dx;
    shoulder.y += dy;
    fHand.x += dx * 0.9;
    bHand.x += dx * 0.7;
  } else {
    const breath = Math.sin(p * 2.05) * 1.7 * bScale;
    const sway = Math.sin(p * 0.68) * 1.1 * bScale;
    shoulder.y -= breath;
    shoulder.x += sway;
    hip.x += sway * 0.35;
    if (!activeLock) {
      fHand.y -= breath * 0.35;
    }
    bHand.y -= breath * 0.3;
  }

  return { hip, shoulder, headTiltDeg, facing, fFoot, bFoot, fHand, bHand };
}

/** Biomechanical standing pose helper (feet strictly on floorY, knees/hips aligned to HOUSE_BIBLE lengths) */
export function makeStandingKeyframe(o: {
  t: number;
  cx: number;
  floorY: number;
  facing?: 1 | -1;
  scale?: number;
  leanX?: number;
  headTiltDeg?: number;
  crouchY?: number;
  stride?: number;
  fHand?: Vec2;
  bHand?: Vec2;
  lockedProp?: string;
}): RigKeyframe {
  const s = o.scale ?? 1;
  const f = o.facing ?? 1;
  const lean = (o.leanX ?? 0) * f * s;
  const crouch = (o.crouchY ?? 0) * s;
  const stride = o.stride ?? 0;

  const hip = { x: o.cx + lean * 0.3, y: o.floorY - 166 * s + crouch };
  const shoulder = { x: hip.x + lean, y: hip.y - 106 * s };

  const fFoot = {
    x: o.cx + (18 + stride * 44) * f * s,
    y: o.floorY - Math.max(0, stride * 12) * s,
  };
  const bFoot = {
    x: o.cx + (-18 - stride * 44) * f * s,
    y: o.floorY - Math.max(0, -stride * 12) * s,
  };

  const fHand = o.fHand ?? {
    x: shoulder.x + (22 + stride * 14) * f * s,
    y: shoulder.y + 98 * s,
  };
  const bHand = o.bHand ?? {
    x: shoulder.x + (-18 - stride * 12) * f * s,
    y: shoulder.y + 100 * s,
  };

  return {
    t: o.t,
    hip,
    shoulder,
    headTiltDeg: o.headTiltDeg ?? 0,
    facing: f,
    fFoot,
    bFoot,
    fHand,
    bHand,
    lockedProp: o.lockedProp,
  };
}
