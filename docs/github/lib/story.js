// Fills the story template. No Node APIs here: the website (docs/github) uses it too.
const LS = String.fromCharCode(0x2028);
const PS = String.fromCharCode(0x2029);

export function fillTemplate(template, stats, link) {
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
    .split('__REPO__').join(link)
    .split('__DATA__').join(json);
}
