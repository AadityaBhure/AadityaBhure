// Reads public activity with one GraphQL query plus one for yearly totals.
const ENDPOINT = 'https://api.github.com/graphql';

const PROFILE = `query($login: String!) { user(login: $login) {
  contributionsCollection { contributionYears contributionCalendar { weeks { contributionDays { date contributionCount weekday } } } }
  repositories(first: 100, ownerAffiliations: OWNER, privacy: PUBLIC, orderBy: { field: PUSHED_AT, direction: DESC }) {
    totalCount
    nodes { name url isFork isPrivate
      languages(first: 20) { edges { size node { name } } }
      defaultBranchRef { target { ... on Commit { history(first: 25) { nodes { oid url committedDate message parents { totalCount } author { user { login } } } } } } } }
  } } }`;

export async function query(text, variables, { token, fetcher = fetch, attempts = 3, pause = 2000 } = {}) {
  let problem;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const response = await fetcher(ENDPOINT, { method: 'POST', headers: { authorization: `bearer ${token}`, 'content-type': 'application/json', 'user-agent': 'profile-refresh' }, body: JSON.stringify({ query: text, variables }), signal: AbortSignal.timeout(20000) });
      if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
      const { data, errors } = await response.json();
      if (errors?.length || !data?.user) throw new Error(errors?.[0]?.message ?? 'GitHub returned no user');
      return data.user;
    } catch (error) {
      problem = error;
      if (attempt < attempts) await new Promise((done) => setTimeout(done, pause * attempt));
    }
  }
  throw new Error(`Could not read GitHub after ${attempts} attempts: ${problem.message}`);
}

/** Notebook output would swamp the byte counts, so notebooks are left out. */
export function normalise(user, yearly) {
  const own = user.repositories.nodes.filter((r) => !r.isPrivate), sizes = new Map();
  for (const repo of own.filter((r) => !r.isFork)) for (const { size, node } of repo.languages.edges) if (node.name !== 'Jupyter Notebook') sizes.set(node.name, (sizes.get(node.name) ?? 0) + size);
  return {
    weeks: user.contributionsCollection.contributionCalendar.weeks.map((w) => w.contributionDays.map((d) => ({ date: d.date, weekday: d.weekday, count: d.contributionCount }))),
    years: yearly,
    repositories: user.repositories.totalCount,
    languages: [...sizes].map(([name, bytes]) => ({ name, bytes })).sort((a, b) => b.bytes - a.bytes || a.name.localeCompare(b.name)),
    commits: own.filter((r) => !r.isFork).flatMap((repo) => (repo.defaultBranchRef?.target?.history?.nodes ?? []).map((c) => ({ repository: repo.name, repositoryUrl: repo.url, url: c.url, date: c.committedDate.slice(0, 10), headline: c.message.split('\n')[0].trim(), merge: c.parents.totalCount > 1, author: c.author?.user?.login ?? null }))),
  };
}

export async function readActivity(login, options) {
  const user = await query(PROFILE, { login }, options);
  const years = [...user.contributionsCollection.contributionYears].sort();
  const fields = years.map((y) => `y${y}: contributionsCollection(from: "${y}-01-01T00:00:00Z", to: "${y}-12-31T23:59:59Z") { contributionCalendar { totalContributions } }`).join(' ');
  const totals = years.length ? await query(`query($login: String!) { user(login: $login) { ${fields} } }`, { login }, options) : {};
  return normalise(user, years.map((year) => ({ year, count: totals[`y${year}`].contributionCalendar.totalContributions })));
}
