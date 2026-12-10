"use client";

import type { Expedition } from "@/types/api";
import type { TranslationDict } from "@/lib/i18n";
import {
  calculateDurationDays,
  calculateRouteDistanceKm,
  kmToNauticalMiles,
} from "@/lib/geoUtils";

interface CompareModalProps {
  t: TranslationDict;
  isOpen: boolean;
  expeditions: Expedition[];
  compareIds: [number | null, number | null];
  onChangeCompareIds: (next: [number | null, number | null]) => void;
  onClose: () => void;
}

function getStopCount(exp: Expedition): number {
  const ids = new Set<number>();
  if (exp.start) ids.add(exp.start.id);
  for (const s of exp.stops ?? []) ids.add(s.id);
  if (exp.end) ids.add(exp.end.id);
  return ids.size;
}

function formatMetrics(exp: Expedition | undefined, t: TranslationDict) {
  if (!exp) {
    return {
      dates: "—",
      duration: "—",
      distance: "—",
      fleet: "—",
      crew: "—",
      stops: "—",
    };
  }
  const km = calculateRouteDistanceKm(exp.route_geometry);
  const nm = kmToNauticalMiles(km);
  const days = calculateDurationDays(exp.start?.data, exp.end?.data);
  return {
    dates: `${exp.start?.data ?? "—"} → ${exp.end?.data ?? "—"}`,
    duration:
      days !== null ? `${days} ${t.inspector.metrics.daysUnit}` : t.common.unknown,
    distance:
      km > 0
        ? `${km.toLocaleString()} km (${nm.toLocaleString()} nm)`
        : t.common.unknown,
    fleet: `${exp.vessels?.length ?? 0} ${t.inspector.metrics.vesselsUnit}`,
    crew: exp.crew_size ? exp.crew_size.toLocaleString() : t.common.unknown,
    stops: `${getStopCount(exp)} ${t.inspector.metrics.stopsUnit}`,
  };
}

export default function CompareModal({
  t,
  isOpen,
  expeditions,
  compareIds,
  onChangeCompareIds,
  onClose,
}: CompareModalProps) {
  if (!isOpen) return null;

  const expA = expeditions.find((e) => e.id === compareIds[0]);
  const expB = expeditions.find((e) => e.id === compareIds[1]);
  const metricsA = formatMetrics(expA, t);
  const metricsB = formatMetrics(expB, t);

  const rows: { label: string; a: string; b: string }[] = [
    { label: t.compare.dates, a: metricsA.dates, b: metricsB.dates },
    { label: t.compare.duration, a: metricsA.duration, b: metricsB.duration },
    { label: t.compare.distance, a: metricsA.distance, b: metricsB.distance },
    { label: t.compare.fleet, a: metricsA.fleet, b: metricsB.fleet },
    { label: t.compare.crew, a: metricsA.crew, b: metricsB.crew },
    { label: t.compare.stops, a: metricsA.stops, b: metricsB.stops },
  ];

  return (
    <section
      role="dialog"
      aria-label={t.compare.title}
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[min(95vw,760px)] rounded-2xl bg-slate-950/92 backdrop-blur-md border border-amber-500/30 shadow-2xl overflow-hidden"
    >
      <div className="flex items-center justify-between gap-3 border-b border-amber-500/20 px-4 py-3 bg-slate-900/70">
        <div className="flex items-center gap-2">
          <span aria-hidden="true">⚖️</span>
          <h3 className="font-serif text-base font-bold text-amber-100">
            {t.compare.title}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.common.close}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition cursor-pointer"
        >
          ✕
        </button>
      </div>

      <div className="p-4 space-y-4 max-h-[62dvh] overflow-y-auto atlas-scrollbar">
        {/* Selectors */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block space-y-1">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-amber-400" />
              {t.compare.expeditionA}
            </span>
            <select
              value={compareIds[0] ?? ""}
              onChange={(e) =>
                onChangeCompareIds([
                  e.target.value ? Number(e.target.value) : null,
                  compareIds[1],
                ])
              }
              className="w-full rounded-lg bg-slate-900 border border-amber-500/40 px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-400"
            >
              <option value="">{t.compare.selectPlaceholder}</option>
              {expeditions.map((exp) => (
                <option key={exp.id} value={exp.id}>
                  {exp.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-cyan-300">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-cyan-400" />
              {t.compare.expeditionB}
            </span>
            <select
              value={compareIds[1] ?? ""}
              onChange={(e) =>
                onChangeCompareIds([
                  compareIds[0],
                  e.target.value ? Number(e.target.value) : null,
                ])
              }
              className="w-full rounded-lg bg-slate-900 border border-cyan-500/40 px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
            >
              <option value="">{t.compare.selectPlaceholder}</option>
              {expeditions.map((exp) => (
                <option key={exp.id} value={exp.id}>
                  {exp.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Comparison Table */}
        <div className="overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/90 text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-3 py-2">{t.compare.metric}</th>
                <th className="px-3 py-2 text-amber-300">
                  {expA?.name ?? t.compare.expeditionA}
                </th>
                <th className="px-3 py-2 text-cyan-300">
                  {expB?.name ?? t.compare.expeditionB}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 bg-slate-950/60">
              {rows.map((row) => (
                <tr key={row.label}>
                  <td className="px-3 py-2 font-medium text-slate-400">
                    {row.label}
                  </td>
                  <td className="px-3 py-2 font-mono text-amber-100">
                    {row.a}
                  </td>
                  <td className="px-3 py-2 font-mono text-cyan-100">
                    {row.b}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
