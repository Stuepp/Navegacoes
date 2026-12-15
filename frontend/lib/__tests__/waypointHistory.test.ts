import { describe, expect, it } from 'vitest';
import { getExpeditionsForStop, resolveStopImages } from '../waypointHistory';
import { Expedition, Stop } from '../../types/api';

const makeStop = (id: number, data: string, image_url?: string): Stop => ({
  id,
  data,
  location: `Stop ${id}`,
  description: `Desc ${id}`,
  latitude: 0,
  longitude: 0,
  image_url,
});

const makeExp = (
  id: number,
  startDate: string,
  startStopId: number,
  endStopId: number,
  intermediate: Stop[] = [],
  stop_media: Expedition['stop_media'] = []
): Expedition => ({
  id,
  name: `Exp ${id}`,
  description: `Exp ${id}`,
  start_stop_id: startStopId,
  end_stop_id: endStopId,
  start: makeStop(startStopId, startDate),
  end: makeStop(endStopId, startDate),
  stops: intermediate,
  stop_media,
});

describe('waypointHistory', () => {
  it('returns matching expeditions sorted chronologically and marks the earliest as first', () => {
    const sharedStop = makeStop(1, '1497-07-08');
    const exp1500 = makeExp(2, '1500-03-09', 1, 20);
    const exp1497 = makeExp(1, '1497-07-08', 1, 11);
    const exp1502 = makeExp(3, '1502-02-10', 5, 30, [sharedStop]);
    const unrelated = makeExp(4, '1492-08-03', 8, 9);

    const history = getExpeditionsForStop(1, [exp1500, unrelated, exp1502, exp1497]);

    expect(history.map((h) => h.expedition.id)).toEqual([1, 2, 3]);
    expect(history[0].isFirstExpedition).toBe(true);
    expect(history[1].isFirstExpedition).toBe(false);
    expect(history[2].isFirstExpedition).toBe(false);
  });

  it('resolves outbound and return images per expedition and falls back to stop.image_url', () => {
    const stop = makeStop(1, '1497-07-08', 'https://example.com/default.jpg');
    const expWithBoth = makeExp(1, '1497-07-08', 1, 11, [], [
      {
        stop_id: 1,
        outbound_image_url: 'https://example.com/out.jpg',
        return_image_url: 'https://example.com/ret.jpg',
      },
    ]);
    const expWithoutMedia = makeExp(2, '1500-03-09', 1, 20, [], []);

    expect(resolveStopImages(stop, expWithBoth)).toEqual({
      outboundUrl: 'https://example.com/out.jpg',
      returnUrl: 'https://example.com/ret.jpg',
      fallbackUrl: null,
    });

    expect(resolveStopImages(stop, expWithoutMedia)).toEqual({
      outboundUrl: null,
      returnUrl: null,
      fallbackUrl: 'https://example.com/default.jpg',
    });
  });
});
