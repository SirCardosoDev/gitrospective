import fs from 'node:fs';

const TEMPLATE = new URL('./template.html', import.meta.url);
const PKG = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
// "git+https://github.com/user/repo.git" -> "github.com/user/repo" (printed on the share card)
const REPO = String((PKG.repository && PKG.repository.url) || 'github.com')
  .replace(/^git\+/, '').replace(/^https?:\/\//, '').replace(/\.git$/, '');
const LS = String.fromCharCode(0x2028);
const PS = String.fromCharCode(0x2029);

/** Produces one self-contained HTML file (no external requests) from the stats. */
export function renderHtml(stats) {
  const template = fs.readFileSync(TEMPLATE, 'utf8');
  // Escape "<" so commit subjects can never close the <script> tag.
  const json = JSON.stringify(stats)
    .replace(/</g, '\\u003c')
    .split(LS).join('\\u2028')
    .split(PS).join('\\u2029');
  const title = `${stats.name ? stats.name + ' · ' : ''}${stats.year} in code · gitrospective`
    .replace(/[<>&"]/g, '');
  // Data goes in last so nothing inside commit messages gets substituted.
  return template
    .split('__TITLE__').join(title)
    .split('__LANG__').join(stats.lang === 'pt' ? 'pt-BR' : 'en')
    .split('__REPO__').join(REPO)
    .split('__DATA__').join(json);
}
