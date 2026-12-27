// Generate the loading silhouette from the existing PNG's alpha channel.
// Run again after replacing the portrait. The photograph is never modified.
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const root = path.resolve(__dirname, '..');

function simplify(points, tolerance) {
  if (points.length < 3) return points;
  const [ax, ay] = points[0], [bx, by] = points.at(-1);
  const dx = bx - ax, dy = by - ay, length = dx * dx + dy * dy;
  let furthest = 0, distance = tolerance * tolerance;
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i];
    const t = length ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / length)) : 0;
    const d = (x - ax - t * dx) ** 2 + (y - ay - t * dy) ** 2;
    if (d > distance) { distance = d; furthest = i; }
  }
  return furthest ? [...simplify(points.slice(0, furthest + 1), tolerance).slice(0, -1), ...simplify(points.slice(furthest), tolerance)] : [points[0], points.at(-1)];
}

(async () => {
  const { data, info } = await sharp(path.join(root, 'public/muhle-graduation.png')).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  const filled = (x, y) => x >= 0 && y >= 0 && x < width && y < height && data[(y * width + x) * channels + channels - 1] >= 128;
  const edges = new Map();
  const add = (x, y, nx, ny) => {
    const key = y * (width + 1) + x, next = ny * (width + 1) + nx;
    if (!edges.has(key)) edges.set(key, []);
    edges.get(key).push(next);
  };
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (!filled(x, y)) continue;
    if (!filled(x, y - 1)) add(x, y, x + 1, y);
    if (!filled(x + 1, y)) add(x + 1, y, x + 1, y + 1);
    if (!filled(x, y + 1)) add(x + 1, y + 1, x, y + 1);
    if (!filled(x - 1, y)) add(x, y + 1, x, y);
  }
  const loops = [];
  while (edges.size) {
    const first = edges.keys().next().value, points = [];
    let key = first;
    do {
      points.push([key % (width + 1), Math.floor(key / (width + 1))]);
      const next = edges.get(key);
      if (!next?.length) break;
      const old = key;
      key = next.pop();
      if (!next.length) edges.delete(old);
    } while (key !== first);
    loops.push(points);
  }
  const area = points => Math.abs(points.reduce((sum, [x, y], i) => {
    const [nx, ny] = points[(i + 1) % points.length];
    return sum + x * ny - nx * y;
  }, 0));
  const contour = loops.sort((a, b) => area(b) - area(a))[0];
  if (!contour || area(contour) < width * height * 0.2) throw Error('No portrait silhouette found.');
  const middle = Math.floor(contour.length / 2);
  const points = [...simplify(contour.slice(0, middle + 1), 1.2).slice(0, -1), ...simplify([...contour.slice(middle), contour[0]], 1.2).slice(0, -1)];
  const outline = points.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('') + 'Z';
  fs.writeFileSync(path.join(root, 'lib/portrait-outline.ts'), `// Generated from public/muhle-graduation.png by scripts/trace-portrait-outline.cjs.\nexport const portraitOutline = {\n  width: ${width},\n  height: ${height},\n  path: "${outline}",\n} as const\n`);
  console.log(`Portrait silhouette: ${points.length} points, ${outline.length} bytes; original photo unchanged.`);
})().catch(error => { console.error(error.message); process.exitCode = 1; });
