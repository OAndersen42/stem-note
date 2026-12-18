'use client';

import { useEffect, useState } from 'react';
import { PrintOptions, DEFAULT_PRINT_OPTIONS } from '@/lib/types';
import { measureNoteMm, sheetLayout, printSheet, saveAsPDF } from '@/lib/printUtils';

interface Props {
  options: PrintOptions;
  onChange: (o: PrintOptions) => void;
  noteWidthCm: number;
  raceName: string;
  hasRoute: boolean;
}

const INPUT =
  'w-16 bg-white/10 border border-white/20 rounded px-2 py-1 text-sm text-white text-right focus:outline-none focus:border-blue-400';

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5 border-b border-white/5 last:border-0">
      <div>
        <p className="text-sm text-white/80">{label}</p>
        {hint && <p className="text-xs text-white/30">{hint}</p>}
      </div>
      <div className="flex items-center gap-1.5 flex-shrink-0">{children}</div>
    </div>
  );
}

function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex gap-1 p-0.5 bg-white/5 rounded-lg">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={`px-2.5 py-1 text-xs rounded-md transition-colors ${
            value === o.value ? 'bg-white/15 text-white font-medium' : 'text-white/40 hover:text-white/70'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function NumberField({
  value,
  min,
  max,
  step = 1,
  unit,
  onChange,
}: {
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (v: number) => void;
}) {
  return (
    <>
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        className={INPUT}
        onChange={(e) => {
          const v = parseFloat(e.target.value);
          if (!isNaN(v)) onChange(Math.min(max, Math.max(min, v)));
        }}
      />
      {unit && <span className="text-white/40 text-xs w-6">{unit}</span>}
    </>
  );
}

export default function PrintPanel({ options, onChange, noteWidthCm, raceName, hasRoute }: Props) {
  const set = <K extends keyof PrintOptions>(key: K, value: PrintOptions[K]) =>
    onChange({ ...options, [key]: value });

  // Track the note's real height so the page layout estimate stays right
  const [noteMm, setNoteMm] = useState(0);
  useEffect(() => {
    const note = document.getElementById('stem-note');
    if (!note) return;
    // ResizeObserver also reports once right away, which sets the first value
    const ro = new ResizeObserver(() => setNoteMm(measureNoteMm()));
    ro.observe(note);
    return () => ro.disconnect();
  }, [hasRoute]);

  const layout = hasRoute && noteMm > 0 ? sheetLayout(options, noteWidthCm, noteMm) : null;

  return (
    <div className="flex flex-col gap-4">
      <div className="bg-white/5 rounded-xl p-4">
        <h3 className="text-sm font-semibold text-white/70 mb-1 uppercase tracking-wide">Copies</h3>
        <p className="text-xs text-white/30 mb-3">
          Print several notes on one sheet — spares, teammates or a second bike
        </p>

        <Row label="Number of copies">
          <button
            onClick={() => set('copies', Math.max(1, options.copies - 1))}
            className="w-7 h-7 rounded bg-white/10 hover:bg-white/20 text-white"
          >
            −
          </button>
          <NumberField value={options.copies} min={1} max={60} onChange={(v) => set('copies', Math.round(v))} />
          <button
            onClick={() => set('copies', Math.min(60, options.copies + 1))}
            className="w-7 h-7 rounded bg-white/10 hover:bg-white/20 text-white"
          >
            +
          </button>
        </Row>

        {layout && (
          <div className="mt-3 rounded-lg bg-black/20 px-3 py-2 text-xs text-white/60 flex items-center justify-between gap-3">
            <span>
              {layout.across} × {layout.down} = <b className="text-white">{layout.perPage}</b> per page ·{' '}
              <b className="text-white">{layout.pages}</b> page{layout.pages > 1 ? 's' : ''}
            </span>
            <button
              onClick={() => set('copies', layout.perPage * layout.pages)}
              className="px-2 py-1 rounded bg-white/10 hover:bg-white/20 text-white/80 whitespace-nowrap"
            >
              Fill page{layout.pages > 1 ? 's' : ''}
            </button>
          </div>
        )}
        {layout?.tooTall && (
          <p className="mt-2 text-xs text-amber-300">
            The note is taller than the page — it will be split. Try landscape, a smaller margin or fewer rows.
          </p>
        )}
      </div>

      <div className="bg-white/5 rounded-xl p-4">
        <h3 className="text-sm font-semibold text-white/70 mb-3 uppercase tracking-wide">Paper</h3>

        <Row label="Paper size">
          <Segmented
            value={options.paper}
            options={[{ value: 'A4', label: 'A4' }, { value: 'Letter', label: 'Letter' }]}
            onChange={(v) => set('paper', v)}
          />
        </Row>
        <Row label="Orientation">
          <Segmented
            value={options.orientation}
            options={[{ value: 'portrait', label: 'Portrait' }, { value: 'landscape', label: 'Landscape' }]}
            onChange={(v) => set('orientation', v)}
          />
        </Row>
        <Row label="Page margin" hint="Most printers need at least 5 mm">
          <NumberField value={options.marginMm} min={0} max={30} unit="mm" onChange={(v) => set('marginMm', v)} />
        </Row>
        <Row label="Space between notes">
          <NumberField value={options.gapMm} min={0} max={20} unit="mm" onChange={(v) => set('gapMm', v)} />
        </Row>
      </div>

      <div className="bg-white/5 rounded-xl p-4">
        <h3 className="text-sm font-semibold text-white/70 mb-3 uppercase tracking-wide">Cutting &amp; mounting</h3>

        <Row label="Cut lines" hint="Dashed line around each note to cut along">
          <input
            type="checkbox"
            checked={options.cutMarks}
            className="accent-blue-500 w-4 h-4"
            onChange={(e) => set('cutMarks', e.target.checked)}
          />
        </Row>
        <Row label="Tape strip" hint="Blank strip above the note to tape around the stem — 0 for none">
          <NumberField value={options.tapeTabMm} min={0} max={40} unit="mm" onChange={(v) => set('tapeTabMm', v)} />
        </Row>

        <button
          onClick={() => onChange(DEFAULT_PRINT_OPTIONS)}
          className="mt-2 text-xs text-white/30 hover:text-white/60 transition-colors"
        >
          Reset print settings
        </button>
      </div>

      {hasRoute && (
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => printSheet(raceName, noteWidthCm, options)}
            className="py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors"
          >
            Print {options.copies > 1 ? `${options.copies} copies` : ''}
          </button>
          <button
            onClick={() => saveAsPDF(raceName, noteWidthCm, options.tapeTabMm)}
            className="py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium transition-colors"
          >
            Single card PDF
          </button>
        </div>
      )}
      <p className="text-white/30 text-xs text-center">
        In the print dialog, set scale to 100% / &ldquo;Actual size&rdquo; so the note keeps its real width.
      </p>
    </div>
  );
}
