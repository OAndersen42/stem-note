import { RoutePoint } from './types';

export function parseGPX(xmlString: string): RoutePoint[] {
  const doc = new DOMParser().parseFromString(xmlString, 'application/xml');

  const parserError = doc.querySelector('parsererror');
  if (parserError) throw new Error('Invalid GPX file');

  // Try namespace-aware first, then fall back to no-namespace
  let trkpts = Array.from(doc.getElementsByTagNameNS('http://www.topografix.com/GPX/1/1', 'trkpt'));
  if (trkpts.length === 0) {
    trkpts = Array.from(doc.getElementsByTagName('trkpt'));
  }
  if (trkpts.length === 0) throw new Error('No track points found in GPX file');

  const points: RoutePoint[] = trkpts.map((pt) => {
    const lat = parseFloat(pt.getAttribute('lat') ?? '0');
    const lon = parseFloat(pt.getAttribute('lon') ?? '0');
    const eleEl = pt.getElementsByTagName('ele')[0];
    const ele = eleEl ? parseFloat(eleEl.textContent ?? '0') : 0;
    const timeEl = pt.getElementsByTagName('time')[0];
    const time = timeEl ? new Date(timeEl.textContent ?? '') : null;
    return { lat, lon, ele, time, cumDist: 0 };
  });

  return buildRoute(points);
}

function haversine(a: RoutePoint, b: RoutePoint): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) *
      Math.cos((b.lat * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.asin(Math.sqrt(s));
}

export function haversineMeters(a: RoutePoint, b: RoutePoint): number {
  return haversine(a, b) * 1000;
}

function buildRoute(points: RoutePoint[]): RoutePoint[] {
  let cum = 0;
  return points.map((pt, i) => {
    if (i > 0) cum += haversine(points[i - 1], pt);
    return { ...pt, cumDist: cum };
  });
}
