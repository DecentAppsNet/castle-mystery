import { assert } from 'decent-portal';
import { clamp } from './numberUtil';

type ArcPoint = readonly [number, number];

function _interiorSlope(before:number, after:number):number {
  return before * after > 0 ? 2 / (1 / before + 1 / after) : 0;
}

/** Builds cubic Bezier controls from shape-preserving Hermite tangents, with equal time per segment. */
export function createArc(points:readonly ArcPoint[]):readonly ArcPoint[] {
  if (points.length <= 2) return points;
  const deltas = points.slice(1).map(([x, y], index):ArcPoint => [x - points[index][0], y - points[index][1]]);
  const slopes = deltas.slice(1).map(([x, y], index):ArcPoint =>
    [_interiorSlope(deltas[index][0], x), _interiorSlope(deltas[index][1], y)]);
  const first = deltas[0], last = deltas[deltas.length - 1];
  const firstSlope = slopes[0], lastSlope = slopes[slopes.length - 1];
  slopes.unshift([2 * first[0] - firstSlope[0], 2 * first[1] - firstSlope[1]]);
  slopes.push([2 * last[0] - lastSlope[0], 2 * last[1] - lastSlope[1]]);
  const controls = [points[0]];
  deltas.forEach((_, index) => {
    const [startX, startY] = points[index];
    const [endX, endY] = points[index + 1];
    const [startDx, startDy] = slopes[index];
    const [endDx, endDy] = slopes[index + 1];
    controls.push([startX + startDx / 3, startY + startDy / 3],
      [endX - endDx / 3, endY - endDy / 3], points[index + 1]);
  });
  return controls;
}

export function sampleArc(arc:readonly ArcPoint[], progress:number):{ point:ArcPoint, tangent:ArcPoint } {
  assert(arc.length > 0);
  const time = clamp(progress, 0, 1);
  if (arc.length === 1) return { point:arc[0], tangent:[0, 0] };
  if (arc.length === 2) {
    const dx = arc[1][0] - arc[0][0], dy = arc[1][1] - arc[0][1];
    return { point:[arc[0][0] + dx * time, arc[0][1] + dy * time], tangent:[dx, dy] };
  }
  const count = (arc.length - 1) / 3;
  const segment = Math.min(Math.floor(time * count), count - 1);
  const t = time * count - segment, u = 1 - t;
  const [start, first, second, end] = arc.slice(segment * 3, segment * 3 + 4);
  function _position(axis:0|1):number {
    return u ** 3 * start[axis] + 3 * u ** 2 * t * first[axis] + 3 * u * t ** 2 * second[axis] + t ** 3 * end[axis];
  }
  function _tangent(axis:0|1):number {
    return 3 * (u ** 2 * (first[axis] - start[axis]) + 2 * u * t * (second[axis] - first[axis])
      + t ** 2 * (end[axis] - second[axis]));
  }
  return { point:[_position(0), _position(1)], tangent:[_tangent(0), _tangent(1)] };
}