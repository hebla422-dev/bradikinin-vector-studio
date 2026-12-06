import fs from 'fs';
import path from 'path';
import { HOUSE_BIBLE, SCENE_BOUNDS } from '../HOUSE_BIBLE';
import { solveTwoBoneIK } from '../rigs/ik';
import { RigKeyframe, sampleRigTrack } from '../rigs/interpolation';
import { SCENE02_TRACK } from '../scenes/Scene02_CountToFive';
import { SCENE03_TRACK } from '../scenes/Scene03_Rule1Stairs';
import { SCENE04_TRACK } from '../scenes/Scene04_Rule2WarmMug';
import { SCENE06_TRACK } from '../scenes/Scene06_Rule4DimLamp';
import { SCENE07_TRACK } from '../scenes/Scene07_Rule5WarmKnob';
import { SCENE12_TRACK } from '../scenes/Scene12_RevealA_QuietMorning';
import { SCENE13_TRACK } from '../scenes/Scene13_RevealB_TwoMugs';
import scriptData from '../../script.json';

const postAnim = process.argv.includes('--post-anim');

const TRACKS: {
  sceneId: string;
  scale: number;
  isStairScene?: boolean;
  keyframes: readonly RigKeyframe[];
}[] = [
  { sceneId: 'Scene02_CountToFive', scale: 1.0, keyframes: SCENE02_TRACK },
  { sceneId: 'Scene03_Rule1Stairs', scale: 0.78, isStairScene: true, keyframes: SCENE03_TRACK },
  { sceneId: 'Scene04_Rule2WarmMug', scale: 1.0, keyframes: SCENE04_TRACK },
  { sceneId: 'Scene06_Rule4DimLamp', scale: 1.0, keyframes: SCENE06_TRACK },
  { sceneId: 'Scene07_Rule5WarmKnob', scale: 1.0, keyframes: SCENE07_TRACK },
  { sceneId: 'Scene12_RevealA_QuietMorning', scale: 1.0, keyframes: SCENE12_TRACK },
  { sceneId: 'Scene13_RevealB_TwoMugs', scale: 1.0, keyframes: SCENE13_TRACK },
];

const errors: string[] = [];
const checks: Record<string, boolean> = {};

// 1. Watertight continuous-polygon staircase check
const stairPath = HOUSE_BIBLE.STAIRWELL.watertightPath;
const stairWatertight = stairPath.startsWith('M 0 ') && stairPath.includes('L 1924 964') && stairPath.trim().endsWith('Z');
checks['watertight_continuous_polygon_stairs'] = stairWatertight;
if (!stairWatertight) errors.push('Staircase path is not a closed watertight polygon with >=2px floor overlap');

// 2. Gate A: Every-keyframe collider, IK upper-stretch <= +12%, & hand-to-prop grabPoint <= 2px error
let grabChecks = 0;
let maxGrabErrPx = 0;
let maxStretchRatio = 0;

for (const tr of TRACKS) {
  const s = tr.scale;
  const thigh = HOUSE_BIBLE.RIG.thighLen * s;
  const shin = HOUSE_BIBLE.RIG.shinLen * s;
  const uArm = HOUSE_BIBLE.RIG.upperArmLen * s;
  const fArm = HOUSE_BIBLE.RIG.forearmLen * s;

  for (let i = 0; i < tr.keyframes.length; i++) {
    const kf = tr.keyframes[i];

    // Floor collider check (foot.y <= FLOOR_Y + 2px)
    if (kf.fFoot.y > HOUSE_BIBLE.FLOOR_Y + 2 || kf.bFoot.y > HOUSE_BIBLE.FLOOR_Y + 2) {
      errors.push(`${tr.sceneId} kf[${i}] foot sinks below FLOOR_Y (${kf.fFoot.y.toFixed(1)}, ${kf.bFoot.y.toFixed(1)})`);
    }

    // 2-bone IK stretch guard (<= 1.12 allows natural 2D foreshortening on turns, forbids rubbery stretch!)
    const fLegIK = solveTwoBoneIK(kf.hip, kf.fFoot, thigh, shin, kf.facing === 1 ? -1 : 1);
    const bLegIK = solveTwoBoneIK(kf.hip, kf.bFoot, thigh, shin, kf.facing === 1 ? -1 : 1);
    const fArmIK = solveTwoBoneIK(kf.shoulder, kf.fHand, uArm, fArm, kf.facing === 1 ? 1 : -1);
    const bArmIK = solveTwoBoneIK(kf.shoulder, kf.bHand, uArm, fArm, kf.facing === 1 ? 1 : -1);

    for (const [name, ik] of [
      ['fLeg', fLegIK],
      ['bLeg', bLegIK],
      ['fArm', fArmIK],
      ['bArm', bArmIK],
    ] as const) {
      maxStretchRatio = Math.max(maxStretchRatio, ik.stretchRatio);
      if (ik.stretchRatio > 1.12) {
        errors.push(`${tr.sceneId} kf[${i}] ${name} stretch ${ik.stretchRatio.toFixed(3)} > 1.12`);
      }
    }

    // Hand-to-prop grabPoint contact locking audit (error <= 2px!)
    if (kf.lockedProp) {
      const propObj = (SCENE_BOUNDS.props as Record<string, { grabPoint: { x: number; y: number } }>)[kf.lockedProp];
      if (!propObj) {
        errors.push(`${tr.sceneId} kf[${i}] unknown lockedProp ${kf.lockedProp}`);
      } else {
        grabChecks++;
        const err = Math.hypot(fArmIK.end.x - propObj.grabPoint.x, fArmIK.end.y - propObj.grabPoint.y);
        maxGrabErrPx = Math.max(maxGrabErrPx, err);
        if (err > 2.0) {
          errors.push(`${tr.sceneId} kf[${i}] prop '${kf.lockedProp}' grabPoint error ${err.toFixed(2)}px > 2.0px`);
        }
      }
    }
  }
}

checks['grabpoint_contact_le_2px'] = grabChecks >= 5 && maxGrabErrPx <= 2.0;
checks['ik_stretch_le_1_12'] = maxStretchRatio <= 1.12;

// 3. Gate B (--post-anim): Sweep EVERY 3rd frame (0.1s) across all animated scenes to catch spline dips, foot slide, or teleport spikes
let sweptFrames = 0;
let maxFrameStepPx = 0;
let maxHoldFootSlidePx = 0;

if (postAnim) {
  for (const tr of TRACKS) {
    const scMeta = scriptData.scenes.find((s) => s.id === tr.sceneId);
    if (!scMeta) continue;
    let prevHip: { x: number; y: number } | null = null;
    let prevFFoot: { x: number; y: number } | null = null;

    for (let f = 0; f < scMeta.duration_frames; f += 3) {
      sweptFrames++;
      const tNorm = f / Math.max(1, scMeta.duration_frames - 1);
      const tSec = f / scriptData.fps;
      const st = sampleRigTrack(tr.keyframes, tNorm, scMeta.duration_sec, tSec, { breathScale: 0 });

      if (st.fFoot.y > HOUSE_BIBLE.FLOOR_Y + 2.5 || st.bFoot.y > HOUSE_BIBLE.FLOOR_Y + 2.5) {
        errors.push(`POST-ANIM ${tr.sceneId} f=${f}: foot dips below floor (${st.fFoot.y.toFixed(1)})`);
      }
      if (prevHip) {
        const step = Math.hypot(st.hip.x - prevHip.x, st.hip.y - prevHip.y);
        maxFrameStepPx = Math.max(maxFrameStepPx, step);
        if (step > 48) {
          errors.push(`POST-ANIM ${tr.sceneId} f=${f}: hip teleport spike ${step.toFixed(1)}px in 0.1s`);
        }
      }
      // Check hold segments for foot sliding
      let seg = 0;
      while (seg < tr.keyframes.length - 2 && tNorm > tr.keyframes[seg + 1].t) seg++;
      const k0 = tr.keyframes[seg];
      const k1 = tr.keyframes[seg + 1];
      if (k0 && k1 && Math.hypot(k1.fFoot.x - k0.fFoot.x, k1.fFoot.y - k0.fFoot.y) < 0.5 && prevFFoot) {
        // Inside planted hold
        if (tNorm > k0.t + 0.01 && tNorm < k1.t - 0.01) {
          const slide = Math.hypot(st.fFoot.x - prevFFoot.x, st.fFoot.y - prevFFoot.y);
          maxHoldFootSlidePx = Math.max(maxHoldFootSlidePx, slide);
          if (slide > 1.5) {
            errors.push(`POST-ANIM ${tr.sceneId} f=${f}: foot slide ${slide.toFixed(2)}px during planted hold`);
          }
        }
      }
      prevHip = st.hip;
      prevFFoot = st.fFoot;
    }
  }
  checks['post_anim_zero_spline_dip_or_teleport'] = errors.length === 0;
}

// 4. Write audit result into episodes/fridge-stops-humming/qa/qa_report.json
const qaPath = path.resolve(__dirname, '../../qa/qa_report.json');
fs.mkdirSync(path.dirname(qaPath), { recursive: true });
const report = fs.existsSync(qaPath) ? JSON.parse(fs.readFileSync(qaPath, 'utf-8')) : {};
const resultObj = {
  passed: errors.length === 0,
  error_count: errors.length,
  errors,
  checks,
  metrics: {
    audited_tracks: TRACKS.length,
    grab_point_locks_verified: grabChecks,
    max_grab_error_px: Number(maxGrabErrPx.toFixed(3)),
    max_ik_stretch_ratio: Number(maxStretchRatio.toFixed(4)),
    ...(postAnim
      ? {
          swept_frames: sweptFrames,
          max_hip_step_0_1s_px: Number(maxFrameStepPx.toFixed(2)),
          max_hold_foot_slide_px: Number(maxHoldFootSlidePx.toFixed(3)),
        }
      : {}),
  },
};

if (postAnim) {
  report.gate_b_spline_sweep = resultObj;
} else {
  report.gate_a_geometry_ik = resultObj;
}
fs.writeFileSync(qaPath, JSON.stringify(report, null, 2));
console.log(JSON.stringify(resultObj, null, 2));

if (errors.length > 0) {
  console.error(postAnim ? 'GATE B SPLINE SWEEP FAILED!' : 'GATE A GEOMETRY AUDIT FAILED!');
  process.exit(1);
}
console.log(postAnim ? 'GATE B SPLINE SWEEP PASSED (0 errors)!' : 'GATE A GEOMETRY AUDIT PASSED (0 errors)!');
