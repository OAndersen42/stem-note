'use client';

import { HillConfig } from '@/lib/types';

interface Props {
  config: HillConfig;
  onChange: (config: HillConfig) => void;
  onRedetect: (config: HillConfig) => void;
}

const MIN_SCORE = 1000;
const MAX_SCORE = 10000;
const STEP = 500;

export default function HillConfigPanel({ config, onChange, onRedetect }: Props) {
  const handleSlider = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newConfig = { ...config, minScore: parseInt(e.target.value) };
    onChange(newConfig);
    onRedetect(newConfig);
  };

  return (
    <div className="bg-white/5 rounded-xl p-4">
      <h3 className="text-sm font-semibold text-white/70 mb-3 uppercase tracking-wide">
        Hill Detection
      </h3>

      <div className="mb-4">
        <div className="flex justify-between items-baseline mb-2">
          <span className="text-xs text-white/50 uppercase tracking-wide">Detection threshold</span>
          <span className="text-xs font-mono text-white/60">score {config.minScore.toLocaleString()}</span>
        </div>
        <input
          type="range"
          min={MIN_SCORE}
          max={MAX_SCORE}
          step={STEP}
          value={config.minScore}
          className="w-full accent-blue-500 cursor-pointer"
          onChange={handleSlider}
        />
        <div className="flex justify-between text-[10px] text-white/30 mt-1">
          <span>More hills</span>
          <span>Fewer hills</span>
        </div>
      </div>

      <button
        onClick={() => onRedetect(config)}
        className="w-full py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors"
      >
        Re-detect hills
      </button>
    </div>
  );
}
