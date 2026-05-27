import { RoutePoint, Hill, HillConfig } from './types';
import { haversineMeters } from './gpx';

export const DEFAULT_HILL_CONFIG: HillConfig = {
  minScore: 5000,
};

// Any two hills separated by less than this gap get merged into one.
const MERGE_GAP_KM = 2.0;

// Internal gradient floor — keeps GPS noise from triggering climbs (not user-configurable).
const CLIMB_GRAD_THRESHOLD = 1;

function climbCategory(score: number): string | null {
  if (score > 64000) return 'HC';
  if (score > 48000) return '1';
  if (score > 32000) return '2';
  if (score > 16000) return '3';
  if (score > 8000) return '4';
  return null;
}

function mergeNearbyHills(hills: Hill[]): Hill[] {
  if (hills.length === 0) return hills;
  const merged: Hill[] = [{ ...hills[0] }];
  for (let i = 1; i < hills.length; i++) {
    const prev = merged[merged.length - 1];
    const curr = hills[i];
    const gap = curr.startKm - (prev.endKm ?? prev.startKm);
    if (gap < MERGE_GAP_KM) {
      const distM = ((curr.endKm ?? curr.startKm) - prev.startKm) * 1000;
      const gainM = prev.gainM + curr.gainM;
      const avgGrad = distM > 0 ? (gainM / distM) * 100 : 0;
      const score = distM * avgGrad;
      merged[merged.length - 1] = {
        ...prev,
        endKm: curr.endKm,
        gainM: Math.round(gainM),
        avgGrad: Math.round(avgGrad * 10) / 10,
        score: Math.round(score),
        category: climbCategory(score),
      };
    } else {
      merged.push({ ...curr });
    }
  }
  return merged;
}

// Score-based detection: climb score = distance_m × avg_gradient_%
// Same method used by Strava, Best Bike Split, emacberry.
export function detectHills(
  route: RoutePoint[],
  smoothedEle: number[],
  config: HillConfig = DEFAULT_HILL_CONFIG
): Hill[] {
  const { minScore } = config;
  const hills: Hill[] = [];

  let climbStartIdx: number | null = null;
  let climbGain = 0;
  let climbDist = 0; // metres

  const flush = (endIdx: number) => {
    if (climbStartIdx === null) {
      return;
    }
    const avgGrad = (climbGain / climbDist) * 100;
    const score = climbDist * avgGrad;
    if (score >= minScore) {
      hills.push({
        id: `hill-${hills.length}`,
        type: 'hill',
        startKm: Math.round(route[climbStartIdx].cumDist * 10) / 10,
        endKm: Math.round(route[endIdx].cumDist * 10) / 10,
        gainM: Math.round(climbGain),
        avgGrad: Math.round(avgGrad * 10) / 10,
        score: Math.round(score),
        category: climbCategory(score),
        label: '',
        editable: true,
      });
    }
    climbStartIdx = null;
    climbGain = 0;
    climbDist = 0;
  };

  for (let i = 1; i < route.length; i++) {
    const elevDiff = smoothedEle[i] - smoothedEle[i - 1];
    const segDist = haversineMeters(route[i - 1], route[i]);
    const gradient = segDist > 0 ? (elevDiff / segDist) * 100 : 0;

    if (gradient >= CLIMB_GRAD_THRESHOLD) {
      if (climbStartIdx === null) climbStartIdx = i - 1;
      climbGain += Math.max(0, elevDiff);
      climbDist += segDist;
    } else {
      flush(i - 1);
    }
  }
  flush(route.length - 1);

  const merged = mergeNearbyHills(hills);

  merged.sort((a, b) => a.startKm - b.startKm);
  merged.forEach((h, i) => {
    h.label = `Hill ${i + 1}`;
    h.id = `hill-${i}`;
  });

  return merged;
}

const AUTO_DETECT_FLOOR = 1000;
const AUTO_DETECT_STEP = 500;

export function autoDetectHills(
  route: RoutePoint[],
  smoothedEle: number[],
  config: HillConfig
): { hills: Hill[]; usedScore: number } {
  let score = config.minScore;
  while (true) {
    const hills = detectHills(route, smoothedEle, { ...config, minScore: score });
    if (hills.length > 0 || score <= AUTO_DETECT_FLOOR) return { hills, usedScore: score };
    score = Math.max(score - AUTO_DETECT_STEP, AUTO_DETECT_FLOOR);
  }
}
