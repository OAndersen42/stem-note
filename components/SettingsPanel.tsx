'use client';

import { NoteSettings, RowColor, DEFAULT_NOTE_SETTINGS } from '@/lib/types';

interface Props {
  settings: NoteSettings;
  onChange: (s: NoteSettings) => void;
}

// ── Sub-components ────────────────────────────────────────────

function Toggle({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  hint: string;
}) {
  return (
    <div
      className="flex items-center justify-between py-2.5 border-b border-white/5 last:border-0 cursor-pointer select-none"
      onClick={() => onChange(!checked)}
    >
      <div>
        <p className="text-sm text-white/80">{label}</p>
        <p className="text-xs text-white/30">{hint}</p>
      </div>
      <div
        className={`relative w-10 h-5 rounded-full transition-colors flex-shrink-0 ${
          checked ? 'bg-blue-600' : 'bg-white/15'
        }`}
      >
        <div
          className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0.5'
          }`}
        />
      </div>
    </div>
  );
}

function ColorRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: RowColor;
  onChange: (v: RowColor) => void;
}) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
      {/* Live preview of the row */}
      <span
        className="text-xs font-semibold px-2 py-0.5 rounded min-w-[80px] text-center"
        style={{ backgroundColor: value.bg, color: value.text }}
      >
        {label}
      </span>

      <div className="flex items-center gap-3">
        <label className="flex flex-col items-center gap-0.5 cursor-pointer">
          <span className="text-[10px] text-white/30 uppercase tracking-wide">BG</span>
          <input
            type="color"
            value={value.bg}
            className="w-8 h-7 rounded cursor-pointer border-0 bg-transparent p-0"
            onChange={(e) => onChange({ ...value, bg: e.target.value })}
          />
        </label>
        <label className="flex flex-col items-center gap-0.5 cursor-pointer">
          <span className="text-[10px] text-white/30 uppercase tracking-wide">Text</span>
          <input
            type="color"
            value={value.text}
            className="w-8 h-7 rounded cursor-pointer border-0 bg-transparent p-0"
            onChange={(e) => onChange({ ...value, text: e.target.value })}
          />
        </label>
      </div>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────

export default function SettingsPanel({ settings, onChange }: Props) {
  const set = <K extends keyof NoteSettings>(key: K, value: NoteSettings[K]) =>
    onChange({ ...settings, [key]: value });

  const setColor =
    (key: keyof NoteSettings['colors']) => (value: RowColor) =>
      onChange({ ...settings, colors: { ...settings.colors, [key]: value } });

  const resetColors = () =>
    onChange({ ...settings, colors: DEFAULT_NOTE_SETTINGS.colors });

  return (
    <div className="flex flex-col gap-4">

      {/* ── What to show on the note ── */}
      <div className="bg-white/5 rounded-xl p-4">
        <h3 className="text-sm font-semibold text-white/70 mb-1 uppercase tracking-wide">
          Note content
        </h3>
        <p className="text-xs text-white/30 mb-3">Choose what appears in hill row labels</p>

        <Toggle
          checked={settings.showGain}
          onChange={(v) => set('showGain', v)}
          label="Elevation gain"
          hint='Shows "+420m" on hill rows'
        />
        <Toggle
          checked={settings.showGradient}
          onChange={(v) => set('showGradient', v)}
          label="Average gradient"
          hint='Shows "5.1%" on hill rows'
        />
        <Toggle
          checked={settings.showCategory}
          onChange={(v) => set('showCategory', v)}
          label="Climb category"
          hint='Shows "C2" or "HC" on hill rows'
        />
        <Toggle
          checked={settings.showKmDecimals}
          onChange={(v) => set('showKmDecimals', v)}
          label="Decimal km values"
          hint='"36.4" instead of "36"'
        />
        <Toggle
          checked={settings.showElevationProfile}
          onChange={(v) => set('showElevationProfile', v)}
          label="Elevation profile"
          hint="Silhouette chart at the top of the note"
        />

        <div className="flex items-center justify-between py-2.5 border-b border-white/5 last:border-0">
          <div>
            <p className="text-sm text-white/80">Note width</p>
            <p className="text-xs text-white/30">Physical width of the printed card</p>
          </div>
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              min={3}
              max={12}
              step={0.5}
              value={settings.noteWidthCm}
              className="w-16 bg-white/10 border border-white/20 rounded px-2 py-1 text-sm text-white text-right focus:outline-none focus:border-blue-400"
              onChange={(e) => set('noteWidthCm', parseFloat(e.target.value) || 5)}
            />
            <span className="text-white/40 text-xs">cm</span>
          </div>
        </div>
      </div>

      {/* ── Row colors ── */}
      <div className="bg-white/5 rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-sm font-semibold text-white/70 uppercase tracking-wide">
              Row colors
            </h3>
            <p className="text-xs text-white/30 mt-0.5">Click swatches to pick BG and text colors</p>
          </div>
          <button
            onClick={resetColors}
            className="text-xs text-white/30 hover:text-white/60 transition-colors"
          >
            Reset
          </button>
        </div>

        <ColorRow label="Start"      value={settings.colors.start}     onChange={setColor('start')} />
        <ColorRow label="Finish"     value={settings.colors.finish}    onChange={setColor('finish')} />
        <ColorRow label="Hill HC"    value={settings.colors.hillHC}    onChange={setColor('hillHC')} />
        <ColorRow label="Hill Cat 1" value={settings.colors.hill1}     onChange={setColor('hill1')} />
        <ColorRow label="Hill Cat 2" value={settings.colors.hill2}     onChange={setColor('hill2')} />
        <ColorRow label="Hill Cat 3" value={settings.colors.hill3}     onChange={setColor('hill3')} />
        <ColorRow label="Hill Cat 4" value={settings.colors.hill4}     onChange={setColor('hill4')} />
        <ColorRow label="Hill (uncat)" value={settings.colors.hillUncat} onChange={setColor('hillUncat')} />
        <ColorRow label="Feedzone"      value={settings.colors.feed}      onChange={setColor('feed')} />
        <ColorRow label="Sprint"        value={settings.colors.sprint}    onChange={setColor('sprint')} />
        <ColorRow label="Cobblestone"   value={settings.colors.cobble}    onChange={setColor('cobble')} />
        <ColorRow label="Neutral"       value={settings.colors.neutral}   onChange={setColor('neutral')} />
        <ColorRow label="Custom"        value={settings.colors.custom}    onChange={setColor('custom')} />
      </div>

    </div>
  );
}
