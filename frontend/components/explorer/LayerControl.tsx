"use client";

import { useState } from "react";
import { getTranslations, type Locale } from "@/lib/i18n";

export interface HistoricalLayerState {
  officialBorders: boolean;
  indigenousAndDecentralized: boolean;
  modernBordersOverlay: boolean;
  tordesillas: boolean;
  windsAndCurrents: boolean;
  empires: boolean;
}

interface LayerControlProps {
  layers: HistoricalLayerState;
  onChange: (next: HistoricalLayerState) => void;
  locale?: Locale;
  activeYear?: number;
}

export default function LayerControl({
  layers,
  onChange,
  locale = "pt-BR",
  activeYear,
}: LayerControlProps) {
  const [open, setOpen] = useState(false);
  const ml = getTranslations(locale).mapLayers;

  const activeCount =
    Number(layers.officialBorders) +
    Number(layers.indigenousAndDecentralized) +
    Number(layers.modernBordersOverlay) +
    Number(layers.tordesillas) +
    Number(layers.windsAndCurrents) +
    Number(layers.empires);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold shadow-lg backdrop-blur-md transition cursor-pointer ${
          activeCount > 0
            ? "bg-amber-600/90 border-amber-400/50 text-white"
            : "bg-slate-900/90 border-slate-700 text-gray-200 hover:bg-slate-800"
        }`}
        title="Historical Map Layers"
      >
        <span>🗺️</span>
        <span className="hidden sm:inline">{ml.buttonLabel}</span>
        {activeCount > 0 && (
          <span className="rounded-full bg-slate-950/60 px-1.5 py-0.2 text-[10px] font-mono text-amber-200">
            {activeCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-72 rounded-xl bg-slate-950/92 backdrop-blur-md border border-amber-500/25 shadow-2xl p-3 space-y-2.5 z-30 max-h-[75vh] overflow-y-auto">
          <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-300 block">
                {ml.panelTitle}
              </span>
              {activeYear !== undefined && (
                <span className="text-[10px] font-mono text-slate-400">
                  {ml.activeYearLabel}: {activeYear}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-slate-400 hover:text-slate-100 text-xs cursor-pointer"
              aria-label="Close layers"
            >
              ✕
            </button>
          </div>

          <label className="flex items-start gap-2.5 text-xs text-slate-200 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={layers.officialBorders}
              onChange={(e) =>
                onChange({ ...layers, officialBorders: e.target.checked })
              }
              className="mt-0.5 accent-amber-400 rounded cursor-pointer"
            />
            <span>
              <span className="block font-medium text-amber-100">
                {ml.officialBorders}
              </span>
              <span className="block text-[10px] text-slate-400">
                {ml.officialBordersDesc}
              </span>
            </span>
          </label>

          <label className="flex items-start gap-2.5 text-xs text-slate-200 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={layers.indigenousAndDecentralized}
              onChange={(e) =>
                onChange({
                  ...layers,
                  indigenousAndDecentralized: e.target.checked,
                })
              }
              className="mt-0.5 accent-teal-400 rounded cursor-pointer"
            />
            <span>
              <span className="block font-medium text-teal-200">
                {ml.indigenousAndDecentralized}
              </span>
              <span className="block text-[10px] text-slate-400">
                {ml.indigenousAndDecentralizedDesc}
              </span>
            </span>
          </label>

          <label className="flex items-start gap-2.5 text-xs text-slate-200 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={layers.modernBordersOverlay}
              onChange={(e) =>
                onChange({ ...layers, modernBordersOverlay: e.target.checked })
              }
              className="mt-0.5 accent-slate-300 rounded cursor-pointer"
            />
            <span>
              <span className="block font-medium text-slate-100">
                {ml.modernBordersOverlay}
              </span>
              <span className="block text-[10px] text-slate-400">
                {ml.modernBordersOverlayDesc}
              </span>
            </span>
          </label>

          <div className="border-t border-slate-800/80 pt-2 space-y-2.5">
            <label className="flex items-start gap-2.5 text-xs text-slate-200 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={layers.tordesillas}
                onChange={(e) =>
                  onChange({ ...layers, tordesillas: e.target.checked })
                }
                className="mt-0.5 accent-amber-500 rounded cursor-pointer"
              />
              <span>
                <span className="block font-medium text-amber-100">
                  {ml.tordesillas}
                </span>
                <span className="block text-[10px] text-slate-400">
                  {ml.tordesillasDesc}
                </span>
              </span>
            </label>

            <label className="flex items-start gap-2.5 text-xs text-slate-200 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={layers.windsAndCurrents}
                onChange={(e) =>
                  onChange({ ...layers, windsAndCurrents: e.target.checked })
                }
                className="mt-0.5 accent-sky-400 rounded cursor-pointer"
              />
              <span>
                <span className="block font-medium text-sky-200">
                  {ml.windsAndCurrents}
                </span>
                <span className="block text-[10px] text-slate-400">
                  {ml.windsAndCurrentsDesc}
                </span>
              </span>
            </label>

            <label className="flex items-start gap-2.5 text-xs text-slate-200 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={layers.empires}
                onChange={(e) =>
                  onChange({ ...layers, empires: e.target.checked })
                }
                className="mt-0.5 accent-emerald-400 rounded cursor-pointer"
              />
              <span>
                <span className="block font-medium text-emerald-200">
                  {ml.empires}
                </span>
                <span className="block text-[10px] text-slate-400">
                  {ml.empiresDesc}
                </span>
              </span>
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
