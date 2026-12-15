import { Expedition, Stop } from '../types/api';

export interface StopExpeditionHistoryItem {
  expedition: Expedition;
  startDate: string;
  isFirstExpedition: boolean;
}

export interface ResolvedStopImages {
  outboundUrl: string | null;
  returnUrl: string | null;
  fallbackUrl: string | null;
}

function getExpeditionStartDate(exp: Expedition): string {
  return exp.start?.data || '9999-12-31';
}

export function getExpeditionsForStop(
  stopId: number,
  allExpeditions: Expedition[]
): StopExpeditionHistoryItem[] {
  const matching = allExpeditions.filter((exp) => {
    if (exp.start_stop_id === stopId || exp.end_stop_id === stopId) return true;
    if (exp.start?.id === stopId || exp.end?.id === stopId) return true;
    return (exp.stops || []).some((s) => s.id === stopId);
  });

  const sorted = [...matching].sort((a, b) => {
    const da = getExpeditionStartDate(a);
    const db = getExpeditionStartDate(b);
    if (da !== db) return da.localeCompare(db);
    return a.id - b.id;
  });

  return sorted.map((expedition, idx) => ({
    expedition,
    startDate: expedition.start?.data || '',
    isFirstExpedition: idx === 0,
  }));
}

export function resolveStopImages(
  stop: Stop,
  expedition?: Expedition | null
): ResolvedStopImages {
  const media = expedition?.stop_media?.find((m) => m.stop_id === stop.id);
  const outboundUrl = (media?.outbound_image_url || '').trim() || null;
  const returnUrl = (media?.return_image_url || '').trim() || null;
  const fallbackUrl = (stop.image_url || '').trim() || null;

  return {
    outboundUrl,
    returnUrl,
    fallbackUrl: outboundUrl || returnUrl ? null : fallbackUrl,
  };
}
