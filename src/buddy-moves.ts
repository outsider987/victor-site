// How he gets around: the poses of a walk and of a leap.
import { clamp, mix, smooth, STAND, type Pose } from './buddy-rig';

const TAU = Math.PI * 2;
/** How far one cycle, two steps, takes him. */
export const STRIDE = 86;
const DOWN = 0.6; // the share of a cycle a foot stays on the ground
const REACH = (STRIDE * DOWN) / 2;

/** One foot, seen going right: how far ahead, how high, its tilt. While it is down it moves back exactly as fast as
 *  he goes forward, so it does not slide. Heel first, toe last. */
function foot(k: number) {
  const u = k - Math.floor(k);
  if (u < DOWN) {
    const heel = -20 * clamp(1 - u / 0.1), toe = 32 * smooth((u - 0.42) / 0.18);
    return [REACH - STRIDE * u, -Math.sin(((toe - heel * 0.4) * Math.PI) / 180) * 13, heel + toe];
  }
  const v = (u - DOWN) / (1 - DOWN);
  return [mix(-REACH, REACH, smooth(v)), -mix(6.9, 1.8, v) - Math.sin(v * Math.PI) * 7, mix(32, -20, smooth(v))];
}
/** cycles: distance over STRIDE, never the clock. heading: -1 or 1. */
export function walking(cycles: number, heading: number): Pose {
  const [a, b] = [foot(cycles), foot(cycles + 0.5)];
  const hy = -59 + Math.cos((cycles - 0.06) * 2 * TAU) * 2.2; // lowest just after a heel comes down, highest as the legs pass
  const arm = (lead: number) => {
    const swing = lead * 0.5; // against the leg on its side
    return [Math.sin(swing) * 53, hy - 50 + Math.cos(swing) * (53 - Math.max(0, swing) * 9)];
  };
  const lead = Math.cos(cycles * TAU);
  const [l, r] = [arm(-lead), arm(lead)];
  return {
    ...STAND, hy, turn: heading, lean: heading * 3, tilt: Math.sin(cycles * 2 * TAU) * 1.4,
    ax: a[0] * heading, ay: a[1], at: a[2] * heading, bx: b[0] * heading, by: b[1], bt: b[2] * heading,
    toeA: heading, toeB: heading, kneeA: heading, kneeB: heading,
    lx: l[0] * heading, ly: l[1], rx: r[0] * heading, ry: r[1],
  };
}

/** k: 0 to 1. A leap that starts in the air has no crouch. */
export function hopping(k: number, heading: number, midair: boolean): Pose {
  const crouch = (midair ? 0 : smooth(k / 0.1) * (1 - smooth((k - 0.13) / 0.1))) + smooth((k - 0.86) / 0.06) * (1 - smooth((k - 0.93) / 0.07));
  const air = (midair ? 1 : smooth((k - 0.11) / 0.14)) * (1 - smooth((k - 0.74) / 0.16));
  return {
    ...STAND, hy: -62 + crouch * 17, look: heading * 0.7, lean: heading * 9 * air, open: air,
    lx: mix(-34, -50, air), ly: mix(-68, -160, air), rx: mix(34, 50, air), ry: mix(-68, -160, air),
    ax: mix(-14, -17, air), ay: -17 * air, bx: mix(14, 13, air), by: -9 * air, at: -20 * air, bt: 16 * air,
  };
}
