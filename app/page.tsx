'use client';

import { useState, useCallback, useEffect } from 'react';
import GpxUpload from '@/components/GpxUpload';
import ElevationProfile from '@/components/ElevationProfile';
import EventList from '@/components/EventList';
import HillConfigPanel from '@/components/HillConfig';
import SettingsPanel from '@/components/SettingsPanel';
import StemNote from '@/components/StemNote';
import PrintPanel from '@/components/PrintPanel';
import {
  RoutePoint, EventRecord, Hill, HillConfig, NoteSettings, DEFAULT_NOTE_SETTINGS,
  PrintOptions, DEFAULT_PRINT_OPTIONS,
} from '@/lib/types';
import { smoothElevation } from '@/lib/elevation';
import { autoDetectHills, DEFAULT_HILL_CONFIG } from '@/lib/hillDetection';
import { printSheet, saveAsPDF } from '@/lib/printUtils';

type Tab = 'edit' | 'settings' | 'print';

const SETTINGS_KEY = 'stem-note.settings';
const PRINT_KEY = 'stem-note.print';

// Saved settings are merged over the defaults, so options added later still get a value
function loadSaved<T extends object>(key: string, defaults: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return defaults;
    const saved = JSON.parse(raw);
    const merged = { ...defaults, ...saved } as T & { colors?: object };
    if ('colors' in defaults) {
      merged.colors = { ...(defaults as { colors: object }).colors, ...(saved.colors ?? {}) };
    }
    return merged;
  } catch {
    return defaults;
  }
}

export default function Home() {
  const [route, setRoute] = useState<RoutePoint[]>([]);
  const [smoothedEle, setSmoothedEle] = useState<number[]>([]);
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [hillConfig, setHillConfig] = useState<HillConfig>(DEFAULT_HILL_CONFIG);
  const [raceName, setRaceName] = useState('');
  const [addMode, setAddMode] = useState<'feed' | null>(null);
  const [settings, setSettings] = useState<NoteSettings>(DEFAULT_NOTE_SETTINGS);
  const [activeTab, setActiveTab] = useState<Tab>('edit');
  const [printOptions, setPrintOptions] = useState<PrintOptions>(DEFAULT_PRINT_OPTIONS);
  const [loaded, setLoaded] = useState(false);

  // Remember settings and print options between visits (this browser only)
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- one-off restore from localStorage after hydration */
    setSettings(loadSaved(SETTINGS_KEY, DEFAULT_NOTE_SETTINGS));
    setPrintOptions(loadSaved(PRINT_KEY, DEFAULT_PRINT_OPTIONS));
    setLoaded(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);
  useEffect(() => {
    if (loaded) localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }, [settings, loaded]);
  useEffect(() => {
    if (loaded) localStorage.setItem(PRINT_KEY, JSON.stringify(printOptions));
  }, [printOptions, loaded]);

  const totalKm = route.length > 0 ? route[route.length - 1].cumDist : 0;
  const hasRoute = route.length > 0;

  const onRouteLoaded = useCallback(
    (r: RoutePoint[], ele: number[], hills: Hill[], usedScore: number) => {
      setRoute(r);
      setSmoothedEle(ele);
      setEvents(hills);
      setHillConfig((prev) => ({ ...prev, minScore: usedScore }));
    },
    []
  );

  const redetect = (config: HillConfig) => {
    if (!hasRoute) return;
    const { hills, usedScore } = autoDetectHills(route, smoothedEle, config);
    setHillConfig((prev) => ({ ...prev, minScore: usedScore }));
    setEvents((prev) =>
      [...hills, ...prev.filter((e) => e.type !== 'hill')].sort((a, b) => a.startKm - b.startKm)
    );
  };

  const updateEvent = (id: string, patch: Partial<EventRecord>) =>
    setEvents((prev) =>
      prev.map((e) => (e.id === id ? { ...e, ...patch } : e)).sort((a, b) => a.startKm - b.startKm)
    );

  const removeEvent = (id: string) =>
    setEvents((prev) => prev.filter((e) => e.id !== id));

  const startAddFeed = () => setAddMode((m) => (m === 'feed' ? null : 'feed'));

  const addSprint = () => {
    const id = `sprint-${Date.now()}`;
    setEvents((prev) =>
      [...prev, { id, type: 'sprint' as const, startKm: 0, endKm: null, label: 'Sprint', editable: true }]
        .sort((a, b) => a.startKm - b.startKm)
    );
  };

  const addCustom = () => {
    const id = `custom-${Date.now()}`;
    setEvents((prev) =>
      [...prev, { id, type: 'custom' as const, startKm: 0, endKm: null, label: 'Custom', editable: true }]
        .sort((a, b) => a.startKm - b.startKm)
    );
  };

  const addCobble = () => {
    const id = `cobble-${Date.now()}`;
    setEvents((prev) =>
      [...prev, { id, type: 'cobble' as const, startKm: 0, endKm: 1, label: 'Cobblestone', editable: true }]
        .sort((a, b) => a.startKm - b.startKm)
    );
  };

  const addNeutral = () => {
    if (events.some((e) => e.type === 'neutral')) return;
    const id = `neutral-${Date.now()}`;
    setEvents((prev) =>
      [...prev, { id, type: 'neutral' as const, startKm: -2, endKm: 0, label: 'Neutral', editable: true }]
        .sort((a, b) => a.startKm - b.startKm)
    );
  };

  const onClickKm = (km: number) => {
    if (addMode !== 'feed') return;
    const id = `feed-${Date.now()}`;
    setEvents((prev) =>
      [...prev, { id, type: 'feed' as const, startKm: km, endKm: null, label: 'Feedzone', editable: true }]
        .sort((a, b) => a.startKm - b.startKm)
    );
    setAddMode(null);
  };

  return (
    <main
      className="min-h-screen"
      style={{ background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)' }}
    >
      <div className="max-w-6xl mx-auto px-4 py-6">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-light tracking-widest text-white/80 uppercase">
            Stem Note Generator
          </h1>
          <p className="text-white/40 text-sm mt-1">
            Upload a GPX file to generate your race stem note
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6">
          {/* ── Left panel ── */}
          <div className="flex flex-col gap-4">

            {/* GPX upload — always visible */}
            <GpxUpload onRouteLoaded={onRouteLoaded} hillConfig={hillConfig} />

            {/* Tab switcher */}
            <div className="flex gap-1 p-1 bg-white/5 rounded-xl">
              {(['edit', 'settings', 'print'] as Tab[]).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`flex-1 py-1.5 text-sm rounded-lg capitalize transition-colors ${
                    activeTab === tab
                      ? 'bg-white/15 text-white font-medium'
                      : 'text-white/40 hover:text-white/70'
                  }`}
                >
                  {tab === 'edit' ? 'Edit' : tab === 'settings' ? 'Settings' : 'Print'}
                </button>
              ))}
            </div>

            {/* ── Edit tab ── */}
            {activeTab === 'edit' && (
              <>
                {hasRoute && (
                  <div className="bg-white/5 rounded-xl p-4">
                    <label className="flex flex-col gap-1">
                      <span className="text-xs text-white/50 uppercase tracking-wide">Race name</span>
                      <input
                        type="text"
                        value={raceName}
                        placeholder="e.g. Vättern 2026"
                        className="bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-400"
                        onChange={(e) => setRaceName(e.target.value)}
                      />
                    </label>
                  </div>
                )}

                {hasRoute && (
                  <ElevationProfile
                    route={route}
                    smoothedEle={smoothedEle}
                    events={events}
                    addMode={addMode}
                    onClickKm={onClickKm}
                  />
                )}

                {hasRoute && (
                  <HillConfigPanel
                    config={hillConfig}
                    onChange={setHillConfig}
                    onRedetect={redetect}
                  />
                )}

                {hasRoute && (
                  <EventList
                    events={events}
                    onUpdate={updateEvent}
                    onRemove={removeEvent}
                    onAddFeed={startAddFeed}
                    onAddSprint={addSprint}
                    onAddCustom={addCustom}
                    onAddCobble={addCobble}
                    onAddNeutral={addNeutral}
                  />
                )}

                {!hasRoute && (
                  <p className="text-white/20 text-sm text-center py-8">
                    Upload a GPX file to start editing events
                  </p>
                )}
              </>
            )}

            {/* ── Settings tab ── */}
            {activeTab === 'settings' && (
              <SettingsPanel settings={settings} onChange={setSettings} />
            )}

            {/* ── Print tab ── */}
            {activeTab === 'print' && (
              <PrintPanel
                options={printOptions}
                onChange={setPrintOptions}
                noteWidthCm={settings.noteWidthCm}
                raceName={raceName}
                hasRoute={hasRoute}
              />
            )}

          </div>

          {/* ── Right panel: stem note preview ── */}
          <div className="flex flex-col gap-4">
            <div className="bg-white/5 rounded-xl p-4 lg:sticky lg:top-6">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-white/70 uppercase tracking-wide">
                  Preview
                </h2>
                {hasRoute && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => printSheet(raceName, settings.noteWidthCm, printOptions)}
                      className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors"
                      title="Print settings are in the Print tab"
                    >
                      Print{printOptions.copies > 1 ? ` ×${printOptions.copies}` : ''}
                    </button>
                    <button
                      onClick={() => saveAsPDF(raceName, settings.noteWidthCm, printOptions.tapeTabMm)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium transition-colors"
                    >
                      PDF
                    </button>
                  </div>
                )}
              </div>

              {hasRoute ? (
                <StemNote
                  events={events}
                  totalKm={totalKm}
                  raceName={raceName}
                  settings={settings}
                  route={route}
                  smoothedEle={smoothedEle}
                />
              ) : (
                <div
                  style={{
                    width: '5cm',
                    minHeight: '7cm',
                    border: '2px dashed rgba(255,255,255,0.15)',
                  }}
                  className="rounded flex items-center justify-center"
                >
                  <p className="text-white/20 text-sm text-center px-4">
                    Upload a GPX file to see your stem note
                  </p>
                </div>
              )}

              {hasRoute && (
                <p className="text-white/30 text-xs mt-3 text-center">
                  Copies, paper size and cut lines are in the Print tab
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
