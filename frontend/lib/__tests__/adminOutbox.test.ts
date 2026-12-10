import { beforeEach, describe, expect, it } from 'vitest';
import {
  ADMIN_OUTBOX_KEY,
  clearAdminOutbox,
  enqueueAdminOutbox,
  loadAdminOutbox,
  saveAdminOutbox,
} from '../adminOutbox';

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
    removeItem: (key: string) => {
      map.delete(key);
    },
  };
}

describe('adminOutbox', () => {
  beforeEach(() => {
    const storage = createMemoryStorage();
    Object.defineProperty(globalThis, 'window', {
      value: { localStorage: storage },
      configurable: true,
    });
  });

  it('enqueues, persists, and clears pending offline admin actions', () => {
    expect(loadAdminOutbox()).toEqual([]);

    const afterFirst = enqueueAdminOutbox({
      kind: 'create_stop',
      payload: {
        location: 'Porto Seguro',
        data: '1500-04-22',
        description: 'Arrival in Brazil',
        latitude: -16.4497,
        longitude: -39.0647,
      },
    });

    expect(afterFirst).toHaveLength(1);
    expect(afterFirst[0].kind).toBe('create_stop');
    expect(window.localStorage.getItem(ADMIN_OUTBOX_KEY)).toBeTruthy();

    saveAdminOutbox([]);
    expect(loadAdminOutbox()).toEqual([]);
    expect(window.localStorage.getItem(ADMIN_OUTBOX_KEY)).toBeNull();

    enqueueAdminOutbox({ kind: 'delete_stop', targetId: 99 });
    expect(loadAdminOutbox()).toHaveLength(1);
    clearAdminOutbox();
    expect(loadAdminOutbox()).toEqual([]);
  });
});
