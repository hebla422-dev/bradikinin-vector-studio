export interface Point2D {
  x: number;
  y: number;
}

export interface RigPose {
  head: Point2D;
  shoulder: Point2D;
  hip: Point2D;
  fKnee: Point2D;
  fFoot: Point2D;
  bKnee: Point2D;
  bFoot: Point2D;
  fElbow: Point2D;
  fHand: Point2D;
  bElbow: Point2D;
  bHand: Point2D;
}

export type JointName = keyof RigPose;

export interface KeyframePose {
  /** Normalized scene time 0..1 */
  t: number;
  pose: RigPose;
}

/**
 * Deterministic Mulberry32 PRNG. Strictly deterministic PRNG for Remotion renders.
 */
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

/**
 * C1-continuous Cubic Hermite / Catmull-Rom spline with hold-clamped tangents.
 * Preserves fluid velocity through consecutive moving waypoints and eases
 * cleanly to zero velocity ONLY when starting from or settling into an intentional hold.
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

  // Locate segment i where times[i] <= tQuery <= times[i+1]
  let i = 0;
  while (i < n - 2 && tQuery > times[i + 1]) {
    i++;
  }

  const t0 = times[i];
  const t1 = times[i + 1];
  const dt = Math.max(1e-6, t1 - t0);
  const u = clamp((tQuery - t0) / dt, 0, 1);

  const p0 = values[i];
  const p1 = values[i + 1];

  // Hold check helper: clamp tangent to 0 if adjacent segment is a static hold
  const HOLD_EPS = 0.6;
  const computeTangent = (idx: number): number => {
    if (idx <= 0 || idx >= n - 1) return 0;
    const prevDiff = values[idx] - values[idx - 1];
    const nextDiff = values[idx + 1] - values[idx];
    // Static hold before or after -> zero tangent so holds never overshoot
    if (Math.abs(prevDiff) < HOLD_EPS || Math.abs(nextDiff) < HOLD_EPS) {
      return 0;
    }
    // Direction reversal -> dampen overshoot via Fritsch-Carlson monotonicity clamp
    if (prevDiff * nextDiff <= 0) {
      return 0;
    }
    const span = Math.max(1e-6, times[idx + 1] - times[idx - 1]);
    const rawSlope = (values[idx + 1] - values[idx - 1]) / span;
    const secPrev = prevDiff / Math.max(1e-6, times[idx] - times[idx - 1]);
    const secNext = nextDiff / Math.max(1e-6, times[idx + 1] - times[idx]);
    const maxSlope = 2.5 * Math.min(Math.abs(secPrev), Math.abs(secNext));
    return clamp(rawSlope, -maxSlope, maxSlope);
  };

  const m0 = computeTangent(i) * dt;
  const m1 = computeTangent(i + 1) * dt;

  const u2 = u * u;
  const u3 = u2 * u;
  const h00 = 2 * u3 - 3 * u2 + 1;
  const h10 = u3 - 2 * u2 + u;
  const h01 = -2 * u3 + 3 * u2;
  const h11 = u3 - u2;

  return h00 * p0 + h10 * m0 + h01 * p1 + h11 * m1;
}

/**
 * Mandatory overlapping action (follow-through) lag in seconds per joint group:
 * Hips/torso lead (0.00s), legs slight lag (0.04s), shoulders/head follow (0.07s),
 * elbows (0.11s) and hands (0.15s) trail organically.
 */
const JOINT_LAG_SEC: Record<JointName, number> = {
  hip: 0.0,
  fKnee: 0.04,
  bKnee: 0.04,
  fFoot: 0.035,
  bFoot: 0.035,
  shoulder: 0.065,
  head: 0.085,
  fElbow: 0.115,
  bElbow: 0.115,
  fHand: 0.15,
  bHand: 0.15,
};

const ALL_JOINTS: readonly JointName[] = [
  'head',
  'shoulder',
  'hip',
  'fKnee',
  'fFoot',
  'bKnee',
  'bFoot',
  'fElbow',
  'fHand',
  'bElbow',
  'bHand',
];

export interface IdleOptions {
  /** Scene time in seconds */
  tSec: number;
  /** Scale of breathing/micro-sway (0 = frozen breath-hold, 1 = normal) */
  breathScale?: number;
  /** True for eerie floating anomaly micro-drift */
  isAnomaly?: boolean;
  /** Phase offset so multiple figures do not oscillate identically */
  phaseOffset?: number;
}

/**
 * Samples a dense KeyframePose[] using C1-continuous Cubic Hermite splines,
 * applying mandatory overlapping-action joint time lags and continuous subtle idle motion.
 */
export function sampleRigPose(
  keyframes: readonly KeyframePose[],
  tNorm: number,
  sceneDurationSec: number,
  idle: IdleOptions
): RigPose {
  const times = keyframes.map((k) => k.t);
  const sampled = {} as RigPose;

  for (const j of ALL_JOINTS) {
    const lagNorm = JOINT_LAG_SEC[j] / Math.max(1, sceneDurationSec);
    const tJoint = clamp(tNorm - lagNorm, 0, 1);
    const xs = keyframes.map((k) => k.pose[j].x);
    const ys = keyframes.map((k) => k.pose[j].y);
    sampled[j] = {
      x: sampleHermiteScalar(times, xs, tJoint),
      y: sampleHermiteScalar(times, ys, tJoint),
    };
  }

  const { tSec, breathScale = 1, isAnomaly = false, phaseOffset = 0 } = idle;
  const p = tSec + phaseOffset;

  if (isAnomaly) {
    // Eerie unhurried sub-harmonic drift without human chest rhythm
    const driftX = Math.sin(p * 0.65) * 2.1 * breathScale;
    const driftY = Math.cos(p * 0.43) * 1.4 * breathScale;
    sampled.head.x += driftX * 1.3;
    sampled.head.y += driftY * 1.1;
    sampled.shoulder.x += driftX * 0.9;
    sampled.shoulder.y += driftY * 0.8;
    sampled.fElbow.x += driftX * 0.7;
    sampled.fHand.x += driftX * 1.0;
    sampled.bElbow.x += driftX * 0.6;
    sampled.bHand.x += driftX * 0.85;
  } else {
    // Continuous subtle human breathing (sin(t * 2.1) * 1.8px) + micro weight sway
    const breath = Math.sin(p * 2.1) * 1.8 * breathScale;
    const swayX = Math.sin(p * 0.72) * 1.3 * breathScale;
    const headBob = Math.sin(p * 2.1 - 0.45) * 1.0 * breathScale;
    sampled.shoulder.y -= breath;
    sampled.shoulder.x += swayX;
    sampled.head.y -= breath + headBob * 0.5;
    sampled.head.x += swayX * 1.15;
    sampled.hip.x += swayX * 0.45;
    sampled.fElbow.y -= breath * 0.65;
    sampled.fElbow.x += swayX * 0.85;
    sampled.fHand.y -= breath * 0.35;
    sampled.bElbow.y -= breath * 0.6;
    sampled.bHand.y -= breath * 0.3;
  }

  return sampled;
}

/**
 * Biomechanical pose builders (unit scale ~340px tall at scale=1, feet planted on floorY).
 */
export interface PoseOpts {
  cx: number;
  floorY: number;
  facing?: 1 | -1;
  scale?: number;
  leanX?: number;
  headTiltX?: number;
  headDropY?: number;
  crouchY?: number;
  stride?: number; // -1..1 walk cycle leg swing
  fArmAngle?: number; // radians from straight down (+ forward)
  fForearmBend?: number; // radians forward bend at elbow
  bArmAngle?: number;
  bForearmBend?: number;
}

export function buildStandingPose(o: PoseOpts): RigPose {
  const s = o.scale ?? 1;
  const f = o.facing ?? 1;
  const lean = (o.leanX ?? 0) * f * s;
  const crouch = (o.crouchY ?? 0) * s;
  const stride = o.stride ?? 0;

  const hipX = o.cx + lean * 0.3;
  const hipY = o.floorY - 168 * s + crouch;

  const shoulderX = hipX + lean;
  const shoulderY = hipY - 108 * s;

  const headX = shoulderX + (o.headTiltX ?? 6) * f * s;
  const headY = shoulderY - 46 * s + (o.headDropY ?? 0) * s;

  // Legs with biomechanical knee bend and grounded feet
  const fFootX = o.cx + (18 + stride * 48) * f * s;
  const fFootY = o.floorY - Math.max(0, stride * 12) * s;
  const fKneeX = (hipX + fFootX) * 0.5 + (14 + Math.max(0, stride) * 14) * f * s;
  const fKneeY = hipY + 84 * s - Math.max(0, stride * 10) * s;

  const bFootX = o.cx + (-18 - stride * 48) * f * s;
  const bFootY = o.floorY - Math.max(0, -stride * 12) * s;
  const bKneeX = (hipX + bFootX) * 0.5 + (10 + Math.max(0, -stride) * 12) * f * s;
  const bKneeY = hipY + 84 * s - Math.max(0, -stride * 10) * s;

  // Arms
  const uLen = 58 * s;
  const lLen = 54 * s;
  const fA = o.fArmAngle ?? 0.14;
  const fBend = o.fForearmBend ?? 0.25;
  const fElbowX = shoulderX + Math.sin(fA) * uLen * f;
  const fElbowY = shoulderY + Math.cos(fA) * uLen;
  const fHandX = fElbowX + Math.sin(fA + fBend) * lLen * f;
  const fHandY = fElbowY + Math.cos(fA + fBend) * lLen;

  const bA = o.bArmAngle ?? -0.14;
  const bBend = o.bForearmBend ?? 0.18;
  const bElbowX = shoulderX + Math.sin(bA) * uLen * f;
  const bElbowY = shoulderY + Math.cos(bA) * uLen;
  const bHandX = bElbowX + Math.sin(bA + bBend) * lLen * f;
  const bHandY = bElbowY + Math.cos(bA + bBend) * lLen;

  return {
    head: { x: headX, y: headY },
    shoulder: { x: shoulderX, y: shoulderY },
    hip: { x: hipX, y: hipY },
    fKnee: { x: fKneeX, y: fKneeY },
    fFoot: { x: fFootX, y: fFootY },
    bKnee: { x: bKneeX, y: bKneeY },
    bFoot: { x: bFootX, y: bFootY },
    fElbow: { x: fElbowX, y: fElbowY },
    fHand: { x: fHandX, y: fHandY },
    bElbow: { x: bElbowX, y: bElbowY },
    bHand: { x: bHandX, y: bHandY },
  };
}

export interface SeatedOpts {
  seatX: number;
  seatY: number;
  floorY: number;
  facing?: 1 | -1;
  scale?: number;
  leanX?: number;
  headTiltX?: number;
  headDropY?: number;
  handsOnKnees?: boolean;
  fHandTarget?: Point2D;
  bHandTarget?: Point2D;
}

export function buildSeatedPose(o: SeatedOpts): RigPose {
  const s = o.scale ?? 1;
  const f = o.facing ?? 1;
  const lean = (o.leanX ?? 10) * f * s;

  const hipX = o.seatX;
  const hipY = o.seatY - 12 * s;
  const shoulderX = hipX + lean;
  const shoulderY = hipY - 104 * s;
  const headX = shoulderX + (o.headTiltX ?? 10) * f * s;
  const headY = shoulderY - 45 * s + (o.headDropY ?? 0) * s;

  const fKneeX = hipX + 74 * f * s;
  const fKneeY = hipY + 8 * s;
  const fFootX = fKneeX + 10 * f * s;
  const fFootY = o.floorY;

  const bKneeX = hipX + 58 * f * s;
  const bKneeY = hipY + 4 * s;
  const bFootX = bKneeX + 6 * f * s;
  const bFootY = o.floorY;

  const fHand = o.fHandTarget
    ? o.fHandTarget
    : o.handsOnKnees
      ? { x: fKneeX - 6 * f * s, y: fKneeY - 6 * s }
      : { x: hipX + 34 * f * s, y: hipY + 6 * s };

  const bHand = o.bHandTarget
    ? o.bHandTarget
    : o.handsOnKnees
      ? { x: bKneeX - 4 * f * s, y: bKneeY - 6 * s }
      : { x: hipX + 22 * f * s, y: hipY + 4 * s };

  const fElbow = {
    x: (shoulderX + fHand.x) * 0.5 - 12 * f * s,
    y: (shoulderY + fHand.y) * 0.5 + 14 * s,
  };
  const bElbow = {
    x: (shoulderX + bHand.x) * 0.5 - 10 * f * s,
    y: (shoulderY + bHand.y) * 0.5 + 12 * s,
  };

  return {
    head: { x: headX, y: headY },
    shoulder: { x: shoulderX, y: shoulderY },
    hip: { x: hipX, y: hipY },
    fKnee: { x: fKneeX, y: fKneeY },
    fFoot: { x: fFootX, y: fFootY },
    bKnee: { x: bKneeX, y: bKneeY },
    bFoot: { x: bFootX, y: bFootY },
    fElbow,
    fHand,
    bElbow,
    bHand,
  };
}
