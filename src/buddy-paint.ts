// Draws an svg that is not in the page onto a small canvas. Changing a live svg on every frame made four in ten
// frames late while scrolling; a canvas this size costs next to nothing. Knows only what the figure uses.
const paths = new WeakMap<Element, { d: string; path: Path2D }>();
function outline(el: Element) {
  const num = (name: string) => Number(el.getAttribute(name));
  const d = el.getAttribute('d') ?? '';
  let known = paths.get(el);
  if (!known || known.d !== d) {
    const path = new Path2D(d);
    if (el.tagName === 'circle') path.arc(num('cx'), num('cy'), num('r'), 0, 7);
    if (el.tagName === 'ellipse') path.ellipse(num('cx'), num('cy'), num('rx'), num('ry'), 0, 0, 7);
    if (el.tagName === 'rect') path.roundRect(num('x'), num('y'), num('width'), num('height'), num('rx'));
    paths.set(el, (known = { d, path }));
  }
  return known.path;
}

function draw(c: CanvasRenderingContext2D, el: SVGElement) {
  if (el.style.display === 'none') return;
  c.save();
  for (const [, move, values] of (el.getAttribute('transform') ?? '').matchAll(/(\w+)\(([^)]*)\)/g)) {
    const [a, b] = values.split(/[ ,]+/).map(Number);
    if (move === 'translate') c.translate(a, b);
    else if (move === 'rotate') c.rotate((a * Math.PI) / 180);
    else c.scale(a, b ?? a);
  }
  const own = (name: string, use: (value: string) => void) => el.hasAttribute(name) && use(el.getAttribute(name)!);
  own('fill', (v) => (c.fillStyle = v === 'none' ? 'transparent' : v));
  own('stroke', (v) => (c.strokeStyle = v === 'none' ? 'transparent' : v));
  own('stroke-width', (v) => (c.lineWidth = Number(v)));
  own('stroke-linecap', (v) => (c.lineCap = v as CanvasLineCap));
  own('stroke-linejoin', (v) => (c.lineJoin = v as CanvasLineJoin));
  own('stroke-dasharray', (v) => c.setLineDash(v.split(' ').map(Number)));
  own('stroke-dashoffset', (v) => (c.lineDashOffset = Number(v)));
  if (el.tagName === 'g' || el.tagName === 'svg') for (const child of el.children) draw(c, child as SVGElement);
  else {
    const path = outline(el);
    c.fill(path);
    c.stroke(path);
  }
  c.restore();
}

/** A canvas that shows the svg. The first four numbers say which part of it, scale how many pixels a unit is. */
export function screen(svg: SVGSVGElement, canvas: HTMLCanvasElement) {
  const c = canvas.getContext('2d')!;
  let [left, top, wide, high, scale] = [0, 0, 1, 1, 1];
  return {
    fit(...room: [number, number, number, number, number]) {
      [left, top, wide, high] = room;
      scale = room[4] * devicePixelRatio;
      canvas.width = Math.ceil(wide * scale);
      canvas.height = Math.ceil(high * scale);
      canvas.style.width = `${canvas.width / devicePixelRatio}px`;
      canvas.style.height = `${canvas.height / devicePixelRatio}px`;
    },
    paint() {
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, canvas.width, canvas.height);
      c.setTransform(scale, 0, 0, scale, -left * scale, -top * scale);
      draw(c, svg);
    },
  };
}
