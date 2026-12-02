export interface Vec2 {
  x: number;
  y: number;
}

/**
 * Exact 2-bone analytical Inverse Kinematics solver.
 * Guarantees locked bone lengths (zero rubbery stretching) and clean bend direction.
 * bendSign: +1 or -1 picks knee-forward / elbow-back anatomical bend.
 */
export function solveTwoBoneIK(
  root: Vec2,
  target: Vec2,
  len1: number,
  len2: number,
  bendSign: 1 | -1
): { mid: Vec2; end: Vec2 } {
  const dx = target.x - root.x;
  const dy = target.y - root.y;
  const rawDist = Math.hypot(dx, dy) || 0.001;
  const maxReach = (len1 + len2) * 0.996;
  const minReach = Math.abs(len1 - len2) + 2;
  const dist = Math.max(minReach, Math.min(maxReach, rawDist));

  const ux = dx / rawDist;
  const uy = dy / rawDist;

  // Law of cosines for angle at root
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
  };
}
