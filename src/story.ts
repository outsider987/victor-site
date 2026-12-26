// The experience section holds still while the page scrolls on, and the man at the right tells the story of one job
// after another. Pressing a bar goes to that job. Small windows have the stories written under the jobs instead.
export function story(section: HTMLElement) {
  const items = [...section.querySelectorAll<HTMLElement>('.job')];
  const bars = items.map((item) => item.querySelector<HTMLButtonElement>('.job__bar')!);
  const roomy = matchMedia('(min-width: 761px) and (min-height: 640px)'); // the same as in style.css
  let told = -1;

  const spare = () => section.offsetHeight - innerHeight; // how far the page scrolls while the section holds
  function look() {
    const { top, bottom } = section.getBoundingClientRect();
    const now = roomy.matches && top < 60 && bottom > innerHeight - 60
      ? Math.min(items.length - 1, Math.max(0, Math.floor((-top / spare()) * items.length))) : -1;
    if (now === told) return;
    told = now;
    items.forEach((item, i) => item.classList.toggle('is-told', i === now));
    bars.forEach((bar, i) => (i === now ? bar.setAttribute('aria-current', 'step') : bar.removeAttribute('aria-current')));
  }
  bars.forEach((bar, i) => bar.addEventListener('click', () => scrollTo({ top: section.getBoundingClientRect().top + scrollY + (spare() * (i + 0.5)) / items.length })));
  const fit = () => (bars.forEach((bar) => (bar.disabled = !roomy.matches)), look());
  addEventListener('scroll', look, { passive: true });
  addEventListener('resize', fit);
  fit();
  return () => told >= 0;
}
