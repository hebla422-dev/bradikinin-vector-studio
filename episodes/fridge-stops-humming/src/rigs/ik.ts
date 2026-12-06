import { Vec2 } from '../HOUSE_BIBLE';

export type { Vec2 };

export interface TwoBoneResult {
  mid: Vec2;
  end: Vec2;
  stretchRatio: number;
}

/**
 * Exact 2-bone analytical Inverse Kinematics solver.
 * Guarantees locked bone lengths (zero rubbery stretching) and clean anatomical bends.
 */
export function solveTwoBoneIK(
  root: Vec2,
  target: Vec2,
  len1: number,
  len2: number,
  bendSign: 1 | -1
): TwoBoneResult {
  const dx = target.x - root.x;
  const dy = target.y - root.y;
  const rawDist = Math.hypot(dx, dy) || 0.001;
  const maxReach = (len1 + len2) * 0.996;
  const minReach = Math.abs(len1 - len2) + 2;
  const dist = Math.max(minReach, Math.min(maxReach, rawDist));

  const ux = dx / rawDist;
  const uy = dy / rawDist;

  const cosA = Math.max(
    -1,
    Math.min(1, (len1 * len1 + dist * dist - len2 * len2) / (2 * len1 * dist))
  );
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA)) * bendSign;

  const midX = root.x + (ux * cosA - uy * sinA) * len1;
  const midY = root.y + (uy * cosA + ux * sinA) * len1;
  const endX = root.x + ux * dist;
  const endY = root.y + uy * dist;

  return {
    mid: { x: midX, y: midY },
    end: { x: endX, y: endY },
    stretchRatio: rawDist / (len1 + len2),
  };
}

/**
 * Computes a guaranteed reachable shoulder->grabPoint hand target so fingers make 0px-gap contact
 * without exceeding 2-bone IK reach.
 */
export function lockHandToGrabPoint(
  shoulder: Vec2,
  grabPoint: Vec2,
  upperArmLen: number,
  forearmLen: number
): Vec2 {
  const dx = grabPoint.x - shoulder.x;
  const dy = grabPoint.y - shoulder.y;
  const d = Math.hypot(dx, dy) || 0.001;
  const maxR = (upperArmLen + forearmLen) * 0.992;
  if (d <= maxR) {
    return { x: grabPoint.x, y: grabPoint.y };
  }
  return {
    x: shoulder.x + (dx / d) * maxR,
    y: shoulder.y + (dy / d) * maxR,
  };
}
