// A scene is a pure draw(t). It opens on its last moment, so the still explains itself and the loop has no jump.
const asked = new URLSearchParams(location.search);
const lang = asked.get('lang') === 'zh' ? 'zh' : 'en';
document.body.classList.toggle('phone', asked.has('phone'));
document.documentElement.lang = lang === 'zh' ? 'zh-Hant' : 'en';
document.querySelectorAll('[data-zh]').forEach((el) => lang === 'zh' && (el.textContent = el.dataset.zh));
const $ = (s) => document.querySelector(s);
const say = (en, zh) => (lang === 'zh' ? zh : en);
const clamp = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => 1 - (1 - clamp(x)) ** 3;
const part = (t, from, to) => ease((t - from) / (to - from));
const HOLD = 1.4; // seconds on the finished picture before it starts again
function scene(length, draw) {
  draw(length);
  window.play = () => {
    const t0 = performance.now();
    const frame = (now) => {
      const t = (now - t0) / 1000 - HOLD;
      draw(t < 0 ? length : Math.min(t, length));
      if (t < length) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  };
  window.jump = draw;
}
