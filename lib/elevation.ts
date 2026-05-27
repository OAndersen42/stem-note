import { RoutePoint } from './types';

// 5-point simple moving average — removes GPS noise before hill detection
export function smoothElevation(points: RoutePoint[]): number[] {
  return points.map((_, i) => {
    const start = Math.max(0, i - 2);
    const end = Math.min(points.length, i + 3);
    const slice = points.slice(start, end);
    return slice.reduce((sum, p) => sum + p.ele, 0) / slice.length;
  });
}
