// Header: potential flow around a Joukowski aerofoil at 8 degrees of incidence.
// The streamlines are integrated from the real velocity field, not sketched.
import { document, line, points, text } from '../lib/svg.mjs';

const multiply = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const divide = (a, b) => { const m = b[0] ** 2 + b[1] ** 2; return [(a[0] * b[0] + a[1] * b[1]) / m, (a[1] * b[0] - a[0] * b[1]) / m]; };
const unit = (angle) => [Math.cos(angle), Math.sin(angle)];

const INCIDENCE = (8 * Math.PI) / 180;
const CENTRE = [-0.09, 0.09];
const RADIUS = Math.hypot(1 - CENTRE[0], CENTRE[1]);
const CIRCULATION = 2 * RADIUS * Math.sin(INCIDENCE + Math.asin(CENTRE[1] / RADIUS)); // Kutta condition

/** Circle plane to banner coordinates. */
function toBanner(z) {
  const inverse = divide([1, 0], z);
  const p = multiply([z[0] + inverse[0], z[1] + inverse[1]], unit(-INCIDENCE));
  return [1130 + p[0] * 142, 205 - p[1] * 142];
}

function velocity(z) {
  const d = [z[0] - CENTRE[0], z[1] - CENTRE[1]];
  const free = unit(-INCIDENCE);
  const doublet = divide(multiply(unit(INCIDENCE), [RADIUS ** 2, 0]), multiply(d, d));
  const vortex = divide([0, CIRCULATION], d);
  return [free[0] - doublet[0] + vortex[0], -(free[1] - doublet[1] + vortex[1])];
}

function streamline(offset) {
  const step = 0.0125, path = [];
  let z = multiply([-4.7, offset], unit(INCIDENCE));
  for (let i = 0; i < 900; i++) {
    const v = velocity(z), m = Math.hypot(...v) || 1;
    const middle = velocity([z[0] + (v[0] / m) * step / 2, z[1] + (v[1] / m) * step / 2]), n = Math.hypot(...middle) || 1;
    z = [z[0] + (middle[0] / n) * step, z[1] + (middle[1] / n) * step];
    if (Math.hypot(z[0] - CENTRE[0], z[1] - CENTRE[1]) < RADIUS * 1.002) {
      const a = Math.atan2(z[1] - CENTRE[1], z[0] - CENTRE[0]);
      z = [CENTRE[0] + RADIUS * 1.004 * Math.cos(a), CENTRE[1] + RADIUS * 1.004 * Math.sin(a)];
    }
    if (i % 7) continue;
    const p = toBanner(z);
    if (p[0] > 1640) break;
    if (p[0] > 440) path.push(p);
  }
  return path;
}

function flow() {
  let lines = '';
  for (let k = -11; k <= 11; k++) {
    const d = points(streamline(k * 0.235 - 0.02)), lit = k % 4 === 1;
    lines += line(d, lit ? 'cyan' : 'line', `style="stroke-width:${lit ? 2 : 1.7}"`);
    if (lit) lines += line(d, 'trace', `style="animation-delay:-${((k + 11) * 1.7).toFixed(1)}s"`);
  }
  const outline = Array.from({ length: 121 }, (_, i) => { const u = unit((i / 60) * Math.PI); return toBanner([CENTRE[0] + RADIUS * u[0], CENTRE[1] + RADIUS * u[1]]); });
  const x = 1130, y = 205, reach = 190;
  const angle = line(`M${x} ${y}H${x + reach}M${x} ${y}L${x + reach * Math.cos(INCIDENCE)} ${y + reach * Math.sin(INCIDENCE)}`, 'signal', 'style="stroke-width:2"');
  return { lines, wing: line(points(outline), 'edge solid', 'style="stroke-width:3"') + angle + text(1326, 252, 22, '8°', { font: 'monoStrong', halo: true }) };
}

// One slow pulse travels along each lit streamline. It is hidden when motion is reduced.
const motion = '.trace{stroke-width:4;stroke-dasharray:26 420;animation:flow 26s linear infinite}@keyframes flow{from{stroke-dashoffset:446}to{stroke-dashoffset:0}}@media(prefers-reduced-motion:reduce){.trace{animation:none;opacity:0}}';

export function drawBanner(profile, theme) {
  const { lines, wing } = flow(), [first, last] = profile.name;
  const title = `${first} ${last}, ${profile.brand}. ${profile.positioning.join(' · ')}. Airflow streaming around a wing.`;
  const wide = '<defs><linearGradient id="g"><stop offset=".29" stop-color="#000"/><stop offset=".52" stop-color="#fff"/></linearGradient><mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="1600" height="400"><rect width="1600" height="400" fill="url(#g)"/></mask></defs>'
    + `<g mask="url(#m)">${lines}</g>${wing}`
    + text(78, 178, 104, first, { font: 'head' }) + text(78, 278, 104, last, { font: 'head' })
    + profile.positioning.map((t, i) => text(82, 332 + i * 34, 26, t, { tone: 'muted' })).join('')
    + text(1540, 372, 22, profile.brand, { font: 'mono', tone: 'muted', align: 'end', halo: true });
  const narrow = '<defs><linearGradient id="g" x2="0" y2="1"><stop offset=".48" stop-color="#000"/><stop offset=".6" stop-color="#fff"/></linearGradient><mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="800" height="700"><rect width="800" height="700" fill="url(#g)"/></mask></defs>'
    + `<g mask="url(#m)"><g transform="translate(-520 356) scale(.84)">${lines}</g></g><g transform="translate(-520 356) scale(.84)">${wing}</g>`
    + text(24, 118, 124, first, { font: 'head' }) + text(24, 232, 124, last, { font: 'head' })
    + profile.positioning.map((t, i) => text(28, 290 + i * 42, 33, t, { tone: 'muted' })).join('');
  return {
    [`banner/wide-${theme}.svg`]: document(1600, 400, wide, { theme, title, css: motion }),
    [`banner/narrow-${theme}.svg`]: document(800, 690, narrow, { theme, title, css: motion }),
  };
}
