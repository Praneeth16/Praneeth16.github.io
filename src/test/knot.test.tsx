import { expect, test } from 'vitest';
import { knots, project } from '../components/home/knot';

test.each(knots.map((k, i) => [i, k.name] as const))('knot %i (%s) fits the drawing area when rotated', (i) => {
  for (const [yaw, pitch] of [[0, 0], [1.2, -.7], [-.6, 1.5], [3.1, 2.4]]) {
    const paths = project(i, yaw, pitch);
    expect(paths.length).toBe(knots[i].strands);
    expect(paths.every(path => path.every((v, j) =>
      Math.abs(v) * (j % 2 ? 94 : 113) < (j % 2 ? 467 : 619)
    ))).toBe(true);
  }
});

test('returning to the original angle restores the initial drawing', () => {
  const initial = project(0, 0, 0)[0].slice();
  expect(project(0, .5, .5)[0]).not.toEqual(initial);
  project(2, 0, 0);
  expect(project(0, 0, 0)[0]).toEqual(initial);
});
