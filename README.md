<h1 align="center">gitrospective 🎁</h1>

<p align="center">
  <b>Your year in code, unwrapped.</b><br>
  One command turns your git history into an animated, shareable story:<br>
  your busiest month, your golden hour, your coder personality, your longest streak…<br>
  and that 4am commit you'd rather forget.
</p>

<p align="center">
  <a href="https://github.com/SirCardosoDev/gitrospective/actions"><img alt="CI" src="https://github.com/SirCardosoDev/gitrospective/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="zero dependencies" src="https://img.shields.io/badge/dependencies-0-brightgreen">
  <img alt="100% local" src="https://img.shields.io/badge/privacy-100%25%20local-7c3aed">
  <img alt="license" src="https://img.shields.io/badge/license-MIT-blue">
</p>

<p align="center">
  <img src="docs/img/preview.png" alt="gitrospective story slides" width="100%">
</p>

<p align="center">
  <a href="https://SirCardosoDev.github.io/gitrospective/"><b>▶ Try the live demo</b></a>
  &nbsp;·&nbsp;
  <a href="https://SirCardosoDev.github.io/gitrospective/github/?lang=en"><b>🔎 Unwrap any GitHub user</b></a>
  &nbsp;·&nbsp;
  <a href="README.pt-BR.md">🇧🇷 Leia em português</a>
</p>

---

## Quick start

```bash
npx github:SirCardosoDev/gitrospective            # inside any git repository
npx github:SirCardosoDev/gitrospective ~/code     # every repository inside a folder, in one story
npx github:SirCardosoDev/gitrospective --demo     # no repo? see it with fake data
```

That's it. `npx` fetches it straight from GitHub, then it reads your history, prints a summary in the terminal and opens your story in the browser.

Requires **Node.js 18.3+** and **git**. No dependencies, no install, no sign-in.

> **Windows PowerShell says "running scripts is disabled"?** Type `npx.cmd` instead of `npx`.

Using it a lot? Install the `gitrospective` command once:

```bash
npm install -g github:SirCardosoDev/gitrospective
gitrospective ~/code
```

## What's in your story

| | Slide | What it tells you |
|---|---|---|
| 🔢 | **Commits** | How many, across how many repos and active days |
| ✍️ | **Lines** | Lines written and deleted, and how many printed pages that would be |
| 📅 | **Busiest month** | Animated month chart + the very first commit of your year |
| 🕙 | **Golden hour** | A 7×24 punch card of when you actually code |
| 🦉 | **Coder personality** | Night Owl, Early Bird, Weekend Warrior, The Professional or Free Spirit |
| 🌙 | **Latest night** | The most "please work" commit you pushed after midnight |
| 🔥 | **Streak** | Longest run of consecutive days, busiest day and longest break |
| 🧠 | **Languages** | Your top languages by lines touched |
| 📁 | **Where you spent your time** | Top repositories and your most-edited file |
| 💥 | **The Big One** | Your largest commit of the year |
| 💬 | **Commit messages** | Favorite words, how many times you wrote "fix", "wip", emoji… |
| 🖼️ | **Share card** | A 1080×1350 image ready for LinkedIn, X, Instagram or Bluesky |

Navigate like a story: tap or use <kbd>←</kbd> <kbd>→</kbd>, hold (or <kbd>Space</kbd>) to pause.

## The share card

<img src="docs/img/summary.png" alt="Share card" width="320" align="right">

The last slide draws a **1080×1350 PNG** right in the browser (plain `<canvas>`, no libraries).
Hit **Download image** to post it, or **Copy summary** for a ready-to-paste text version.

The card only shows aggregated numbers, never code, file names or commit messages, so it is safe
to share even if your work lives in private repositories.

<br clear="right">

## Options

```
gitrospective [path...] [options]
```

(Or prefix any example with `npx github:SirCardosoDev/` instead of installing.)

| Option | Description |
|---|---|
| `path...` | One or more repositories or folders of repositories (scanned recursively). Default: current directory |
| `-y, --year <year>` | Year to unwrap. Default: current year (last year during January) |
| `-a, --author <list>` | Comma-separated emails or names that count as "you". Default: your `git config user.email` / `user.name` (global and per-repo) |
| `-t, --team` | Count every author: a story for the whole repo or team |
| `-n, --name <name>` | Name shown in the story |
| `-o, --out <file>` | Where to write the HTML. Default: your temp folder |
| `-l, --lang <en\|pt>` | Story language. Default: detected from your system |
| `--depth <n>` | How deep to look for repositories. Default: 4 |
| `--json` | Print the raw stats as JSON (pipe it into your own tools) |
| `--no-open` | Don't open the browser |
| `--demo` | Build a story from fake data |

```bash
gitrospective ~/work ~/side-projects     # several folders in one story
gitrospective -a me@work.com,me@home.dev  # all your identities
gitrospective . --team --year 2025        # your team's 2025
gitrospective --json | jq .totals         # just the numbers
```

## Privacy

- **Nothing leaves your machine.** The command runs `git log` locally. No network calls, no telemetry, no tokens, no GitHub API.
- **The story is one self-contained HTML file**: no CDNs, no web fonts, no trackers. It works offline.
- The HTML includes aggregated numbers plus a few commit subjects and file names (first commit, biggest commit, latest-night commit, most-edited file). Keep that in mind before sending the HTML itself around; the PNG card has numbers only.
- **The [website version](https://SirCardosoDev.github.io/gitrospective/github/) is different**: your browser asks GitHub's public API for the username you type. There is no login and no server of ours, and it only sees public commits.

## On the web, by GitHub username

[Type a username](https://SirCardosoDev.github.io/gitrospective/github/) and get the story without installing anything. It shows less than the command does:

- Public commits on each repository's default branch only: no private work, no commits made inside forks.
- No line counts, most-edited files or biggest commit. Languages come from the five repositories with the most commits.
- At most the 1,000 most recent commits of the year (fewer for projects with thousands of re-uploaded copies, like the Linux kernel), and GitHub limits each visitor to a few stories per hour.

You can link straight to a story: `…/gitrospective/github/?u=octocat&y=2026`.

## How it works

1. **Finds repositories**: the path you give, or every repo under it (skipping `node_modules`, `vendor`, build folders…).
2. **Reads history** with `git log --all --no-merges --numstat`, keeping commits by your identities (your global `user.email` plus each repo's own).
3. **Deduplicates** commits that appear on several branches or clones.
4. **Uses the author's wall clock**: hours come from the commit's own timezone, so a 3am commit while travelling still counts as 3am.
5. **Ignores noise** in line counts: lockfiles, `dist/`, minified files, images and other binaries.
6. **Renders** a single HTML page with inline CSS and JS; the share card is drawn on a canvas.

The whole thing is a handful of dependency-free files you can read in one sitting: [`src/`](src).

## Coder personalities

| | Personality | Rule |
|---|---|---|
| 🦉 | The Night Owl | ≥ 30% of commits between 10pm and 5am |
| ⚔️ | The Weekend Warrior | ≥ 30% of commits on Saturday or Sunday |
| 🌅 | The Early Bird | ≥ 20% of commits between 5am and 9am |
| 💼 | The Professional | ≥ 70% of commits on weekdays, 9am–6pm |
| 🌊 | The Free Spirit | None of the above: you code whenever |

Think a rule is unfair to your people? Open a PR. 🙂

## Roadmap

- [ ] GitHub Action that keeps your card in your profile README
- [ ] More languages (es, fr, de…): the strings live in one object in [`src/template.html`](src/template.html)
- [ ] Year-over-year comparison
- [ ] Team mode leaderboard
- [ ] More personalities and fun facts

## Contributing

```bash
git clone https://github.com/SirCardosoDev/gitrospective
cd gitrospective
npm test            # unit tests (node:test, no deps)
npm run demo        # open the demo story
npm run build:web   # copy src/ to the website after changing it
node bin/gitrospective.js ~/code   # try it on your own repos
```

| File | What it does |
|---|---|
| [`src/collect.js`](src/collect.js) | Finds repos and parses `git log` |
| [`src/stats.js`](src/stats.js) | Turns commits into the numbers in the story |
| [`src/template.html`](src/template.html) | The story itself: slides, animations, i18n, share card |
| [`src/languages.js`](src/languages.js) | Extension → language map and ignored paths |
| [`src/github.js`](src/github.js) | Gets public commits from GitHub's API, for the website |
| [`docs/github/index.html`](docs/github/index.html) | The website page that asks for a username |
| [`bin/gitrospective.js`](bin/gitrospective.js) | The CLI |

If gitrospective made you smile, **⭐ star the repo** and share your card with `#gitrospective`.

## License

[MIT](LICENSE)
