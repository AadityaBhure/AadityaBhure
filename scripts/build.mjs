// Draws every asset from config/ and data/activity.json, then updates README.md.
// Nothing is written unless every drawing passes its checks.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { drawStatistics, drawTerrain } from './draw/activity.mjs';
import { drawBanner } from './draw/banner.mjs';
import { DISCIPLINES, drawFooter, drawIcon, drawStatus } from './draw/furniture.mjs';
import { drawProject } from './draw/projects.mjs';
import { checkReadme, checkSvg } from './lib/check.mjs';
import { chooseLog } from './lib/log.mjs';
import { replaceSections, sections } from './lib/readme.mjs';

export const ROOT = fileURLToPath(new URL('..', import.meta.url));
const json = (root, file) => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));

export function drawAll(profile, projects, data) {
  const year = data.weeks.at(-1)?.at(-1)?.date.slice(0, 4) ?? '', files = {};
  for (const theme of ['dark', 'light']) {
    Object.assign(files, drawBanner(profile, theme), drawStatistics(data, theme), drawTerrain(data, theme), drawFooter(profile, year, theme));
    for (const project of projects) Object.assign(files, drawProject(project, theme));
    for (const level of ['research', 'prototype', 'development']) Object.assign(files, drawStatus(level, theme));
    for (const name of DISCIPLINES) Object.assign(files, drawIcon(name, theme));
  }
  return files;
}

export function build(root = ROOT) {
  const profile = json(root, 'config/profile.json'), data = json(root, 'data/activity.json');
  const files = drawAll(profile, json(root, 'config/projects.json'), data);
  const readmeFile = path.join(root, 'README.md');
  const readme = replaceSections(fs.readFileSync(readmeFile, 'utf8').replace(/\r\n/g, '\n'), sections(data, chooseLog(data.commits, profile.login, profile.log), profile.log.names));
  const problems = [...Object.entries(files).flatMap(([name, svg]) => checkSvg(name, svg)), ...checkReadme(readme, (file) => file.slice(7) in files)];
  if (problems.length) throw new Error(`Nothing was written:\n  ${problems.join('\n  ')}`);
  for (const [name, svg] of Object.entries(files)) {
    const target = path.join(root, 'assets', name);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, svg);
  }
  fs.writeFileSync(readmeFile, readme);
  return files;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(`Drew ${Object.keys(build()).length} assets.`);
