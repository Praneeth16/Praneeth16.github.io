// The central curve winds p times around the torus and q times through its hole.
export const knots = [
  { name: 'Trefoil', p: 2, q: 3, tilt: .55, roll: -.19, yaw: .5, strands: 76 },
  { name: 'Cinquefoil', p: 2, q: 5, tilt: -.37, roll: .51, yaw: 0, strands: 60 },
  { name: 'Torus (3,4)', p: 3, q: 4, tilt: .42, roll: -.75, yaw: 0, strands: 58 },
];
const { cos, sin, PI } = Math;
const samples = 460;

function wind({ p, q, strands }: typeof knots[number]) {
  return Array.from({ length: strands }, (_, i) => {
    const offset = 2 * PI * i / strands;
    const line = new Float32Array(samples * 3);
    for (let j = 0; j < samples; j++) {
      const t = 2 * PI * j / samples;
      const radius = 2.6 + 1.38 * cos(q*t) + .91 * cos(offset + t);
      line[3*j] = radius * cos(p*t);
      line[3*j+1] = radius * sin(p*t);
      line[3*j+2] = 1.5 * sin(q*t) + .91 * sin(offset + t);
    }
    return line;
  });
}

// Reuse the geometry and screen coordinates across pointer events.
const cache = new Map<number, ReturnType<typeof wind>>();
const paths = Array.from({length: Math.max(...knots.map(k => k.strands))},
  () => new Float32Array(samples * 2));

export function project(index: number, yaw: number, pitch: number) {
  const knot = knots[index];
  if (!cache.has(index)) cache.set(index, wind(knot));
  const lines = cache.get(index)!;
  const cy = cos(knot.yaw + yaw), sy = sin(knot.yaw + yaw);
  const cp = cos(knot.tilt + pitch), sp = sin(knot.tilt + pitch);
  const cr = cos(knot.roll), sr = sin(knot.roll);
  lines.forEach((line, i) => {
    const path = paths[i];
    for (let j = 0; j < samples; j++) {
      const x = line[3*j], y = line[3*j+1], z = line[3*j+2];
      const a = x * cy - z * sy;
      const b = y * cp + (x * sy + z * cy) * sp;
      path[2*j] = a * cr - b * sr;
      path[2*j+1] = b * cr + a * sr;
    }
  });
  return paths.slice(0, lines.length);
}
