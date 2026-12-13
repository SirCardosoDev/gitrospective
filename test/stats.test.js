import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeStats } from '../src/stats.js';
import { renderHtml } from '../src/render.js';
import { languageOf, isIgnoredPath } from '../src/languages.js';
import { demoCommits } from '../src/demo.js';

function commit(date, time, subject, files = [], repo = 'repo') {
  const [y, mo, d] = date.split('-').map(Number);
  const [h, mi] = time.split(':').map(Number);
  return {
    repo, hash: Math.random().toString(16).slice(2), name: 'Me', email: 'me@x.dev',
    iso: `${date}T${time}:00Z`, date, year: y, month: mo - 1, hour: h, minute: mi,
    weekday: (new Date(Date.UTC(y, mo - 1, d)).getUTCDay() + 6) % 7,
    ts: Date.UTC(y, mo - 1, d, h, mi), subject,
    files: files.map(([path, added, deleted]) => ({ path, added, deleted, binary: false })),
  };
}

test('counts commits, lines, streaks and breaks', () => {
  const s = computeStats([
    commit('2026-01-01', '10:00', 'feat: start', [['src/a.ts', 10, 0]]),
    commit('2026-01-02', '11:00', 'fix: thing', [['src/a.ts', 5, 2], ['package-lock.json', 900, 10]]),
    commit('2026-01-03', '12:00', 'wip', [['src/b.py', 3, 1]]),
    commit('2026-01-10', '09:00', 'docs: readme', [['README.md', 4, 0]]),
  ], { year: 2026, name: 'Me', lang: 'en' });

  assert.equal(s.totals.commits, 4);
  assert.equal(s.totals.added, 22, 'lockfiles must be ignored');
  assert.equal(s.totals.deleted, 3);
  assert.equal(s.totals.activeDays, 4);
  assert.deepEqual(s.longestStreak, { length: 3, from: '2026-01-01', to: '2026-01-03' });
  assert.deepEqual(s.longestBreak, { length: 6, from: '2026-01-03', to: '2026-01-10' });
  assert.equal(s.messages.fixes, 1);
  assert.equal(s.messages.wips, 1);
  assert.equal(s.languages[0].name, 'TypeScript');
  assert.equal(s.topFiles[0].path, 'src/a.ts');
  assert.equal(s.biggest.subject, 'feat: start');
});

test('detects a night owl and the latest-night commit', () => {
  const s = computeStats([
    commit('2026-02-01', '23:10', 'late'),
    commit('2026-02-02', '03:40', 'later'),
    commit('2026-02-03', '01:00', 'also late'),
    commit('2026-02-04', '14:00', 'normal'),
  ], { year: 2026, name: 'Me', lang: 'en' });
  assert.equal(s.personality.key, 'nightOwl');
  assert.equal(s.latestNight.subject, 'later');
  assert.equal(s.latestNight.time, '03:40');
});

test('rendered HTML cannot be broken out of by commit messages', () => {
  const s = computeStats([commit('2026-05-05', '10:00', '</script><img src=x onerror=alert(1)>', [['a.js', 1, 0]])],
    { year: 2026, name: '<b>Me</b>', lang: 'en' });
  const html = renderHtml(s);
  const dataBlock = html.split('<script id="data" type="application/json">')[1].split('</script>')[0];
  assert.ok(!dataBlock.includes('<'), 'data block must not contain raw "<"');
  assert.ok(JSON.parse(dataBlock).first.subject.startsWith('</script>'));
  assert.ok(!/__[A-Z]+__/.test(html), 'every template placeholder must be filled');
  assert.ok(html.includes('github.com/SirCardosoDev/gitrospective'), 'share card points to the repo');
});

test('maps languages and ignores generated files', () => {
  assert.equal(languageOf('src/app.tsx'), 'TypeScript');
  assert.equal(languageOf('Dockerfile'), 'Dockerfile');
  assert.equal(languageOf('LICENSE'), null);
  assert.ok(isIgnoredPath('node_modules/x/index.js'));
  assert.ok(isIgnoredPath('pnpm-lock.yaml'));
  assert.ok(isIgnoredPath('dist/app.min.js'));
  assert.ok(!isIgnoredPath('src/build.ts'));
});

test('demo data is deterministic', () => {
  const a = computeStats(demoCommits(2026), { year: 2026, name: 'x', lang: 'en' });
  const b = computeStats(demoCommits(2026), { year: 2026, name: 'x', lang: 'en' });
  assert.deepEqual(a.totals, b.totals);
  assert.ok(a.totals.commits > 300);
});
