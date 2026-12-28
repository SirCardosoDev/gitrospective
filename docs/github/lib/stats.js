// Turns a list of commits into the aggregated numbers shown in the story.
// Only aggregates (plus a handful of commit subjects) end up in the HTML.
import { isIgnoredPath, languageOf, languageColor } from './languages.js';

const DAY = 86_400_000;

const STOPWORDS = new Set(
  (
    'the and for with from into that this then when was were are not but all add added adds ' +
    'update updated updates use using new more some via onto its it\'s now also just only out ' +
    'para com que uma por dos das nos nas mais como sem ser foi est ' +
    'feat fix fixes fixed chore docs refactor test tests style perf build merge branch'
  ).split(/\s+/),
);

const CONVENTIONAL = new Set(['feat', 'fix', 'chore', 'docs', 'refactor', 'test', 'style', 'perf', 'ci', 'build', 'revert']);

const EMOJI = /\p{Extended_Pictographic}/u;

function topN(map, n, score = (v) => v) {
  return [...map.entries()].sort((a, b) => score(b[1]) - score(a[1])).slice(0, n);
}

function argmax(arr) {
  let best = 0;
  for (let i = 1; i < arr.length; i++) if (arr[i] > arr[best]) best = i;
  return best;
}

function dayIndex(date) {
  const [y, m, d] = date.split('-').map(Number);
  return Date.UTC(y, m - 1, d) / DAY;
}

/** Splits "2026-03-14T23:41:07-03:00" keeping the author's own wall clock. */
export function wallClock(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(iso || '');
  if (!m) return null;
  const [, y, mo, d, h, mi] = m;
  return {
    date: `${y}-${mo}-${d}`,
    year: +y,
    month: +mo - 1,
    hour: +h,
    minute: +mi,
    weekday: (new Date(Date.UTC(+y, +mo - 1, +d)).getUTCDay() + 6) % 7, // 0 = Monday
    ts: Date.parse(iso),
  };
}

export function defaultYear() {
  const now = new Date();
  return now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
}

function slimCommit(c) {
  if (!c) return null;
  return {
    subject: c.subject.length > 90 ? c.subject.slice(0, 87) + '…' : c.subject,
    date: c.date,
    time: `${String(c.hour).padStart(2, '0')}:${String(c.minute).padStart(2, '0')}`,
    repo: c.repo,
  };
}

function personality({ total, byHour, byWeekday, punch }) {
  const share = (n) => (total ? n / total : 0);
  const sumHours = (hours) => hours.reduce((s, h) => s + byHour[h], 0);
  const night = share(sumHours([22, 23, 0, 1, 2, 3, 4]));
  const morning = share(sumHours([5, 6, 7, 8]));
  const weekend = share(byWeekday[5] + byWeekday[6]);
  let office = 0;
  for (let d = 0; d < 5; d++) for (let h = 9; h < 18; h++) office += punch[d][h];
  office = share(office);

  if (night >= 0.3) return { key: 'nightOwl', score: night };
  if (weekend >= 0.3) return { key: 'weekendWarrior', score: weekend };
  if (morning >= 0.2) return { key: 'earlyBird', score: morning };
  if (office >= 0.7) return { key: 'nineToFive', score: office };
  return { key: 'freeSpirit', score: 1 - office };
}

export function computeStats(commits, meta) {
  const byMonth = Array(12).fill(0);
  const byWeekday = Array(7).fill(0);
  const byHour = Array(24).fill(0);
  const punch = Array.from({ length: 7 }, () => Array(24).fill(0));
  const perDay = new Map();
  const langLines = new Map();
  const files = new Map();
  const repos = new Map();
  const words = new Map();
  const types = new Map();

  let added = 0;
  let deleted = 0;
  let biggest = null;
  let biggestSize = -1;
  let latest = null;
  let latestScore = -1;
  let shortest = null;
  let fixes = 0;
  let wips = 0;
  let emojis = 0;
  let msgChars = 0;

  for (const c of commits) {
    byMonth[c.month]++;
    byWeekday[c.weekday]++;
    byHour[c.hour]++;
    punch[c.weekday][c.hour]++;
    perDay.set(c.date, (perDay.get(c.date) || 0) + 1);

    let size = 0;
    for (const f of c.files) {
      if (f.binary || isIgnoredPath(f.path)) continue;
      size += f.added + f.deleted;
      added += f.added;
      deleted += f.deleted;
      const lang = languageOf(f.path);
      if (lang) langLines.set(lang, (langLines.get(lang) || 0) + f.added + f.deleted);
      const key = `${c.repo}\u0000${f.path}`;
      const entry = files.get(key) || { repo: c.repo, path: f.path, commits: 0 };
      entry.commits++;
      files.set(key, entry);
    }

    const r = repos.get(c.repo) || { commits: 0, lines: 0 };
    r.commits++;
    r.lines += size;
    repos.set(c.repo, r);

    if (size > biggestSize) {
      biggestSize = size;
      biggest = { ...slimCommit(c), added: 0, deleted: 0, files: 0 };
      for (const f of c.files) {
        if (f.binary || isIgnoredPath(f.path)) continue;
        biggest.added += f.added;
        biggest.deleted += f.deleted;
        biggest.files++;
      }
    }

    // "Latest" = furthest past 5am, so 03:40 beats 23:10.
    const score = (c.hour * 60 + c.minute - 300 + 1440) % 1440;
    if (score > latestScore) {
      latestScore = score;
      latest = c;
    }

    const subject = c.subject || '';
    msgChars += subject.length;
    if (subject && (!shortest || subject.length < shortest.subject.length)) shortest = c;
    if (/\bfix/i.test(subject) || /\bcorr(ig|e[cç][aãoõ])/i.test(subject)) fixes++;
    if (/\bwip\b/i.test(subject)) wips++;
    if (EMOJI.test(subject)) emojis++;

    const conv = /^(\w+)(\([^)]*\))?!?:/.exec(subject);
    if (conv && CONVENTIONAL.has(conv[1].toLowerCase())) {
      const t = conv[1].toLowerCase();
      types.set(t, (types.get(t) || 0) + 1);
    }
    for (const w of subject.toLowerCase().split(/[^\p{L}\p{N}]+/u)) {
      if (w.length < 3 || STOPWORDS.has(w) || /^\d+$/.test(w)) continue;
      words.set(w, (words.get(w) || 0) + 1);
    }
  }

  // Streaks and breaks
  const days = [...perDay.keys()].sort();
  let longestStreak = { length: 0, from: null, to: null };
  let longestBreak = { length: 0, from: null, to: null };
  let run = 0;
  let runStart = null;
  for (let i = 0; i < days.length; i++) {
    const gap = i ? dayIndex(days[i]) - dayIndex(days[i - 1]) : 1;
    if (gap === 1 && i) run++;
    else {
      run = 1;
      runStart = days[i];
    }
    if (gap > 1 && gap - 1 > longestBreak.length) longestBreak = { length: gap - 1, from: days[i - 1], to: days[i] };
    if (run > longestStreak.length) longestStreak = { length: run, from: runStart, to: days[i] };
  }

  const busiestDay = topN(perDay, 1)[0] || null;
  const totalLangLines = [...langLines.values()].reduce((s, v) => s + v, 0) || 1;
  const languages = topN(langLines, 6).map(([name, lines]) => ({
    name,
    lines,
    share: lines / totalLangLines,
    color: languageColor(name),
  }));

  const total = commits.length;
  const lateHour = latest ? latest.hour : 12;

  return {
    version: 1,
    year: meta.year,
    name: meta.name,
    lang: meta.lang,
    team: !!meta.team,
    demo: !!meta.demo,
    generatedAt: new Date().toISOString(),
    totals: {
      commits: total,
      added,
      deleted,
      repos: repos.size,
      activeDays: perDay.size,
      files: files.size,
      perActiveDay: perDay.size ? total / perDay.size : 0,
    },
    byMonth,
    byWeekday,
    byHour,
    punch,
    goldenHour: argmax(byHour),
    favoriteWeekday: argmax(byWeekday),
    busiestMonth: argmax(byMonth),
    busiestDay: busiestDay ? { date: busiestDay[0], commits: busiestDay[1] } : null,
    longestStreak,
    longestBreak,
    personality: personality({ total, byHour, byWeekday, punch }),
    languages,
    topFiles: topN(files, 5, (v) => v.commits).map(([, v]) => v),
    topRepos: topN(repos, 5, (v) => v.commits).map(([name, v]) => ({ name, ...v })),
    biggest: biggest && biggestSize > 0 ? biggest : null,
    first: slimCommit(commits[0]),
    last: slimCommit(commits[commits.length - 1]),
    latestNight: latest && (lateHour >= 22 || lateHour < 5) ? slimCommit(latest) : null,
    messages: {
      avgLength: total ? Math.round(msgChars / total) : 0,
      shortest: slimCommit(shortest),
      fixes,
      wips,
      emojis,
      topWords: topN(words, 12).map(([word, count]) => ({ word, count })),
      conventional: topN(types, 6).map(([type, count]) => ({ type, count })),
    },
  };
}
