// Maps file extensions / names to a language and a display color.
// Colors follow the ones popularised by GitHub Linguist so they feel familiar.

const LANGS = {
  JavaScript: { color: '#f1e05a', ext: ['js', 'mjs', 'cjs', 'jsx'] },
  TypeScript: { color: '#3178c6', ext: ['ts', 'tsx', 'mts', 'cts'] },
  Python: { color: '#3572A5', ext: ['py', 'pyi', 'ipynb'] },
  Java: { color: '#b07219', ext: ['java'] },
  Kotlin: { color: '#A97BFF', ext: ['kt', 'kts'] },
  Go: { color: '#00ADD8', ext: ['go'] },
  Rust: { color: '#dea584', ext: ['rs'] },
  C: { color: '#555555', ext: ['c', 'h'] },
  'C++': { color: '#f34b7d', ext: ['cpp', 'cc', 'cxx', 'hpp', 'hh', 'hxx'] },
  'C#': { color: '#178600', ext: ['cs', 'csx'] },
  PHP: { color: '#4F5D95', ext: ['php'] },
  Ruby: { color: '#701516', ext: ['rb', 'erb', 'rake'] },
  Swift: { color: '#F05138', ext: ['swift'] },
  Dart: { color: '#00B4AB', ext: ['dart'] },
  Scala: { color: '#c22d40', ext: ['scala', 'sc'] },
  Elixir: { color: '#6e4a7e', ext: ['ex', 'exs'] },
  Haskell: { color: '#5e5086', ext: ['hs'] },
  Lua: { color: '#000080', ext: ['lua'] },
  R: { color: '#198CE7', ext: ['r'] },
  Julia: { color: '#a270ba', ext: ['jl'] },
  Zig: { color: '#ec915c', ext: ['zig'] },
  Clojure: { color: '#db5855', ext: ['clj', 'cljs', 'cljc', 'edn'] },
  'F#': { color: '#b845fc', ext: ['fs', 'fsx'] },
  OCaml: { color: '#ef7a08', ext: ['ml', 'mli'] },
  Perl: { color: '#0298c3', ext: ['pl', 'pm'] },
  Shell: { color: '#89e051', ext: ['sh', 'bash', 'zsh', 'fish'] },
  PowerShell: { color: '#012456', ext: ['ps1', 'psm1', 'psd1'] },
  HTML: { color: '#e34c26', ext: ['html', 'htm'] },
  CSS: { color: '#663399', ext: ['css'] },
  SCSS: { color: '#c6538c', ext: ['scss', 'sass', 'less'] },
  Vue: { color: '#41b883', ext: ['vue'] },
  Svelte: { color: '#ff3e00', ext: ['svelte'] },
  Astro: { color: '#ff5a03', ext: ['astro'] },
  SQL: { color: '#e38c00', ext: ['sql'] },
  GraphQL: { color: '#e10098', ext: ['graphql', 'gql'] },
  Markdown: { color: '#083fa1', ext: ['md', 'mdx', 'markdown'] },
  JSON: { color: '#292929', ext: ['json', 'jsonc'] },
  YAML: { color: '#cb171e', ext: ['yml', 'yaml'] },
  TOML: { color: '#9c4221', ext: ['toml'] },
  XML: { color: '#0060ac', ext: ['xml', 'xaml', 'csproj', 'fsproj'] },
  Dockerfile: { color: '#384d54', ext: [], names: ['dockerfile'] },
  Makefile: { color: '#427819', ext: ['mk'], names: ['makefile'] },
  Terraform: { color: '#7B42BC', ext: ['tf', 'tfvars', 'hcl'] },
  Solidity: { color: '#AA6746', ext: ['sol'] },
  Nix: { color: '#7e7eff', ext: ['nix'] },
  'Objective-C': { color: '#438eff', ext: ['m', 'mm'] },
  Gleam: { color: '#ffaff3', ext: ['gleam'] },
  Elm: { color: '#60B5CC', ext: ['elm'] },
  Prisma: { color: '#0c344b', ext: ['prisma'] },
};

const BY_EXT = new Map();
const BY_NAME = new Map();
for (const [name, def] of Object.entries(LANGS)) {
  for (const e of def.ext) BY_EXT.set(e, name);
  for (const n of def.names || []) BY_NAME.set(n, name);
}

// Files that inflate line counts without being "real" work.
const IGNORED_PATTERNS = [
  /(^|\/)(node_modules|vendor|dist|build|out|target|\.next|\.nuxt|coverage|__pycache__|\.venv|venv)\//i,
  /(^|\/)(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|bun\.lockb?|composer\.lock|Gemfile\.lock|Cargo\.lock|poetry\.lock|uv\.lock|go\.sum|Pipfile\.lock|flake\.lock)$/i,
  /\.min\.(js|css)$/i,
  /\.(map|snap|lock|svg|png|jpe?g|gif|webp|ico|pdf|zip|gz|woff2?|ttf|eot|mp4|mp3|wav)$/i,
];

export function isIgnoredPath(path) {
  return IGNORED_PATTERNS.some((re) => re.test(path));
}

export function languageOf(path) {
  const base = path.split('/').pop().toLowerCase();
  if (BY_NAME.has(base)) return BY_NAME.get(base);
  if (base.startsWith('dockerfile')) return 'Dockerfile';
  const dot = base.lastIndexOf('.');
  if (dot <= 0) return null;
  return BY_EXT.get(base.slice(dot + 1)) || null;
}

export function languageColor(name) {
  return (LANGS[name] && LANGS[name].color) || '#8b8b8b';
}
