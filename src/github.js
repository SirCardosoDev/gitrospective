// Builds the stats from GitHub's public API, for the website (docs/github).
// Runs in the browser without a token, so it only ever sees public commits.
import { computeStats, wallClock } from './stats.js';
import { languageColor } from './languages.js';

const API = 'https://api.github.com';
const PAGE = 100;
const MAX_PAGES = 10; // GitHub's commit search never returns more than 1000 results
const LANGUAGE_REPOS = 5; // one request each, and visitors only get 60 per hour

/** `code` is one of: invalid, notFound, empty, rateLimit, network. */
export class GithubError extends Error {
  constructor(code, resetAt = null) {
    super(code);
    this.code = code;
    this.resetAt = resetAt;
  }
}

async function get(path) {
  let res;
  try {
    res = await fetch(API + path);
    if (res.ok) return await res.json();
  } catch {
    throw new GithubError('network');
  }
  if (res.status === 404 || res.status === 422) throw new GithubError('notFound');
  if (res.status === 403 || res.status === 429) {
    const reset = Number(res.headers.get('x-ratelimit-reset'));
    throw new GithubError('rateLimit', reset ? new Date(reset * 1000) : null);
  }
  throw new GithubError('network');
}

/** Accepts "user", "@user" or a profile URL. Returns null when it can't be a GitHub username. */
export function parseLogin(input) {
  const login = String(input || '').trim()
    .replace(/^(https?:\/\/)?(www\.)?github\.com\//i, '').replace(/^@/, '').replace(/[/?#].*$/, '');
  return /^[a-z\d][a-z\d-]{0,38}$/i.test(login) ? login : null;
}

async function fetchCommits(login, year, onProgress) {
  // One extra day on each side: the search uses UTC, the story uses the author's own clock.
  const q = encodeURIComponent(`author:${login} merge:false author-date:${year - 1}-12-31..${year + 1}-01-01`);
  const commits = new Map();
  const repos = new Map(); // name shown in the story -> owner/name
  let total = 1;
  let received = 0;
  let interrupted = false;
  for (let page = 1; page <= MAX_PAGES && received < total; page++) {
    let data;
    try {
      data = await get(`/search/commits?q=${q}&sort=author-date&order=desc&per_page=${PAGE}&page=${page}`);
    } catch (err) {
      if (page === 1) throw err;
      interrupted = true;
      break; // tell the story with what we already have
    }
    if (!data.items.length) break;
    total = data.total_count;
    received += data.items.length;
    for (const { sha, commit, repository } of data.items) {
      const iso = commit.author.date;
      const clock = wallClock(iso);
      if (!clock || clock.year !== year) continue;
      const own = repository.owner.login.toLowerCase() === login.toLowerCase();
      if (commits.has(sha) && !own) continue; // copies of a repo share commits: prefer the user's own
      const repo = own ? repository.name : repository.full_name;
      repos.set(repo, repository.full_name);
      commits.set(sha, { repo, hash: sha, iso, ...clock, subject: commit.message.split('\n')[0].trim(), files: [] });
    }
    onProgress(Math.min(received, total), total);
  }
  return {
    commits: [...commits.values()].sort((a, b) => a.ts - b.ts),
    repos,
    partial: interrupted || total > MAX_PAGES * PAGE,
  };
}

/** Languages of the repositories with the most commits, weighted by commits. */
async function fetchLanguages(topRepos, repos) {
  const shares = new Map();
  let weight = 0;
  await Promise.all(topRepos.slice(0, LANGUAGE_REPOS).map(async ({ name, commits }) => {
    const bytes = await get(`/repos/${repos.get(name)}/languages`).catch(() => ({}));
    const sum = Object.values(bytes).reduce((s, n) => s + n, 0);
    if (!sum) return;
    weight += commits;
    for (const [lang, n] of Object.entries(bytes)) shares.set(lang, (shares.get(lang) || 0) + (commits * n) / sum);
  }));
  return [...shares.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6)
    .map(([name, share]) => ({ name, share: share / weight, color: languageColor(name) }));
}

export async function githubStats(input, { year, lang, onProgress = () => {} }) {
  const login = parseLogin(input);
  if (!login) throw new GithubError('invalid');
  const user = await get(`/users/${login}`);
  const { commits, repos, partial } = await fetchCommits(user.login, year, onProgress);
  if (!commits.length) throw new GithubError('empty');

  const stats = computeStats(commits, { year, name: user.name || user.login, lang });
  stats.source = 'github';
  stats.languages = await fetchLanguages(stats.topRepos, repos);
  if (partial) {
    stats.partial = true;
    stats.first = null; // the real first commit of the year is older than what we got
  }
  return stats;
}
