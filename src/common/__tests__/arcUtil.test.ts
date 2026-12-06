import { describe, expect, it } from 'vitest';
import { createArc, sampleArc } from '../arcUtil';

describe('arc interpolation', () => {
  it('preserves inputs of up to two points', () => {
    const points = [[1, 2], [3, 4]] as const;
    for (const count of [0, 1, 2]) {
      const input = points.slice(0, count);
      expect(createArc(input)).toBe(input);
    }
    expect(sampleArc(createArc(points), .5).point).toEqual([2, 3]);
  });

  it('passes through every point with a level tangent at vertical extrema', () => {
    const points = [[0, 0], [1, 3], [2, 1], [3, 2]] as const;
    const arc = createArc(points);
    points.forEach((point, index) => expect(sampleArc(arc, index / (points.length - 1)).point).toEqual(point));
    expect(sampleArc(arc, 1 / 3).tangent[1]).toBe(0);
    expect(sampleArc(arc, 2 / 3).tangent[1]).toBe(0);
  });
});