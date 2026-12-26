// The jointed figure: 213 units tall, feet at y 0, up is negative. A pose is a set of numbers, so any two can be blended.
import { art } from './buddy-art';

export const STAND = {
  x: 0, y: 0, // where he stands from his spot; lift off the ground
  turn: 0, // 0 faces us, -1 is seen from the side going left, 1 going right
  hx: 0, hy: -62, lean: 0, // hip, and the lean of the body in degrees
  tilt: 0, look: 0, // head: tilt in degrees; look -1 is left, 1 is right
  lx: -32, ly: -68, rx: 32, ry: -68, // hands
  ax: -14, ay: 0, bx: 14, by: 0, // feet
  at: 0, bt: 0, // their tilt
  toeA: -1, toeB: 1, kneeA: -1, kneeB: 1, // where toes and knees point
  open: 0, // mouth: 0 smiles, 1 laughs
  palm: 0, // right hand open
};
export type Pose = typeof STAND;
type Point = [number, number];

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (x: number) => ((x = clamp(x)), x * x * (3 - 2 * x));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const blend = (a: Pose, b: Pose, k: number) =>
  Object.fromEntries((Object.keys(a) as (keyof Pose)[]).map((key) => [key, mix(a[key], b[key], k)])) as Pose;

const INK = '#15181a';
const n = (x: number) => x.toFixed(2);
const limb = (id: string, wide: number) => `<path data-p="${id}i" fill="none" stroke-width="${wide + 3.4}"/><path data-p="${id}w" fill="none" stroke="#fff" stroke-width="${wide}"/>`;
const SHOE = 'M-20 -2C-21 -8 -12 -11 -6 -14Q0 -11 5 -14C8 -10 8 -4 6 -1Q-8 1 -18 0Q-20 0 -20 -2Z';
const PALM = 'M-5 1C-6 -4 -8 -7 -10 -11Q-8 -14 -6 -11L-4.6 -9L-5.4 -19Q-3.8 -21.5 -2.3 -19L-1.7 -11L-1.2 -21.5Q.6 -24 2 -21.5L1.8 -11L3.4 -19.5Q5.2 -21.5 6.2 -19L5.2 -8Q6 -3 4.6 1Z';

/** The room he and his props need around his feet, in his units: left, top, width, height. */
export const ROOM = [-146, -276, 292, 300] as const;

/** Builds him inside an svg. props: what the jobs hold, behind his body, in front of it, and on his head. */
export function rig(svg: SVGSVGElement, props: { back: string; front: string; head: string }) {
  const frame = `stroke="${INK}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill="#fff"`;
  svg.innerHTML = `
    <g data-p="body" ${frame}>${props.back}
      ${['a', 'b'].map((s) => `<g data-p="leg${s}">${limb(s, 8.6)}<path data-p="shoe${s}" d="${SHOE}"/><g stroke-linecap="butt">${limb(`s${s}`, 20)}</g></g>`).join('')}
      <path data-p="seat" stroke="none"/>
      <g data-p="torso">
        <path d="M-6.2 -69V-55H6.2V-69"/>
        <path fill="${INK}" d="M-25 -3L-22.5 -46Q-20 -59 -8 -61Q0 -53 8 -61Q20 -59 22.5 -46L25 -3Q0 0 -25 -3Z"/>
      </g>
      <g data-p="head">
        <g data-p="side"><path d="${art.side[0]}" stroke="none"/><path d="${art.side[1]}" fill="${INK}" stroke="none"/></g>
        <g data-p="face"><path d="${art.head[0]}" stroke="none"/><path d="${art.head[1]}" fill="${INK}" stroke="none"/>
        <g fill="none" stroke-width="1"><path data-p="temples"/><g data-p="lens"><circle cx="-13.4" cy="-159" r="6.8"/><circle cx="13.2" cy="-159" r="6.8"/><path d="M-6.6 -159H6.4"/></g></g>
        <path data-p="mouth" stroke-width="1.6"/></g>
        ${props.head}
      </g>
      ${props.front}
    </g>
    <g data-p="arms" ${frame}>
      ${['r', 'l'].map((s) => `<g data-p="arm${s}">${limb(s, 8.6)}<path data-p="${s}s" fill="none" stroke-width="17" stroke-linecap="butt"/><circle data-p="${s}j" r="7.6" fill="${INK}"/><g data-p="${s}h"><circle data-p="${s}f" r="6.4"/>${s === 'r' ? `<path data-p="palm" d="${PALM}"/>` : ''}</g></g>`).join('')}
    </g>`;
  const part: Record<string, SVGElement> = {};
  svg.querySelectorAll<SVGElement>('[data-p]').forEach((el) => (part[el.dataset.p!] = el));
  const set = (id: string, name: string, value: string) => part[id].setAttribute(name, value);

  // A limb is one bent line. reach: its length; to: the side its joint points to.
  function bend(from: Point, to: Point, reach: number, joint: Point): [Point, Point, Point] {
    const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
    const d = Math.hypot(dx, dy) || 1;
    const side = clamp(((-dy * joint[0] + dx * joint[1]) / d) * 1.8, -1, 1) * Math.sqrt(Math.max(0, reach * reach - d * d)) * 0.85;
    return [from, [(from[0] + to[0]) / 2 + (-dy / d) * side, (from[1] + to[1]) / 2 + (dx / d) * side], to];
  }
  /** The stretch of a limb between two shares of its length. */
  const line = ([a, c, b]: [Point, Point, Point], s = 0, e = 1) => {
    const at = (u: number, v: number) => [0, 1].map((i) => n(mix(mix(a[i], c[i], u), mix(c[i], b[i], u), v))).join(' ');
    return `M${at(s, s)}Q${at(s, e)} ${at(e, e)}`;
  };

  // From the side, one arm and one leg are behind him.
  let seen = 0;
  function order(side: number) {
    if (side === seen) return;
    seen = side;
    const behind = side > 0 ? ['armr', 'legb', 'lega'] : side < 0 ? ['arml', 'lega', 'legb'] : ['lega', 'legb'];
    for (const id of behind) part.body.insertBefore(part[id], part.seat);
    for (const id of ['armr', 'arml']) if (!behind.includes(id)) part.arms.append(part[id]);
  }

  return {
    part, set,
    pose(p: Pose) {
      const aside = Math.abs(p.turn);
      const side = aside > 0.5 ? Math.sign(p.turn) : 0;
      order(side);
      set('body', 'transform', `translate(0 ${n(p.y)})`);
      set('arms', 'transform', `translate(0 ${n(p.y)})`);
      const turn = (p.lean * Math.PI) / 180;
      const chest = (px: number, py: number): Point => [p.hx + px * Math.cos(turn) - py * Math.sin(turn), p.hy + px * Math.sin(turn) + py * Math.cos(turn)];
      set('torso', 'transform', `translate(${n(p.hx)} ${n(p.hy)}) rotate(${n(p.lean)}) scale(${n(1 - aside * 0.34)} 1)`);
      const hip = 11.6 * (1 - aside * 0.75), seat = hip + mix(8.4, 4.5, aside), low = p.hy + mix(5, 2, aside);
      set('seat', 'd', `M${n(p.hx - seat)} ${n(low)}V${n(p.hy - 6)}H${n(p.hx + seat)}V${n(low)}Z`);

      for (const [leg, side, fx, fy, tilt, toe, knee] of [['a', -1, p.ax, p.ay, p.at, p.toeA, p.kneeA], ['b', 1, p.bx, p.by, p.bt, p.toeB, p.kneeB]] as const) {
        const tip = (tilt * Math.PI) / 180;
        const curve = bend([p.hx + side * hip, p.hy + 1], [fx + Math.sin(tip) * 11, fy - Math.cos(tip) * 11], 52, [knee, -0.1]);
        set(`${leg}i`, 'd', line(curve)); set(`${leg}w`, 'd', line(curve));
        set(`s${leg}i`, 'd', line(curve, 0, 0.42)); set(`s${leg}w`, 'd', line(curve, 0, 0.385));
        set(`shoe${leg}`, 'transform', `translate(${n(fx)} ${n(fy)}) rotate(${n(tilt)}) scale(${n(-(Math.abs(toe) < 0.35 ? Math.sign(toe || 1) * 0.35 : toe))} 1)`);
      }
      for (const [arm, side, hx, hy] of [['l', -1, p.lx, p.ly], ['r', 1, p.rx, p.ry]] as const) {
        const curve = bend(chest(side * 19 * (1 - aside * 0.8), -50), [hx, hy], 60, [mix(side * 0.55, -p.turn * 0.95, aside), mix(0.83, 0.3, aside)]);
        set(`${arm}i`, 'd', line(curve, 0.3)); set(`${arm}w`, 'd', line(curve, 0.3)); set(`${arm}s`, 'd', line(curve, 0, 0.44));
        set(`${arm}j`, 'transform', `translate(${curve[0].map(n).join(' ')})`);
        const [, elbow] = curve;
        set(`${arm}h`, 'transform', `translate(${n(hx)} ${n(hy)}) rotate(${n((Math.atan2(hy - elbow[1], hx - elbow[0]) * 180) / Math.PI + 90)})`);
      }
      part.palm.style.display = p.palm > 0.5 ? '' : 'none';
      part.rf.style.display = p.palm > 0.5 ? 'none' : '';

      const [hx, hy] = chest(0, -66);
      set('head', 'transform', `translate(${n(hx)} ${n(hy)}) rotate(${n(p.lean * 0.5 + p.tilt)}) translate(0 128)`);
      part.side.style.display = side ? '' : 'none';
      part.face.style.display = side ? 'none' : '';
      set('side', 'transform', `scale(${side || 1} 1)`);
      const look = p.look * 8;
      set('lens', 'transform', `translate(${n(look)} 0)`);
      set('temples', 'd', `M-33 -161.5L${n(-20.2 + look)} -159.4M33 -161.5L${n(20 + look)} -159.4`);
      const m = look * 1.15, o = p.open * 7;
      set('mouth', 'd', `M${n(m - 4.4 - p.open * 2)} -142.5Q${n(m)} ${n(-138 + o * 1.6)} ${n(m + 4.4 + p.open * 2)} -142.5${p.open > 0.15 ? 'Z' : ''}`);
      set('mouth', 'fill', p.open > 0.15 ? '#fff' : 'none');
    },
  };
}
export type Rig = ReturnType<typeof rig>;
