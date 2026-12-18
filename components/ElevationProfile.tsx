'use client';

import { useRef, useState, MouseEvent } from 'react';
import { RoutePoint, EventRecord } from '@/lib/types';

function hillChartColor(ev: EventRecord): string {
  if (ev.customColor) return ev.customColor.bg;
  if (ev.category === 'HC') return '#b91c1c';
  if (ev.category === '1')  return '#dc2626';
  if (ev.category === '2')  return '#ea580c';
  if (ev.category === '3')  return '#f59e0b';
  if (ev.category === '4')  return '#facc15';
  return '#9ca3af';
}

interface Props {
  route: RoutePoint[];
  smoothedEle: number[];
  events: EventRecord[];
  addMode: 'feed' | null;
  onClickKm: (km: number) => void;
}

const W = 800;
const H = 180;
const PAD = { top: 10, right: 10, bottom: 28, left: 44 };

function findIdxAtDist(route: RoutePoint[], targetKm: number): number {
  let lo = 0, hi = route.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (route[mid].cumDist < targetKm) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

export default function ElevationProfile({ route, smoothedEle, events, addMode, onClickKm }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<{ x: number; km: number; ele: number } | null>(null);

  if (route.length === 0) return null;

  const totalKm = route[route.length - 1].cumDist;
  const minEle = Math.min(...smoothedEle);
  const maxEle = Math.max(...smoothedEle);
  const eleRange = maxEle - minEle || 1;

  const xOf = (km: number) =>
    PAD.left + ((km / totalKm) * (W - PAD.left - PAD.right));
  const yOf = (ele: number) =>
    PAD.top + (1 - (ele - minEle) / eleRange) * (H - PAD.top - PAD.bottom);

  const points = route.map((pt, i) => `${xOf(pt.cumDist)},${yOf(smoothedEle[i])}`).join(' L ');
  const linePath = `M ${points}`;
  const fillPath = `${linePath} L ${xOf(totalKm)},${H - PAD.bottom} L ${xOf(0)},${H - PAD.bottom} Z`;

  // Y-axis labels
  const yTicks = [minEle, minEle + eleRange * 0.5, maxEle].map((e) => Math.round(e));
  // X-axis ticks every 10 km
  const xTickInterval = totalKm <= 60 ? 10 : totalKm <= 120 ? 20 : 50;
  const xTicks: number[] = [];
  for (let km = 0; km <= totalKm; km += xTickInterval) xTicks.push(km);

  const onMouseMove = (e: MouseEvent<SVGSVGElement>) => {
    const rect = svgRef.current!.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    const km = Math.max(0, Math.min(totalKm, ratio * totalKm * (W / (W - PAD.left - PAD.right))));
    const adjKm = ((ratio * rect.width - PAD.left * (rect.width / W)) / ((rect.width - (PAD.left + PAD.right) * (rect.width / W)))) * totalKm;
    const clampedKm = Math.max(0, Math.min(totalKm, adjKm));
    const idx = findIdxAtDist(route, clampedKm);
    setHover({ x: xOf(clampedKm), km: clampedKm, ele: smoothedEle[idx] });
  };

  const onClick = (e: MouseEvent<SVGSVGElement>) => {
    if (!addMode || !hover) return;
    onClickKm(Math.round(hover.km * 10) / 10);
  };

  return (
    <div className="bg-white/5 rounded-xl overflow-hidden">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className={`w-full h-40 ${addMode ? 'cursor-crosshair' : 'cursor-default'}`}
        onMouseMove={onMouseMove}
        onMouseLeave={() => setHover(null)}
        onClick={onClick}
      >
        <defs>
          <linearGradient id="elevGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.05" />
          </linearGradient>
        </defs>

        {/* Hill bands: fill + dotted boundaries (solid for KOM) */}
        {events
          .filter((e) => e.type === 'hill' && e.endKm != null && !isNaN(e.startKm) && !isNaN(e.endKm!))
          .map((e) => {
            const color = hillChartColor(e);
            return (
              <g key={e.id}>
                <rect
                  x={xOf(e.startKm)} y={PAD.top}
                  width={Math.max(0, xOf(e.endKm!) - xOf(e.startKm))}
                  height={H - PAD.top - PAD.bottom}
                  fill={color} opacity={0.12}
                />
                <line x1={xOf(e.startKm)} y1={PAD.top} x2={xOf(e.startKm)} y2={H - PAD.bottom}
                  stroke={color} strokeWidth={1.5} opacity={0.8} strokeDasharray="5 3" />
                <line x1={xOf(e.endKm!)} y1={PAD.top} x2={xOf(e.endKm!)} y2={H - PAD.bottom}
                  stroke={color} strokeWidth={1.5} opacity={0.8} strokeDasharray={e.komFinish ? undefined : '5 3'} />
              </g>
            );
          })}

        {/* Cobblestone bands: fill + dotted boundaries */}
        {events
          .filter((e) => e.type === 'cobble' && e.endKm != null && !isNaN(e.startKm) && !isNaN(e.endKm!))
          .map((e) => (
            <g key={e.id}>
              <rect
                x={xOf(e.startKm)} y={PAD.top}
                width={Math.max(0, xOf(e.endKm!) - xOf(e.startKm))}
                height={H - PAD.top - PAD.bottom}
                fill="rgba(107,114,128,0.18)"
              />
              <line x1={xOf(e.startKm)} y1={PAD.top} x2={xOf(e.startKm)} y2={H - PAD.bottom}
                stroke="rgba(107,114,128,0.7)" strokeWidth={1.5} strokeDasharray="5 3" />
              <line x1={xOf(e.endKm!)} y1={PAD.top} x2={xOf(e.endKm!)} y2={H - PAD.bottom}
                stroke="rgba(107,114,128,0.7)" strokeWidth={1.5} strokeDasharray="5 3" />
            </g>
          ))}

        {/* Neutral start band */}
        {events
          .filter((e) => e.type === 'neutral' && e.endKm != null && !isNaN(e.startKm) && !isNaN(e.endKm!))
          .map((e) => (
            <g key={e.id}>
              <rect
                x={xOf(Math.max(0, e.startKm))} y={PAD.top}
                width={Math.max(0, xOf(Math.max(0, e.endKm!)) - xOf(Math.max(0, e.startKm)))}
                height={H - PAD.top - PAD.bottom}
                fill="rgba(255,255,255,0.08)"
              />
              <line x1={xOf(Math.max(0, e.endKm!))} y1={PAD.top} x2={xOf(Math.max(0, e.endKm!))} y2={H - PAD.bottom}
                stroke="rgba(255,255,255,0.6)" strokeWidth={1.5} />
            </g>
          ))}

        {/* Elevation fill + line */}
        <path d={fillPath} fill="url(#elevGrad)" />
        <path d={linePath} fill="none" stroke="#3b82f6" strokeWidth={2} />

        {/* Feedzone / sprint / custom point markers */}
        {events
          .filter((e) => e.type !== 'hill' && e.type !== 'cobble' && e.type !== 'neutral' && !isNaN(e.startKm))
          .map((e) => (
            <line
              key={e.id}
              x1={xOf(e.startKm)}
              y1={PAD.top}
              x2={xOf(e.startKm)}
              y2={H - PAD.bottom}
              stroke={e.type === 'feed' ? '#22c55e' : e.type === 'sprint' ? '#60a5fa' : '#a78bfa'}
              strokeWidth={2}
              strokeDasharray="4 3"
            />
          ))}

        {/* Y-axis */}
        {yTicks.map((v, i) => (
          <g key={i}>
            <line x1={PAD.left - 4} y1={yOf(v)} x2={PAD.left} y2={yOf(v)} stroke="rgba(255,255,255,0.2)" strokeWidth={1} />
            <text x={PAD.left - 6} y={yOf(v) + 4} textAnchor="end" fill="rgba(255,255,255,0.4)" fontSize={10}>
              {v}
            </text>
          </g>
        ))}

        {/* X-axis ticks */}
        {xTicks.map((km) => (
          <g key={km}>
            <line x1={xOf(km)} y1={H - PAD.bottom} x2={xOf(km)} y2={H - PAD.bottom + 4} stroke="rgba(255,255,255,0.2)" strokeWidth={1} />
            <text x={xOf(km)} y={H - PAD.bottom + 14} textAnchor="middle" fill="rgba(255,255,255,0.4)" fontSize={10}>
              {km}
            </text>
          </g>
        ))}

        {/* Baseline */}
        <line x1={PAD.left} y1={H - PAD.bottom} x2={W - PAD.right} y2={H - PAD.bottom} stroke="rgba(255,255,255,0.2)" strokeWidth={1} />

        {/* Hover line + tooltip */}
        {hover && (
          <g>
            <line x1={hover.x} y1={PAD.top} x2={hover.x} y2={H - PAD.bottom} stroke="rgba(255,255,255,0.5)" strokeWidth={1} />
            <rect
              x={Math.min(hover.x + 6, W - 100)}
              y={PAD.top + 2}
              width={90}
              height={28}
              rx={4}
              fill="rgba(0,0,0,0.7)"
            />
            <text x={Math.min(hover.x + 11, W - 95)} y={PAD.top + 13} fill="white" fontSize={10}>
              {hover.km.toFixed(1)} km
            </text>
            <text x={Math.min(hover.x + 11, W - 95)} y={PAD.top + 25} fill="rgba(255,255,255,0.7)" fontSize={10}>
              {Math.round(hover.ele)} m
            </text>
          </g>
        )}
      </svg>
      {addMode && (
        <p className="text-center text-xs text-yellow-400 py-1">
          Click on the profile to place a feedzone
        </p>
      )}
    </div>
  );
}
