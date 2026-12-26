// Cuts the stills the page uses: node tools/build-assets.mjs
// Run after tools/capture/clips.py, which writes each clip and its poster. Needs ImageMagick.
import { execFileSync } from 'node:child_process';

const OUT = new URL('../public/works/', import.meta.url).pathname;
const CAP = new URL('./capture/out/', import.meta.url).pathname;
const convert = (...args) => execFileSync('convert', args, { stdio: 'inherit' });
const WEBP = ['-strip', '-quality', '84'];

// Small copies for the strips on the first screen.
for (const still of ['cypherlab/markets', 'mediconcen/portal', 'vote/poster', '3ccash/poster', 'temple/poster', 'xiyou/poster', 'betcorgi/poster']) {
  convert(`${OUT}${still}.webp`, '-resize', '1024x', ...WEBP, `${OUT}${still}@1k.webp`);
}
// Phones get a 4:5 cut of the part worth seeing, or a real phone capture (live-sites.mjs).
for (const [from, crop, to] of [
  [`${OUT}cypherlab/markets.webp`, '720x900+40+30', 'cypherlab/phone'],
  [`${OUT}mediconcen/portal.webp`, '880x1100+560+150', 'mediconcen/phone'],
  [`${OUT}vote/poster.webp`, '640x800+90+170', 'vote/phone'],
  [`${OUT}xiyou/poster.webp`, '720x900+330+0', 'xiyou/phone'],
  [`${CAP}casino-m.png`, '1170x1462+0+0', 'betcorgi/phone'],
  [`${CAP}3ccash-m.png`, '1170x1462+0+0', '3ccash/phone'],
  [`${CAP}temple-m.png`, '1170x1462+0+0', 'temple/phone'],
]) {
  convert(from, '-crop', crop, '+repage', '-resize', '640x800!', ...WEBP, `${OUT}${to}.webp`);
}
