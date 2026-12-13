#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { collect, findRepos, gitConfig } from '../src/collect.js';
import { computeStats } from '../src/stats.js';
import { renderHtml } from '../src/render.js';
import { demoCommits } from '../src/demo.js';

const pkg = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

const HELP = `
  gitrospective ${pkg.version}
  Your year in code, unwrapped. 100% local.

  Usage
    $ gitrospective [path...] [options]
    $ npx github:SirCardosoDev/gitrospective [path...] [options]

    path...              Repositories, or folders full of them (scanned recursively).
                         Defaults to the current directory.

  Options
    -y, --year <year>    Year to unwrap (default: current year; last year during January)
    -a, --author <list>  Comma-separated emails or names to count as "you"
                         (default: your git user.email / user.name)
    -t, --team           Count every author: a story for the whole repo or team
    -n, --name <name>    Name shown in the story
    -o, --out <file>     Where to write the HTML (default: temp folder)
    -l, --lang <en|pt>   Story language (default: detected from your system)
        --depth <n>      How deep to look for repositories (default: 4)
        --json           Print the stats as JSON instead of building the story
        --no-open        Don't open the browser
        --demo           Build a story from fake data, no repo needed
    -v, --version        Show version
    -h, --help           Show this help

  Examples
    $ gitrospective                       # current repo
    $ gitrospective ~/code                # every repo under ~/code
    $ gitrospective --year 2025 --lang pt
    $ gitrospective . --team              # the whole team's year
`;

const tty = process.stderr.isTTY && !process.env.NO_COLOR;
const paint = (code) => (s) => (tty ? `\x1b[${code}m${s}\x1b[0m` : String(s));
const c = {
  bold: paint('1'), dim: paint('2'), green: paint('32'), red: paint('31'), magenta: paint('35'),
  cyan: paint('36'), yellow: paint('33'), grad: (s) => (tty ? `\x1b[1;38;5;213m${s}\x1b[0m` : s),
};
const log = (...a) => console.error(...a);

const PERSONAS = {
  en: { nightOwl: '🦉 The Night Owl', weekendWarrior: '⚔️  The Weekend Warrior', earlyBird: '🌅 The Early Bird', nineToFive: '💼 The Professional', freeSpirit: '🌊 The Free Spirit' },
  pt: { nightOwl: '🦉 Coruja Noturna', weekendWarrior: '⚔️  Lenda do Fim de Semana', earlyBird: '🌅 Ave Madrugadora', nineToFive: '💼 Profissional do Expediente', freeSpirit: '🌊 Espírito Livre' },
};

function detectLang() {
  const env = process.env.LC_ALL || process.env.LC_MESSAGES || process.env.LANG || '';
  const loc = env || Intl.DateTimeFormat().resolvedOptions().locale || 'en';
  return loc.toLowerCase().startsWith('pt') ? 'pt' : 'en';
}

function defaultYear() {
  const now = new Date();
  return now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
}

function openFile(file) {
  const opts = { detached: true, stdio: 'ignore' };
  let child;
  if (process.platform === 'win32') {
    child = spawn('cmd', ['/c', 'start', '""', `"${file}"`], { ...opts, windowsVerbatimArguments: true, windowsHide: true });
  } else if (process.platform === 'darwin') {
    child = spawn('open', [file], opts);
  } else {
    child = spawn('xdg-open', [file], opts);
  }
  child.on('error', () => log(c.dim(`  (couldn't open a browser, open the file above manually)`)));
  child.unref();
}

function sparkline(values) {
  const blocks = '▁▂▃▄▅▆▇█';
  const max = Math.max(...values, 1);
  return values.map((v) => (v ? blocks[Math.min(7, Math.round((v / max) * 7))] : ' ')).join(' ');
}

const nf = (n) => new Intl.NumberFormat('en-US').format(Math.round(n));

function printSummary(s, lang) {
  const T = s.totals;
  const row = (label, value) => log(`  ${c.dim(label.padEnd(14))}${value}`);
  const top = s.languages[0];
  log('');
  row('Commits', c.bold(nf(T.commits)));
  row('Lines', `${c.green('+' + nf(T.added))}  ${c.red('−' + nf(T.deleted))}`);
  row('Active days', nf(T.activeDays));
  row('Repos', nf(T.repos));
  row('Streak', `${nf(s.longestStreak.length)} days`);
  row('Golden hour', `${String(s.goldenHour).padStart(2, '0')}:00`);
  if (top) row('Top language', `${top.name} ${c.dim(`(${Math.round(top.share * 100)}%)`)}`);
  row('Personality', c.magenta(PERSONAS[lang][s.personality.key]));
  log('');
  log(`  ${c.dim('J F M A M J J A S O N D')}`);
  log(`  ${c.cyan(sparkline(s.byMonth))}`);
  log('');
}

async function main() {
  let args;
  try {
    args = parseArgs({
      allowPositionals: true,
      options: {
        year: { type: 'string', short: 'y' },
        author: { type: 'string', short: 'a' },
        team: { type: 'boolean', short: 't' },
        name: { type: 'string', short: 'n' },
        out: { type: 'string', short: 'o' },
        lang: { type: 'string', short: 'l' },
        depth: { type: 'string' },
        json: { type: 'boolean' },
        'no-open': { type: 'boolean' },
        demo: { type: 'boolean' },
        version: { type: 'boolean', short: 'v' },
        help: { type: 'boolean', short: 'h' },
      },
    });
  } catch (err) {
    log(c.red(`  ${err.message}`));
    log(HELP);
    process.exit(2);
  }
  const o = args.values;
  if (o.help) return void console.log(HELP);
  if (o.version) return void console.log(pkg.version);

  const year = o.year ? Number(o.year) : defaultYear();
  if (!Number.isInteger(year) || year < 1970 || year > 2100) {
    log(c.red(`  Invalid year: ${o.year}`));
    process.exit(2);
  }
  const lang = (o.lang || detectLang()).toLowerCase().startsWith('pt') ? 'pt' : 'en';

  log('');
  log(`  ${c.grad('gitrospective')} ${c.dim('·')} ${c.bold(year)}`);

  let commits;
  let name = o.name;
  let team = !!o.team;

  if (o.demo) {
    commits = demoCommits(year);
    name = name || 'Alex Rivera';
    log(c.dim('  Demo mode: using a fake (but very relatable) history.'));
  } else {
    const roots = (args.positionals.length ? args.positionals : ['.']).map((p) => path.resolve(p));
    for (const r of roots) {
      if (!fs.existsSync(r)) {
        log(c.red(`  Path not found: ${r}`));
        process.exit(1);
      }
    }
    const root = roots[0];
    const depth = o.depth ? Math.max(1, Number(o.depth) || 4) : 4;
    const repos = [...new Set((await Promise.all(roots.map((r) => findRepos(r, depth)))).flat())];
    if (!repos.length) {
      log(c.red(`  No git repositories found in ${roots.join(', ')}`));
      log(c.dim('  Run it inside a repo, point it at a folder of repos, or try --demo.'));
      process.exit(1);
    }
    log(c.dim(`  Reading ${repos.length} ${repos.length === 1 ? 'repository' : 'repositories'}…`));

    let authors = [];
    if (o.author) authors = o.author.split(',').map((s) => s.trim()).filter(Boolean);
    else if (!team) {
      const lookups = await Promise.all([
        gitConfig('user.email', root), gitConfig('user.name', root),
        ...repos.slice(0, 200).map((r) => gitConfig('user.email', r)),
      ]);
      authors = [...new Set(lookups.filter(Boolean))];
      if (!authors.length) {
        log(c.yellow('  No git identity found (git config user.email), counting every author.'));
        team = true;
      }
    }
    name = name || (team ? path.basename(repos.length === 1 ? repos[0] : root) : await gitConfig('user.name', root)) || os.userInfo().username;
    commits = await collect({ repos, year, authors: team ? [] : authors });

    if (!commits.length) {
      log('');
      log(c.yellow(`  No commits found for ${team ? 'anyone' : authors.join(', ')} in ${year}.`));
      log(c.dim('  Try --year <year>, --author <your-other-email>, --team, or --demo.'));
      process.exit(1);
    }
  }

  const stats = computeStats(commits, { year, name, lang, team });
  if (o.json) {
    console.log(JSON.stringify(stats, null, 2));
    return;
  }

  printSummary(stats, lang);

  const out = path.resolve(o.out || path.join(os.tmpdir(), `gitrospective-${year}.html`));
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, renderHtml(stats));
  log(`  ${c.green('✔')} Your story is ready: ${c.bold(out)}`);
  if (!o['no-open']) openFile(out);
  log(c.dim('  Nothing left your machine. Share the card if you want to. ✨'));
  log('');
}

main().catch((err) => {
  log(c.red(`  Something went wrong: ${err && err.message ? err.message : err}`));
  process.exit(1);
});
