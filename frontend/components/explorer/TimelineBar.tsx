"use client";

import type { Expedition } from "@/types/api";
import type { TranslationDict } from "@/lib/i18n";

export type PlaybackSpeed = 1 | 2 | 4;

interface TimelineBarProps {
  t: TranslationDict;
  yearBounds: { min: number; max: number };
  yearRange: { min: number; max: number };
  onYearRangeChange: (min: number, max: number) => void;
  selectedExpedition: Expedition | null;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onResetPlayback: () => void;
  playbackProgress: number;
  onSeekPlayback: (progress: number) => void;
  playbackSpeed: PlaybackSpeed;
  onChangeSpeed: (speed: PlaybackSpeed) => void;
}

const SPEEDS: PlaybackSpeed[] = [1, 2, 4];

export default function TimelineBar({
  t,
  yearBounds,
  yearRange,
  onYearRangeChange,
  selectedExpedition,
  isPlaying,
  onTogglePlay,
  onResetPlayback,
  playbackProgress,
  onSeekPlayback,
  playbackSpeed,
  onChangeSpeed,
}: TimelineBarProps) {
  const span = Math.max(1, yearBounds.max - yearBounds.min);
  const leftPct = Math.max(0, Math.min(100, ((yearRange.min - yearBounds.min) / span) * 100));
  const rightPct = Math.max(0, Math.min(100, ((yearRange.max - yearBounds.min) / span) * 100));
  const isFiltered = yearRange.min > yearBounds.min || yearRange.max < yearBounds.max;

  const yearMarkers = [
    yearBounds.min,
    Math.round(yearBounds.min + span * 0.25),
    Math.round(yearBounds.min + span * 0.5),
    Math.round(yearBounds.min + span * 0.75),
    yearBounds.max,
  ].filter((yr, idx, arr) => idx === 0 || yr !== arr[idx - 1]);

  const handleTrackClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const clickedYear = Math.round(yearBounds.min + ratio * span);
    const distToMin = Math.abs(clickedYear - yearRange.min);
    const distToMax = Math.abs(clickedYear - yearRange.max);
    if (distToMin <= distToMax) {
      onYearRangeChange(Math.min(clickedYear, yearRange.max), yearRange.max);
    } else {
      onYearRangeChange(yearRange.min, Math.max(clickedYear, yearRange.min));
    }
  };

  const minOnTop = yearRange.min > yearBounds.min + span * 0.5;
  const thumbClasses =
    "pointer-events-none absolute inset-x-0 w-full appearance-none bg-transparent focus:outline-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-slate-950 [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:transition-transform hover:[&::-webkit-slider-thumb]:scale-110 [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-slate-950 [&::-moz-range-thumb]:cursor-pointer";

  return (
    <section
      aria-label={t.timeline.periodFilter}
      className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 w-[calc(100%-1.5rem)] max-w-xl rounded-2xl bg-slate-950/85 backdrop-blur-md border border-amber-500/25 shadow-2xl px-4 py-2.5 space-y-2.5"
    >
      {/* Selected Expedition Playback Controls */}
      {selectedExpedition && (
        <div className="flex flex-col gap-1.5 border-b border-amber-500/15 pb-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={onTogglePlay}
                aria-label={isPlaying ? t.timeline.pause : t.timeline.play}
                title={isPlaying ? t.timeline.pause : t.timeline.play}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-500 text-slate-950 font-bold text-xs hover:bg-amber-400 transition cursor-pointer"
              >
                {isPlaying ? "❚❚" : "▶"}
              </button>
              <button
                type="button"
                onClick={onResetPlayback}
                aria-label={t.timeline.reset}
                title={t.timeline.reset}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-200 text-xs transition cursor-pointer"
              >
                ↺
              </button>
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wider text-amber-400/80 font-semibold leading-none">
                  {t.timeline.voyagePlayback}
                </p>
                <p className="text-xs font-semibold text-amber-100 truncate">
                  {selectedExpedition.name}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0" role="group" aria-label={t.timeline.speed}>
              {SPEEDS.map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => onChangeSpeed(spd)}
                  className={`rounded-md px-1.5 py-0.5 text-[11px] font-mono transition cursor-pointer ${
                    playbackSpeed === spd
                      ? "bg-amber-500/25 text-amber-300 border border-amber-500/40 font-semibold"
                      : "bg-slate-900/70 text-slate-400 border border-slate-800 hover:text-slate-200"
                  }`}
                >
                  {spd}x
                </button>
              ))}
              <span className="ml-1.5 text-[11px] font-mono text-amber-300 w-9 text-right">
                {Math.round(playbackProgress * 100)}%
              </span>
            </div>
          </div>

          <input
            type="range"
            min={0}
            max={1000}
            value={Math.round(playbackProgress * 1000)}
            onChange={(e) => onSeekPlayback(Number(e.target.value) / 1000)}
            aria-label={t.timeline.voyagePlayback}
            className="w-full h-1.5 accent-amber-400 bg-slate-800 rounded-lg cursor-pointer"
          />
        </div>
      )}

      {/* Dynamic Historical Year Range Timeline */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-medium text-slate-400 uppercase tracking-wider text-[10px]">
            {t.timeline.periodFilter}
          </span>
          <div className="flex items-center gap-2">
            <span className="font-mono font-semibold text-amber-300">
              {yearRange.min} — {yearRange.max}
            </span>
            {isFiltered && (
              <button
                type="button"
                onClick={() => onYearRangeChange(yearBounds.min, yearBounds.max)}
                className="text-[10px] text-amber-400/90 hover:text-amber-300 underline cursor-pointer"
              >
                {t.timeline.allYears}
              </button>
            )}
          </div>
        </div>

        {/* Dual-thumb timeline track */}
        <div
          className="relative h-6 flex items-center cursor-pointer"
          onClick={handleTrackClick}
        >
          <div className="pointer-events-none absolute inset-x-0 h-1.5 rounded-full bg-slate-800" />
          <div
            className="pointer-events-none absolute h-1.5 rounded-full bg-amber-500/75"
            style={{
              left: `${leftPct}%`,
              width: `${Math.max(2, rightPct - leftPct)}%`,
            }}
          />
          <input
            type="range"
            min={yearBounds.min}
            max={yearBounds.max}
            step={1}
            value={yearRange.min}
            onChange={(e) => {
              const nextMin = Math.min(Number(e.target.value), yearRange.max);
              onYearRangeChange(nextMin, yearRange.max);
            }}
            aria-label={t.drawer.fromYear}
            className={`${thumbClasses} ${minOnTop ? "z-30" : "z-10"} [&::-webkit-slider-thumb]:bg-amber-400 [&::-moz-range-thumb]:bg-amber-400`}
          />
          <input
            type="range"
            min={yearBounds.min}
            max={yearBounds.max}
            step={1}
            value={yearRange.max}
            onChange={(e) => {
              const nextMax = Math.max(Number(e.target.value), yearRange.min);
              onYearRangeChange(yearRange.min, nextMax);
            }}
            aria-label={t.drawer.toYear}
            className={`${thumbClasses} ${minOnTop ? "z-10" : "z-20"} [&::-webkit-slider-thumb]:bg-amber-300 [&::-moz-range-thumb]:bg-amber-300`}
          />
        </div>

        {/* Year tick markers */}
        <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
          {yearMarkers.map((yr) => (
            <button
              key={yr}
              type="button"
              onClick={() => onYearRangeChange(yr, yr)}
              title={`${yr}`}
              className={`hover:text-amber-300 transition cursor-pointer ${
                yr >= yearRange.min && yr <= yearRange.max ? "text-slate-300" : "text-slate-600"
              }`}
            >
              {yr}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
