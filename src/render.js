import fs from 'node:fs';
import { fillTemplate } from './story.js';

const TEMPLATE = new URL('./template.html', import.meta.url);
const PKG = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
// "git+https://github.com/user/repo.git" -> "github.com/user/repo" (printed on the share card)
const REPO = String((PKG.repository && PKG.repository.url) || 'github.com')
  .replace(/^git\+/, '').replace(/^https?:\/\//, '').replace(/\.git$/, '');

/** Produces one self-contained HTML file (no external requests) from the stats. */
export function renderHtml(stats) {
  return fillTemplate(fs.readFileSync(TEMPLATE, 'utf8'), stats, REPO);
}
