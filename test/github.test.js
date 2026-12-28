import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { githubStats, parseLogin } from '../src/github.js';

function item(sha, date, message, repo = 'me/app') {
  const [owner, name] = repo.split('/');
  return { sha, commit: { message, author: { date, email: 'secret@x.dev' } }, repository: { name, full_name: repo, owner: { login: owner } } };
}

/** Replaces fetch with canned answers: path prefix -> body, or { status, headers }. */
function mockApi(t, routes) {
  t.mock.method(globalThis, 'fetch', async (url) => {
    const path = url.replace('https://api.github.com', '');
    const key = Object.keys(routes).find((k) => path.startsWith(k));
    const answer = typeof routes[key] === 'function' ? routes[key](path) : routes[key];
    if (!answer) return new Response('{}', { status: 404 });
    return answer.status ? new Response('{}', answer) : new Response(JSON.stringify(answer));
  });
}

test('accepts usernames and profile links only', () => {
  assert.equal(parseLogin(' @octocat '), 'octocat');
  assert.equal(parseLogin('https://github.com/octocat?tab=repositories'), 'octocat');
  assert.equal(parseLogin('me repo:other/secret'), null);
  assert.equal(parseLogin(''), null);
});

test('builds the story from public commits', async (t) => {
  mockApi(t, {
    '/users/me': { login: 'me', name: 'Me' },
    '/search/commits': { total_count: 5, items: [
      item('d', '2026-01-01T02:00:00.000+09:00', 'too early in UTC, right year here', 'org/lib'),
      item('c', '2026-05-02T23:30:00.000-03:00', 'fix: b\n\nbody'),
      item('b', '2026-05-01T10:00:00.000-03:00', 'feat: a'),
      item('b', '2026-05-01T10:00:00.000-03:00', 'feat: a', 'copycat/app'),
      item('a', '2025-12-31T23:00:00.000-03:00', 'last year'),
    ] },
    '/repos/me/app/languages': { JavaScript: 75, CSS: 25 },
    '/repos/org/lib/languages': { Go: 10 },
  });
  const s = await githubStats('me', { year: 2026, lang: 'en' });
  assert.equal(s.totals.commits, 3);
  assert.equal(s.latestNight.time, '02:00');
  assert.equal(s.messages.shortest.subject, 'fix: b');
  assert.deepEqual(s.topRepos.map((r) => r.name), ['app', 'org/lib']);
  assert.deepEqual(s.languages.map((l) => [l.name, l.share]), [['JavaScript', 0.5], ['Go', 1 / 3], ['CSS', 1 / 6]]);
  assert.equal(s.partial, undefined);
  assert.ok(!JSON.stringify(s).includes('secret@x.dev'), 'emails must not reach the story');
});

test('keeps going when GitHub stops answering halfway', async (t) => {
  mockApi(t, {
    '/users/me': { login: 'me' },
    '/search/commits': (path) => (path.endsWith('page=1')
      ? { total_count: 300, items: [item('a', '2026-05-01T10:00:00Z', 'feat: a')] }
      : { status: 403 }),
  });
  const s = await githubStats('me', { year: 2026, lang: 'en' });
  assert.equal(s.partial, true);
  assert.equal(s.first, null);
  assert.deepEqual(s.languages, []);
});

test('explains what went wrong', async (t) => {
  const run = () => githubStats('me', { year: 2026, lang: 'en' });
  await assert.rejects(githubStats('not a user', { year: 2026 }), { code: 'invalid' });
  mockApi(t, {});
  await assert.rejects(run(), { code: 'notFound' });
  mockApi(t, { '/users/me': { login: 'me' }, '/search/commits': { total_count: 0, items: [] } });
  await assert.rejects(run(), { code: 'empty' });
  mockApi(t, { '/users/me': { status: 403, headers: { 'x-ratelimit-reset': '1700000000' } } });
  await assert.rejects(run(), { code: 'rateLimit', resetAt: new Date(1700000000000) });
});

test('the website has the same code as src/ (npm run build:web)', () => {
  for (const f of ['github.js', 'stats.js', 'languages.js', 'story.js', 'template.html']) {
    assert.equal(fs.readFileSync(`docs/github/lib/${f}`, 'utf8'), fs.readFileSync(`src/${f}`, 'utf8'), f);
  }
});
