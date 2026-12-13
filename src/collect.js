// Reads commits straight from local git repositories. Nothing leaves the machine.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs/promises';
import path from 'node:path';

const exec = promisify(execFile);
const RS = '\x1e'; // record separator between commits
const US = '\x1f'; // unit separator between fields

async function git(cwd, args) {
  const { stdout } = await exec('git', ['-c', 'core.quotepath=off', ...args], {
    cwd,
    maxBuffer: 1024 * 1024 * 1024,
    windowsHide: true,
  });
  return stdout;
}

async function exists(p) {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

export async function gitConfig(key, cwd = process.cwd()) {
  try {
    return (await git(cwd, ['config', '--get', key])).trim() || null;
  } catch {
    return null;
  }
}

async function enclosingRepo(dir) {
  try {
    return path.resolve((await git(dir, ['rev-parse', '--show-toplevel'])).trim());
  } catch {
    return null;
  }
}

const SKIP_DIRS = new Set([
  'node_modules', 'vendor', 'dist', 'build', 'out', 'target', 'venv', '.venv', '__pycache__',
  'Library', 'AppData', 'Applications', '$Recycle.Bin', 'Windows', 'Program Files',
  'Program Files (x86)', 'ProgramData', 'System Volume Information',
]);

/**
 * Finds git repositories under `root`. If `root` itself is a repository it is
 * returned on its own; otherwise the tree is scanned up to `maxDepth` levels.
 */
export async function findRepos(root, maxDepth = 4) {
  root = path.resolve(root);
  if (await exists(path.join(root, '.git'))) return [root];

  const found = [];
  let level = [root];
  for (let depth = 0; depth < maxDepth && level.length; depth++) {
    const next = [];
    await Promise.all(
      level.map(async (dir) => {
        let entries;
        try {
          entries = await fs.readdir(dir, { withFileTypes: true });
        } catch {
          return;
        }
        for (const e of entries) {
          if (!e.isDirectory() || e.name.startsWith('.') || SKIP_DIRS.has(e.name)) continue;
          const full = path.join(dir, e.name);
          if (await exists(path.join(full, '.git'))) found.push(full);
          else next.push(full);
        }
      }),
    );
    level = next;
  }

  if (!found.length) {
    const parent = await enclosingRepo(root);
    if (parent) return [parent];
  }
  return found.sort();
}

function resolveRename(p) {
  // "src/{old => new}/file.js" or "old.js => new.js"
  if (!p.includes(' => ')) return p;
  const brace = p.match(/^(.*)\{(.*) => (.*)\}(.*)$/);
  if (brace) return (brace[1] + brace[3] + brace[4]).replace(/\/\//g, '/');
  return p.split(' => ').pop();
}

function parseLog(stdout, repo) {
  const commits = [];
  for (const chunk of stdout.split(RS)) {
    if (!chunk.trim()) continue;
    const lines = chunk.split('\n');
    const [hash, name, email, iso, ...rest] = lines[0].split(US);
    const subject = rest.join(' ').trim();
    // iso looks like 2026-03-14T23:41:07-03:00 : keep the author's own wall clock.
    const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(iso || '');
    if (!m) continue;
    const [, y, mo, d, h, mi] = m;
    const files = [];
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      if (!line) continue;
      const parts = line.split('\t');
      if (parts.length < 3) continue;
      const added = parts[0] === '-' ? 0 : Number(parts[0]) || 0;
      const deleted = parts[1] === '-' ? 0 : Number(parts[1]) || 0;
      let file = parts.slice(2).join('\t');
      if (file.startsWith('"') && file.endsWith('"')) file = file.slice(1, -1);
      files.push({ path: resolveRename(file), added, deleted, binary: parts[0] === '-' });
    }
    const weekdaySun0 = new Date(Date.UTC(+y, +mo - 1, +d)).getUTCDay();
    commits.push({
      repo,
      hash,
      name,
      email: (email || '').toLowerCase(),
      iso,
      date: `${y}-${mo}-${d}`,
      year: +y,
      month: +mo - 1,
      hour: +h,
      minute: +mi,
      weekday: (weekdaySun0 + 6) % 7, // 0 = Monday
      ts: Date.parse(iso),
      subject,
      files,
    });
  }
  return commits;
}

/**
 * Collects the commits authored in `year` by any of `authors` (emails or names).
 * When `authors` is empty every author is included (team mode).
 */
export async function collect({ repos, year, authors = [] }) {
  const want = new Set(authors.map((a) => a.toLowerCase()));
  const since = `${year}-01-01`;
  const all = [];
  const seen = new Set();
  const repoNames = new Map();

  await Promise.all(
    repos.map(async (repoPath) => {
      let out;
      try {
        out = await git(repoPath, [
          'log', '--all', '--no-merges', `--since=${since}`, '--numstat', '--no-color',
          `--pretty=format:${RS}%H${US}%an${US}%ae${US}%aI${US}%s`,
        ]);
      } catch {
        return; // empty repo, no commits, broken repo... just skip it
      }
      let name = path.basename(repoPath);
      if (repoNames.has(name) && repoNames.get(name) !== repoPath) name = `${name} (${path.basename(path.dirname(repoPath))})`;
      repoNames.set(name, repoPath);
      for (const c of parseLog(out, name)) {
        if (c.year !== year) continue;
        if (want.size && !want.has(c.email) && !want.has((c.name || '').toLowerCase())) continue;
        const key = `${c.email}|${c.iso}|${c.subject}`;
        if (seen.has(key)) continue; // same commit on several branches / clones
        seen.add(key);
        all.push(c);
      }
    }),
  );

  return all.sort((a, b) => a.ts - b.ts);
}
