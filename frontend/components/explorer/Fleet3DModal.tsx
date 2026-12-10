'use client';

import { useEffect, useState } from 'react';
import type { Expedition, Vessel } from '@/types/api';
import { resolveVesselModelUrl } from '@/lib/vesselModels';
import { useLocale } from '@/hooks/useLocale';
import ModelViewer3D from '@/components/admin/ModelViewer3D';
import FleetViewer3D from '@/components/FleetViewer3D';

export type FleetModalMode = 'armada' | 'single';

interface Fleet3DModalProps {
  expedition: Expedition;
  initialMode: FleetModalMode;
  initialVesselId?: number | null;
  onClose: () => void;
}

export default function Fleet3DModal({
  expedition,
  initialMode,
  initialVesselId = null,
  onClose,
}: Fleet3DModalProps) {
  const { locale } = useLocale();
  const isPt = locale === 'pt-BR';
  const vessels: Vessel[] = expedition.vessels ?? [];

  const [mode, setMode] = useState<FleetModalMode>(initialMode);
  const [selectedVesselId, setSelectedVesselId] = useState<number | null>(() => {
    if (initialVesselId !== null) return initialVesselId;
    return vessels[0]?.id ?? null;
  });

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const activeVessel =
    vessels.find((v) => v.id === selectedVesselId) ?? vessels[0] ?? null;
  const activeModelUrl = activeVessel
    ? resolveVesselModelUrl(activeVessel.vessel_class?.model_3d)
    : undefined;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={expedition.name}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-6xl h-[84vh] min-h-[480px] rounded-2xl border border-amber-500/30 bg-slate-950 shadow-2xl flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-800 bg-slate-900/90">
          <div className="min-w-0">
            <p className="text-[11px] font-mono uppercase tracking-wider text-amber-400">
              {isPt ? 'Inspeção Naval 3D' : '3D Naval Inspection'} • {vessels.length}{' '}
              {vessels.length === 1
                ? isPt
                  ? 'embarcação'
                  : 'vessel'
                : isPt
                  ? 'embarcações'
                  : 'vessels'}
            </p>
            <h3 className="font-serif text-lg font-bold text-amber-50 truncate">
              {expedition.name}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Mode Switcher: Whole Fleet vs Individual Vessel */}
            <div className="inline-flex rounded-lg border border-slate-700 bg-slate-950 p-0.5">
              <button
                type="button"
                onClick={() => setMode('armada')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                  mode === 'armada'
                    ? 'bg-amber-600 text-white shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                ⛵ {isPt ? 'Frota Completa' : 'Entire Fleet'}
              </button>
              <button
                type="button"
                onClick={() => setMode('single')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                  mode === 'single'
                    ? 'bg-amber-600 text-white shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                🔍 {isPt ? 'Navio Individual' : 'Single Vessel'}
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center transition cursor-pointer"
              aria-label={isPt ? 'Fechar modal 3D' : 'Close 3D modal'}
              title={isPt ? 'Fechar (Esc)' : 'Close (Esc)'}
            >
              ✕
            </button>
          </div>
        </div>

        {/* Vessel Selector Bar (when in single-vessel mode and fleet > 1) */}
        {mode === 'single' && vessels.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 px-4 py-2 border-b border-slate-800/80 bg-slate-900/50">
            <span className="text-[11px] text-slate-400 font-medium">
              {isPt ? 'Embarcação:' : 'Vessel:'}
            </span>
            {vessels.map((vessel) => {
              const isSelected = activeVessel?.id === vessel.id;
              return (
                <button
                  key={vessel.id}
                  type="button"
                  onClick={() => setSelectedVesselId(vessel.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition cursor-pointer ${
                    isSelected
                      ? 'bg-amber-500/20 border-amber-400/70 text-amber-200'
                      : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white hover:border-slate-500'
                  }`}
                >
                  {vessel.name}
                  {vessel.vessel_class?.name ? ` (${vessel.vessel_class.name})` : ''}
                </button>
              );
            })}
          </div>
        )}

        {/* 3D Viewport */}
        <div className="flex-1 min-h-0 p-2 sm:p-3 bg-slate-950">
          {mode === 'armada' ? (
            <FleetViewer3D
              vessels={vessels}
              expeditionName={expedition.name}
              className="w-full h-full"
            />
          ) : (
            <ModelViewer3D
              modelUrl={activeModelUrl}
              className="w-full h-full"
            />
          )}
        </div>
      </div>
    </div>
  );
}
