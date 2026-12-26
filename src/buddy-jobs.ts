// What he does at each work, as a function of the seconds since he got there. Units as in buddy-rig.
import { art } from './buddy-art';
import { STRIDE, walking } from './buddy-moves';
import { blend, clamp, mix, smooth, type Pose } from './buddy-rig';

type Put = (prop: string, x: number, y: number, turn?: number, size?: number) => void;
type Draw = (prop: string, d: string) => void;
export type Job = { back?: string; front?: string; head?: string; act: (t: number, p: Pose, put: Put, draw: Draw) => void };

/** Moves through [second, ...values] and starts over at the last one. */
function keys(t: number, frames: number[][]) {
  const at = t % frames[frames.length - 1][0];
  const i = frames.findIndex((f) => f[0] > at);
  const [a, b] = [frames[i - 1], frames[i]];
  return a.slice(1).map((v, k) => mix(v, b[k + 1], smooth((at - a[0]) / (b[0] - a[0]))));
}
const prop = (id: string, inner: string) => `<g data-p="${id}">${inner}</g>`;
const INK = '#15181a';
const die = (id: string) => prop(id, `<path d="M-9 -5L-1 -10L10 -7V5L2 10L-9 6Z"/><path d="M-9 -5L2 -1.5L10 -7M2 -1.5V10" fill="none"/><g fill="${INK}" stroke="none"><circle cx="-3.5" cy="2" r="1.6"/><circle cx="6" cy="1.5" r="1.4"/><circle cx="1" cy="-6" r="1.4"/></g>`);
const SHEETS = 9;

export const jobs: Record<string, Job> = {
  // The referee: a hand up, then "stop".
  cypherlab: {
    front: prop('ball', `<circle r="15"/><path fill="${INK}" d="M0 -5.5L5.4 -1.6L3.3 4.8H-3.3L-5.4 -1.6Z"/><path fill="none" d="M0 -5.5V-14M5.4 -1.6L13.4 -5M3.3 4.8L8.6 12M-3.3 4.8L-8.6 12M-5.4 -1.6L-13.4 -5"/>`),
    act(t, p, put) {
      [p.rx, p.ry, p.look, p.tilt, p.hy] = keys(t, [[0, 34, -76, 0.2, 0, -62], [0.5, 50, -168, 0.5, -3, -63], [1.3, 50, -168, 0.5, -3, -63], [1.75, 80, -112, 0.9, 3, -60], [3, 80, -112, 0.9, 3, -60], [3.5, 34, -76, 0.2, 0, -62], [4.4, 34, -76, 0.2, 0, -62]]);
      p.palm = p.ry < -84 ? 1 : 0;
      [p.lx, p.ly] = [-37, -72];
      put('ball', -31, -84 + Math.sin(t * 2.4) * 0.6, t * 6);
    },
  },
  // Carries a pile of papers to and fro; it never stops swaying, and one gets away.
  mediconcen: {
    back: prop('loose', '<path d="M-14 -7Q0 -2 15 -8L13 8Q0 13 -15 7Z"/>'),
    front: Array.from({ length: SHEETS }, (_, i) => prop(`sheet${i}`, '<path d="M-17 -6Q0 -9 17 -6L16 6Q0 3 -16 6Z"/>')).join(''),
    act(t, p, put) {
      const FAR = 58, SPEED = 1.15;
      const swing = (at: number) => (SPEED * at * at) / (at + 0.6); // he gets going slowly
      const a = swing(t), turns = Math.floor(a / Math.PI + 0.5), heading = turns % 2 ? -1 : 1;
      const cycles = (FAR * (2 * turns + heading * Math.sin(a))) / STRIDE;
      const going = smooth(Math.abs(Math.cos(a)) * 2.4) * smooth(t * 2);
      const face = clamp(Math.cos(a) * 4, -1, 1) * smooth(t * 5);
      Object.assign(p, blend({ ...p, hy: -61, ax: -9, bx: 9, toeA: heading, toeB: heading, kneeA: heading, kneeB: heading }, walking(cycles, heading), going));
      const sway = Math.sin(t * 2.6) * 0.8 - Math.sin(a) * heading * 0.4;
      Object.assign(p, { x: FAR * Math.sin(a), turn: face, look: face * 0.8, lean: face * (-5 + sway * 2), tilt: face * (-4 + sway * 2) });
      const bob = p.hy + 61;
      [p.lx, p.ly, p.rx, p.ry] = [face * 29 - (1 - Math.abs(face)) * 14, -73 + bob, face * 52 + (1 - Math.abs(face)) * 14, -75 + bob];
      const pile = (i: number) => Math.sin(t * 2.6 - i * 0.28) * i * 1.4 - Math.abs(Math.cos(a)) * i * 0.7;
      for (let i = 0; i < SHEETS; i++) put(`sheet${i}`, face * (41 + pile(i)), -84 + bob - i * 10.4, face * pile(i) * 0.7 + (i % 2 ? 2 : -2));
      const fall = (t % 3.4) / 3.4, start = t - (t % 3.4), then = Math.cos(swing(start)) < 0 ? -1 : 1;
      const from = FAR * Math.sin(swing(start)) + then * 58; // it falls where it was dropped, not along with him
      put('loose', from - p.x + Math.sin(fall * 11) * 12, mix(-172, -9, fall), Math.sin(fall * 11) * 24, fall < 0.08 ? fall / 0.08 : fall > 0.9 ? (1 - fall) / 0.1 : 1);
    },
  },
  // Shows the slip, drops it into the box, cheers.
  vote: {
    front: prop('slip', '<path d="M-7 -9L6 -10L7.5 8L-6 9Z"/><path d="M-6.5 -1L7 -2" fill="none"/>') + prop('box', `<path d="M-24 0V-40H24V0Z"/><path d="M-24 -40L-18 -50H18L24 -40Z"/>`) + prop('lid', `<path d="M-10 -45H10" stroke-width="2.8"/>`),
    act(t, p, put) {
      const [rx, ry, look, open, slip] = keys(t, [[0, 36, -74, 0.4, 0, 0], [0.5, 46, -126, 0.5, 0, 0], [1.2, 46, -126, 0.5, 0, 0], [1.8, 66, -72, 0.9, 0, 0], [2.3, 66, -58, 0.9, 0, 1], [2.7, 48, -164, 0.4, 1, 1], [3.7, 48, -168, 0.4, 1, 1], [4.2, 36, -74, 0.4, 0, 1]]);
      Object.assign(p, { rx, ry, look, open });
      const at = t % 4.2, held = at < 2.05;
      if (at > 2.5 && at < 3.8) p.y = -Math.abs(Math.sin((at - 2.5) * 7)) * 5;
      put('box', 66, -p.y); put('lid', 66, -p.y); // the box stays down when he hops
      put('slip', held ? rx + 1 : 66, held ? ry + 13 : mix(-45, -24, slip), held ? 5 : 0, at < 0.12 ? at / 0.12 : at > 2.4 ? 0 : 1);
    },
  },
  // Looks the old phone over and scratches his head. A laptop and a camera wait on the floor.
  '3ccash': {
    front: prop('laptop', '<path d="M-15 -4L-18 -27L11 -29L14 -5Z"/><path d="M-12.5 -7L-15 -24L8.6 -26L11 -8Z" stroke-width="1.1"/><path d="M-15 -4L14 -5L23 0L-7 3Z"/>')
      + prop('camera', `<rect x="-15" y="-20" width="30" height="20" rx="2"/><path d="M-6 -20L-4 -25H5L7 -20"/><circle cy="-9.5" r="7"/><circle cy="-9.5" r="3.6"/>`)
      + prop('phone', `<rect x="-8" y="-28" width="16" height="29" rx="3"/><rect x="-5.6" y="-24" width="11.2" height="18.5" stroke-width="1.1"/><circle cy="-2.4" r="1" fill="${INK}"/>`),
    act(t, p, put) {
      const [turn, lift] = keys(t, [[0, -8, 0], [1.1, -8, 0], [1.5, 16, -8], [2.5, 16, -8], [2.9, -20, 3], [3.8, -20, 3], [4.2, -8, 0]]);
      const rub = Math.sin(t * 15) * smooth(Math.sin(t * 1.5) * 3);
      [p.lx, p.ly] = [-52, -134 + lift];
      [p.rx, p.ry] = [43 + rub * 3, -172 + rub * 2.4];
      p.look = -0.9; p.tilt = -5 + rub * 1.2; p.lean = -2;
      put('phone', p.lx - 1, p.ly - 3, turn); put('laptop', -62, 0); put('camera', 54, 0);
    },
  },
  // Three bows with incense; the lantern swings and the smoke drifts.
  temple: {
    back: prop('lantern', '<path d="M0 0V30" fill="none"/><path d="M-6 30H6V34H-6Z"/><path d="M-5 34C-24 38 -24 62 -5 66H5C24 62 24 38 5 34Z"/><path d="M-18 43Q0 47 18 43M-19 51Q0 55 19 51M-16 59Q0 63 16 59" fill="none"/><path d="M-5 66H5V69H-5ZM-2 69V72M-3 72H3L2 84H-3Z"/>'),
    front: prop('incense', `<path d="M-2 6L-7 -22M0 6L0 -24M2 6L7 -22" stroke-width="2" fill="none"/>`) + '<path data-p="smoke" fill="none" stroke-width="1.4"/>',
    act(t, p, put, draw) {
      const [bow] = keys(t, [[0, 0], [0.5, 0], [1.1, 1], [1.5, 1], [2, 0.1], [2.5, 1], [2.9, 1], [3.4, 0.1], [3.9, 1], [4.3, 1], [5, 0], [6.4, 0]]);
      p.lean = bow * 24; p.tilt = bow * 10; p.look = 0.75; p.hx = -bow * 7;
      [p.toeA, p.toeB, p.kneeA, p.kneeB] = [0.6, 1, 0.4, 0.4];
      [p.ax, p.bx] = [-9, 10];
      const [x, y] = [30 + bow * 16, -98 + bow * 12];
      [p.lx, p.ly, p.rx, p.ry] = [x - 4, y + 2, x + 4, y];
      put('incense', x, y - 4, 14 + bow * 22);
      const wave = (k: number) => Math.sin(t * 2.6 - k * 1.5) * (1 + k * 1.6);
      const [sx, sy] = [x + 8 + bow * 9, y - 28 + bow * 5];
      put('smoke', sx, sy);
      draw('smoke', `M0 0C${wave(1)} -7 ${wave(2)} -13 ${wave(3)} -19S${wave(4)} -31 ${wave(5)} -38`);
      put('lantern', 112, -222, Math.sin(t * 1.7) * 11);
    },
  },
  // On his cloud, one hand over his eyes, the staff spinning in the other.
  xiyou: {
    back: prop('cloud', '<path d="M-36 0C-47 -2 -45 -15 -34 -14C-34 -24 -19 -26 -13 -19C-6 -28 10 -28 15 -19C23 -26 36 -21 34 -13C45 -14 47 -1 36 0C29 6 19 6 13 1C4 7 -7 7 -13 1C-21 6 -30 5 -36 0Z"/><path d="M-30 -3Q-37 -6 -33 -10Q-28 -12 -28 -7M30 -3Q37 -6 33 -10Q28 -12 28 -7" fill="none"/>'),
    front: prop('staff', `<path d="M-50 0H50" stroke-width="7"/><path d="M-49 0H49" stroke="#fff" stroke-width="3.8"/><path d="M-41 -2V2M41 -2V2" stroke-width="2.4"/>`),
    head: prop('band', '<path d="M-39 -176Q-20 -182 -6 -180Q-1 -179 -2 -184Q-5 -188 -8 -184M39 -176Q20 -182 6 -180Q1 -179 2 -184Q5 -188 8 -184" fill="none" stroke="#fff" stroke-width="2.4"/>'),
    act(t, p, put) {
      const lift = Math.sin(t * 1.9) * 4;
      p.y = -17 + lift; p.look = Math.sin(t * 0.8) * 0.9; p.tilt = Math.sin(t * 0.8) * 3;
      [p.lx, p.ly] = [-25 + p.look * 3, -170];
      [p.rx, p.ry] = [70, -100 + Math.sin(t * 3.8) * 2];
      p.hy = -60 + Math.sin(t * 1.9 + 1) * 1.6; p.lean = 2;
      put('cloud', Math.sin(t * 0.95) * 2, 8, 0);
      put('staff', p.rx, p.ry, (t * 300 + Math.sin(t * 1.4) * 60) % 360);
      put('band', 0, 0);
    },
  },
  // Throws the dice; the corgi jumps for them.
  betcorgi: {
    back: prop('corgi', `<path d="${art.corgi[0]}" stroke="none"/><path d="${art.corgi[1]}" fill="${INK}" stroke="none"/>`),
    front: die('dieA') + die('dieB'),
    act(t, p, put) {
      const at = (t % 2.2) / 2.2, air = smooth(at / 0.12) * (1 - smooth((at - 0.62) / 0.1)), up = clampArc((at - 0.12) / 0.52);
      p.hy = mix(-54, -63, air); p.look = 0.55; p.tilt = -4 * up; p.open = up;
      [p.rx, p.ry] = [mix(38, 47, up), mix(-84, -158, smooth(up * 2))];
      [p.lx, p.ly] = [mix(-34, -47, up), mix(-76, -156, smooth(up * 2))];
      const flying = at > 0.12 && at < 0.64;
      put('dieA', flying ? 56 : p.rx + 8, flying ? -98 - up * 108 : p.ry - 10, t * 330);
      put('dieB', flying ? 78 : p.rx + 20, flying ? -92 - clampArc((at - 0.15) / 0.49) * 84 : p.ry - 2, -t * 260);
      const hop = clampArc((at - 0.2) / 0.4);
      put('corgi', -92, -hop * 26, -hop * 10 + Math.sin(t * 9) * 1.2 * (1 - hop));
    },
  },
};
function clampArc(k: number) {
  return k <= 0 || k >= 1 ? 0 : 4 * k * (1 - k);
}

/** At the end of the page he lets one hand go and waves. */
/** His old helmet, for the story of the army. */
export const helmet: Job = {
  head: prop('helmet', `<path d="${art.helmet[0]}" stroke="none"/><path d="${art.helmet[1]}" fill="${INK}" stroke="none"/>`),
  act: (_t, _p, put) => put('helmet', 0, -181),
};

export const bye: Job = {
  front: prop('heart', '<path d="M0 8C-14 -2 -10 -13 -3 -11Q0 -10 0 -6Q0 -10 4 -11C11 -12 13 -2 0 8Z"/>'),
  act(t, p, put) {
    const wave = Math.sin(t * 7.5);
    [p.rx, p.ry, p.palm] = [41 + wave * 10, -169 - Math.abs(wave) * 2, 1];
    p.tilt = wave * 2.5; p.open = 0.8; p.look = -0.4;
    const rise = (t % 2.4) / 2.4;
    put('heart', 30 + Math.sin(rise * 7) * 7, -214 - rise * 34, Math.sin(rise * 7) * 10, Math.sin(rise * Math.PI) * 1.2);
  },
};
