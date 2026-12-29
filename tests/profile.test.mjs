import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { ROOT, build, drawAll } from '../scripts/build.mjs';
import { summarise } from '../scripts/draw/activity.mjs';
import { checkReadme, checkSvg } from '../scripts/lib/check.mjs';
import { normalise, query } from '../scripts/lib/github.mjs';
import { chooseLog, tidy } from '../scripts/lib/log.mjs';
import { plain, replaceSections } from '../scripts/lib/readme.mjs';
import { measure, text } from '../scripts/lib/svg.mjs';
import { refresh } from '../scripts/refresh.mjs';

const json = (file) => JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8'));
const profile = json('config/profile.json'), projects = json('config/projects.json'), LOGIN = profile.login;

/** A made-up calendar: 53 weeks from Sunday 5 January 2025. */
function calendar(countFor) {
  const start = Date.UTC(2025, 0, 5);
  return Array.from({ length: 53 }, (_, w) => Array.from({ length: 7 }, (_, d) => ({ date: new Date(start + (w * 7 + d) * 864e5).toISOString().slice(0, 10), weekday: d, count: countFor(w * 7 + d) })));
}
const sample = (countFor = (i) => (i % 9 ? 0 : i % 13)) => ({ weeks: calendar(countFor), years: [{ year: 2024, count: 3 }, { year: 2025, count: 9 }], repositories: 4, languages: [{ name: 'Python', bytes: 900 }, { name: 'C', bytes: 100 }], commits: [] });
const commit = (repository, headline, extra = {}) => ({ repository, repositoryUrl: `https://github.com/x/${repository}`, url: `https://github.com/x/${repository}/commit/${headline.length}`, date: '2025-06-01', headline, merge: false, author: LOGIN, ...extra });

/** Copy of the repository in a temporary folder. */
function copy(t) {
  const root = fs.mkdtempSync(path.join(process.env.PROFILE_TEST_TMP ?? os.tmpdir(), 'profile-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const item of ['README.md', 'config', 'data', 'assets']) fs.cpSync(path.join(ROOT, item), path.join(root, item), { recursive: true });
  return root;
}
const snapshot = (root) => Object.fromEntries(fs.readdirSync(root, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => { const f = path.join(e.parentPath, e.name); return [path.relative(root, f), fs.readFileSync(f, 'utf8')]; }));
const answer = (data) => {
  const user = { contributionsCollection: { contributionYears: [2025], contributionCalendar: { weeks: data.weeks.map((w) => ({ contributionDays: w.map((d) => ({ date: d.date, weekday: d.weekday, contributionCount: d.count })) })) } }, repositories: { totalCount: 1, nodes: [{ name: 'demo', url: 'https://github.com/x/demo', isFork: false, isPrivate: false, languages: { edges: [{ size: 10, node: { name: 'Python' } }] }, defaultBranchRef: { target: { history: { nodes: [{ oid: '1', url: 'https://github.com/x/demo/commit/1', committedDate: '2025-06-01T00:00:00Z', message: 'feat: draw the harbour lights\n\nbody', parents: { totalCount: 1 }, author: { user: { login: LOGIN } } }] } } } }] } };
  return async (_, request) => ({ ok: true, json: async () => ({ data: { user: JSON.parse(request.body).query.includes('y2025:') ? { y2025: { contributionCalendar: { totalContributions: 9 } } } : user } }) });
};

test('every drawing is valid for full, empty, single-day and very busy years', () => {
  for (const data of [json('data/activity.json'), sample(), sample(() => 0), sample((i) => (i === 200 ? 1 : 0)), sample(() => 4000), { ...sample(), languages: [], weeks: calendar(() => 1).slice(-3) }]) {
    for (const [name, svg] of Object.entries(drawAll(profile, projects, data))) assert.deepEqual(checkSvg(name, svg), []);
  }
});

test('drawing twice gives identical files', () => assert.deepEqual(drawAll(profile, projects, sample()), drawAll(profile, projects, sample())));

test('a missing calendar still draws a message', () => {
  for (const [name, svg] of Object.entries(drawAll(profile, projects, { weeks: [], years: [], repositories: 0, languages: [], commits: [] }))) assert.deepEqual(checkSvg(name, svg), []);
});

test('project text fits its card', () => {
  for (const p of projects) {
    assert.ok(measure(p.name, 23, 'head') <= 416, p.name);
    for (const line of p.lines) assert.ok(measure(line, 15) <= 416, line);
    assert.ok(measure(p.category, 13.5, 'strong') + measure(p.status, 13.5, 'strong') < 400, p.name);
  }
});

test('totals, peak and months come from the calendar', () => {
  const s = summarise(sample((i) => (i === 100 ? 7 : i === 101 ? 2 : 0)));
  assert.equal(s.total, 9); assert.equal(s.active, 2); assert.equal(s.peak.date, '2025-04-15'); assert.equal(s.busiest.long, 'April'); assert.equal(s.months.length, 12);
});

test('lettering has no fallback fonts and unknown characters do not break it', () => {
  assert.match(text(0, 0, 10, 'Ship 8°'), /<path/); assert.match(text(0, 0, 10, '船'), /<path/); assert.equal(text(0, 0, 10, ''), '');
});

test('the log keeps real work and drops noise', () => {
  const log = chooseLog([commit('a', 'Update README.md'), commit('b', 'docs: explain the whole build process'), commit('c', 'Add files via upload'), commit('d', 'feat(sea): add foam behind the propeller'), commit('d', 'feat: an older change in the same place', { date: '2025-01-01' }), commit('e', 'Merge a long running branch into main', { merge: true }), commit('f', 'feat: bump twelve packages at once', { author: 'dependabot[bot]' }), commit(LOGIN, 'feat: change the profile header'), commit('g', 'chore: refresh activity')], LOGIN, profile.log);
  assert.deepEqual(log.map((e) => [e.repository, e.text]), [['d', 'Add foam behind the propeller']]);
});

test('long messages are cut at a word', () => { const s = tidy(`feat: ${'harbour '.repeat(20)}`); assert.ok(s.length <= 73 && s.endsWith('harbour…')); });

test('commit text cannot inject Markdown, HTML or mentions', () => assert.doesNotMatch(plain('<img src=x> | [a](b) @someone `x` **y**'), /[<>|`*[\]@]/));

test('private repositories never reach the snapshot', () => {
  const node = (name, isPrivate) => ({ name, url: name, isFork: false, isPrivate, languages: { edges: [{ size: 1, node: { name: `lang-${name}` } }] }, defaultBranchRef: { target: { history: { nodes: [{ url: name, committedDate: '2025-01-01T', message: name, parents: { totalCount: 1 }, author: null }] } } } });
  const out = JSON.stringify(normalise({ contributionsCollection: { contributionCalendar: { weeks: [] } }, repositories: { totalCount: 1, nodes: [node('open', false), node('secret', true)] } }, []));
  assert.ok(out.includes('open') && !out.includes('secret'));
});

test('only the marked parts of the README change', () => {
  assert.equal(replaceSections('mine\n<!-- log:start -->\nold\n<!-- log:end -->\nalso mine', { log: 'new' }), 'mine\n<!-- log:start -->\nnew\n<!-- log:end -->\nalso mine');
  assert.throws(() => replaceSections('no markers', { log: 'new' }), /markers/);
});

test('refresh redraws once, then stays quiet', async (t) => {
  const root = copy(t), options = { token: 'test', fetcher: answer(sample()), pause: 0 };
  assert.equal(await refresh(root, options), true);
  const first = snapshot(root);
  assert.match(first['README.md'], /Draw the harbour lights/);
  assert.equal(await refresh(root, options), false);
  assert.deepEqual(snapshot(root), first);
  const quiet = sample(); quiet.weeks.at(-1).pop();
  assert.equal(await refresh(root, { ...options, fetcher: answer(quiet) }), false, 'an empty day is not news');
});

test('when GitHub fails, no file is touched', async (t) => {
  const root = copy(t), before = snapshot(root); let calls = 0;
  await assert.rejects(refresh(root, { token: 'test', pause: 0, fetcher: async () => { calls++; return { ok: false, status: 502 }; } }), /502/);
  assert.equal(calls, 3); assert.deepEqual(snapshot(root), before);
});

test('GraphQL errors are treated as failures', () => assert.rejects(query('q', {}, { token: 'test', pause: 0, fetcher: async () => ({ ok: true, json: async () => ({ errors: [{ message: 'limited' }] }) }) }), /limited/));

test('a broken drawing stops the build before anything is written', (t) => {
  const root = copy(t), file = path.join(root, 'README.md');
  fs.writeFileSync(file, `${fs.readFileSync(file, 'utf8')}<img src="assets/none.svg" alt="">`);
  const before = snapshot(root);
  assert.throws(() => build(root), /none\.svg/); assert.deepEqual(snapshot(root), before);
});

test('the checks notice bad files', () => {
  assert.ok(checkSvg('x', '<svg xmlns="http://www.w3.org/2000/svg"><title id="t">x</title><script></script></svg>').length);
  assert.ok(checkSvg('x', '<svg xmlns="http://www.w3.org/2000/svg"><title id="t">x</title><g></svg>').length);
  assert.ok(checkReadme('<img src="assets/a.svg">', () => true).length);
});

test('nothing secret or personal is in the repository', () => {
  for (const [name, content] of Object.entries(snapshot(ROOT))) if (!/^(\.git|node_modules|\.preview)[\\/]/.test(name)) assert.doesNotMatch(content, /gh[pousr]_[A-Za-z0-9]{20}|github_pat_\w{20}|[\w.]+@(gmail|outlook|yahoo)\.com/, name);
});
