'use client';

import { useRef, useState, DragEvent } from 'react';
import { parseGPX } from '@/lib/gpx';
import { smoothElevation } from '@/lib/elevation';
import { autoDetectHills, DEFAULT_HILL_CONFIG } from '@/lib/hillDetection';
import { RoutePoint, Hill, HillConfig } from '@/lib/types';

interface Props {
  onRouteLoaded: (route: RoutePoint[], smoothedEle: number[], hills: Hill[], usedScore: number) => void;
  hillConfig: HillConfig;
}

export default function GpxUpload({ onRouteLoaded, hillConfig }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  const processFile = (file: File) => {
    if (!file.name.toLowerCase().endsWith('.gpx')) {
      setError('Please select a .gpx file');
      return;
    }
    setError(null);
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const route = parseGPX(e.target?.result as string);
        const smoothedEle = smoothElevation(route);
        const { hills, usedScore } = autoDetectHills(route, smoothedEle, { ...hillConfig, minScore: DEFAULT_HILL_CONFIG.minScore });
        onRouteLoaded(route, smoothedEle, hills, usedScore);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to parse GPX file');
      }
    };
    reader.readAsText(file);
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  };

  return (
    <div
      className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
        dragging
          ? 'border-blue-400 bg-blue-400/10'
          : 'border-white/20 hover:border-white/40 hover:bg-white/5'
      }`}
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
      onClick={() => inputRef.current?.click()}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".gpx"
        className="hidden"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) processFile(f); }}
      />
      <div className="text-3xl mb-2">🚴</div>
      {fileName ? (
        <p className="text-green-400 font-medium">{fileName}</p>
      ) : (
        <>
          <p className="text-white/80 font-medium">Drop a GPX file here</p>
          <p className="text-white/40 text-sm mt-1">or click to browse</p>
        </>
      )}
      {error && <p className="text-red-400 text-sm mt-2">{error}</p>}
    </div>
  );
}
