'use client';

import { useState } from 'react';
import { EventRecord, RowColor, DEFAULT_NOTE_SETTINGS } from '@/lib/types';

const KM_INPUT_CLASS =
  'w-full bg-white/10 border border-white/20 rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-blue-400 disabled:opacity-30';

// Keeps its own text while typing, so in-between values like "-" or "-0."
// are not thrown away. A parent update only lands when the input is not focused.
function KmInput({
  value,
  onCommit,
  allowEmpty = false,
  disabled = false,
  placeholder,
}: {
  value: number | null;
  onCommit: (v: number | null) => void;
  allowEmpty?: boolean;
  disabled?: boolean;
  placeholder?: string;
}) {
  const shown = value == null || isNaN(value) ? '' : String(value);
  const [text, setText] = useState(shown);
  const [focused, setFocused] = useState(false);

  return (
    <input
      type="text"
      inputMode="decimal"
      value={focused ? text : shown}
      placeholder={placeholder}
      disabled={disabled}
      className={KM_INPUT_CLASS}
      onFocus={() => { setText(shown); setFocused(true); }}
      onBlur={() => setFocused(false)}
      onChange={(e) => {
        const t = e.target.value.replace(',', '.');
        setText(t);
        if (t.trim() === '') { if (allowEmpty) onCommit(null); return; }
        const v = Number(t);
        if (!isNaN(v)) onCommit(v);
      }}
    />
  );
}

interface Props {
  events: EventRecord[];
  onUpdate: (id: string, patch: Partial<EventRecord>) => void;
  onRemove: (id: string) => void;
  onAddFeed: () => void;
  onAddSprint: () => void;
  onAddCustom: () => void;
  onAddCobble: () => void;
  onAddNeutral: () => void;
}

const TYPE_COLORS: Record<EventRecord['type'], string> = {
  hill:   'bg-red-500/20 text-red-300 border-red-500/30',
  feed:   'bg-green-500/20 text-green-300 border-green-500/30',
  sprint: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  custom: 'bg-violet-500/20 text-violet-300 border-violet-500/30',
  cobble: 'bg-gray-500/20 text-gray-300 border-gray-500/30',
  neutral: 'bg-white/10 text-white/70 border-white/30',
};

const TYPE_LABELS: Record<EventRecord['type'], string> = {
  hill:   'Hill',
  feed:   'Feed',
  sprint: 'Sprint',
  custom: 'Point',
  cobble: 'Cobble',
  neutral: 'Neutral',
};

const HAS_END_KM: Record<EventRecord['type'], boolean> = {
  hill: true, feed: true, sprint: true, custom: false, cobble: true, neutral: true,
};

const COLOR_PRESETS: Array<{ label: string; color: RowColor }> = [
  { label: 'HC',    color: { bg: '#450a0a', text: '#ffffff' } },
  { label: 'C1',   color: { bg: '#dc2626', text: '#ffffff' } },
  { label: 'C2',   color: { bg: '#ea580c', text: '#ffffff' } },
  { label: 'C3',   color: { bg: '#f59e0b', text: '#000000' } },
  { label: 'C4',   color: { bg: '#facc15', text: '#000000' } },
  { label: 'Uncat', color: { bg: '#d1d5db', text: '#000000' } },
  { label: 'White', color: { bg: '#ffffff', text: '#000000' } },
  { label: 'Black', color: { bg: '#000000', text: '#ffffff' } },
];

function categoryDefaultColor(ev: EventRecord): RowColor {
  const c = DEFAULT_NOTE_SETTINGS.colors;
  if (ev.category === 'HC') return c.hillHC;
  if (ev.category === '1')  return c.hill1;
  if (ev.category === '2')  return c.hill2;
  if (ev.category === '3')  return c.hill3;
  if (ev.category === '4')  return c.hill4;
  return c.hillUncat;
}

// grid: type(58px) | startKm(68px) | label(1fr) | endKm(68px) | delete(28px)
const GRID = 'grid grid-cols-[58px_68px_1fr_68px_28px]';

export default function EventList({ events, onUpdate, onRemove, onAddFeed, onAddSprint, onAddCustom, onAddCobble, onAddNeutral }: Props) {
  if (events.length === 0) {
    return (
      <div className="bg-white/5 rounded-xl p-4">
        <p className="text-white/40 text-sm text-center">No events yet. Upload a GPX file to detect hills.</p>
      </div>
    );
  }

  return (
    <div className="bg-white/5 rounded-xl overflow-hidden">
      <div className="px-4 py-3 border-b border-white/10">
        <h3 className="text-sm font-semibold text-white/70 uppercase tracking-wide">Events</h3>
      </div>

      {/* Column headers */}
      <div className={`${GRID} gap-2 px-4 py-2 text-[10px] text-white/30 uppercase tracking-wide`}>
        <span>Type</span>
        <span>Start km</span>
        <span>Label</span>
        <span>End km</span>
        <span />
      </div>

      <div className="divide-y divide-white/5">
        {events.map((ev) => {
          const defColor = ev.type === 'hill' ? categoryDefaultColor(ev) : null;
          const effectiveColor = ev.customColor ?? defColor;

          return (
            <div key={ev.id}>
              {/* Main row */}
              <div className={`${GRID} gap-2 px-4 py-2 items-center`}>
                <span className={`text-[10px] px-1.5 py-0.5 rounded border text-center ${TYPE_COLORS[ev.type]}`}>
                  {TYPE_LABELS[ev.type]}
                </span>

                {/* startKm — negatives allowed, e.g. a neutral zone before km 0 */}
                <KmInput
                  value={ev.startKm}
                  onCommit={(v) => { if (v != null) onUpdate(ev.id, { startKm: v }); }}
                />

                <input
                  type="text"
                  value={ev.label}
                  placeholder={TYPE_LABELS[ev.type]}
                  className="w-full bg-white/10 border border-white/20 rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-blue-400"
                  onChange={(e) => onUpdate(ev.id, { label: e.target.value })}
                />

                <KmInput
                  value={ev.endKm}
                  allowEmpty
                  placeholder="—"
                  disabled={!HAS_END_KM[ev.type]}
                  onCommit={(v) => onUpdate(ev.id, { endKm: v })}
                />

                <button
                  onClick={() => onRemove(ev.id)}
                  className="text-white/30 hover:text-red-400 transition-colors text-xl leading-none text-center"
                >
                  ×
                </button>
              </div>

              {/* Hill-specific controls: color override + KOM finish */}
              {ev.type === 'hill' && (
                <div className="flex items-center gap-2 px-4 py-1.5 bg-black/20 border-t border-white/5 flex-wrap">
                  {/* Preset swatches */}
                  <div className="flex items-center gap-1">
                    {COLOR_PRESETS.map(({ label, color }) => (
                      <button
                        key={color.bg}
                        title={label}
                        className="w-4 h-4 rounded-sm transition-all flex-shrink-0"
                        style={{
                          backgroundColor: color.bg,
                          outline: effectiveColor?.bg === color.bg ? '2px solid white' : '1px solid rgba(255,255,255,0.2)',
                          outlineOffset: effectiveColor?.bg === color.bg ? '1px' : '0px',
                        }}
                        onClick={() => onUpdate(ev.id, { customColor: color })}
                      />
                    ))}
                  </div>

                  {/* Custom color pickers */}
                  <div className="flex items-center gap-1.5">
                    <label className="flex flex-col items-center gap-0.5 cursor-pointer" title="Custom background">
                      <span className="text-[8px] text-white/20">BG</span>
                      <input
                        type="color"
                        value={effectiveColor?.bg ?? '#d1d5db'}
                        className="w-6 h-5 rounded cursor-pointer border-0 bg-transparent p-0"
                        onChange={(e) =>
                          onUpdate(ev.id, {
                            customColor: { bg: e.target.value, text: effectiveColor?.text ?? '#000000' },
                          })
                        }
                      />
                    </label>
                    <label className="flex flex-col items-center gap-0.5 cursor-pointer" title="Custom text color">
                      <span className="text-[8px] text-white/20">Text</span>
                      <input
                        type="color"
                        value={effectiveColor?.text ?? '#000000'}
                        className="w-6 h-5 rounded cursor-pointer border-0 bg-transparent p-0"
                        onChange={(e) =>
                          onUpdate(ev.id, {
                            customColor: { bg: effectiveColor?.bg ?? '#d1d5db', text: e.target.value },
                          })
                        }
                      />
                    </label>
                    {ev.customColor && (
                      <button
                        onClick={() => onUpdate(ev.id, { customColor: undefined })}
                        className="text-[9px] text-white/25 hover:text-white/60 transition-colors"
                      >
                        reset
                      </button>
                    )}
                  </div>

                  {/* KOM finish toggle */}
                  <label className="flex items-center gap-1.5 cursor-pointer ml-auto select-none">
                    <input
                      type="checkbox"
                      checked={ev.komFinish ?? false}
                      className="accent-yellow-400 w-3.5 h-3.5"
                      onChange={(e) => onUpdate(ev.id, { komFinish: e.target.checked })}
                    />
                    <span className="text-[10px] text-white/50">KOM finish</span>
                  </label>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="px-4 py-3 border-t border-white/10 grid grid-cols-2 gap-2">
        <button
          onClick={onAddFeed}
          className="py-1.5 text-xs rounded bg-green-700/80 hover:bg-green-600 text-white transition-colors"
        >
          + Feedzone
        </button>
        <button
          onClick={onAddSprint}
          className="py-1.5 text-xs rounded bg-blue-700/80 hover:bg-blue-600 text-white transition-colors"
        >
          + Sprint
        </button>
        <button
          onClick={onAddCobble}
          className="py-1.5 text-xs rounded bg-gray-600/80 hover:bg-gray-500 text-white transition-colors"
        >
          + Cobblestone
        </button>
        <button
          onClick={onAddCustom}
          className="py-1.5 text-xs rounded bg-violet-700/80 hover:bg-violet-600 text-white transition-colors"
        >
          + Custom
        </button>
        <button
          onClick={onAddNeutral}
          disabled={events.some((e) => e.type === 'neutral')}
          className="col-span-2 py-1.5 text-xs rounded bg-white/15 hover:bg-white/25 text-white transition-colors disabled:opacity-30 disabled:hover:bg-white/15"
        >
          + Neutral start
        </button>
      </div>
    </div>
  );
}
