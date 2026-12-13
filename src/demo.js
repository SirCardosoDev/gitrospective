// Deterministic fake history so anyone can try gitrospective without a repo.

function rng(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const REPOS = {
  'rocket-api': ['src/server.ts', 'src/routes/users.ts', 'src/routes/billing.ts', 'src/db/schema.sql', 'src/auth/jwt.ts', 'README.md', 'Dockerfile', 'tests/users.test.ts'],
  'pixel-ui': ['src/components/Button.tsx', 'src/components/Modal.tsx', 'src/theme.css', 'src/hooks/useToast.ts', 'package.json', 'src/index.ts'],
  'neural-garden': ['train.py', 'model/attention.py', 'data/loader.py', 'notebooks/explore.ipynb', 'requirements.txt'],
  'tiny-db': ['src/btree.rs', 'src/wal.rs', 'src/main.rs', 'Cargo.toml', 'benches/insert.rs'],
  dotfiles: ['nvim/init.lua', '.zshrc', 'install.sh', 'tmux.conf'],
};

const SUBJECTS = [
  'feat: add rate limiting to public endpoints', 'fix: race condition in session refresh', 'refactor: split billing service',
  'fix: off-by-one in pagination', 'feat(ui): dark mode for modal', 'chore: bump deps', 'docs: explain the WAL format',
  'perf: cache compiled templates', 'fix: it works on my machine now', 'wip', 'feat: streaming responses',
  'fix: please work', 'test: cover token expiry', 'feat: b-tree node splitting', 'fix: memory leak in toast queue',
  'refactor: rename everything (again)', 'feat: attention heads visualizer', 'fix: typo', 'style: format all the things',
  'feat: webhooks for invoices', 'fix: timezone bug (of course)', 'chore: nvim config tweaks 🎨', 'feat: crash recovery from WAL',
  'fix: flaky test, finally', 'feat: keyboard shortcuts', 'revert: the clever idea', 'perf: 3x faster inserts 🚀',
];

export function demoCommits(year) {
  const rand = rng(year * 7919);
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const repoNames = Object.keys(REPOS);
  const weights = [0.34, 0.24, 0.17, 0.17, 0.08];
  const pickRepo = () => {
    let r = rand();
    for (let i = 0; i < repoNames.length; i++) if ((r -= weights[i]) <= 0) return repoNames[i];
    return repoNames[0];
  };
  // Night-owl leaning hour distribution.
  const hourWeights = [6, 4, 3, 1, 0, 0, 0, 0, 1, 2, 4, 5, 3, 4, 5, 5, 4, 4, 3, 4, 6, 8, 10, 9];
  const hourTotal = hourWeights.reduce((a, b) => a + b, 0);
  const pickHour = () => {
    let r = rand() * hourTotal;
    for (let h = 0; h < 24; h++) if ((r -= hourWeights[h]) <= 0) return h;
    return 22;
  };
  const monthBoost = [0.7, 0.8, 1.1, 1.0, 1.2, 0.9, 0.6, 0.8, 1.3, 1.5, 1.2, 0.9];

  const commits = [];
  const end = Date.UTC(year, 11, 13);
  for (let t = Date.UTC(year, 0, 2); t <= end; t += 86_400_000) {
    const d = new Date(t);
    const month = d.getUTCMonth();
    const weekdaySun0 = d.getUTCDay();
    const weekend = weekdaySun0 === 0 || weekdaySun0 === 6;
    if (month === 6 && d.getUTCDate() > 8 && d.getUTCDate() < 26) continue; // vacation!
    if (rand() > (weekend ? 0.45 : 0.82) * monthBoost[month]) continue;
    const n = 1 + Math.floor(rand() * rand() * 9);
    for (let i = 0; i < n; i++) {
      const repo = pickRepo();
      const hour = pickHour();
      const minute = Math.floor(rand() * 60);
      const fileCount = 1 + Math.floor(rand() * 4);
      const files = [];
      for (let f = 0; f < fileCount; f++) {
        const big = rand() < 0.015;
        files.push({
          path: pick(REPOS[repo]),
          added: Math.floor(rand() * (big ? 900 : 70)),
          deleted: Math.floor(rand() * (big ? 300 : 35)),
          binary: false,
        });
      }
      const mm = String(month + 1).padStart(2, '0');
      const dd = String(d.getUTCDate()).padStart(2, '0');
      const hh = String(hour).padStart(2, '0');
      const mi = String(minute).padStart(2, '0');
      commits.push({
        repo,
        hash: Math.floor(rand() * 1e12).toString(16),
        name: 'Alex Rivera',
        email: 'alex@example.com',
        iso: `${year}-${mm}-${dd}T${hh}:${mi}:00-03:00`,
        date: `${year}-${mm}-${dd}`,
        year,
        month,
        hour,
        minute,
        weekday: (weekdaySun0 + 6) % 7,
        ts: t + hour * 3_600_000 + minute * 60_000,
        subject: pick(SUBJECTS),
        files,
      });
    }
  }
  // One legendary late-night commit and one monster commit for the story.
  const legend = commits[Math.floor(commits.length * 0.62)];
  Object.assign(legend, { hour: 4, minute: 7, subject: 'fix: please work 🙏' });
  const monster = commits[Math.floor(commits.length * 0.4)];
  Object.assign(monster, {
    subject: 'feat: rewrite the storage engine from scratch',
    repo: 'tiny-db',
    files: [
      { path: 'src/btree.rs', added: 2140, deleted: 1312, binary: false },
      { path: 'src/wal.rs', added: 980, deleted: 455, binary: false },
      { path: 'src/main.rs', added: 120, deleted: 88, binary: false },
    ],
  });
  return commits.sort((a, b) => a.ts - b.ts);
}
