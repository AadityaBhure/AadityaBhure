// Daily job: read public activity, keep it only if something meaningful changed, redraw.
// If GitHub cannot be read, this stops before touching any file.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT, build } from './build.mjs';
import { readActivity } from './lib/github.mjs';
import { chooseLog } from './lib/log.mjs';

/** The calendar slides every day. Only its first week and its active days count as news. */
export function signature(data, profile) {
  return JSON.stringify([data.weeks[0]?.[0]?.date, data.weeks.flat().filter((d) => d.count).map((d) => [d.date, d.count]), data.years, data.repositories, data.languages.map((l) => l.name + Math.round(l.bytes / 1024)), chooseLog(data.commits, profile.login, profile.log)]);
}

export async function refresh(root = ROOT, options = {}) {
  const file = path.join(root, 'data/activity.json'), profile = JSON.parse(fs.readFileSync(path.join(root, 'config/profile.json'), 'utf8'));
  const next = await readActivity(profile.login, options);
  // Only the chosen log entries are stored, so no other commit text is kept in the repository.
  const kept = new Set(chooseLog(next.commits, profile.login, profile.log).map((e) => e.url));
  next.commits = next.commits.filter((c) => kept.has(c.url));
  const previous = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
  const changed = !previous || signature(previous, profile) !== signature(next, profile);
  if (changed) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, `${JSON.stringify(next)}\n`); }
  build(root);
  return changed;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const token = process.env.GITHUB_TOKEN;
  if (!token) { console.error('Set GITHUB_TOKEN first.'); process.exit(1); }
  try { console.log(await refresh(ROOT, { token }) ? 'Activity changed; redrawn.' : 'No new activity.'); } catch (error) { console.error(`::error::${error.message}`); process.exit(1); }
}
