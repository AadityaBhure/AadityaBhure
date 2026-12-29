// Six project cards. Each illustration describes its own project, drawn in a 400 x 130 field.
import { document, line, points, round, seeded, text } from '../lib/svg.mjs';

const circle = (x, y, r, name) => `<circle class="${name}" cx="${round(x)}" cy="${round(y)}" r="${r}"/>`;

const ART = {
  // A retrieval path through a knowledge graph.
  graph() {
    const random = seeded(11);
    const nodes = Array.from({ length: 17 }, (_, i) => [24 + i * 22 + random() * 8, 18 + random() * 96]);
    let edges = '';
    nodes.forEach((a, i) => nodes.slice(i + 1).forEach((b) => { if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 62) edges += points([a, b]); }));
    return line(edges) + line(points([1, 3, 5, 8, 10, 13].map((i) => nodes[i])), 'cyan')
      + nodes.map(([x, y], i) => circle(x, y, i % 4 ? 3.2 : 5, i === 13 ? 'f-signal' : 'node')).join('');
  },
  // Wave rows with the boat between them.
  sea() {
    let out = '';
    for (let j = 0; j < 13; j++) {
      const y = 34 + j * j * 0.52 + j * 1.5, k = 1 + j * 0.28, row = [];
      for (let x = 0; x <= 400; x += 5) row.push([x, y + Math.sin(x / (13 + j * 2.4) + j * 1.7) * k + Math.sin(x / (31 + j) + j * 0.6) * k * 1.4]);
      if (j === 7) out += line('M226 58q34 5 78-4l-9 17h-60zM246 57V45h32l4 11M262 45V20', 'edge solid') + line('M262 20l17 23');
      out += line(points(row), j === 6 ? 'cyan solid' : 'line solid');
    }
    return out;
  },
  // Stages of one print order, with vendor activity above.
  workflow() {
    let out = line('M36 56H364') + line('M36 56H282', 'cyan');
    ['Entry', 'Design', 'Approval', 'Print', 'Done'].forEach((stage, i) => {
      const x = 36 + i * 82;
      out += `<rect class="${i < 3 ? 'f-cyan' : i === 3 ? 'f-signal' : 'edge solid'}" x="${x - 8}" y="48" width="16" height="16"/>` + text(x, 88, 12.5, stage, { tone: 'muted', align: 'middle' });
    });
    for (let i = 0; i < 27; i++) out += line(`M${round(36 + i * 12.6)} ${28 - ((i * 7) % 11)}V34`, i === 19 ? 'signal' : 'line');
    return out;
  },
  // Mean absolute error from the project's committed results.
  errors() {
    const at = (value) => 92 + (value - 2) * 135;
    return [['Persistence', 2.487], ['Linear', 2.543], ['Forest', 2.741], ['Mean', 3.919]].map(([label, value], i) => {
      const y = 16 + i * 25, x = at(value);
      return text(84, y + 4, 12.5, label, { tone: 'muted', align: 'end' }) + line(`M92 ${y}H${round(x)}`, i ? 'line' : 'cyan') + circle(x, y, 5, i ? 'node' : 'f-cyan')
        + text(x + 10, y + 4, 12, value.toFixed(2), i ? { tone: 'muted' } : { font: 'strong' });
    }).join('') + line('M92 108H362M92 108v5M227 108v5M362 108v5') + text(362, 126, 11, 'error, percentage points', { tone: 'muted', align: 'end' });
  },
  // Four agents, with the inspector sending work back.
  agents() {
    return line('M50 60H350') + line('M50 60H250', 'cyan') + line('M150 42C150 14 50 14 50 42', 'signal', 'stroke-dasharray="4 4"')
      + ['Architect', 'Inspector', 'Banker', 'Bureau'].map((agent, i) => { const x = 50 + i * 100; return circle(x, 60, 18, 'edge solid') + circle(x, 60, i === 1 ? 6 : 4, i === 1 ? 'f-signal' : 'node') + text(x, 98, 13, agent, { tone: 'muted', align: 'middle' }); }).join('')
      + text(100, 13, 11.5, 'revise until it passes', { tone: 'muted', align: 'middle' });
  },
  // Convolution layers narrowing into a Grad-CAM heat contour.
  vision() {
    let out = '', x = 14;
    for (const [height, count] of [[84, 3], [64, 4], [44, 5], [26, 6]]) {
      for (let i = 0; i < count; i++) out += `<rect class="line solid" x="${round(x + i * 7)}" y="${round(62 - height / 2 - i * 2)}" width="${round(height * 0.62)}" height="${height}"/>`;
      x += height * 0.62 + count * 7 + 12;
    }
    for (let ring = 5; ring > 0; ring--) {
      const contour = Array.from({ length: 36 }, (_, i) => { const a = (i * Math.PI) / 18, r = ring * 8.5 * (1 + 0.16 * Math.sin(3 * a + 1) + 0.09 * Math.cos(5 * a)); return [340 + Math.cos(a) * r * 1.1, 60 + Math.sin(a) * r]; });
      out += line(`${points(contour)}z`, ring === 1 ? 'f-signal' : ring < 4 ? 'cyan' : 'line');
    }
    return out;
  },
};

export function drawProject(project, theme) {
  const { name, lines, technologies, category, status } = project;
  const body = line('M0 .6H416', 'edge') + `<g transform="translate(8 26)">${ART[project.art]()}</g>`
    + text(0, 192, 23, name, { font: 'head' }) + lines.map((t, i) => text(0, 217 + i * 21, 15, t)).join('')
    + text(0, 270, 13.5, category, { font: 'strong' }) + text(416, 270, 13.5, status, { font: 'strong', align: 'end' })
    + text(0, 291, 13.5, technologies, { tone: 'muted' });
  return { [`projects/${project.id}-${theme}.svg`]: document(436, 312, `<g transform="translate(10 0)">${body}</g>`, { theme, title: `${name}. ${lines.join(' ')} ${technologies}. ${category}. ${status}.` }) };
}
