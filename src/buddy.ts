// He goes through the page with the reader. At the right edge he pulls the page up by a rope; when a work has
// settled he lets go, jumps onto its picture, walks to the middle and does that work's job; then back to the rope.
// Phones have no room at the edge: there he walks in along the top of each picture.
import { bye, jobs, type Job } from './buddy-jobs';
import { screen } from './buddy-paint';
import { blend, clamp, mix, rig, ROOM, smooth, STAND, type Pose } from './buddy-rig';

const INK = '#15181a';
const TAU = Math.PI * 2;
const GRIP = 46; // how far one pull goes, in his units
const ROPE = 48; // the rope hangs this far to his left
const PULL = 0.36; // rope per pixel scrolled
const PACE = 430; // walking, pixels a second

type Spot = { x: number; y: number };
type Move = { kind: 'walk' | 'hop'; to: () => Spot; takes: number }; // to: asked every frame, for the page may move under him

export function buddy(sheets: HTMLElement[]) {
  const phone = matchMedia('(max-width: 760px)');
  const all = [...Object.values(jobs), bye];
  const gather = (where: 'back' | 'front' | 'head') => all.map((job, i) => (job[where] ? `<g data-p="${where}${i}" style="display:none">${job[where]}</g>` : '')).join('');
  const box = document.createElement('div');
  box.className = 'buddy';
  box.setAttribute('aria-hidden', 'true');
  box.innerHTML = `<i class="buddy__rope"></i><canvas class="buddy__tail"></canvas><canvas class="buddy__him"></canvas>`;
  const [cord, tailBox, himBox] = [...box.children] as [HTMLElement, HTMLCanvasElement, HTMLCanvasElement];
  const drawing = () => document.createElementNS('http://www.w3.org/2000/svg', 'svg'); // never in the page, see buddy-paint
  const [tail, svg] = [drawing(), drawing()];
  tail.innerHTML = `<g fill="none" stroke-linecap="round"><g stroke="${INK}" stroke-width="7"><ellipse rx="19" ry="5"/><ellipse rx="19" ry="5" stroke="#fff" stroke-width="4"/><ellipse cy="-5" cx="2" rx="15" ry="4"/><ellipse cy="-5" cx="2" rx="15" ry="4" stroke="#fff" stroke-width="4"/></g>
    <path stroke="${INK}" stroke-width="6.6" stroke-linecap="butt"/><path stroke="#fff" stroke-width="3.8" stroke-linecap="butt"/><path stroke="${INK}" stroke-width="3.8" stroke-linecap="butt" stroke-dasharray="1.6 11"/></g>`;
  const [tailScreen, himScreen] = [screen(tail, tailBox), screen(svg, himBox)];
  const him = rig(svg, { back: gather('back'), front: gather('front'), head: gather('head') });
  document.documentElement.classList.add('has-buddy');

  // ---- where things are
  let host: HTMLElement | null = null;
  const live = (host: Element) => box.parentElement === host || host.append(box);
  const stage = (i: number) => sheets[i].querySelector<HTMLElement>('.stage')!;
  const size = () => parseFloat(getComputedStyle(stage(0)).paddingTop) / 213;
  let scale = size();
  const wide = () => document.documentElement.clientWidth;
  const lane = (): Spot => ({ x: wide() - 60 * scale - 8, y: innerHeight - 5 });
  function ledge(i: number) {
    const picture = [...stage(i).querySelectorAll<HTMLElement>('.screen')].find((s) => s.offsetParent)!.getBoundingClientRect();
    if (phone.matches) return { middle: { x: picture.width / 2, y: parseFloat(getComputedStyle(stage(i)).paddingTop) }, edge: { x: picture.width + 70, y: 0 } };
    return { middle: { x: picture.left + picture.width / 2, y: picture.top }, edge: { x: picture.right - 34 * scale, y: picture.top } };
  }

  // ---- what he is doing
  let at: Spot = lane();
  let doing: Job | 'pull' | 'move' = 'pull';
  let work = -1; // the work he is at or going to
  let since = 0; // seconds in what he is doing
  let moves: Move[] = [];
  let from: Spot = at;
  let last: Pose = { ...STAND };
  let before: Pose = last; // the pose he had when he changed what he does
  let steps = 0; // how far he has walked, in steps
  let heading = -1;

  const hop = (a: Spot, to: () => Spot): Move => ({ kind: 'hop', to, takes: clamp(Math.hypot(to().x - a.x, to().y - a.y) / 1100, 0.5, 0.8) });
  const walk = (a: Spot, to: () => Spot, pace = PACE): Move => ({ kind: 'walk', to, takes: Math.max(0.05, Math.abs(to().x - a.x) / pace) });
  let setOut = 0; // where the page was when he left the rope
  let left: { job: Job; t: number } | null = null; // the job he just walked away from: its props shrink away
  function start(next: typeof doing) {
    if (typeof doing === 'object') left = { job: doing, t: since };
    before = last;
    since = 0;
    doing = next;
  }
  function go(route: Move[]) {
    moves = route;
    from = at;
    start('move');
  }

  // ---- the scroll
  let seenY = scrollY;
  let still = 9; // seconds since the page last moved
  let rope = 0;
  let wanted = 0; // the rope runs after the page, so a jump of the wheel stays smooth
  let effort = 0;
  let relaxed = 1;

  /** The work whose picture is in plain view, or -1. The page may rest anywhere, not only at the top of a work. */
  function inView() {
    if (phone.matches) return sheets.findLastIndex((_, i) => stage(i).getBoundingClientRect().top + 40 < innerHeight * 0.72);
    const tops = sheets.map((s) => s.getBoundingClientRect().top);
    const i = tops.findLastIndex((top) => top < innerHeight * 0.55);
    if (i < 0) return -1;
    const covered = tops[i + 1] ?? sheets[i].parentElement!.getBoundingClientRect().bottom;
    const { y } = ledge(i).middle;
    return y > 150 * scale && y < innerHeight * 0.85 && covered > Math.max(y + 60, innerHeight * 0.45) ? i : -1;
  }

  function decide() {
    const here = inView();
    const middle = () => ledge(work).middle;
    if (phone.matches) {
      if (here < 0 || here === work) return;
      work = here;
      host = stage(work);
      live(host);
      at = { x: ledge(work).edge.x, y: middle().y };
      return go([walk(at, middle)]);
    }
    const n = work < 0 ? here : work;
    const corner = () => ledge(n).edge;
    if (work < 0 && here >= 0 && still > 0.4) {
      work = here;
      setOut = scrollY;
      // Called back before he was off the picture: he just turns round.
      return go(Math.abs(at.y - corner().y) < 3 ? [walk(at, middle)] : [hop(at, corner), walk(corner(), middle)]);
    }
    if (work >= 0 && (Math.abs(scrollY - setOut) > 60 || (here !== work && still > 0.25))) {
      const onTop = doing !== 'move' || moves[0]?.kind === 'walk';
      work = -1;
      return go(onTop && at.x < corner().x - 4 ? [walk(at, corner, 1050), hop(corner(), lane)] : [hop(at, lane)]);
    }
    const end = scrollY + innerHeight >= document.documentElement.scrollHeight - 6;
    if (doing === 'pull' && end && still > 0.25) start(bye);
    if (doing === bye && !end) start('pull');
  }

  // ---- poses that belong to getting around
  function pulling(t: number): Pose {
    const p = { ...STAND };
    const turn = rope / (2 * GRIP * scale);
    const hand = (k: number, top: number): [number, number] => {
      const u = k - Math.floor(k);
      // Down with the rope for half a turn, then back up beside it.
      return u < 0.5 ? [0, top + u * 2 * GRIP] : [Math.sin((u - 0.5) * TAU) * 10 * effort, top + (1 - smooth((u - 0.5) * 2)) * GRIP];
    };
    const [l, r] = [hand(turn, -164), hand(turn + 0.5, -134)];
    const e = effort, beat = Math.sin(turn * TAU);
    Object.assign(p, { lx: -ROPE - l[0], ly: l[1], rx: -ROPE + r[0], ry: r[1], hx: -3 + beat * 3 * e, hy: -60 + e * (6 + Math.cos(turn * TAU * 2) * 3), lean: -4 - e * 3 + beat * 5 * e, ax: -20, bx: 16 });
    p.look = mix(-0.85, -0.5, e); p.tilt = -2 + beat * 3 * e; p.open = smooth((e - 0.75) * 4) * 0.7;
    // Nobody scrolls: one hand comes off the rope and he reads along.
    const calm = relaxed;
    p.rx = mix(p.rx, 31, calm); p.ry = mix(p.ry, -72, calm); p.ly = mix(p.ly, -128, calm);
    p.hy = mix(p.hy, -61.5 + Math.sin(t * 1.8) * 0.8, calm); p.lean = mix(p.lean, Math.sin(t * 0.7) * 1.6, calm); p.tilt += calm * Math.sin(t * 0.55) * 4;
    return p;
  }
  function walking(): Pose {
    const p = { ...STAND };
    const foot = (k: number) => {
      const u = k - Math.floor(k);
      return u < 0.55 ? [mix(14, -14, u / 0.55), 0, 0] : [mix(-14, 14, smooth((u - 0.55) / 0.45)), -Math.sin(((u - 0.55) / 0.45) * Math.PI) * 11, Math.sin(((u - 0.55) / 0.45) * Math.PI) * 24];
    };
    const [a, b] = [foot(steps), foot(steps + 0.5)];
    const swing = Math.cos(steps * TAU) * 15;
    return Object.assign(p, {
      ax: -4 + a[0] * heading, ay: a[1], at: a[2] * heading, bx: 4 + b[0] * heading, by: b[1], bt: b[2] * heading,
      toeA: heading, toeB: heading, kneeA: heading, kneeB: heading,
      hy: -60.5 + Math.cos(steps * TAU * 2) * 1.8, lean: heading * 4, look: heading * 0.95, tilt: Math.sin(steps * TAU) * 2,
      lx: -25 - swing * heading, ly: -58 - Math.abs(swing) * 0.4, rx: 25 + swing * heading, ry: -58 - Math.abs(swing) * 0.4,
    });
  }
  function hopping(k: number): Pose {
    const crouch = smooth(k / 0.12) * (1 - smooth((k - 0.16) / 0.12)) + smooth((k - 0.86) / 0.06) * (1 - smooth((k - 0.93) / 0.07));
    const air = smooth((k - 0.14) / 0.16) * (1 - smooth((k - 0.72) / 0.16));
    return Object.assign({ ...STAND }, {
      hy: -62 + crouch * 17, look: heading * 0.7, lean: heading * 7 * air, open: air,
      lx: mix(-34, -50, air), ly: mix(-68, -160, air), rx: mix(34, 50, air), ry: mix(-68, -160, air),
      ax: mix(-14, -17, air), ay: -17 * air, bx: mix(14, 13, air), by: -9 * air, at: -20 * air, bt: 16 * air,
    });
  }

  // ---- one frame
  const show = (id: string, on: boolean) => him.part[id] && (him.part[id].style.display = on ? '' : 'none');
  let shown: Job | null = null;
  function props(job: Job | null) {
    if (job === shown) return;
    all.forEach((j, i) => (['back', 'front', 'head'] as const).forEach((w) => show(w + i, j === job)));
    shown = job;
  }
  /** One moment of a job. grow: how big its props are. */
  function act(job: Job, t: number, pose: Pose, grow: number) {
    props(job);
    job.act(t, pose, (id, x, y, turn = 0, big = 1) => him.set(id, 'transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${turn.toFixed(2)}) scale(${Math.max(0, big * grow).toFixed(3)})`), (id, d) => him.set(id, 'd', d));
  }
  let then = performance.now();
  function frame(now: number) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - then) / 1000);
    then = now;
    const moved = scrollY - seenY;
    seenY = scrollY;
    still = Math.abs(moved) > 0.5 ? 0 : still + dt;
    since += dt;
    decide();
    if (phone.matches && (!host || host.getBoundingClientRect().bottom < 0 || host.getBoundingClientRect().top > innerHeight)) return;

    // The rope
    const limit = 5 * GRIP * scale;
    wanted = clamp(wanted + moved * PULL, rope - limit, rope + limit);
    const run = (wanted - rope) * (1 - Math.exp(-dt * 11));
    rope += run;
    effort += (clamp(Math.abs(run) / dt / 420) - effort) * (1 - Math.exp(-dt * 7));
    relaxed += ((still > 0.9 ? 1 : 0) - relaxed) * (1 - Math.exp(-dt * (still > 0.9 ? 4 : 14)));

    // Getting around
    let pose: Pose;
    if (doing === 'move') {
      const m = moves[0];
      const k = clamp(since / m.takes);
      const reach = m.kind === 'hop' ? clamp((k - 0.15) / 0.72) : k;
      const to = m.to();
      const x = mix(from.x, to.x, reach);
      if (Math.abs(to.x - from.x) > 1) heading = Math.sign(to.x - from.x);
      steps += Math.abs(x - at.x) / (51 * scale);
      at = { x, y: m.kind === 'walk' ? Math.max(to.y, phone.matches ? 0 : 150 * scale) : mix(from.y, to.y, smooth(reach)) - 4 * reach * (1 - reach) * 46 };
      pose = m.kind === 'hop' ? hopping(k) : walking();
      if (k >= 1) {
        moves.shift();
        from = at;
        if (moves.length) start('move');
        else start(work < 0 ? 'pull' : jobs[sheets[work].dataset.work!]);
      }
    } else if (doing === 'pull') {
      at = lane();
      pose = pulling(now / 1000);
    } else {
      if (work >= 0) at = ledge(work).middle;
      else at = lane();
      pose = { ...STAND };
      left = null;
      act(doing, since, pose, smooth(since / 0.3));
      if (doing === bye) Object.assign(pose, { lx: -ROPE, ly: -128 });
    }
    if (left) act(left.job, left.t, { ...STAND }, 1 - since / 0.16);
    if (left && since > 0.16) left = null, props(null);
    last = blend(before, pose, smooth(since / 0.22));
    him.pose(last);
    himScreen.paint();
    himBox.style.transform = `translate3d(${(at.x + ROOM[0] * scale).toFixed(2)}px, ${(at.y + ROOM[1] * scale).toFixed(2)}px, 0)`;
    if (!phone.matches) hang(dt);
  }

  // The rope hangs from the top: a long straight part that only slides, and a short end that is drawn, from his
  // hands to the coil at his feet. Both carry the same marks, one every 12.6px.
  const MARK = 12.6, TAIL = 200;
  let held = 0;
  let hung = '';
  function hang(dt: number) {
    const home = lane();
    const x = home.x - ROPE * scale;
    const top = home.y - TAIL * scale;
    const holding = doing === 'pull' || doing === bye;
    const low = holding ? Math.max(last.ly, last.rx < -30 ? last.ry : -999) : -70;
    held += (low - held) * (1 - Math.exp(-dt * (holding ? 30 : 6)));
    cord.style.transform = `translate3d(${x - 3.3}px, ${(rope % MARK) - 2 * MARK}px, 0)`;
    // In the tail's own box: its rope hangs at x 40.
    const [grip, floor] = [(TAIL + held) * scale, TAIL * scale - 4];
    const now = `M40 0V${grip.toFixed(1)}C40 ${(grip + (floor - grip) * 0.5).toFixed(1)} 24 ${floor - 16} 28 ${floor - 4}`;
    const marks = (top - rope).toFixed(1);
    if (now + marks === hung) return;
    hung = now + marks;
    tail.querySelectorAll('path').forEach((p) => p.setAttribute('d', now));
    tail.querySelector('path:last-child')!.setAttribute('stroke-dashoffset', marks);
    tailScreen.paint();
  }
  /** What only changes with the window. */
  function place() {
    const home = lane();
    const top = home.y - TAIL * scale;
    himScreen.fit(...ROOM, scale);
    tailScreen.fit(0, 0, 64, TAIL * scale + 5, 1);
    hung = '';
    cord.style.height = `${top + 2 * MARK}px`;
    tailBox.style.transform = `translate(${home.x - ROPE * scale - 40}px, ${top}px)`;
    tail.querySelector('g g')!.setAttribute('transform', `translate(26 ${TAIL * scale - 5}) scale(${scale.toFixed(3)})`);
  }

  let width = 0;
  function fit() {
    // A phone's address bar changes the height all the time; he need not start over for that.
    if (phone.matches && width === wide()) return;
    width = wide();
    scale = size();
    place();
    host = phone.matches ? null : document.body;
    if (host) live(host);
    else box.remove();
    work = -1;
    at = lane();
    from = at;
    moves = [];
    start('pull');
    left = null;
    props(null);
  }
  addEventListener('resize', fit);
  fit();
  requestAnimationFrame(frame);
}
