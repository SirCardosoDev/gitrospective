import fs from 'node:fs';

const TEMPLATE = new URL('./template.html', import.meta.url);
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
    .split('__DATA__').join(json);
}
