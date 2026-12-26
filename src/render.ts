// Renders the page from site.ts at build time, so every word ships as real HTML.
// Both languages are in the page; CSS shows the active one and hides the other from assistive tech.
import { figures } from './figures.ts';
import { logos } from './logos.ts';
import { agents, experience, person, site, toolsTitle, works, type L, type Lang, type Work } from './site.ts';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const t = (l: L) => `<span class="t" lang="en">${esc(l.en)}</span><span class="t" lang="zh-Hant">${esc(l.zh)}</span>`;
const say = (words: L | string) => (typeof words === 'string' ? esc(words) : t(words));
const label = (l: L) => `aria-label="${esc(l.en)}" data-label-en="${esc(l.en)}" data-label-zh="${esc(l.zh)}"`;
const arrow = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>';
const logo = new Map(logos);
const tool = (name: string) => {
  if (!logo.has(name)) throw new Error(`No logo for ${name}: add it to tools/build-logos.mjs`);
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${logo.get(name)}"/></svg>${esc(name)}`;
};
// Line drawings in public/ui/me. They repeat what the text says, so they stay silent to a screen reader.
// A figure with two frames flips between them; the frames sit side by side in one SVG.
function me(name: string, cls = name) {
  const f = figures[name];
  if (!f) throw new Error(`No figure ${name}: add it to tools/figures/build.py`);
  return `<span class="me me--${cls}${f.frames === 2 ? ' me--flip' : ''}" style="--w:${f.width};--k:${f.tall};--n:${f.frames}"><img src="ui/me/${name}.svg" alt="" loading="lazy" decoding="async"></span>`;
}
const out = 'target="_blank" rel="noopener"';

const links = `<a href="${person.resume}" ${out}>${t(site.resume)}</a>
      <a href="${person.linkedin}" ${out}>LinkedIn</a>
      <a href="${person.github}" ${out}>GitHub</a>`;

function hero() {
  const strips = works.map((w) => `
      <li class="strip"><a href="#${w.id}">
        <span class="strip__pic"><img src="works/${w.id}/poster@1k.webp" alt="" style="object-position:${w.focus} 50%" width="${w.size[0]}" height="${w.size[1]}" decoding="async"></span>
        <span class="strip__name">${esc(w.name)}</span>
      </a></li>`).join('');
  return `<header class="hero" id="top">
    <nav class="nav">
      <a href="#agents">AI agents</a><a href="#tools">${t(toolsTitle)}</a><a href="#experience">${t(experience.title)}</a>
      <span class="lang" role="group" ${label({ en: 'Language', zh: '語言' })}>
        <button type="button" data-lang="en" aria-pressed="true">EN</button><button type="button" data-lang="zh" aria-pressed="false" lang="zh-Hant">中文</button>
      </span>
    </nav>
    <div class="hero__who">
      <div>
        <h1>${esc(person.name)}</h1>
        <p class="hero__role">${t(person.role)}</p>
        <p class="hero__line">${t(person.line)}</p>
        <p class="links"><a href="mailto:${person.email}">${t(site.email)}</a>
      ${links}</p>
      </div>
      <figure class="hero__me">
        <img src="ui/victor-portrait.webp" alt="Victor Chang" width="480" height="480" fetchpriority="high" decoding="async">
        <img class="hero__drawn" src="ui/me-smile.svg" alt="" width="1456" height="1480">
        <figcaption>${t(person.aside)}</figcaption>
      </figure>
      ${me('gym')}${me('sit')}
    </div>
    <ul class="strips">${strips}
    </ul>
  </header>`;
}

function screen(w: Work, lang?: Lang) {
  const [width, height] = w.size;
  const file = (name: string, ext: string) => `works/${w.id}/${name}${lang === 'zh' ? '.zh' : ''}.${ext}`;
  return `<button type="button" class="screen t"${lang ? ` lang="${lang === 'zh' ? 'zh-Hant' : 'en'}"` : ''} ${label(site.play)}>
          <picture><source media="(max-width: 760px)" srcset="${file('phone', 'webp')}" width="640" height="800"><img src="${file('poster', 'webp')}" alt="${esc(`${w.name}. ${w.line[lang ?? 'en']}`)}" width="${width}" height="${height}" loading="lazy" decoding="async"></picture>
          <video src="${file('clip', 'mp4')}" width="${width}" height="${height}" muted loop playsinline preload="none"></video>
        </button>`;
}

function work(w: Work) {
  // The anchor sits before the section: a sticky section already on screen is no scroll target.
  return `<span class="anchor" id="${w.id}"></span>
    <section class="work${w.dark ? ' work--dark' : ''}" data-work="${w.id}" style="--ground:${w.ground};--ratio:${w.size[0] / w.size[1]};--more:${w.tells.length - 1}" aria-labelledby="${w.id}-name">
      <div class="work__in">
        <div class="work__text">
          <h2 id="${w.id}-name">${esc(w.name)}</h2>
          <p class="work__line">${t(w.line)}</p>
          <div class="tells">${w.tells.map((tell) => `<p class="tell"${tell.from === undefined ? '' : ` data-from="${tell.from}"`}>${t({ en: `${tell.en} `, zh: tell.zh })}</p>`).join('')}</div>
          <ul class="stack">${w.stack.map((name) => `<li>${tool(name)}</li>`).join('')}</ul>
          ${w.link ? `<a class="work__open" href="${w.link}" ${out}>${t(site.visit)}${arrow}</a>` : ''}
          ${w.note ? `<p class="work__note">${t(w.note)}</p>` : ''}
        </div>
        <div class="stage">
          ${me(w.id, 'work')}
          ${w.drawn ? screen(w, 'en') + screen(w, 'zh') : screen(w)}
        </div>
      </div>
    </section>`;
}

function agentSection() {
  const gates = agents.gates.map((g, i) => `
        <li class="gate" style="--i:${i}">${g.name === 'Tests' ? me('bug') : ''}<h3>${g.name}</h3><p>${t(g.line)}</p></li>`).join('');
  return `<section class="plain" id="agents" aria-labelledby="agents-title">
      <h2 id="agents-title">${t(agents.title)}</h2>
      <div class="run" data-seen>
        <div class="run__track" aria-hidden="true"><span class="token token--secret">${agents.secret}</span><span class="token--code">${me('robots')}</span>${me('stamp')}</div>
        <ol class="gates">${gates}
        </ol>
      </div>
    </section>`;
}

function toolSection() {
  const items = logos.map(([name]) => `
        <li>${tool(name)}</li>`).join('');
  return `<section class="plain" id="tools" aria-labelledby="tools-title">
      <h2 id="tools-title">${t(toolsTitle)}</h2>
      <div class="desk">${me('sleep')}${me('mug')}${me('plant')}</div>
      <ul class="tools">${items}
      </ul>
    </section>`;
}

function experienceSection() {
  const jobs = experience.jobs.map((j, i) => `
        <li class="job${j.months ? (j.months < 12 ? ' job--short' : '') : ' job--undated'}" style="--i:${i};--months:${j.months};--color:${j.color}">
          <div class="job__me">${j.me.map((name) => me(name)).join('')}</div>
          <button type="button" class="job__bar" aria-labelledby="job-${i}" disabled></button>
          <div class="job__text"><h3 id="job-${i}">${say(j.org)}</h3><p>${t(j.role)}</p><p>${say(j.when)}</p></div>
          <p class="job__story">${t(j.story)}</p>
        </li>`).join('');
  return `<section class="plain" id="experience" style="--jobs:${experience.jobs.length}" aria-labelledby="experience-title"><div class="hold">
      <h2 id="experience-title">${t(experience.title)}</h2>
      <ol class="jobs" data-seen>${jobs}
      </ol>
      <p class="also">${t(experience.education)}</p>
      <p class="also">${t(experience.languages)}</p>
    </div></section>`;
}

export function renderBody() {
  return `<a class="skip" href="#${works[0].id}">${t(site.skip)}</a>
  ${hero()}
  <main>
    <div class="works">
    ${works.map(work).join('\n    ')}
    </div>
    ${agentSection()}
    ${toolSection()}
    ${experienceSection()}
  </main>
  <footer class="end">
    ${me('bye')}${me('plane')}
    <p class="end__mail"><a href="mailto:${person.email}">${person.email}</a></p>
    <p class="links">${links}</p>
    <p class="end__note">${t(site.drawings)}</p>
  </footer>`;
}

export function renderHead(base: string) {
  const url = `https://outsider987.github.io${base}`;
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: person.name,
    jobTitle: person.role.en,
    email: `mailto:${person.email}`,
    url: 'https://outsider987.github.io/victor-site/',
    sameAs: [person.linkedin, person.github],
    address: { '@type': 'PostalAddress', addressCountry: 'TW' },
  };
  return `<title>${esc(site.title.en)}</title>
    <meta name="description" content="${esc(site.description.en)}">
    <meta property="og:type" content="website">
    <meta property="og:title" content="${esc(site.title.en)}">
    <meta property="og:description" content="${esc(site.description.en)}">
    <link rel="canonical" href="${url}">
    <meta property="og:url" content="${url}">
    <meta property="og:image" content="${url}og.jpg">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="${esc(person.name)}, ${esc(person.role.en)}, above a row of seven products">
    <meta name="twitter:card" content="summary_large_image">
    <script type="application/ld+json">${JSON.stringify(ld)}</script>`;
}
