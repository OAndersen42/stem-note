'use client';

import { useId } from 'react';
import { EventRecord, NoteSettings, RowColor, RoutePoint } from '@/lib/types';

interface Props {
  events: EventRecord[];
  totalKm: number;
  raceName: string;
  settings: NoteSettings;
  route?: RoutePoint[];
  smoothedEle?: number[];
}

function fmtKm(km: number, decimals: boolean): string {
  if (Math.abs(km) >= 100 || !decimals) return Math.round(km).toString();
  return (Math.round(km * 10) / 10).toFixed(1);
}

function buildLabel(ev: EventRecord, s: NoteSettings): string {
  if (ev.type === 'hill') {
    const parts = [ev.label || 'Hill'];
    if (s.showGain && ev.gainM)       parts.push(`+${ev.gainM}m`);
    if (s.showGradient && ev.avgGrad) parts.push(`${ev.avgGrad}%`);
    if (s.showCategory && ev.category)
      parts.push(ev.category === 'HC' ? 'HC' : `C${ev.category}`);
    return parts.join(' ');
  }
  if (ev.type === 'feed')   return ev.label || 'Feedzone';
  if (ev.type === 'sprint') return ev.label || 'Sprint';
  if (ev.type === 'cobble') return ev.label || 'Cobblestone';
  if (ev.type === 'neutral') return ev.label || 'Neutral';
  return ev.label || 'Point';
}

function rowColor(ev: EventRecord, colors: NoteSettings['colors']): RowColor {
  if (ev.customColor) return ev.customColor;
  if (ev.type === 'hill') {
    if (ev.category === 'HC') return colors.hillHC;
    if (ev.category === '1')  return colors.hill1;
    if (ev.category === '2')  return colors.hill2;
    if (ev.category === '3')  return colors.hill3;
    if (ev.category === '4')  return colors.hill4;
    return colors.hillUncat;
  }
  if (ev.type === 'feed')   return colors.feed;
  if (ev.type === 'sprint') return colors.sprint;
  if (ev.type === 'cobble') return colors.cobble;
  if (ev.type === 'custom') return colors.custom;
  if (ev.type === 'neutral') return colors.neutral;
  return { bg: '#ffffff', text: '#000000' };
}

// ── Elevation profile silhouette ──────────────────────────────

function downsample(arr: number[], maxLen: number): number[] {
  if (arr.length <= maxLen) return arr;
  const step = arr.length / maxLen;
  return Array.from({ length: maxLen }, (_, i) => arr[Math.floor(i * step)]);
}

function ProfileMini({
  route,
  smoothedEle,
  events,
  settings,
}: {
  route: RoutePoint[];
  smoothedEle: number[];
  events: EventRecord[];
  settings: NoteSettings;
}) {
  // Unique IDs so multiple SVGs on the same page don't clash
  const uid = useId().replace(/:/g, '');
  const gradId = `pfG${uid}`;
  const clipId = `pfC${uid}`;

  const W = 500, H = 110;
  const totalKm = route[route.length - 1].cumDist;

  const sampled = downsample(smoothedEle, 500);
  const step = route.length / sampled.length;
  const sampledRoute = Array.from({ length: sampled.length }, (_, i) =>
    route[Math.min(Math.floor(i * step), route.length - 1)]
  );

  const minEle = Math.min(...sampled);
  const eleRange = Math.max(...sampled) - minEle || 1;

  const xOf = (km: number) => (km / totalKm) * W;
  const yOf = (ele: number) => (1 - (ele - minEle) / eleRange) * (H - 5) + 3;

  const pts = sampledRoute
    .map((pt, i) => `${xOf(pt.cumDist).toFixed(1)},${yOf(sampled[i]).toFixed(1)}`)
    .join(' L ');
  const linePath = `M ${pts}`;
  const fillPath = `${linePath} L ${W},${H} L 0,${H} Z`;

  // Colour lookup from settings
  const catBg = (cat: string | null | undefined) => {
    if (cat === 'HC') return settings.colors.hillHC.bg;
    if (cat === '1')  return settings.colors.hill1.bg;
    if (cat === '2')  return settings.colors.hill2.bg;
    if (cat === '3')  return settings.colors.hill3.bg;
    if (cat === '4')  return settings.colors.hill4.bg;
    return settings.colors.hillUncat.bg;
  };

  const hillEvents = events.filter(
    (e) => e.type === 'hill' && e.endKm != null && !isNaN(e.startKm) && !isNaN(e.endKm!) && e.startKm <= totalKm
  );
  const cobbleEvents = events.filter(
    (e) => e.type === 'cobble' && e.endKm != null && !isNaN(e.startKm) && !isNaN(e.endKm!) && e.startKm <= totalKm
  );
  const markerEvents = events.filter(
    (e) => e.type !== 'hill' && e.type !== 'cobble' && e.type !== 'neutral' && !isNaN(e.startKm) && e.startKm >= 0 && e.startKm <= totalKm
  );

  return (
    <div style={{ borderBottom: '1.5px solid black', lineHeight: 0 }}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        style={{ display: 'block', width: '100%' }}
        preserveAspectRatio="none"
      >
        <defs>
          {/* Sky-blue base gradient */}
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%"   stopColor="#38bdf8" stopOpacity="0.95" />
            <stop offset="60%"  stopColor="#7dd3fc" stopOpacity="0.75" />
            <stop offset="100%" stopColor="#e0f2fe" stopOpacity="0.5" />
          </linearGradient>
          {/* Clip to the profile fill shape */}
          <clipPath id={clipId}>
            <path d={fillPath} />
          </clipPath>
        </defs>

        {/* Base sky fill */}
        <path d={fillPath} fill={`url(#${gradId})`} />

        {/* Hill category colour overlays clipped to the profile */}
        {hillEvents.map((ev) => (
          <rect
            key={ev.id}
            x={xOf(Math.max(0, ev.startKm))}
            y={0}
            width={xOf(Math.min(totalKm, ev.endKm!)) - xOf(Math.max(0, ev.startKm))}
            height={H}
            fill={ev.customColor?.bg ?? catBg(ev.category)}
            opacity={0.55}
            clipPath={`url(#${clipId})`}
          />
        ))}

        {/* Cobblestone section overlays clipped to the profile */}
        {cobbleEvents.map((ev) => (
          <rect
            key={ev.id}
            x={xOf(Math.max(0, ev.startKm))}
            y={0}
            width={xOf(Math.min(totalKm, ev.endKm!)) - xOf(Math.max(0, ev.startKm))}
            height={H}
            fill={settings.colors.cobble.bg}
            opacity={0.5}
            clipPath={`url(#${clipId})`}
          />
        ))}

        {/* Profile outline */}
        <path d={linePath} fill="none" stroke="#1e40af" strokeWidth={2.5} />

        {/* Cobblestone boundary lines */}
        {cobbleEvents.map((ev) => (
          <g key={`cb-${ev.id}`}>
            <line
              x1={xOf(Math.max(0, ev.startKm))} y1={0}
              x2={xOf(Math.max(0, ev.startKm))} y2={H}
              stroke={settings.colors.cobble.bg} strokeWidth={3}
            />
            <line
              x1={xOf(Math.min(totalKm, ev.endKm!))} y1={0}
              x2={xOf(Math.min(totalKm, ev.endKm!))} y2={H}
              stroke={settings.colors.cobble.bg} strokeWidth={3}
              strokeDasharray="6 4"
            />
          </g>
        ))}

        {/* Hill boundary lines — start always dashed, end solid only for KOM */}
        {hillEvents.map((ev) => {
          const color = ev.customColor?.bg ?? catBg(ev.category);
          return (
            <g key={`hl-${ev.id}`}>
              <line x1={xOf(Math.max(0, ev.startKm))} y1={0}
                x2={xOf(Math.max(0, ev.startKm))} y2={H}
                stroke={color} strokeWidth={4} strokeDasharray="6 4" />
              <line x1={xOf(Math.min(totalKm, ev.endKm!))} y1={0}
                x2={xOf(Math.min(totalKm, ev.endKm!))} y2={H}
                stroke={color} strokeWidth={4} strokeDasharray={ev.komFinish ? undefined : '6 4'} />
            </g>
          );
        })}

        {/* Feedzone / sprint markers */}
        {markerEvents.map((ev) => (
          <line
            key={ev.id}
            x1={xOf(ev.startKm)} y1={0}
            x2={xOf(ev.startKm)} y2={H}
            stroke={ev.type === 'feed' ? '#16a34a' : ev.type === 'sprint' ? '#7c3aed' : '#6b7280'}
            strokeWidth={5}
            strokeDasharray="8 4"
          />
        ))}
      </svg>
    </div>
  );
}

// ── Stem row ──────────────────────────────────────────────────

interface RowProps {
  bg: string;
  textColor: string;
  leftKm: string;
  label: string;
  rightKm: string;
}

function StemRow({ bg, textColor, leftKm, label, rightKm }: RowProps) {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'auto 1fr auto',
        columnGap: '1.5mm',
        alignItems: 'center',
        borderBottom: '2px solid #000',
        minHeight: '9mm',
        padding: '0.8mm 1.5mm',
        backgroundColor: bg,
        color: textColor,
      }}
    >
      <span style={{ fontWeight: 900, textAlign: 'left', fontSize: '12pt', lineHeight: 1.1, whiteSpace: 'nowrap' }}>
        {leftKm}
      </span>
      {/* Allow wrapping so long labels never truncate */}
      <span
        style={{
          textAlign: 'center',
          fontWeight: 800,
          fontSize: '9.5pt',
          lineHeight: 1.15,
          wordBreak: 'break-word',
        }}
      >
        {label}
      </span>
      <span style={{ fontWeight: 900, textAlign: 'right', fontSize: '12pt', lineHeight: 1.1, whiteSpace: 'nowrap' }}>
        {rightKm}
      </span>
    </div>
  );
}

// ── Legend ────────────────────────────────────────────────────

const LEGEND_KEYS: { label: string; key: keyof NoteSettings['colors'] }[] = [
  { label: 'HC',     key: 'hillHC' },
  { label: 'C1',     key: 'hill1' },
  { label: 'C2',     key: 'hill2' },
  { label: 'C3',     key: 'hill3' },
  { label: 'C4',     key: 'hill4' },
  { label: 'Uncat',  key: 'hillUncat' },
  { label: 'Feed',   key: 'feed' },
  { label: 'Sprint', key: 'sprint' },
  { label: 'Cobble', key: 'cobble' },
  { label: 'Neutral', key: 'neutral' },
  { label: 'Custom', key: 'custom' },
];

// ── Main export ───────────────────────────────────────────────

export default function StemNote({ events, totalKm, raceName, settings, route, smoothedEle }: Props) {
  const sorted = [...events].sort((a, b) => a.startKm - b.startKm);
  const fmt = (km: number) => fmtKm(km, settings.showKmDecimals);

  return (
    <div>
      <div
        id="stem-note"
        style={{
          width: `${settings.noteWidthCm}cm`,
          minHeight: '7cm',
          fontFamily: "'Arial Narrow', Arial, Helvetica, sans-serif",
          border: '2px solid black',
          backgroundColor: 'white',
          color: 'black',
        }}
      >
        {/* Optional elevation silhouette at top */}
        {settings.showElevationProfile && route && smoothedEle && route.length > 1 && (
          <ProfileMini route={route} smoothedEle={smoothedEle} events={events} settings={settings} />
        )}

        {/* Events before km 0 (neutral zone) */}
        {sorted.filter((ev) => ev.startKm < 0).map((ev) => {
          const { bg, text } = rowColor(ev, settings.colors);
          const endStr = ev.endKm != null ? `${fmt(ev.endKm)}${ev.komFinish ? ' ★' : ''}` : '';
          return (
            <StemRow key={ev.id} bg={bg} textColor={text}
              leftKm={fmt(ev.startKm)} label={buildLabel(ev, settings)} rightKm={endStr} />
          );
        })}

        <StemRow
          bg={settings.colors.start.bg}
          textColor={settings.colors.start.text}
          leftKm=""
          label={raceName || 'START'}
          rightKm=""
        />

        {/* Events from km 0 onwards */}
        {sorted.filter((ev) => ev.startKm >= 0).map((ev) => {
          const { bg, text } = rowColor(ev, settings.colors);
          const endStr = ev.endKm != null ? `${fmt(ev.endKm)}${ev.komFinish ? ' ★' : ''}` : '';
          return (
            <StemRow key={ev.id} bg={bg} textColor={text}
              leftKm={fmt(ev.startKm)} label={buildLabel(ev, settings)} rightKm={endStr} />
          );
        })}

        <StemRow
          bg={settings.colors.finish.bg}
          textColor={settings.colors.finish.text}
          leftKm=""
          label="FINISH"
          rightKm={fmt(totalKm)}
        />
      </div>

      {/* Colour legend — screen only */}
      <div className="mt-3 flex flex-wrap gap-1 print:hidden">
        {LEGEND_KEYS.map(({ label, key }) => {
          const c = settings.colors[key];
          return (
            <span
              key={key}
              className="text-[9px] px-1.5 py-0.5 rounded font-semibold"
              style={{ backgroundColor: c.bg, color: c.text }}
            >
              {label}
            </span>
          );
        })}
      </div>
    </div>
  );
}
