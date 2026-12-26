// He goes through the page with the reader. At the right edge he pulls the page up by a rope; as soon as a work's
// picture comes in he leaps onto it, rides it up and does that work's job; when it leaves he is back at the rope.
// Phones have no room at the edge: there he leaps in from the side.
import { bye, helmet, jobs, type Job } from './buddy-jobs';
import { hopping } from './buddy-moves';
import { screen } from './buddy-paint';
import { roomy } from './story';
import { blend, clamp, mix, rig, ROOM, smooth, STAND, type Pose } from './buddy-rig';

const INK = '#15181a';
const TAU = Math.PI * 2;
const GRIP = 46; // how far one pull goes, in his units
const ROPE = 48; // the rope hangs this far to his left
const PULL = 0.36; // rope per pixel scrolled

type Spot = { x: number; y: number };
type Leap = { to: () => Spot; takes: number; midair: boolean }; // to: asked every frame, for the page moves under him

const ARMY = 0; // the first story, see site.ts

/** telling: which story he is telling at the moment, -1 for none (story.ts). */
export function buddy(sheets: HTMLElement[], telling: () => number) {
  const phone = matchMedia('(max-width: 760px)');
  const all = [...Object.values(jobs), helmet, bye];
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
  /** Where he stands on the top edge of a work's picture: his words go to his left. */
  function ledge(i: number): Spot {
    const picture = [...stage(i).querySelectorAll<HTMLElement>('.screen')].find((s) => s.offsetParent)!.getBoundingClientRect();
    if (phone.matches) return { x: picture.width / 2, y: parseFloat(getComputedStyle(stage(i)).paddingTop) };
    return { x: picture.left + picture.width * 0.76, y: picture.top };
  }

  // ---- what he is doing
  let at: Spot = lane();
  let doing: Job | 'pull' | 'move' = 'pull';
  let work = -1; // the work he is at or going to
  let since = 0; // seconds in what he is doing
  let on = -1; // the work he stands on
  let leap: Leap | null = null;
  let from: Spot = at;
  let last: Pose = { ...STAND };
  let before: Pose = last; // the pose he had when he changed what he does
  let heading = -1;

  let setOut = 0; // where the page was when he left the rope
  let left: { job: Job; t: number } | null = null; // the job he just walked away from: its props shrink away
  function start(next: typeof doing) {
    if (typeof doing === 'object') left = { job: doing, t: since };
    before = last;
    since = 0;
    doing = next;
  }
  /** Leaps from wherever he is, also out of another leap. */
  function go(to: () => Spot) {
    const midair = doing === 'move' && since > leap!.takes * 0.15 && since < leap!.takes * 0.85;
    at = { x: at.x + last.x * scale, y: at.y };
    last = { ...last, x: 0 };
    from = at;
    // The faster the page goes, the quicker he is.
    leap = { to, midair, takes: clamp(Math.hypot(to().x - at.x, to().y - at.y) / 1150, 0.42, 0.68) / (1 + clamp(speed / 5000, 0, 0.4)) };
    start('move');
  }

  // ---- the scroll
  let seenY = scrollY;
  let still = 9; // seconds since the page last moved
  let speed = 0; // pixels a second
  let down = true; // which way it last went
  let rope = 0;
  let wanted = 0; // the rope runs after the page, so a jump of the wheel stays smooth
  let effort = 0;
  let relaxed = 1;
  let talk = 0;
  let worn = 0; // how far the helmet is on
  let army = 9; // seconds since he began about the army

  /** Where the next work, or the end of the works, covers this one. */
  const covered = (i: number) => (i + 1 < sheets.length ? sheets[i + 1].getBoundingClientRect().top : sheets[i].parentElement!.getBoundingClientRect().bottom);

  const RUSH = 750, RACE = 1800; // pixels a second
  /** The work he belongs at, or -1 for the rope. */
  function called() {
    if (phone.matches) return sheets.findLastIndex((_, i) => stage(i).getBoundingClientRect().top + 40 < innerHeight * 0.72);
    const tops = sheets.map((s) => s.getBoundingClientRect().top);
    const inside = (i: number) => i >= 0 && ledge(i).y > 150 * scale;
    // While the page moves: from the moment a picture has come in until the next work starts to cover it. Going up,
    // from the moment the next work has uncovered it.
    let i = tops.findLastIndex((top) => top < innerHeight * 0.8);
    if (i >= 0 && ledge(i).y > innerHeight * 0.74) i--;
    if (inside(i) && covered(i) > innerHeight * (down ? 0.9 : 0.45)) return speed < RACE || i === work ? i : -1; // racing past: he stays where he is
    if (still < 0.35) return -1;
    // The page rests between two works: the one that shows more.
    i = tops.findLastIndex((top) => top < innerHeight * 0.55);
    return inside(i) && ledge(i).y < innerHeight * 0.85 && covered(i) > Math.max(ledge(i).y + 60, innerHeight * 0.45) ? i : -1;
  }

  function decide() {
    const here = called();
    const spot = () => ledge(work);
    if (phone.matches) {
      if (here < 0 || here === work) return;
      work = here;
      host = stage(work);
      live(host);
      at = { x: host.clientWidth + 70, y: spot().y };
      last = { ...STAND };
      return go(spot);
    }
    if (here >= 0 && here !== work) {
      work = here;
      setOut = scrollY;
      return go(spot);
    }
    if (here >= 0) setOut = still > 0.35 ? setOut : scrollY;
    if (here < 0 && work >= 0 && Math.abs(scrollY - setOut) > 40) {
      // In a hurry there is no time for the rope: he waits and leaps straight onto the next picture.
      const { y } = ledge(work);
      if (speed > RUSH && speed < RACE && y > 150 * scale && y < innerHeight * 0.85 && covered(work) > y) return;
      work = -1;
      return go(lane);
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
    // A story: his mouth goes, and the free hand tells along.
    p.rx = mix(p.rx, 47 + Math.sin(t * 2.3) * 7, talk); p.ry = mix(p.ry, -98 + Math.sin(t * 3.1) * 13, talk);
    // A salute first, with his right hand: the one at the rope.
    const salute = telling() === ARMY ? smooth(army / 0.3) * (1 - smooth((army - 1.9) / 0.35)) : 0;
    p.lx = mix(p.lx, -31, salute); p.ly = mix(p.ly, -163, salute); p.tilt = mix(p.tilt, 0, salute); p.lean = mix(p.lean, 0, salute); p.look = mix(p.look, -0.3, salute);
    p.open = (1 - salute) * mix(p.open, Math.abs(Math.sin(t * 6.1)) * (0.4 + 0.25 * Math.sin(t * 1.7)), talk);
    return p;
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
    if (Math.abs(moved) > 0.5) down = moved > 0;
    speed += (Math.abs(moved) / Math.max(dt, 0.001) - speed) * (1 - Math.exp(-dt * 9));
    since += dt;
    decide();
    if (phone.matches && (!host || host.getBoundingClientRect().bottom < 0 || host.getBoundingClientRect().top > innerHeight)) return;

    // The rope
    const limit = 5 * GRIP * scale;
    if (doing === 'pull') wanted += moved * PULL; // it only runs through his hands
    wanted = clamp(wanted, rope - limit, rope + limit);
    const run = (wanted - rope) * (1 - Math.exp(-dt * 11));
    rope += run;
    effort += (clamp(Math.abs(run) / dt / 420) - effort) * (1 - Math.exp(-dt * 7));
    relaxed += ((still > 0.9 ? 1 : 0) - relaxed) * (1 - Math.exp(-dt * (still > 0.9 ? 4 : 14)));

    const soldier = telling() === ARMY;
    army = soldier ? army + dt : 0;
    worn += ((soldier ? 1 : 0) - worn) * (1 - Math.exp(-dt * 14));
    talk += ((telling() >= 0 ? relaxed : 0) - talk) * (1 - Math.exp(-dt * 6));

    // Getting around
    let pose: Pose;
    if (doing === 'move') {
      const { to, takes, midair } = leap!;
      const k = clamp(since / takes);
      const reach = midair ? clamp(k / 0.87) : clamp((k - 0.12) / 0.75);
      const goal = to();
      if (Math.abs(goal.x - from.x) > 1) heading = Math.sign(goal.x - from.x);
      const high = 4 * reach * (1 - reach) * clamp(Math.abs(goal.x - from.x) * 0.16, 30, 90);
      at = { x: mix(from.x, goal.x, reach), y: mix(from.y, goal.y, smooth(reach)) - high };
      pose = hopping(k, heading, midair);
      if (k >= 1) {
        from = at;
        start(work < 0 ? 'pull' : jobs[sheets[work].dataset.work!]);
      }
    } else if (doing === 'pull') {
      at = lane();
      pose = pulling(now / 1000);
    } else {
      if (work >= 0) at = ledge(work);
      else at = lane();
      pose = { ...STAND };
      left = null;
      act(doing, since, pose, smooth(since / 0.3));
      if (work >= 0 && roomy.matches) pose.open = Math.max(pose.open, Math.abs(Math.sin(since * 6.1)) * 0.5);
      if (doing === bye) Object.assign(pose, { lx: -ROPE, ly: -128 });
    }
    if (left) act(left.job, left.t, { ...STAND }, 1 - since / 0.16);
    if (left && since > 0.16) left = null, props(null);
    if (typeof doing !== 'object' && !left) worn > 0.03 ? act(helmet, 0, pose, worn) : props(null);
    const stands = typeof doing === 'object' ? work : -1;
    if (stands !== on) {
      sheets[on]?.classList.remove('is-here');
      sheets[stands]?.classList.add('is-here');
      on = stands;
    }
    last = blend(before, pose, smooth(since / 0.22));
    him.pose(last);
    himScreen.paint();
    himBox.style.transform = `translate3d(${(at.x + (last.x + ROOM[0]) * scale).toFixed(2)}px, ${(at.y + ROOM[1] * scale).toFixed(2)}px, 0)`;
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
    leap = null;
    start('pull');
    left = null;
    props(null);
  }
  addEventListener('resize', fit);
  fit();
  requestAnimationFrame(frame);
}
