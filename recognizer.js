export const SYMBOLS = [
  { id: 'gate', name: '门', strokes: [[[0.2, 0.85], [0.2, 0.15], [0.8, 0.15], [0.8, 0.85]]] },
  { id: 'cross', name: '连接', strokes: [[[0.2, 0.2], [0.8, 0.8]], [[0.8, 0.2], [0.2, 0.8]]] },
  { id: 'return', name: '回返', strokes: [[[0.5, 0.15], [0.85, 0.85], [0.15, 0.85], [0.5, 0.15]]] },
  { id: 'bridge', name: '延续', strokes: [[[0.15, 0.15], [0.85, 0.15], [0.15, 0.85], [0.85, 0.85]]] },
];

const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

function prepare(strokes) {
  if (!Array.isArray(strokes) || !strokes.length || strokes.length > 6) return null;
  if (strokes.some(stroke => !Array.isArray(stroke))) return null;
  const points = strokes.flat();
  if (points.length < 4 || points.length > 20000 || points.some(point =>
    !Array.isArray(point) || point.length !== 2 || !point.every(Number.isFinite))) return null;
  const xs = points.map(point => point[0]);
  const ys = points.map(point => point[1]);
  const left = Math.min(...xs), top = Math.min(...ys);
  const width = Math.max(...xs) - left, height = Math.max(...ys) - top;
  if (!width || !height || width / height < 0.35 || width / height > 2.8) return null;
  const normalized = strokes.map(stroke => stroke.map(([x, y]) => [(x - left) / width, (y - top) / height]));
  const lengths = normalized.map(stroke => stroke.slice(1).reduce((sum, point, i) => sum + distance(stroke[i], point), 0));
  const length = lengths.reduce((sum, value) => sum + value, 0);
  if (length < 1.8 || length > 5.2) return null;

  // Equal arc-length sampling makes mouse speed, stroke order and direction irrelevant.
  const samples = [];
  normalized.forEach((stroke, index) => {
    if (!lengths[index]) return;
    const count = Math.max(2, Math.round(96 * lengths[index] / length));
    let segment = 1, covered = 0;
    for (let i = 0; i < count; i++) {
      const target = lengths[index] * i / (count - 1);
      while (segment < stroke.length - 1 && covered + distance(stroke[segment - 1], stroke[segment]) < target) {
        covered += distance(stroke[segment - 1], stroke[segment]);
        segment++;
      }
      const start = stroke[segment - 1], end = stroke[segment];
      const span = distance(start, end);
      const ratio = span ? Math.min(1, (target - covered) / span) : 0;
      samples.push([start[0] + (end[0] - start[0]) * ratio, start[1] + (end[1] - start[1]) * ratio]);
    }
  });
  return { samples, length };
}

const templates = SYMBOLS.map(symbol => ({ id: symbol.id, ...prepare(symbol.strokes) }));

function nearestDistances(from, to) {
  return from.map(point => Math.min(...to.map(other => distance(point, other))));
}

export function recognize(strokes) {
  const drawing = prepare(strokes);
  if (!drawing) return null;
  const matches = templates.map(template => {
    const distances = [
      ...nearestDistances(drawing.samples, template.samples),
      ...nearestDistances(template.samples, drawing.samples),
    ].sort((a, b) => a - b);
    const mean = distances.reduce((sum, value) => sum + value, 0) / distances.length;
    const tail = distances[Math.floor(distances.length * 0.95)];
    const lengthRatio = drawing.length / template.length;
    return { id: template.id, mean, tail, lengthRatio, error: mean + tail * 0.3 };
  }).sort((a, b) => a.error - b.error);
  const best = matches[0];
  // shortcut: four coarse shapes only; add calibrated templates if the game's glyph vocabulary grows.
  if (best.mean > 0.08 || best.tail > 0.17 || best.lengthRatio < 0.72 || best.lengthRatio > 1.4 ||
      matches[1].error - best.error < 0.018) return null;
  return { id: best.id, score: Math.max(0, Math.min(1, 1 - best.error / 0.24)) };
}
