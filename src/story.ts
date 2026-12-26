// What the little man says, and when. Small windows have it as text instead.
export const roomy = matchMedia('(min-width: 761px) and (min-height: 640px)'); // the same as in style.css

/** At the works: a sheet stays until all is told. buddy.ts marks the sheet he stands on, his words show only there. */
export function explain(sheets: HTMLElement[]) {
  const words = sheets.map((sheet) => sheet.querySelector<HTMLElement>('.tells')!);
  const told = sheets.map(() => 0);
  function look() {
    sheets.forEach((sheet, i) => {
      const gone = -sheet.previousElementSibling!.getBoundingClientRect().top / innerHeight; // the anchor scrolls on, the sheet holds
      const now = Math.min(words[i].children.length - 1, Math.max(0, Math.floor((gone - 0.2) / 0.5) + 1));
      const tells = [...words[i].children] as HTMLElement[];
      tells.forEach((tell, k) => tell.classList.toggle('is-told', k === now));
      if (now === told[i] || !roomy.matches) return;
      told[i] = now;
      const from = Number(tells[now].dataset.from);
      const until = Math.min(...tells.map((tell) => Number(tell.dataset.from)).filter((at) => at > from)); // Infinity after the last
      // The recording goes to what he talks about, unless it is there already.
      if (from >= 0) sheet.querySelectorAll('video').forEach((v) => v.currentTime >= from && v.currentTime < until || (v.currentTime = from));
    });
  }
  function fit() {
    sheets.forEach((sheet, i) => (roomy.matches ? sheet.querySelector('.stage')!.append(words[i]) : sheet.querySelector('.work__line')!.after(words[i])));
    look();
  }
  addEventListener('scroll', look, { passive: true });
  roomy.addEventListener('change', fit);
  fit();
}

// The experience section holds still while the page scrolls on, and the man at the right tells the story of one job
// after another. Pressing a bar goes to that job.
export function story(section: HTMLElement) {
  const items = [...section.querySelectorAll<HTMLElement>('.job')];
  const bars = items.map((item) => item.querySelector<HTMLButtonElement>('.job__bar')!);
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
  return () => told;
}
