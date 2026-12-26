import './style.css';
import { site, type Lang } from './site';

const root = document.documentElement;

// ---------------------------------------------------------------- language
const langButtons = document.querySelectorAll<HTMLButtonElement>('.lang button');
function applyLang(lang: Lang) {
  root.dataset.lang = lang;
  root.lang = lang === 'zh' ? 'zh-Hant' : 'en';
  document.title = site.title[lang];
  langButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  document.querySelectorAll<HTMLElement>('[data-label-en]').forEach((el) => el.setAttribute('aria-label', (lang === 'zh' ? el.dataset.labelZh : el.dataset.labelEn)!));
  try {
    localStorage.setItem('lang', lang);
  } catch {
    /* private mode: the choice just lasts for this visit */
  }
}
langButtons.forEach((b) => b.addEventListener('click', () => (applyLang(b.dataset.lang as Lang), follow())));
applyLang(root.dataset.lang === 'zh' ? 'zh' : 'en');

// ---------------------------------------------------------------- recordings
// Works stack on top of each other, so "in view" can't tell which one shows: the last anchor
// scrolled past does. Only that one plays. Phones and reduced motion keep the stills.
const still = matchMedia('(max-width: 760px), (prefers-reduced-motion: reduce)');
const anchors = [...document.querySelectorAll<HTMLElement>('.anchor')];
const worksEnd = document.getElementById('agents')!;
let playing: HTMLVideoElement | null = null;

function follow() {
  const line = innerHeight * 0.5;
  const here = worksEnd.getBoundingClientRect().top > line ? anchors.filter((a) => a.getBoundingClientRect().top <= line).pop() : undefined;
  const video = still.matches ? null : ([...(here?.nextElementSibling?.querySelectorAll('video') ?? [])].find((v) => v.offsetParent) ?? null); // the one in the language shown
  if (video === playing) return;
  playing?.pause();
  playing = video;
  video?.play().catch(() => {}); // blocked or interrupted: the still stays
}
document.querySelectorAll<HTMLVideoElement>('.screen video').forEach((v) => {
  v.addEventListener('playing', () => v.classList.add('is-on'));
  v.closest('button')!.addEventListener('click', () => void (v.paused ? v.play() : v.pause()));
});

// ---------------------------------------------------------------- he pulls the next work up
// While a work rises over the last one, he hauls it by a rope. Once it is up he climbs onto it and starts its job.
// Phones scroll past instead of stacking, so there he only climbs up when the picture comes into view.
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const phone = matchMedia('(max-width: 760px)');
const sheets = anchors.map((a) => a.nextElementSibling as HTMLElement);
sheets.forEach((s) => s.addEventListener('animationend', (e) => e.animationName === 'climb' && s.classList.remove('is-landing')));
const REACH = 38; // pixels of rope per pull
function haul() {
  if (calm.matches) return sheets.forEach((s) => delete s.dataset.guy);
  const tops = sheets.map((s) => s.getBoundingClientRect().top);
  sheets.forEach((sheet, i) => {
    const him = sheet.querySelector<HTMLElement>('.guy')!;
    const ledge = him.getBoundingClientRect().bottom;
    const up = phone.matches ? sheet.dataset.guy === 'work' || ledge < innerHeight * 0.8 : tops[i] <= 2;
    const next = phone.matches ? Infinity : (tops[i + 1] ?? Infinity);
    const now = !up ? 'away' : next > 2 && next < innerHeight - 4 ? 'haul' : 'work';
    if (now === 'haul') {
      him.style.setProperty('--f', String(Math.floor(next / REACH) % 4));
      him.querySelector<HTMLElement>('.rope')!.style.height = `${Math.max(0, next - ledge)}px`;
    }
    if (now === sheet.dataset.guy) return;
    sheet.classList.toggle('is-landing', sheet.dataset.guy === 'away' && now === 'work');
    sheet.dataset.guy = now;
  });
}

let queued = 0;
const queue = () => (queued ||= requestAnimationFrame(() => ((queued = 0), follow(), haul())));
addEventListener('scroll', queue, { passive: true });
addEventListener('resize', queue);
still.addEventListener('change', queue);
follow();
haul();

// ---------------------------------------------------------------- drawings that run once when reached
const seen = new IntersectionObserver((entries) => entries.forEach((e) => {
  if (!e.isIntersecting) return;
  e.target.classList.add('is-seen');
  seen.unobserve(e.target);
}), { threshold: 0.4 });
document.querySelectorAll('[data-seen]').forEach((el) => seen.observe(el));
