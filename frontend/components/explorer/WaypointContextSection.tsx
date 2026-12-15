'use client';

import React, { useState } from 'react';
import { Expedition, Stop } from '@/types/api';
import { Locale } from '@/lib/i18n';
import { getLocalizedText } from '@/lib/localizeEntity';
import { getExpeditionsForStop, resolveStopImages } from '@/lib/waypointHistory';
import { resolveMediaUrl } from '@/services/api';

interface WaypointContextSectionProps {
  stop: Stop;
  expedition?: Expedition | null;
  allExpeditions?: Expedition[];
  locale?: Locale;
  onSelectExpedition?: (expeditionId: number) => void;
  theme?: 'dark' | 'light';
  showExpeditionsList?: boolean;
}

const LABELS = {
  'pt-BR': {
    outbound: 'Ida',
    returnTrip: 'Volta',
    expeditionsTitle: 'Expedições neste Waypoint',
    firstBadge: '★ 1ª Expedição',
  },
  en: {
    outbound: 'Outbound',
    returnTrip: 'Return',
    expeditionsTitle: 'Expeditions at this Waypoint',
    firstBadge: '★ First Expedition',
  },
  es: {
    outbound: 'Ida',
    returnTrip: 'Vuelta',
    expeditionsTitle: 'Expediciones en este Waypoint',
    firstBadge: '★ 1ª Expedición',
  },
} as const;

export default function WaypointContextSection({
  stop,
  expedition,
  allExpeditions = [],
  locale = 'pt-BR',
  onSelectExpedition,
  theme = 'dark',
  showExpeditionsList = true,
}: WaypointContextSectionProps) {
  const [leg, setLeg] = useState<'outbound' | 'return'>('outbound');
  const labels = LABELS[locale] || LABELS['pt-BR'];

  const { outboundUrl, returnUrl, fallbackUrl } = resolveStopImages(stop, expedition);
  const hasBoth = Boolean(outboundUrl && returnUrl);
  const activeUrl = hasBoth
    ? leg === 'outbound'
      ? outboundUrl
      : returnUrl
    : outboundUrl || returnUrl || fallbackUrl;

  const history = showExpeditionsList ? getExpeditionsForStop(stop.id, allExpeditions) : [];

  const isLight = theme === 'light';

  return (
    <div className="space-y-2">
      {activeUrl && (
        <div className="space-y-1.5">
          {hasBoth && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setLeg('outbound')}
                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border transition cursor-pointer ${
                  leg === 'outbound'
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : isLight
                      ? 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200'
                      : 'bg-slate-900 text-slate-300 border-slate-700 hover:text-white'
                }`}
              >
                {labels.outbound}
              </button>
              <button
                type="button"
                onClick={() => setLeg('return')}
                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border transition cursor-pointer ${
                  leg === 'return'
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : isLight
                      ? 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200'
                      : 'bg-slate-900 text-slate-300 border-slate-700 hover:text-white'
                }`}
              >
                {labels.returnTrip}
              </button>
            </div>
          )}
          <div
            className={`w-full ${isLight ? 'h-24 border-slate-200' : 'h-32 border-slate-800 bg-slate-950'} rounded-lg overflow-hidden border`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={resolveMediaUrl(activeUrl)}
              alt={getLocalizedText(stop, 'location', locale)}
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.currentTarget as HTMLElement).style.display = 'none';
              }}
            />
          </div>
        </div>
      )}

      {showExpeditionsList && history.length > 0 && (
        <div
          className={`pt-2 border-t ${isLight ? 'border-slate-200' : 'border-slate-800/80'} space-y-1.5`}
        >
          <p
            className={`text-[10px] font-semibold uppercase tracking-wider ${
              isLight ? 'text-slate-500' : 'text-slate-400'
            }`}
          >
            {labels.expeditionsTitle}
          </p>
          <div className="space-y-1">
            {history.map(({ expedition: expItem, startDate, isFirstExpedition }) => {
              const isCurrent = expedition?.id === expItem.id;
              return (
                <button
                  key={expItem.id}
                  type="button"
                  onClick={() => onSelectExpedition?.(expItem.id)}
                  className={`w-full text-left px-2 py-1.5 rounded-lg border text-[11px] transition flex items-center justify-between gap-2 cursor-pointer ${
                    isFirstExpedition
                      ? isLight
                        ? 'bg-amber-50 border-amber-300 text-amber-950 hover:bg-amber-100'
                        : 'bg-amber-500/10 border-amber-500/40 text-amber-100 hover:bg-amber-500/20'
                      : isLight
                        ? 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100'
                        : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-600'
                  } ${isCurrent ? 'ring-1 ring-amber-400/60' : ''}`}
                >
                  <div className="min-w-0 flex-1">
                    <span className="font-semibold block truncate">
                      {getLocalizedText(expItem, 'name', locale)}
                    </span>
                    {startDate && (
                      <span
                        className={`text-[10px] font-mono ${
                          isLight ? 'text-slate-500' : 'text-slate-400'
                        }`}
                      >
                        {startDate}
                      </span>
                    )}
                  </div>
                  {isFirstExpedition && (
                    <span className="shrink-0 px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-bold">
                      {labels.firstBadge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
