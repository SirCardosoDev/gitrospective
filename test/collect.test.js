import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { collect } from '../src/collect.js';
import { computeStats } from '../src/stats.js';

test('counts early January 1st commits and ignores git stash', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gitrospective-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const git = (args, date = '2025-06-01T12:00:00-0300') => execFileSync(
    'git', ['-c', 'user.name=Me', '-c', 'user.email=me@x.dev', '-c', 'commit.gpgsign=false', ...args],
    { cwd: dir, stdio: 'ignore', env: { ...process.env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date } },
  );
  const write = (text) => fs.writeFileSync(path.join(dir, 'a.js'), text);
  const commit = (subject, date) => {
    write(subject);
    git(['add', '.']);
    git(['commit', '-m', subject], date);
  };

  git(['init']);
  commit('last year', '2024-12-31T23:59:00-0300');
  commit('happy new year', '2025-01-01T00:00:30-0300');
  commit('correção do login', '2025-03-01T12:00:00-0300');
  write('unfinished');
  git(['stash']);

  const commits = await collect({ repos: [dir], year: 2025 });
  assert.deepEqual(commits.map((c) => c.subject), ['happy new year', 'correção do login']);
  assert.equal(commits[0].hour, 0);
  assert.equal(computeStats(commits, { year: 2025 }).messages.fixes, 1);
});
