import './style.css';
import { buddy } from './buddy';
import { site, type Lang } from './site';
import { explain, story } from './story';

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

// ---------------------------------------------------------------- the little man
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const sheets = anchors.map((a) => a.nextElementSibling as HTMLElement);
  explain(sheets);
  buddy(sheets, story(document.getElementById('experience')!));
}

let queued = 0;
const queue = () => (queued ||= requestAnimationFrame(() => ((queued = 0), follow())));
addEventListener('scroll', queue, { passive: true });
addEventListener('resize', queue);
still.addEventListener('change', queue);
follow();

// ---------------------------------------------------------------- drawings that run once when reached
const seen = new IntersectionObserver((entries) => entries.forEach((e) => {
  if (!e.isIntersecting) return;
  e.target.classList.add('is-seen');
  seen.unobserve(e.target);
}), { threshold: 0.4 });
document.querySelectorAll('[data-seen]').forEach((el) => seen.observe(el));
