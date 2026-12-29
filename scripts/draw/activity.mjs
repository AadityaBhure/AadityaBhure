// Statistics and the block model of the year, both drawn from data/activity.json.
import { document, line, measure, points, round, text } from '../lib/svg.mjs';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const monthOf = (date) => +date.slice(5, 7) - 1;
export const spokenDate = (date) => `${+date.slice(8)} ${LONG[monthOf(date)]}`;

/** Everything the drawings need, worked out once from the calendar. */
export function summarise(data) {
  const days = data.weeks.flat();
  const total = days.reduce((sum, day) => sum + day.count, 0);
  const peak = days.reduce((best, day) => (day.count > (best?.count ?? 0) ? day : best), null);
  const byMonth = new Map();
  for (const day of days) byMonth.set(day.date.slice(0, 7), (byMonth.get(day.date.slice(0, 7)) ?? 0) + day.count);
  const months = [...byMonth].slice(-12).map(([key, count]) => ({ label: MONTHS[+key.slice(5) - 1], long: LONG[+key.slice(5) - 1], count }));
  const bytes = data.languages.reduce((sum, item) => sum + item.bytes, 0);
  return {
    total, peak, months,
    active: days.filter((day) => day.count).length,
    busiest: months.reduce((best, month) => (month.count > (best?.count ?? 0) ? month : best), null),
    languages: data.languages.map((item) => ({ name: item.name, share: bytes ? (item.bytes / bytes) * 100 : 0 })),
  };
}

const plural = (count, one, many = `${one}s`) => (count === 1 ? one : many);

function monthChart(summary, { left, width, base, height, size, bar }) {
  const most = Math.max(1, ...summary.months.map((m) => m.count)), step = width / summary.months.length;
  return line(`M${left} ${base}H${left + width}`, 'edge') + summary.months.map((month, i) => {
    const x = left + step * (i + 0.5), h = Math.max(1, (month.count / most) * height), hot = month === summary.busiest;
    return `<rect class="edge ${hot ? 'f-signal' : 'face'}" x="${round(x - bar / 2)}" y="${round(base - h)}" width="${bar}" height="${round(h)}"/>`
      + text(x, base + size + 8, size, bar < 24 ? month.label[0] : month.label, { tone: 'muted', align: 'middle' })
      + (month.count ? text(x, base - h - 8, size, month.count, { font: 'strong', align: 'middle' }) : '');
  }).join('');
}

/** One proportional strip, labelled underneath. Small shares are grouped as Other. */
function languageStrip(summary, { width, y, size, limit, columns }) {
  const main = summary.languages.filter((l) => l.share >= 5).slice(0, limit), rest = 100 - main.reduce((s, l) => s + l.share, 0);
  const parts = rest >= 0.5 && main.length ? [...main, { name: 'Other', share: rest }] : main;
  const fills = ['f-cyan', 'f-muted', 'edge face', 'line face', 'line face', 'line face'];
  const cell = width / (columns ?? parts.length);
  let x = 0, out = '';
  parts.forEach((part, i) => {
    const w = (part.share / 100) * (width - 1.2);
    out += `<rect class="${fills[i]}" x="${round(x + 0.6)}" y="${y}" width="${round(Math.max(1, w - 3))}" height="12"/>`;
    const left = cell * (i % (columns ?? parts.length)), row = y + 37 + Math.floor(i / (columns ?? parts.length)) * 24;
    out += `<rect class="${fills[i]}" x="${round(left + 0.6)}" y="${round(row - size * 0.36 - 4.5)}" width="9" height="9"/>` + text(left + 16, row, size, `${part.name} ${Math.round(part.share)}%`);
    x += w;
  });
  return out;
}

export function drawStatistics(data, theme) {
  const s = summarise(data), empty = !s.total;
  const figures = [[s.total, `${plural(s.total, 'contribution')}, past year`], [s.active, plural(s.active, 'active day')], [data.repositories, `public ${plural(data.repositories, 'repository', 'repositories')}`], [data.years.at(-2)?.count ?? 0, `contributions in ${data.years.at(-2)?.year ?? 'the year before'}`]];
  const title = `${s.total} contributions in the past year on ${s.active} active days, across ${data.repositories} public repositories.`
    + (s.busiest ? ` The busiest month was ${s.busiest.long}, with ${s.busiest.count}.` : '')
    + (s.languages.length ? ` Code by language: ${s.languages.slice(0, 5).map((l) => `${l.name} ${Math.round(l.share)}%`).join(', ')}.` : '');
  const wide = figures.map(([value, label], i) => line(`M${i * 224} .6h208`, 'edge') + text(i * 224, 62, 56, value, { font: 'head' }) + text(i * 224 + 1, 88, 14.5, label, { tone: 'muted' })).join('')
    + (empty ? text(0, 170, 16, 'Activity data has not been collected yet.', { tone: 'muted' }) : monthChart(s, { left: 0, width: 880, base: 222, height: 84, size: 13, bar: 32 }) + languageStrip(s, { width: 880, y: 272, size: 14, limit: 4 }));
  const narrow = figures.map(([value, label], i) => { const x = (i % 2) * 212, y = (i >> 1) * 108; return line(`M${x} ${y + 0.6}h188`, 'edge') + text(x, y + 56, 50, value, { font: 'head' }) + text(x + 1, y + 81, 14.5, label, { tone: 'muted' }); }).join('')
    + (empty ? text(0, 270, 16, 'Activity data has not been collected yet.', { tone: 'muted' }) : monthChart(s, { left: 0, width: 400, base: 354, height: 92, size: 14, bar: 22 }) + languageStrip(s, { width: 400, y: 404, size: 14.5, limit: 3, columns: 2 }));
  return {
    [`statistics/wide-${theme}.svg`]: document(880, 318, wide, { theme, title }),
    [`statistics/narrow-${theme}.svg`]: document(400, 476, narrow, { theme, title }),
  };
}

/** A plate of week columns with one block per active day. Height follows the square root, so quiet days stay visible. */
function plate(weeks, peak, { left, top, dx, sx, dy, sy, tall, size }) {
  const X = (i, j) => left + i * dx - j * sx, Y = (i, j) => top + i * dy + j * sy, n = weeks.length;
  const quad = (list) => `${points(list)}z`;
  let out = line(quad([[X(0, 0), Y(0, 0)], [X(n, 0), Y(n, 0)], [X(n, 7), Y(n, 7)], [X(0, 7), Y(0, 7)]]), 'edge solid')
    + line(`M${round(X(0, 7))} ${round(Y(0, 7))}v11L${round(X(n, 7))} ${round(Y(n, 7) + 11)}v-11M${round(X(n, 7))} ${round(Y(n, 7) + 11)}L${round(X(n, 0))} ${round(Y(n, 0) + 11)}v-11`, 'edge');
  let grid = '';
  for (let i = 1; i < n; i++) grid += points([[X(i, 0), Y(i, 0)], [X(i, 7), Y(i, 7)]]);
  for (let j = 1; j < 7; j++) grid += points([[X(0, j), Y(0, j)], [X(n, j), Y(n, j)]]);
  out += line(grid);
  let label = '', highest = top;
  for (let j = 0; j < 7; j++) for (let i = 0; i < n; i++) {
    const day = weeks[i].find((d) => d.weekday === j);
    if (!day?.count) continue;
    const h = 6 + Math.sqrt(day.count / peak.count) * tall, hot = day.date === peak.date;
    const corner = (a, b, z) => [X(i + a, j + b), Y(i + a, j + b) - z];
    out += line(quad([corner(0.08, 0.92, 0), corner(0.08, 0.92, h), corner(0.92, 0.92, h), corner(0.92, 0.92, 0)]), `edge ${hot ? 'f-signal' : 'solid'}`)
      + line(quad([corner(0.92, 0.92, 0), corner(0.92, 0.92, h), corner(0.92, 0.08, h), corner(0.92, 0.08, 0)]), `edge ${hot ? 'f-signal' : 'face'}`)
      + line(quad([corner(0.08, 0.08, h), corner(0.92, 0.08, h), corner(0.92, 0.92, h), corner(0.08, 0.92, h)]), 'edge solid');
    highest = Math.min(highest, Y(i, j) - h);
    if (hot) {
      const words = `${day.count} on ${spokenDate(day.date)}`, x = X(i + 0.5, j + 0.5), y = Y(i, j) - h - 14, toLeft = x > measure(words, size + 1, 'strong') + 4;
      label = text(x + (toLeft ? 8 : -8), y, size + 1, words, { font: 'strong', align: toLeft ? 'end' : 'start', halo: true });
      highest = Math.min(highest, y - size);
    }
  }
  let last = null, lastAt = -9;
  weeks.forEach((week, i) => {
    const month = monthOf(week[0].date);
    if (month !== last && i - lastAt > 2 && i < n - 1 && (i > 0 || +week[0].date.slice(8) <= 7)) { out += text(X(i, 7) - 2, Y(i, 7) + size + 17, size, MONTHS[month], { tone: 'muted', align: 'middle' }); lastAt = i; }
    last = month;
  });
  return { body: out + label, top: highest - 10, bottom: Y(n, 7) + size + 22 };
}

export function drawTerrain(data, theme) {
  const { peak, total } = summarise(data);
  const names = [`terrain/wide-${theme}.svg`, `terrain/narrow-${theme}.svg`];
  if (!peak) {
    const blank = (w) => document(w, 80, text(0, 44, 16, 'No contributions to show yet.', { tone: 'muted' }), { theme, title: 'No contributions to show yet.' });
    return { [names[0]]: blank(880), [names[1]]: blank(400) };
  }
  const title = `A year of ${total} contributions as a block model, one block per active day. The tallest is ${peak.count} on ${spokenDate(peak.date)}.`;
  const wide = plate(data.weeks, peak, { left: 100, top: 176, dx: (768 / data.weeks.length), sx: 12, dy: 2.9, sy: 12.6, tall: 126, size: 13 });
  const half = Math.ceil(data.weeks.length / 2), shape = { left: 74, dx: 318 / half, sx: 8.6, dy: 2.4, sy: 10.6, tall: 104, size: 14 };
  const older = plate(data.weeks.slice(0, half), peak, { ...shape, top: 0 });
  const drawNewer = (top) => plate(data.weeks.slice(half), peak, { ...shape, top });
  const newer = drawNewer(older.bottom + 14 - drawNewer(0).top);
  return {
    [names[0]]: document(880, wide.bottom - wide.top, wide.body, { theme, title, top: wide.top }),
    [names[1]]: document(400, newer.bottom - older.top, older.body + newer.body, { theme, title, top: older.top }),
  };
}
