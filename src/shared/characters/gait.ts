/**
 * Distance-driven walk cycle. The phase comes from the distance travelled, so a planted foot
 * moves back exactly as fast as the body moves forward: no sliding, at any speed.
 * Pure data and maths — the sound builder imports this file to place footsteps on the frame.
 */
export type Leg = 'hindNear' | 'frontNear' | 'hindFar' | 'frontFar';
export const LEG_OFFSET: Record<Leg, number> = {hindNear: 0, frontNear: 0.25, hindFar: 0.5, frontFar: 0.75};
export const DUTY = 0.7;

export interface WalkPlan {
  /** Absolute frames. */
  from: number;
  to: number;
  /** Whole number of stride cycles covered between `from` and `to`. */
  strides: number;
}

/** Constant cruise speed with soft start and stop. Returns 0..1 of the path. */
export function walkProgress(plan: WalkPlan, frame: number): number {
  const u = Math.max(0, Math.min(1, (frame - plan.from) / (plan.to - plan.from)));
  const a = 0.12, b = 0.26, cruise = 1 / (1 - a / 2 - b / 2);
  if (u < a) return (cruise * u * u) / (2 * a);
  if (u > 1 - b) return 1 - (cruise * (1 - u) * (1 - u)) / (2 * b);
  return cruise * (u - a / 2);
}

/** 0 when standing still, 1 while walking. */
export function walkAmount(plan: WalkPlan, frame: number): number {
  const inUp = Math.max(0, Math.min(1, (frame - plan.from) / 10));
  const out = Math.max(0, Math.min(1, (plan.to - frame) / 14));
  return Math.min(inUp, out);
}

/** Foot offset relative to its hip, in units of the stride length. */
export function footAt(cycle: number): {x: number; lift: number; planted: boolean} {
  const p = ((cycle % 1) + 1) % 1;
  const reach = DUTY / 2;
  if (p < DUTY) return {x: reach - p, lift: 0, planted: true};
  const u = (p - DUTY) / (1 - DUTY);
  const eased = u * u * (3 - 2 * u);
  return {x: -reach + DUTY * eased, lift: Math.sin(Math.PI * u), planted: false};
}

/** Frames at which any foot touches down: the audio mix uses them for footsteps. */
export function footfalls(plan: WalkPlan, legs: Leg[] = ['hindNear', 'frontNear', 'hindFar', 'frontFar']): {frame: number; leg: Leg}[] {
  const out: {frame: number; leg: Leg}[] = [];
  for (const leg of legs) {
    let previous = Math.floor(walkProgress(plan, plan.from) * plan.strides + LEG_OFFSET[leg]);
    for (let frame = plan.from + 1; frame <= plan.to; frame++) {
      const cycle = Math.floor(walkProgress(plan, frame) * plan.strides + LEG_OFFSET[leg]);
      if (cycle !== previous) out.push({frame, leg});
      previous = cycle;
    }
  }
  return out.sort((a, b) => a.frame - b.frame);
}
