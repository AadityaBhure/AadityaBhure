// Rewrites only the parts of README.md that sit between the generated markers.
import { spokenDate, summarise } from '../draw/activity.mjs';

const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** Commit messages are outside text: neutralise Markdown, HTML and mentions. */
export const plain = (value) => String(value).replace(/@/g, '').replace(/[&<>|`*_[\]\\~$]/g, (c) => `&#${c.charCodeAt(0)};`);
const attribute = (value) => String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export const picture = (folder, alt) => `<picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="assets/${folder}/narrow-dark.svg">
  <source media="(max-width: 600px)" srcset="assets/${folder}/narrow-light.svg">
  <source media="(prefers-color-scheme: dark)" srcset="assets/${folder}/wide-dark.svg">
  <img src="assets/${folder}/wide-light.svg" width="100%" alt="${attribute(alt)}">
</picture>`;

export function sections(data, log, names) {
  const s = summarise(data);
  return {
    output: picture('statistics', `${s.total} contributions in the past year on ${s.active} active days, across ${data.repositories} public repositories.${s.busiest ? ` Busiest month: ${s.busiest.long}, with ${s.busiest.count}.` : ''} Main languages: ${s.languages.slice(0, 4).map((l) => `${l.name} ${Math.round(l.share)}%`).join(', ') || 'not available'}.`),
    year: picture('terrain', s.peak ? `Block model of the past year's contributions. The tallest block is ${s.peak.count} on ${spokenDate(s.peak.date)}.` : 'No contributions to show yet.'),
    log: log.length ? ['| Date | Change |', '| :-- | :-- |', ...log.map((e) => `| ${+e.date.slice(8)}&nbsp;${SHORT[+e.date.slice(5, 7) - 1]} | **[${plain(names[e.repository] ?? e.repository)}](${e.repositoryUrl})**<br>[${plain(e.text)}](${e.url}) |`)].join('\n') : 'No public changes to show yet.',
  };
}

export function replaceSections(readme, parts) {
  for (const [name, content] of Object.entries(parts)) {
    const start = `<!-- ${name}:start -->`, end = `<!-- ${name}:end -->`, from = readme.indexOf(start), to = readme.indexOf(end);
    if (from < 0 || to < from) throw new Error(`README.md has lost its ${name} markers`);
    readme = `${readme.slice(0, from + start.length)}\n${content}\n${readme.slice(to)}`;
  }
  return readme;
}
