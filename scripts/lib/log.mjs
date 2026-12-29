// Chooses the engineering log: the newest worthwhile commit from each repository.
const TRIVIAL = /^(update|create|delete|rename|add files|initial commit|first commit|merge|bump|revert|wip|test|fix(es)?|new fix|changes?|commit(ted)?)\b[\s\S]{0,24}$|^update (readme|license|author)|^describe your changes|^refresh activity/i;
const LIMIT = 72;

export function tidy(headline) {
  let s = headline.replace(/^[a-z][a-z ]{1,14}(\([^)]*\))?!?:\s+/, '').replace(/\s*\([^)]*\)?\s*$/, '').replace(/[.…]+$/, '').trim();
  if (s.length > LIMIT) s = `${s.slice(0, LIMIT).replace(/\s+\S*$/, '')}…`;
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function chooseLog(commits, login, { entries, ignoreRepositories, ignoreTypes }) {
  const ignored = new RegExp(`^(${ignoreTypes.join('|')})(\\([^)]*\\))?!?:`, 'i'), seen = new Set(), chosen = [];
  for (const commit of [...commits].sort((a, b) => b.date.localeCompare(a.date))) {
    if (seen.has(commit.repository) || ignoreRepositories.includes(commit.repository) || commit.author !== login || commit.merge) continue;
    const words = tidy(commit.headline);
    if (ignored.test(commit.headline) || TRIVIAL.test(commit.headline) || words.length < 15) continue;
    seen.add(commit.repository);
    chosen.push({ date: commit.date, repository: commit.repository, repositoryUrl: commit.repositoryUrl, url: commit.url, text: words });
    if (chosen.length === entries) break;
  }
  return chosen;
}
