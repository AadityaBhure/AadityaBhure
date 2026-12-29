// Small shared pieces: status markers, discipline icons and the footer title block.
import { document, line, text } from '../lib/svg.mjs';

const LEVELS = { research: 1, prototype: 2, development: 3 };
const TONES = { research: 'f-muted', prototype: 'f-cyan', development: 'f-signal' };
export function drawStatus(level, theme) {
  const body = [0, 1, 2].map((i) => `<rect class="${i < LEVELS[level] ? TONES[level] : 'line'}" x="${1 + i * 11}" y="3" width="8" height="8"/>`).join('');
  return { [`icons/status-${level}-${theme}.svg`]: document(34, 14, body, { theme, title: `Stage ${LEVELS[level]} of 3` }) };
}

// 24 x 24 line icons, one per engineering discipline.
const ICONS = {
  languages: 'M8 6l-6 6 6 6M16 6l6 6-6 6M13.5 4l-3 16',
  frontend: 'M2.5 4h19v16h-19zM2.5 8.5h19M9 8.5V20',
  backend: 'M3 4h18v6.5H3zM3 13.5h18V20H3zM6.5 7.25h2M6.5 16.75h2',
  intelligence: 'M4 6L12 4M4 6l8 7M4 18l8-5M4 18l8 2M12 4l8 8M12 13l8-1M12 20l8-8M4 6v12',
  databases: 'M4 6c0-4 16-4 16 0s-16 4-16 0v12c0 4 16 4 16 0V6M4 12c0 4 16 4 16 0',
  infrastructure: 'M12 2.5l9 5v9l-9 5-9-5v-9zM3 7.5l9 5 9-5M12 12.5v9',
  graphics: 'M1.5 8c3.5-5 7 5 10.5 0s7 5 10.5 0M1.5 13c3.5-5 7 5 10.5 0s7 5 10.5 0M1.5 18c3.5-5 7 5 10.5 0s7 5 10.5 0',
};
export const DISCIPLINES = Object.keys(ICONS);
export const drawIcon = (name, theme) => ({ [`icons/${name}-${theme}.svg`]: document(24, 24, line(ICONS[name], 'edge', 'style="stroke-width:1.5"'), { theme, title: name }) });

export function drawFooter(profile, year, theme) {
  const cells = [[18, profile.name.join(' '), { font: 'head' }], [318, 'Drawn by scripts, from real data', { tone: 'muted' }], [658, `${profile.brand}, ${year}`, { font: 'mono', tone: 'muted' }]];
  const wide = line('M.6 10.6H879.4V68.4H.6zM300 10.6v57.8M640 10.6v57.8', 'edge') + cells.map(([x, t, o], i) => text(x, 45, i ? 14 : 15.5, t, o)).join('');
  const narrow = line('M.6 10.6H399.4V114.4H.6zM.6 62.5H399.4M200 10.6v52', 'edge') + text(16, 42, 16, cells[0][1], cells[0][2]) + text(216, 42, 14.5, cells[2][1], cells[2][2]) + text(16, 94, 15, cells[1][1], cells[1][2]);
  const title = `${profile.name.join(' ')}, ${profile.brand}, ${year}. Drawn by scripts, from real data.`;
  return { [`footer/wide-${theme}.svg`]: document(880, 79, wide, { theme, title }), [`footer/narrow-${theme}.svg`]: document(400, 125, narrow, { theme, title }) };
}
