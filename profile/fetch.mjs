import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cfg = JSON.parse(await readFile(path.join(root, 'profile/config.json'), 'utf8'));
const output = path.join(root, 'profile/data/github.json');
const username = cfg.profile.username;
const token = process.env.GITHUB_TOKEN;
const today = new Date();
const from = new Date(Date.UTC(today.getUTCFullYear(), 0, 1)).toISOString();
const to = new Date(Date.UTC(today.getUTCFullYear() + 1, 0, 1)).toISOString();
const empty = { mode: 'sample', fetchedAt: null, year: today.getUTCFullYear(), contributions: [], totalContributions: null, currentStreak: null, longestStreak: null, longestStreakDates: null, commits: null, pullRequests: null, issues: null, stars: null, publicRepositories: null, followers: null, languages: [], notice: 'Sample data is shown until a successful GitHub GraphQL fetch is available.' };
if (!token) {
  await mkdir(path.dirname(output), { recursive: true });
  await writeFile(output, JSON.stringify(empty, null, 2));
  console.log('GITHUB_TOKEN is not set. Saved clearly labeled sample mode; no GitHub statistics were fabricated.');
  process.exit(0);
}

const query = 'query($login:String!,$from:DateTime!,$to:DateTime!,$cursor:String){user(login:$login){contributionsCollection(from:$from,to:$to){contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}} commitContributionsByRepository(maxRepositories:100){repository{nameWithOwner} contributions(first:100){totalCount}} pullRequestContributions(first:100){totalCount} issueContributions(first:100){totalCount}} repositories(first:100,after:$cursor,ownerAffiliations:OWNER,privacy:PUBLIC,orderBy:{field:UPDATED_AT,direction:DESC}){pageInfo{hasNextPage endCursor} nodes{nameWithOwner stargazerCount languages(first:20,orderBy:{field:SIZE,direction:DESC}){edges{size node{name}}}}} followers{totalCount}}}';
let cursor = null, data = null, repos = [], hasNextPage = true, followers = null;
try {
  while (hasNextPage) {
    const res = await fetch('https://api.github.com/graphql', { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', 'user-agent': 'nishan-profile-cards' }, body: JSON.stringify({ query, variables: { login: username, from, to, cursor } }) });
    const body = await res.json();
    if (!res.ok || body.errors?.length || !body.data?.user) throw new Error(body.errors?.map(e => e.message).join('; ') || `${res.status} ${res.statusText}`);
    const u = body.data.user; data ??= u.contributionsCollection; followers = u.followers.totalCount;
    repos.push(...u.repositories.nodes); hasNextPage = u.repositories.pageInfo.hasNextPage; cursor = u.repositories.pageInfo.endCursor;
  }
  const cc = data.contributionCalendar;
  const days = cc.weeks.flatMap(w => w.contributionDays).map(d => ({ date: d.date, count: d.contributionCount }));
  let best = 0, run = 0, bestEnd = -1, current = 0;
  for (let i = 0; i < days.length; i++) { if (days[i].count) { run++; if (run > best) { best = run; bestEnd = i; } } else run = 0; }
  for (let i = days.length - 1; i >= 0 && days[i].count; i--) current++;
  const langs = new Map(); for (const repo of repos) for (const e of repo.languages.edges) langs.set(e.node.name, (langs.get(e.node.name) || 0) + e.size);
  const commits = data.commitContributionsByRepository.reduce((s, r) => s + r.contributions.totalCount, 0);
  const stars = repos.reduce((s, r) => s + r.stargazerCount, 0);
  const result = { mode: 'live', fetchedAt: new Date().toISOString(), year: today.getUTCFullYear(), contributions: days, totalContributions: cc.totalContributions, currentStreak: current, longestStreak: best, longestStreakDates: best ? { start: days[bestEnd - best + 1]?.date, end: days[bestEnd]?.date } : null, commits, pullRequests: data.pullRequestContributions.totalCount, issues: data.issueContributions.totalCount, stars, publicRepositories: repos.length, followers, languages: [...langs].map(([name, bytes]) => ({ name, bytes })).sort((a, b) => b.bytes - a.bytes), notice: null };
  await mkdir(path.dirname(output), { recursive: true }); await writeFile(output, JSON.stringify(result, null, 2));
  console.log(`Saved live GitHub data for ${username}: ${repos.length} public repositories, ${days.length} contribution days.`);
} catch (error) {
  await mkdir(path.dirname(output), { recursive: true });
  await writeFile(output, JSON.stringify({ ...empty, error: String(error.message), notice: 'Sample mode: the latest live fetch failed. Values are null, not estimates.' }, null, 2));
  console.error(`GitHub fetch failed; sample mode saved safely: ${error.message}`);
  process.exitCode = 1;
}
