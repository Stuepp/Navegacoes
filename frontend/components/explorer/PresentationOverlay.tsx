"use client";

import { useEffect, useMemo, useState } from "react";
import type { Expedition, Stop } from "@/types/api";
import type { Locale, TranslationDict } from "@/lib/i18n";
import { getLocalizedText } from "@/lib/localizeEntity";
import { resolveMediaUrl } from "@/services/api";

interface PresentationOverlayProps {
  t: TranslationDict;
  locale?: Locale;
  expeditions: Expedition[];
  selectedExpedition: Expedition | null;
  onSelectExpedition: (id: number) => void;
  onFlyToStop: (stop: Stop) => void;
  onExitClassroomMode: () => void;
}

function getOrderedStops(expedition: Expedition | null): Stop[] {
  if (!expedition) return [];
  const raw = [
    ...(expedition.start ? [expedition.start] : []),
    ...(expedition.stops ?? []),
    ...(expedition.end ? [expedition.end] : []),
  ];
  const seen = new Set<number>();
  return raw.filter((s) => {
    if (seen.has(s.id)) return false;
    seen.add(s.id);
    return true;
  });
}

export default function PresentationOverlay({
  t,
  locale = "pt-BR",
  expeditions,
  selectedExpedition,
  onSelectExpedition,
  onFlyToStop,
  onExitClassroomMode,
}: PresentationOverlayProps) {
  const orderedStops = useMemo(
    () => getOrderedStops(selectedExpedition),
    [selectedExpedition]
  );
  const [stepIndex, setStepIndex] = useState(0);

  // Reset to first stop whenever expedition changes
  useEffect(() => {
    setStepIndex(0);
    if (orderedStops.length > 0) {
      onFlyToStop(orderedStops[0]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedExpedition?.id]);

  const goToStep = (nextIndex: number) => {
    if (orderedStops.length === 0) return;
    const bounded = Math.max(0, Math.min(orderedStops.length - 1, nextIndex));
    setStepIndex(bounded);
    onFlyToStop(orderedStops[bounded]);
  };

  // Keyboard navigation: ArrowLeft / ArrowRight
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        goToStep(stepIndex + 1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goToStep(stepIndex - 1);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepIndex, orderedStops]);

  const currentStop = orderedStops[stepIndex] ?? null;

  return (
    <section
      aria-label={t.classroom.badge}
      className="fixed bottom-4 inset-x-4 sm:left-6 sm:right-6 z-30 flex flex-col gap-3 max-w-4xl mx-auto"
    >
      {/* Top Classroom Pill + Quick Expedition Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-slate-950/90 backdrop-blur-md border border-amber-500/35 px-4 py-2.5 shadow-2xl">
        <div className="flex items-center gap-2 overflow-x-auto atlas-scrollbar">
          <span className="shrink-0 rounded-full bg-amber-500/20 border border-amber-400/40 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-amber-300">
            🎓 {t.classroom.badge}
          </span>
          {expeditions.map((exp) => {
            const active = exp.id === selectedExpedition?.id;
            return (
              <button
                key={exp.id}
                type="button"
                onClick={() => onSelectExpedition(exp.id)}
                className={`shrink-0 rounded-lg px-3 py-1 text-xs sm:text-sm font-medium transition cursor-pointer ${
                  active
                    ? "bg-amber-500 text-slate-950 font-bold"
                    : "bg-slate-900 text-slate-200 hover:bg-slate-800 border border-slate-700"
                }`}
              >
                {getLocalizedText(exp, "name", locale)}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onExitClassroomMode}
          className="shrink-0 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 px-3 py-1.5 text-xs sm:text-sm font-semibold text-slate-100 transition cursor-pointer"
        >
          ✕ {t.classroom.exit}
        </button>
      </div>

      {/* Main Projector Stop Card */}
      {selectedExpedition && currentStop ? (
        <div className="rounded-2xl bg-slate-950/92 backdrop-blur-md border border-amber-500/30 p-5 sm:p-6 shadow-2xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-amber-500/15 border border-amber-500/30 px-2.5 py-0.5 text-xs font-mono font-semibold text-amber-300">
                  {currentStop.data}
                </span>
                <span className="text-xs sm:text-sm font-semibold text-slate-400">
                  {getLocalizedText(selectedExpedition, "name", locale)} · {stepIndex + 1}{" "}
                  {t.classroom.stopOf} {orderedStops.length}
                </span>
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-amber-100 leading-tight">
                {getLocalizedText(currentStop, "location", locale)}
              </h2>
            </div>

            {/* Large Classroom Step Controls */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => goToStep(stepIndex - 1)}
                disabled={stepIndex <= 0}
                className="rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 border border-slate-700 px-4 py-2.5 text-sm sm:text-base font-semibold text-slate-100 transition cursor-pointer disabled:cursor-not-allowed"
              >
                ← {t.classroom.previousStop}
              </button>
              <button
                type="button"
                onClick={() => goToStep(stepIndex + 1)}
                disabled={stepIndex >= orderedStops.length - 1}
                className="rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 px-4 py-2.5 text-sm sm:text-base font-bold text-slate-950 transition cursor-pointer disabled:cursor-not-allowed"
              >
                {t.classroom.nextStop} →
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 items-start">
            {currentStop.image_url && (
              <div className="w-full sm:w-44 h-28 rounded-xl overflow-hidden border border-slate-700/80 bg-slate-900 shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resolveMediaUrl(currentStop.image_url)}
                  alt={getLocalizedText(currentStop, "location", locale)}
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            <p className="text-base sm:text-lg text-slate-200 leading-relaxed">
              {getLocalizedText(currentStop, "description", locale) ||
                getLocalizedText(selectedExpedition, "description", locale)}
            </p>
          </div>

          <p className="text-xs text-slate-400">{t.classroom.keyboardHint}</p>
        </div>
      ) : (
        <div className="rounded-2xl bg-slate-950/90 backdrop-blur-md border border-amber-500/25 p-5 text-center text-base sm:text-lg text-amber-100 shadow-2xl">
          {t.classroom.selectExpedition}
        </div>
      )}
    </section>
  );
}
